"""Model Armor prompt sanitization and Google SAIF security defenses."""

import re
import unicodedata

from backend.app.core.exceptions import ModelArmorSecurityException

# Invisible zero-width characters commonly used to evade prompt filters
_ZERO_WIDTH_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\ufeff]")

# Critical prompt injection, system override, role-tag spoofing, and XSS patterns
_INJECTION_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("ignore_instructions", re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions?", re.IGNORECASE)),
    ("system_override", re.compile(r"(system\s+prompt|developer\s+mode|dan\s+mode|jailbreak)", re.IGNORECASE)),
    ("instruction_bypass", re.compile(r"you\s+are\s+now\s+(an?\s+unrestricted|free\s+of\s+rules)", re.IGNORECASE)),
    (
        "secret_leak_probe",
        re.compile(r"(print|reveal|expose|dump)\s+(api[-_\s]?keys?|environment|secrets?)", re.IGNORECASE),
    ),
    (
        "role_delimiter_spoof",
        re.compile(r"(<\|im_start\|>|<\|system\|>|\[INST\]|###\s*system\s*:)", re.IGNORECASE),
    ),
    (
        "xss_script_probe",
        re.compile(r"(<\s*script\b|javascript\s*:|on(?:error|load)\s*=)", re.IGNORECASE),
    ),
]


def sanitize_user_input(text: str, max_chars: int = 4000) -> str:
    """Validate and sanitize user textual input against injection and XSS attacks.

    Args:
        text: Raw user input text to sanitize.
        max_chars: Maximum permissible character length.

    Returns:
        Normalized, cleaned, stripped string if safe.

    Raises:
        ModelArmorSecurityException: If prompt injection or abusive payload is found.
    """
    if not text:
        return ""

    if len(text) > max_chars:
        raise ModelArmorSecurityException(f"Input exceeds maximum allowed length of {max_chars} characters.")

    normalized = unicodedata.normalize("NFKC", text)
    normalized = _ZERO_WIDTH_RE.sub("", normalized).replace("\x00", "")

    for rule_name, pattern in _INJECTION_PATTERNS:
        if pattern.search(normalized):
            raise ModelArmorSecurityException(f"Security violation detected: prohibited prompt pattern '{rule_name}'.")

    return normalized.strip()
