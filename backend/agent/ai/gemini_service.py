"""Centralized Google Gemini API client wrapper using the official `google-genai` SDK.

Uses the recommended Interactions API (`client.interactions.create` and
`client.aio.interactions.create`) with Pydantic structured outputs, timeouts,
and exponential backoff retries for transient errors and rate limits.
"""

from __future__ import annotations

import asyncio
import logging
import time
from typing import Any, Protocol, TypeVar

from pydantic import BaseModel, ValidationError

from ai.config import AISettings
from ai.exceptions import (
    GeminiAPIError,
    GeminiRateLimitError,
    GeminiResponseValidationError,
)

logger = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)


class StructuredLLMClient(Protocol):
    """Minimal protocol implemented by `GeminiService` and offline test doubles."""

    def generate_structured(
        self,
        *,
        prompt: str,
        system_instruction: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        """Generate and validate a structured Pydantic object synchronously."""
        ...

    async def generate_structured_async(
        self,
        *,
        prompt: str,
        system_instruction: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        """Generate and validate a structured Pydantic object asynchronously."""
        ...


def _extract_status_code(exc: Exception) -> int | None:
    for attr in ("code", "status_code"):
        value = getattr(exc, attr, None)
        if isinstance(value, int):
            return value
    response = getattr(exc, "response", None)
    if response is not None:
        code = getattr(response, "status_code", None)
        if isinstance(code, int):
            return code
    return None


def _classify_api_exception(exc: Exception, *, model: str) -> GeminiAPIError:
    """Convert raw SDK / HTTP exceptions into clear ResearchMate exceptions."""
    if isinstance(exc, GeminiAPIError):
        return exc

    status_code = _extract_status_code(exc)
    message = str(exc) or exc.__class__.__name__
    lower = message.lower()

    if status_code == 429 or "rate limit" in lower or "resource_exhausted" in lower or "quota" in lower:
        is_daily = "per day" in lower or "daily" in lower
        return GeminiRateLimitError(
            (
                f"Daily Gemini API quota reached for model '{model}'. "
                "Switch GEMINI_MODEL in .env (e.g. gemini-3.5-flash or gemini-2.5-flash) "
                "or wait for the quota to reset."
                if is_daily
                else f"Gemini API rate limit or quota reached while calling model '{model}'."
            ),
            status_code=status_code or 429,
            retryable=not is_daily,
            cause=exc,
        )

    if status_code == 404 or "not found" in lower or "is not supported" in lower:
        return GeminiAPIError(
            f"Configured Gemini model '{model}' is unavailable or not found. "
            "Check GEMINI_MODEL in your .env file.",
            status_code=status_code or 404,
            retryable=False,
            cause=exc,
        )

    if status_code in {401, 403} or "api key" in lower or "permission denied" in lower:
        return GeminiAPIError(
            "Gemini API authentication failed. Verify that GEMINI_API_KEY is valid.",
            status_code=status_code,
            retryable=False,
            cause=exc,
        )

    if status_code is not None and 500 <= status_code < 600:
        return GeminiAPIError(
            f"Gemini API server error (HTTP {status_code}) while calling model '{model}'.",
            status_code=status_code,
            retryable=True,
            cause=exc,
        )

    if isinstance(exc, (TimeoutError, ConnectionError)) or "timeout" in lower or "timed out" in lower:
        return GeminiAPIError(
            f"Gemini API request timed out or lost connection while calling model '{model}'.",
            status_code=status_code,
            retryable=True,
            cause=exc,
        )

    return GeminiAPIError(
        f"Gemini API request failed for model '{model}': {exc.__class__.__name__}.",
        status_code=status_code,
        retryable=False,
        cause=exc,
    )


def _extract_output_text(interaction: Any) -> str:
    """Extract the trailing text output from a Gemini Interaction response."""
    output_text = getattr(interaction, "output_text", None)
    if isinstance(output_text, str) and output_text.strip():
        return output_text.strip()

    # Fallback inspection of `steps` for compatibility across SDK versions.
    steps = getattr(interaction, "steps", None)
    if steps:
        collected: list[str] = []
        for step in steps:
            if getattr(step, "type", None) != "model_output":
                continue
            for item in getattr(step, "content", None) or []:
                if getattr(item, "type", None) == "text":
                    text = getattr(item, "text", None)
                    if isinstance(text, str) and text.strip():
                        collected.append(text.strip())
        if collected:
            return "\n".join(collected)

    raise GeminiResponseValidationError(
        "Gemini returned an empty response with no text content.",
        raw_output=None,
    )


class GeminiService:
    """Wrapper around `google.genai.Client` for structured Interactions API calls."""

    def __init__(
        self,
        settings: AISettings | None = None,
        *,
        client: Any | None = None,
    ) -> None:
        self.settings = settings or AISettings.from_env()
        self._client = client

    def _get_client(self) -> Any:
        if self._client is not None:
            return self._client

        self.settings.validate_for_gemini()
        from google import genai

        timeout_ms = int(self.settings.timeout_seconds * 1000)
        self._client = genai.Client(
            api_key=self.settings.gemini_api_key,
            http_options={
                "timeout": timeout_ms,
                # Disable SDK's built-in Retry-After sleep (which can block for hours on daily 429s);
                # GeminiService handles short transient retries explicitly.
                "retry_options": {"attempts": 1},
            },
        )
        return self._client

    def _build_request_kwargs(
        self,
        *,
        prompt: str,
        system_instruction: str,
        response_schema: type[BaseModel],
        temperature: float | None,
    ) -> dict[str, Any]:
        max_chars = self.settings.max_input_chars
        safe_prompt = prompt if len(prompt) <= max_chars else prompt[:max_chars] + "\n\n[Input truncated to stay within configured limit.]"
        effective_temp = self.settings.temperature if temperature is None else temperature

        return {
            "model": self.settings.gemini_model,
            "input": safe_prompt,
            "system_instruction": system_instruction,
            "store": self.settings.store_interactions,
            "generation_config": {"temperature": effective_temp},
            "response_format": {
                "type": "text",
                "mime_type": "application/json",
                "schema": response_schema.model_json_schema(),
            },
        }

    def _validate_response(self, interaction: Any, response_schema: type[T]) -> T:
        raw_text = _extract_output_text(interaction)
        try:
            return response_schema.model_validate_json(raw_text)
        except ValidationError as exc:
            raise GeminiResponseValidationError(
                f"Gemini response did not match expected schema '{response_schema.__name__}': {exc.error_count()} validation error(s).",
                raw_output=raw_text,
            ) from exc

    def generate_structured(
        self,
        *,
        prompt: str,
        system_instruction: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        """Call Gemini Interactions API synchronously with retry & schema validation."""
        client = self._get_client()
        kwargs = self._build_request_kwargs(
            prompt=prompt,
            system_instruction=system_instruction,
            response_schema=response_schema,
            temperature=temperature,
        )

        last_error: GeminiAPIError | None = None
        max_attempts = self.settings.max_retries + 1

        for attempt in range(1, max_attempts + 1):
            try:
                interaction = client.interactions.create(**kwargs)
                return self._validate_response(interaction, response_schema)
            except GeminiResponseValidationError:
                raise
            except Exception as exc:
                classified = _classify_api_exception(exc, model=self.settings.gemini_model)
                last_error = classified
                if not classified.retryable or attempt >= max_attempts:
                    raise classified from exc
                delay = self.settings.retry_base_delay_seconds * (2 ** (attempt - 1))
                logger.warning(
                    "Transient Gemini error (attempt %d/%d): %s. Retrying in %.2fs.",
                    attempt,
                    max_attempts,
                    classified,
                    delay,
                )
                if delay > 0:
                    time.sleep(delay)

        assert last_error is not None
        raise last_error

    async def generate_structured_async(
        self,
        *,
        prompt: str,
        system_instruction: str,
        response_schema: type[T],
        temperature: float | None = None,
    ) -> T:
        """Call Gemini Interactions API asynchronously with retry & schema validation."""
        client = self._get_client()
        kwargs = self._build_request_kwargs(
            prompt=prompt,
            system_instruction=system_instruction,
            response_schema=response_schema,
            temperature=temperature,
        )

        last_error: GeminiAPIError | None = None
        max_attempts = self.settings.max_retries + 1

        for attempt in range(1, max_attempts + 1):
            try:
                interaction = await client.aio.interactions.create(**kwargs)
                return self._validate_response(interaction, response_schema)
            except GeminiResponseValidationError:
                raise
            except Exception as exc:
                classified = _classify_api_exception(exc, model=self.settings.gemini_model)
                last_error = classified
                if not classified.retryable or attempt >= max_attempts:
                    raise classified from exc
                delay = self.settings.retry_base_delay_seconds * (2 ** (attempt - 1))
                logger.warning(
                    "Transient async Gemini error (attempt %d/%d): %s. Retrying in %.2fs.",
                    attempt,
                    max_attempts,
                    classified,
                    delay,
                )
                if delay > 0:
                    await asyncio.sleep(delay)

        assert last_error is not None
        raise last_error
