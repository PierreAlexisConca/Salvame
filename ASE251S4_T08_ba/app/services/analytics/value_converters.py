"""Value conversion and parsing utilities for analytics metrics.

Handles type conversions from database values to Python types with safe defaults.
"""

from typing import Any

from app.config.business_constants import CURRENCY_DECIMALS, ZERO_METRIC_VALUE, ZERO_RATE_VALUE


def as_float(raw_value: Any, default: float = ZERO_RATE_VALUE) -> float:
    """Parse a scalar into float, substituting ``default`` when absent or invalid.

    Args:
        raw_value: Value read from a database document or row.
        default: Fallback float returned when ``raw_value`` cannot be parsed.

    Returns:
        Parsed floating-point value or ``default``.
    """
    try:
        return float(raw_value if raw_value is not None else default)
    except (TypeError, ValueError):
        return default


def as_int(raw_value: Any, default: int = ZERO_METRIC_VALUE) -> int:
    """Parse a scalar into int, substituting ``default`` when absent or invalid.

    Args:
        raw_value: Value read from a database document or row.
        default: Fallback integer returned when ``raw_value`` cannot be parsed.

    Returns:
        Parsed integer value or ``default``.
    """
    try:
        return int(raw_value if raw_value is not None else default)
    except (TypeError, ValueError):
        return default


def optional_float(raw_value: Any) -> float | None:
    """Return a rounded float when ``raw_value`` is truthy, otherwise ``None``.

    Args:
        raw_value: Optional numeric value.

    Returns:
        Rounded float or ``None``.
    """
    return round(float(raw_value), CURRENCY_DECIMALS) if raw_value else None


def as_text(raw_value: Any) -> str:
    """Render a database scalar as a non-null string.

    Args:
        raw_value: Raw value to render.

    Returns:
        String representation or empty string when falsy.
    """
    return str(raw_value) if raw_value else ""


__all__ = ["as_float", "as_int", "optional_float", "as_text"]
