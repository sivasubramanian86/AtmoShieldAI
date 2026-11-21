"""Unit tests for configuration, logging, and core exceptions."""

import logging

import pytest

from backend.app.config import Settings, get_settings
from backend.app.core.exceptions import (
    AgentExecutionException,
    AtmoShieldException,
    InhalationCalculationException,
    ModelArmorSecurityException,
    QuotaExceededException,
    TelemetryException,
)
from backend.app.core.logging import StructuredLogFormatter, get_logger


@pytest.mark.unit
def test_settings_initialization() -> None:
    """Verify application settings singleton initializes with defaults."""
    settings = get_settings()
    assert isinstance(settings, Settings)
    assert settings.app_name == "AtmoShieldAI"
    assert settings.port == 8080
    assert "http://localhost:3000" in settings.cors_origins


@pytest.mark.unit
def test_structured_log_formatter() -> None:
    """Verify structured log record formatting with metadata and exception."""
    formatter = StructuredLogFormatter()
    record = logging.LogRecord(
        name="test_logger",
        level=logging.INFO,
        pathname=__file__,
        lineno=25,
        msg="Test message",
        args=(),
        exc_info=None,
    )
    record.component = "UnitTest"
    formatted = formatter.format(record)
    assert "test_logger" in formatted
    assert "Test message" in formatted
    assert "UnitTest" in formatted

    # Test with exception info
    try:
        raise ValueError("Sample error")
    except ValueError:
        import sys

        record.exc_info = sys.exc_info()
    formatted_exc = formatter.format(record)
    assert "Sample error" in formatted_exc


@pytest.mark.unit
def test_get_logger() -> None:
    """Verify get_logger returns initialized logger."""
    logger = get_logger("atmoshield_test")
    assert logger.name == "atmoshield_test"
    assert len(logger.handlers) >= 1


@pytest.mark.unit
def test_exception_status_codes() -> None:
    """Verify status codes across typed exception hierarchy."""
    assert AtmoShieldException("err", 500).status_code == 500
    assert TelemetryException("err").status_code == 502
    assert InhalationCalculationException("err").status_code == 422
    assert ModelArmorSecurityException("err").status_code == 400
    assert AgentExecutionException("err").status_code == 500
    assert QuotaExceededException("err").status_code == 429
