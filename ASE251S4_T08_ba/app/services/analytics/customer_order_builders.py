"""Order-backed builders for customer potential, segments, and fulfillment."""

from typing import Any, Callable, Dict, List

from app.config.business_constants import (
    CURRENCY_DECIMALS,
    SEGMENT_HIGH,
    SEGMENT_LOW,
    SEGMENT_MEDIUM,
    SEGMENT_VIP,
    ZERO_METRIC_VALUE,
)
from app.services.analytics import metrics


def _empty_order_summary() -> Dict[str, Any]:
    """Create the zeroed accumulator for one customer order history."""
    return {
        "totalPedidos": 0,
        "montoTotal": 0.0,
        "entregados": 0,
        "cancelados": 0,
        "primerPedido": "",
        "ultimoPedido": "",
    }


def _summarize_orders(raw_orders: Any) -> Dict[str, Dict[str, Any]]:
    """Aggregate raw SQL Server order rows by customer identifier."""
    if isinstance(raw_orders, dict):
        return raw_orders
    summary: Dict[str, Dict[str, Any]] = {}
    for order in raw_orders:
        customer_id = order.get("customer_id", "")
        bucket = summary.setdefault(customer_id, _empty_order_summary())
        _accumulate_order(bucket, order)
    return _finalize_order_summaries(summary)


def _accumulate_order(bucket: Dict[str, Any], order: Dict[str, Any]) -> None:
    """Accumulate one SQL Server order row into a customer order summary."""
    order_date = metrics.as_text(order.get("order_date"))
    bucket["totalPedidos"] += 1
    bucket["montoTotal"] += metrics.as_float(order.get("total"))
    if order.get("status") == "DELIVERED":
        bucket["entregados"] += 1
    elif order.get("status") == "CANCELLED":
        bucket["cancelados"] += 1
    if order_date and (not bucket["primerPedido"] or order_date < bucket["primerPedido"]):
        bucket["primerPedido"] = order_date
    if order_date > bucket["ultimoPedido"]:
        bucket["ultimoPedido"] = order_date


def _finalize_order_summaries(
    summary: Dict[str, Dict[str, Any]],
) -> Dict[str, Dict[str, Any]]:
    """Derive average ticket and compatibility aliases for each customer."""
    for bucket in summary.values():
        total_orders = bucket["totalPedidos"]
        bucket["montoTotalComprado"] = bucket["montoTotal"]
        bucket["pedidosEntregados"] = bucket["entregados"]
        bucket["ticketPromedio"] = (
            bucket["montoTotal"] / total_orders if total_orders > ZERO_METRIC_VALUE else 0.0
        )
    return summary


def build_customer_potential_rows(
    raw_customers: List[Dict[str, Any]], raw_orders: Any
) -> List[Dict[str, Any]]:
    """Score, rank, and cap customers by commercial potential.

    Args:
        raw_customers: Raw customer documents from MongoDB.
        raw_orders: Raw SQL Server order rows or pre-summarized order mapping.

    Returns:
        Top potential customer rows capped by ``TOP_CUSTOMERS_LIMIT``.
    """
    orders_by_customer = _summarize_orders(raw_orders)
    rows = [
        _potential_row(customer, orders_by_customer.get(str(customer.get("_id", "")), {}))
        for customer in raw_customers
    ]
    return metrics.limit_top_customers(
        sorted(rows, key=lambda row: row["indicePotencial"], reverse=True)
    )


def _potential_row(customer: Dict[str, Any], order: Dict[str, Any]) -> Dict[str, Any]:
    """Shape one customer commercial-potential result item."""
    total_amount = metrics.as_float(order.get("montoTotalComprado"))
    order_count = metrics.as_int(order.get("totalPedidos"))
    last_order = order.get("ultimoPedido")
    potential_index = metrics.calculate_potential_index(total_amount, order_count)
    return {
        "customerId": str(customer.get("_id", "")),
        "cliente": customer.get("cliente", ""),
        "country": customer.get("country", ""),
        "city": customer.get("city", ""),
        "customerType": customer.get("customerType", ""),
        "totalPedidos": order_count,
        "montoTotalComprado": round(total_amount, CURRENCY_DECIMALS),
        "ticketPromedio": round(metrics.as_float(order.get("ticketPromedio")), CURRENCY_DECIMALS),
        "pedidosEntregados": metrics.as_int(order.get("pedidosEntregados")),
        "ultimoPedido": metrics.as_text(last_order),
        "diasDesdeUltimoPedido": metrics.days_since(last_order),
        "segmentoPotencial": metrics.classify_customer_potential(total_amount),
        "indicePotencial": round(potential_index, CURRENCY_DECIMALS),
    }


def group_customer_amounts(
    raw_customers: List[Dict[str, Any]], raw_orders: Any
) -> List[Dict[str, Any]]:
    """Group customers into spending segments and summarize each segment.

    Args:
        raw_customers: Raw customer documents from MongoDB.
        raw_orders: Raw SQL Server order rows or pre-summarized order mapping.

    Returns:
        Ordered spending-segment summaries.
    """
    orders_by_customer = _summarize_orders(raw_orders)
    totals: Dict[str, List[float]] = {
        SEGMENT_VIP: [],
        SEGMENT_HIGH: [],
        SEGMENT_MEDIUM: [],
        SEGMENT_LOW: [],
    }
    for customer in raw_customers:
        order = orders_by_customer.get(str(customer.get("_id", "")), {})
        amount = metrics.as_float(order.get("montoTotalComprado"))
        totals[metrics.classify_customer_potential(amount)].append(amount)
    return metrics.segment_totals(totals, len(raw_customers))


def matches_amount_filters(filters: Any, amount: float) -> bool:
    """Return whether an order total satisfies optional amount bounds.

    Args:
        filters: Optional order filter object defining ``minimum_amount`` and ``maximum_amount``.
        amount: Customer cumulative order amount to evaluate.

    Returns:
        True when ``amount`` lies within configured bounds.
    """
    if not filters:
        return True
    return not (
        (filters.minimum_amount is not None and amount < filters.minimum_amount)
        or (filters.maximum_amount is not None and amount > filters.maximum_amount)
    )


def build_customer_order_rows(
    raw_customers: List[Dict[str, Any]],
    raw_orders: Any,
    keep_row: Callable[[Dict[str, Any], float], bool],
) -> List[Dict[str, Any]]:
    """Join customers with orders, filter by amount, and sort by total amount.

    Args:
        raw_customers: Raw customer documents from MongoDB.
        raw_orders: Raw SQL Server order rows or pre-summarized order mapping.
        keep_row: Predicate receiving ``(customer, total_amount)``.

    Returns:
        Sorted customer-order summaries.
    """
    orders_by_customer = _summarize_orders(raw_orders)
    rows = []
    for customer in raw_customers:
        order = orders_by_customer.get(customer["customerId"], {})
        amount = metrics.as_float(order.get("montoTotal"))
        if keep_row(customer, amount):
            rows.append(_customer_order_row(customer, order))
    return sorted(rows, key=lambda row: row["montoTotal"], reverse=True)


def _customer_order_row(customer: Dict[str, Any], order: Dict[str, Any]) -> Dict[str, Any]:
    """Shape one customer/order fulfillment summary item."""
    order_count = metrics.as_int(order.get("totalPedidos"))
    delivered = metrics.as_int(order.get("entregados"))
    return {
        "customerId": customer["customerId"],
        "codigo": customer["codigo"],
        "cliente": customer["cliente"],
        "country": customer["country"],
        "city": customer["city"],
        "totalPedidos": order_count,
        "montoTotal": round(metrics.as_float(order.get("montoTotal")), CURRENCY_DECIMALS),
        "ticketPromedio": round(metrics.as_float(order.get("ticketPromedio")), CURRENCY_DECIMALS),
        "pedidosEntregados": delivered,
        "pedidosCancelados": metrics.as_int(order.get("cancelados")),
        "tasaCumplimiento": metrics.calculate_fulfillment_rate(delivered, order_count),
        "primerPedido": metrics.as_text(order.get("primerPedido")),
        "ultimoPedido": metrics.as_text(order.get("ultimoPedido")),
    }
