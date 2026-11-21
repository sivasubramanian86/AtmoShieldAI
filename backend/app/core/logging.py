"""Structured logging configuration."""

import logging
import sys
from typing import Any


class StructuredLogFormatter(logging.Formatter):
    """Outputs standardized logs with timestamp, level, and component metadata."""

    def format(self, record: logging.LogRecord) -> str:
        """Format the specified log record as structured JSON-compatible text.

        Args:
            record: The logging record to format.

        Returns:
            String representation of the log entry.
        """
        log_entry: dict[str, Any] = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        if hasattr(record, "component"):
            log_entry["component"] = record.component
        if record.exc_info:
            log_entry["exception"] = self.formatException(record.exc_info)
        return str(log_entry)


def get_logger(name: str) -> logging.Logger:
    """Return a configured structured logger instance.

    Args:
        name: Name of the logger, typically __name__.

    Returns:
        Configured Logger instance with StructuredLogFormatter.
    """
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler(sys.stdout)
        handler.setFormatter(StructuredLogFormatter())
        logger.addHandler(handler)
        logger.setLevel(logging.INFO)
    return logger
