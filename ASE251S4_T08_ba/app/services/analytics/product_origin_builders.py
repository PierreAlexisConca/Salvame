"""Product-origin aggregation builders for inventory analytics."""

from collections import defaultdict
from typing import Any, Dict, List

from app.config.business_constants import CURRENCY_DECIMALS
from app.services.analytics import metrics


def build_origin_product_rows(raw_products: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Aggregate raw product documents by origin and attach participation shares.

    Args:
        raw_products: Raw active product documents.

    Returns:
        Origin summary dictionaries sorted by descending stock valuation.
    """
    grouped: Dict[Any, Dict[str, Any]] = defaultdict(
        lambda: {"totalProductos": 0, "stockTotal": 0, "valorTotalStock": 0.0, "prices": []}
    )
    for product in raw_products:
        stock = metrics.as_int(product.get("stockActual"))
        price = metrics.as_float(product.get("precioUnitario"))
        bucket = grouped[product.get("origen")]
        bucket["totalProductos"] += 1
        bucket["stockTotal"] += stock
        bucket["valorTotalStock"] += stock * price
        bucket["prices"].append(price)
    rows = _format_origin_rows(grouped)
    return metrics.add_participation(rows, value_key="totalProductos")


def _format_origin_rows(grouped: Dict[Any, Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Format and sort grouped product-origin rows."""
    rows = [
        {
            "origen": origin,
            "totalProductos": bucket["totalProductos"],
            "stockTotal": bucket["stockTotal"],
            "valorTotalStock": round(bucket["valorTotalStock"], CURRENCY_DECIMALS),
            "precioPromedio": metrics.calculate_average(bucket["prices"]),
        }
        for origin, bucket in grouped.items()
    ]
    return sorted(rows, key=lambda row: row["valorTotalStock"], reverse=True)
