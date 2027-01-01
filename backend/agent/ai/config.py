"""Configuration management for the ResearchMate AI module.

Loads settings from environment variables (and an optional `.env` file when
`python-dotenv` is installed). API keys are never logged or exposed in reprs.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field

from ai.exceptions import ConfigurationError

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover - optional fallback if dotenv isn't installed
    load_dotenv = None


DEFAULT_GEMINI_MODEL = "gemini-helium"


def _parse_int(value: str | None, default: int, name: str, *, min_value: int = 1) -> int:
    if value is None or value.strip() == "":
        return default
    try:
        parsed = int(value.strip())
    except ValueError as exc:
        raise ConfigurationError(f"Environment variable {name} must be an integer.") from exc
    if parsed < min_value:
        raise ConfigurationError(f"Environment variable {name} must be >= {min_value}.")
    return parsed


def _parse_float(
    value: str | None,
    default: float,
    name: str,
    *,
    min_value: float = 0.0,
    max_value: float | None = None,
) -> float:
    if value is None or value.strip() == "":
        return default
    try:
        parsed = float(value.strip())
    except ValueError as exc:
        raise ConfigurationError(f"Environment variable {name} must be a number.") from exc
    if parsed < min_value:
        raise ConfigurationError(f"Environment variable {name} must be >= {min_value}.")
    if max_value is not None and parsed > max_value:
        raise ConfigurationError(f"Environment variable {name} must be <= {max_value}.")
    return parsed


def _parse_bool(value: str | None, default: bool) -> bool:
    if value is None or value.strip() == "":
        return default
    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    return default


@dataclass(frozen=True)
class AISettings:
    """Validated runtime settings for Gemini requests and agent limits."""

    gemini_api_key: str | None = field(default=None, repr=False)
    gemini_model: str = DEFAULT_GEMINI_MODEL
    max_papers_to_analyze: int = 10
    min_papers_to_select: int = 5
    max_concurrent_requests: int = 3
    temperature: float = 0.2
    timeout_seconds: float = 60.0
    max_retries: int = 3
    retry_base_delay_seconds: float = 1.0
    max_input_chars: int = 12000
    store_interactions: bool = False

    def validate_for_gemini(self) -> None:
        """Ensure required credentials and model settings exist before live calls."""
        if not self.gemini_api_key or not self.gemini_api_key.strip():
            raise ConfigurationError(
                "GEMINI_API_KEY is not set. Add it to your environment or .env file."
            )
        if not self.gemini_model or not self.gemini_model.strip():
            raise ConfigurationError(
                "GEMINI_MODEL is not set. Configure a valid Gemini model name."
            )

    @classmethod
    def from_env(cls, *, load_env_file: bool = True) -> "AISettings":
        """Build settings from environment variables."""
        if load_env_file and load_dotenv is not None:
            load_dotenv(override=False)

        api_key = os.getenv("GEMINI_API_KEY") or None
        model = (os.getenv("GEMINI_MODEL") or DEFAULT_GEMINI_MODEL).strip()
        if not model:
            raise ConfigurationError("GEMINI_MODEL cannot be empty.")

        max_papers = _parse_int(
            os.getenv("MAX_PAPERS_TO_ANALYZE"), 10, "MAX_PAPERS_TO_ANALYZE", min_value=1
        )
        min_papers = _parse_int(
            os.getenv("MIN_PAPERS_TO_SELECT"), 5, "MIN_PAPERS_TO_SELECT", min_value=1
        )
        if min_papers > max_papers:
            min_papers = max_papers

        return cls(
            gemini_api_key=api_key,
            gemini_model=model,
            max_papers_to_analyze=max_papers,
            min_papers_to_select=min_papers,
            max_concurrent_requests=_parse_int(
                os.getenv("MAX_CONCURRENT_REQUESTS"),
                3,
                "MAX_CONCURRENT_REQUESTS",
                min_value=1,
            ),
            temperature=_parse_float(
                os.getenv("GEMINI_TEMPERATURE"),
                0.2,
                "GEMINI_TEMPERATURE",
                min_value=0.0,
                max_value=2.0,
            ),
            timeout_seconds=_parse_float(
                os.getenv("GEMINI_TIMEOUT_SECONDS"),
                60.0,
                "GEMINI_TIMEOUT_SECONDS",
                min_value=1.0,
            ),
            max_retries=_parse_int(
                os.getenv("GEMINI_MAX_RETRIES"), 3, "GEMINI_MAX_RETRIES", min_value=0
            ),
            retry_base_delay_seconds=_parse_float(
                os.getenv("GEMINI_RETRY_BASE_DELAY_SECONDS"),
                1.0,
                "GEMINI_RETRY_BASE_DELAY_SECONDS",
                min_value=0.0,
            ),
            max_input_chars=_parse_int(
                os.getenv("GEMINI_MAX_INPUT_CHARS"),
                12000,
                "GEMINI_MAX_INPUT_CHARS",
                min_value=500,
            ),
            store_interactions=_parse_bool(os.getenv("GEMINI_STORE_INTERACTIONS"), False),
        )
