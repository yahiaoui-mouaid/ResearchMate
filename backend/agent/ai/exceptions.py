"""Custom exceptions for the ResearchMate AI module."""

from __future__ import annotations


class ResearchMateAIError(Exception):
    """Base exception for all errors raised by the AI module."""


class ConfigurationError(ResearchMateAIError):
    """Raised when required configuration (e.g. API key or model) is missing or invalid."""


class InvalidInputError(ResearchMateAIError):
    """Raised when caller-provided inputs (e.g. topic, papers) fail validation."""


class GeminiAPIError(ResearchMateAIError):
    """Raised when a Gemini API request fails after retries or returns a non-retryable error."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        retryable: bool = False,
        cause: Exception | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.retryable = retryable
        self.cause = cause


class GeminiRateLimitError(GeminiAPIError):
    """Raised when the Gemini API rate limit / quota is exceeded."""

    def __init__(
        self,
        message: str = "Gemini API rate limit exceeded.",
        *,
        status_code: int | None = 429,
        retryable: bool = True,
        cause: Exception | None = None,
    ) -> None:
        super().__init__(
            message,
            status_code=status_code,
            retryable=retryable,
            cause=cause,
        )


class GeminiResponseValidationError(ResearchMateAIError):
    """Raised when Gemini returns empty text, invalid JSON, or JSON that violates the schema."""

    def __init__(self, message: str, *, raw_output: str | None = None) -> None:
        super().__init__(message)
        self.raw_output = raw_output


class SearchProviderError(ResearchMateAIError):
    """Raised when the injected backend paper search provider fails."""

    def __init__(self, message: str, *, cause: Exception | None = None) -> None:
        super().__init__(message)
        self.cause = cause
