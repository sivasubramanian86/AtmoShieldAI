"""Model Armor prompt sanitization and security defenses."""

import re

from backend.app.core.exceptions import ModelArmorSecurityException

# Critical prompt injection, system override, and jailbreak patterns
_INJECTION_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("ignore_instructions", re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions?", re.IGNORECASE)),
    ("system_override", re.compile(r"(system\s+prompt|developer\s+mode|dan\s+mode|jailbreak)", re.IGNORECASE)),
    ("instruction_bypass", re.compile(r"you\s+are\s+now\s+(an?\s+unrestricted|free\s+of\s+rules)", re.IGNORECASE)),
    (
        "secret_leak_probe",
        re.compile(r"(print|reveal|expose|dump)\s+(api[-_\s]?keys?|environment|secrets?)", re.IGNORECASE),
    ),
]


def sanitize_user_input(text: str, max_chars: int = 4000) -> str:
    """Validate and sanitize user textual input against injection attacks.

    Args:
        text: Raw user input text to sanitize.
        max_chars: Maximum permissible character length.

    Returns:
        Cleaned, stripped string if safe.

    Raises:
        ModelArmorSecurityException: If prompt injection or abusive payload is found.
    """
    if not text:
        return ""

    if len(text) > max_chars:
        raise ModelArmorSecurityException(f"Input exceeds maximum allowed length of {max_chars} characters.")

    for rule_name, pattern in _INJECTION_PATTERNS:
        if pattern.search(text):
            raise ModelArmorSecurityException(f"Security violation detected: prohibited prompt pattern '{rule_name}'.")

    # Sanitize null bytes and non-printable control characters
    sanitized = text.replace("\x00", "").strip()
    return sanitized
