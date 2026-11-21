"""Typed domain and infrastructure exceptions."""


class AtmoShieldException(Exception):
    """Base exception for all AtmoShieldAI application errors.

    Attributes:
        message: Descriptive error explanation.
        status_code: HTTP response status code.
    """

    def __init__(self, message: str, status_code: int = 500) -> None:
        """Initialize the base exception.

        Args:
            message: Descriptive error explanation.
            status_code: HTTP response status code.
        """
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class TelemetryException(AtmoShieldException):
    """Raised when air quality telemetry ingestion fails or data is corrupted."""

    def __init__(self, message: str) -> None:
        """Initialize telemetry ingestion exception.

        Args:
            message: Description of the telemetry failure.
        """
        super().__init__(message, status_code=502)


class InhalationCalculationException(AtmoShieldException):
    """Raised when deterministic inhalation parameters are invalid."""

    def __init__(self, message: str) -> None:
        """Initialize inhalation calculation exception.

        Args:
            message: Description of the mathematical validation failure.
        """
        super().__init__(message, status_code=422)


class ModelArmorSecurityException(AtmoShieldException):
    """Raised when malicious prompt injection or jailbreak attempt is detected."""

    def __init__(self, message: str) -> None:
        """Initialize Model Armor security exception.

        Args:
            message: Description of the detected injection attack.
        """
        super().__init__(message, status_code=400)


class AgentExecutionException(AtmoShieldException):
    """Raised when multi-agent supervisor or leaf agent fails execution."""

    def __init__(self, message: str) -> None:
        """Initialize agent execution exception.

        Args:
            message: Description of the agent workflow failure.
        """
        super().__init__(message, status_code=500)


class QuotaExceededException(AtmoShieldException):
    """Raised when LLM quota is exhausted (HTTP 429) to trigger circuit breaker."""

    def __init__(self, message: str) -> None:
        """Initialize quota exhaustion exception.

        Args:
            message: Description of the quota limit encountered.
        """
        super().__init__(message, status_code=429)
