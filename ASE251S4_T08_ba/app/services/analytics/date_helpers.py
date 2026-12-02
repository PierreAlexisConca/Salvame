"""
Funciones auxiliares para manejo de fechas en análisis de negocio.

Este módulo concentra operaciones de conversión y cálculo de fechas,
incluyendo cálculo de días transcurridos y formato de fechas.
"""

from datetime import date, datetime, timedelta, timezone
from typing import Any

from app.config.business_constants import ZERO_METRIC_VALUE, SENASA_EXPIRATION_ALERT_DAYS


def expiration_cutoff(days: int | None = None) -> str:
    """
    Calcula la fecha de corte para vencimientos próximos.

    Args:
        days: Cantidad de días hacia adelante. Si es None, usa SENASA_EXPIRATION_ALERT_DAYS

    Returns:
        Fecha de corte en formato ISO 8601 (YYYY-MM-DD)
    """
    warning_days = days if days is not None else SENASA_EXPIRATION_ALERT_DAYS
    return (datetime.now() + timedelta(days=warning_days)).strftime("%Y-%m-%d")


def _as_datetime(timestamp_value: Any) -> datetime:
    """Normalice un datetime, timestamp numérico o cadena ISO a datetime."""
    if isinstance(timestamp_value, datetime):
        return timestamp_value
    if isinstance(timestamp_value, (int, float)):
        return datetime.fromtimestamp(timestamp_value, tz=timezone.utc)
    return datetime.fromisoformat(str(timestamp_value))


def days_since(timestamp_value: Any) -> int:
    """
    Calcula cuántos días han transcurrido desde una fecha/timestamp.

    Args:
        timestamp_value: Fecha como datetime, timestamp numérico o cadena ISO

    Returns:
        Cantidad de días transcurridos, o 0 si el valor es None o inválido
    """
    if timestamp_value is None:
        return ZERO_METRIC_VALUE
    try:
        past_date = _as_datetime(timestamp_value)
        difference = datetime.now(timezone.utc) - past_date.replace(tzinfo=timezone.utc)
        return max(ZERO_METRIC_VALUE, difference.days)
    except (ValueError, TypeError, OSError):
        return ZERO_METRIC_VALUE


def days_until(expiration_value: Any) -> int:
    """
    Calcula cuántos días faltan hasta una fecha de vencimiento.

    Args:
        expiration_value: Fecha de vencimiento como datetime, timestamp o cadena ISO

    Returns:
        Cantidad de días hasta el vencimiento (negativo si ya venció),
        o 0 si el valor es None o inválido
    """
    if expiration_value is None:
        return ZERO_METRIC_VALUE

    try:
        if isinstance(expiration_value, datetime):
            target_date = expiration_value.date()
        elif isinstance(expiration_value, date):
            target_date = expiration_value
        else:
            target_date = date.fromisoformat(str(expiration_value)[:10])
        
        return (target_date - date.today()).days
    except (ValueError, TypeError, OSError):
        return ZERO_METRIC_VALUE


def format_date(date_value: Any) -> str:
    """
    Formatea una fecha al formato estándar YYYY-MM-DD.

    Args:
        date_value: Fecha como datetime, timestamp o cadena ISO

    Returns:
        Fecha formateada como YYYY-MM-DD, o cadena vacía si es inválida
    """
    if date_value is None:
        return ""
    
    try:
        if isinstance(date_value, datetime):
            target_date = date_value
        elif isinstance(date_value, (int, float)):
            target_date = datetime.fromtimestamp(date_value, tz=timezone.utc)
        else:
            target_date = datetime.fromisoformat(str(date_value))
        
        return target_date.strftime("%Y-%m-%d")
    except (ValueError, TypeError, OSError):
        return ""
