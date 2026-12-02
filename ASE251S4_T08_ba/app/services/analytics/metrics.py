"""Pure business-metric helpers for the analytics service layer.

These functions contain all classification, scoring, statistics, and rounding
rules without any database or framework dependency.
"""

from typing import Any

from app.config.business_constants import (
    CURRENCY_DECIMALS,
    PERCENTAGE_DECIMALS,
    PERCENTAGE_SCALE,
    POTENTIAL_ORDER_WEIGHT,
    SEGMENT_HIGH,
    SEGMENT_LOW,
    SEGMENT_MEDIUM,
    SEGMENT_VIP,
    ZERO_METRIC_VALUE,
    ZERO_RATE_VALUE,
)

from app.services.analytics.value_converters import (
    as_float,
    as_int,
    as_text,
    optional_float,
)

from app.services.analytics.calculations import (
    add_participation as _add_participation_base,
    calculate_activity_rate,
    calculate_average as _calculate_average_base,
    calculate_fulfillment_rate,
    calculate_percentage,
    calculate_potential_index as _calculate_potential_index_base,
    calculate_rotation,
    calculate_sample_stdev as _calculate_sample_stdev_base,
)

from app.services.analytics.date_helpers import (
    days_since,
    days_until,
    expiration_cutoff,
    format_date,
)

from app.services.analytics.segmentation import (
    limit_top_customers,
    segment_totals as _segment_totals_base,
)

from app.services.analytics.classifiers import (
    classify_balance,
    classify_customer_potential,
    classify_expiration_alert,
    classify_rotation,
    classify_stock_risk,
    get_unit_for_category,
)


def calculate_average(
    values: list[float], decimals: int = CURRENCY_DECIMALS
) -> float:
    """Return the rounded arithmetic mean of ``values``.

    Args:
        values: Numeric sequence to average.
        decimals: Decimal precision for rounding.

    Returns:
        Arithmetic mean or ``ZERO_RATE_VALUE`` when ``values`` is empty.
    """
    if not values:
        return ZERO_RATE_VALUE
    return round(sum(values) / len(values), decimals)


def calculate_sample_stdev(
    values: list[float], decimals: int = CURRENCY_DECIMALS
) -> float | None:
    """Return sample standard deviation when at least two values are present.

    Args:
        values: Numeric sample values.
        decimals: Decimal precision for rounding.

    Returns:
        Sample standard deviation or ``None`` when fewer than two samples exist.
    """
    if len(values) < 2:
        return None
    
    count = len(values)
    mean = sum(values) / count
    variance = sum((x - mean) ** 2 for x in values) / (count - 1)
    return round(variance ** 0.5, decimals)


def add_participation(
    grouped_rows: list[dict[str, Any]], value_key: str = "totalProductos"
) -> list[dict[str, Any]]:
    """Attach percentage participation to grouped rows using ``value_key``.

    Args:
        grouped_rows: Sequence of grouped dictionaries.
        value_key: Dictionary key whose numeric values sum to the denominator.

    Returns:
        Updated list of grouped dictionaries with ``participacion`` populated.
    """
    total = sum(as_float(row.get(value_key)) for row in grouped_rows)
    for row in grouped_rows:
        row["participacion"] = calculate_percentage(as_float(row.get(value_key)), total)
    return grouped_rows


def calculate_potential_index(total_amount: float, order_count: int) -> float:
    """Return the composite commercial-potential index for a customer.

    Args:
        total_amount: Total purchase amount.
        order_count: Number of completed orders.

    Returns:
        Composite potential score.
    """
    return total_amount + (order_count * POTENTIAL_ORDER_WEIGHT)


def _segment_summary(segment: str, amounts: list[float], total_customers: int) -> dict[str, Any]:
    """Build one spending-segment summary dictionary."""
    return {
        "rangoGasto": segment,
        "totalCustomers": len(amounts),
        "montoPromedioSegmento": calculate_average(amounts),
        "montoTotalSegmento": round(sum(amounts), CURRENCY_DECIMALS),
        "porcentaje": calculate_percentage(len(amounts), total_customers),
    }


def segment_totals(
    totals_by_segment: dict[str, list[float]], total_customers: int
) -> list[dict[str, Any]]:
    """Build the spending-segment summary from grouped purchase amounts.

    Args:
        totals_by_segment: Mapping from segment label to purchase amount list.
        total_customers: Total number of evaluated customers.

    Returns:
        Sorted list of spending-segment summary dictionaries.
    """
    segment_order = {SEGMENT_VIP: 0, SEGMENT_HIGH: 1, SEGMENT_MEDIUM: 2, SEGMENT_LOW: 3}
    summaries = [
        _segment_summary(segment, amounts, total_customers)
        for segment, amounts in totals_by_segment.items()
        if amounts
    ]
    summaries.sort(key=lambda entry: segment_order.get(entry["rangoGasto"], len(segment_order)))
    return summaries


__all__ = [
    "as_float",
    "as_int",
    "as_text",
    "optional_float",
    "calculate_percentage",
    "calculate_average",
    "calculate_sample_stdev",
    "add_participation",
    "expiration_cutoff",
    "calculate_rotation",
    "calculate_activity_rate",
    "calculate_fulfillment_rate",
    "calculate_potential_index",
    "days_since",
    "days_until",
    "segment_totals",
    "limit_top_customers",
    "format_date",
    "classify_balance",
    "classify_customer_potential",
    "classify_expiration_alert",
    "classify_rotation",
    "classify_stock_risk",
    "get_unit_for_category",
]
