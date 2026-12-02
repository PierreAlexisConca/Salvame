"""Classification functions for business metrics.

Categorizes stock levels, rotation rates, customer segments, and alert severities.
"""

from app.config.business_constants import (
    BALANCE_DEFICIT,
    BALANCE_SURPLUS,
    CATEGORY_FERTILIZER,
    CRITICAL_STOCK_FRACTION,
    HIGH_CUSTOMER_THRESHOLD,
    HIGH_ROTATION_THRESHOLD,
    MEDIUM_CUSTOMER_THRESHOLD,
    MEDIUM_ROTATION_THRESHOLD,
    RISK_CRITICAL,
    RISK_HIGH,
    RISK_MEDIUM,
    ROTATION_HIGH,
    ROTATION_LOW,
    ROTATION_MEDIUM,
    SEGMENT_HIGH,
    SEGMENT_LOW,
    SEGMENT_MEDIUM,
    SEGMENT_VIP,
    SENASA_ATTENTION,
    SENASA_ATTENTION_ALERT_DAYS,
    SENASA_UPCOMING,
    SENASA_URGENT,
    SENASA_URGENT_ALERT_DAYS,
    UNIT_KILOGRAMS_PER_HECTARE,
    UNIT_LITERS_PER_HECTARE,
    VIP_CUSTOMER_THRESHOLD,
    ZERO_METRIC_VALUE,
)


def classify_stock_risk(current_stock: int, minimum_stock: int) -> str:
    """Classify replenishment risk from current and minimum stock levels.

    Args:
        current_stock: Available warehouse stock units.
        minimum_stock: Configured safety minimum stock threshold.

    Returns:
        Risk tier label (``CRITICO``, ``ALTO``, or ``MEDIO``).
    """
    if current_stock == ZERO_METRIC_VALUE:
        return RISK_CRITICAL
    if current_stock < minimum_stock * CRITICAL_STOCK_FRACTION:
        return RISK_HIGH
    return RISK_MEDIUM


def classify_rotation(rotation_value: float) -> str:
    """Classify inventory rotation as high, medium, or low.

    Args:
        rotation_value: Ratio of period exits to current stock.

    Returns:
        Rotation label (``ALTA``, ``MEDIA``, or ``BAJA``).
    """
    if rotation_value >= HIGH_ROTATION_THRESHOLD:
        return ROTATION_HIGH
    if rotation_value >= MEDIUM_ROTATION_THRESHOLD:
        return ROTATION_MEDIUM
    return ROTATION_LOW


def classify_customer_potential(total_amount: float) -> str:
    """Classify a customer into a commercial-potential spending segment.

    Args:
        total_amount: Cumulative purchase amount in local currency.

    Returns:
        Segment label (``VIP``, ``ALTO``, ``MEDIO``, or ``BAJO``).
    """
    if total_amount >= VIP_CUSTOMER_THRESHOLD:
        return SEGMENT_VIP
    if total_amount >= HIGH_CUSTOMER_THRESHOLD:
        return SEGMENT_HIGH
    if total_amount >= MEDIUM_CUSTOMER_THRESHOLD:
        return SEGMENT_MEDIUM
    return SEGMENT_LOW


def classify_balance(net_value: float) -> str:
    """Return the stock-balance status for a net movement value.

    Args:
        net_value: Difference between entry value and exit value.

    Returns:
        Balance label (``SUPERAVIT`` or ``DEFICIT``).
    """
    return BALANCE_SURPLUS if net_value >= ZERO_METRIC_VALUE else BALANCE_DEFICIT


def classify_expiration_alert(days_to_expire: int) -> str:
    """Return the SENASA alert level for a remaining-days value.

    Args:
        days_to_expire: Whole days remaining until registration expiry.

    Returns:
        Alert severity label (``URGENTE``, ``ATENCION``, or ``PROXIMAMENTE``).
    """
    if days_to_expire <= SENASA_URGENT_ALERT_DAYS:
        return SENASA_URGENT
    if days_to_expire <= SENASA_ATTENTION_ALERT_DAYS:
        return SENASA_ATTENTION
    return SENASA_UPCOMING


def get_unit_for_category(category: str) -> str:
    """Return the dose unit associated with an agrochemical category.

    Args:
        category: Agrochemical category identifier.

    Returns:
        Measurement unit string (``kg/ha`` for fertilizers, otherwise ``L/ha``).
    """
    if category == CATEGORY_FERTILIZER:
        return UNIT_KILOGRAMS_PER_HECTARE
    return UNIT_LITERS_PER_HECTARE


__all__ = [
    "classify_stock_risk",
    "classify_rotation",
    "classify_customer_potential",
    "classify_balance",
    "classify_expiration_alert",
    "get_unit_for_category",
]
