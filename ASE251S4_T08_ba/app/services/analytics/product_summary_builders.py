"""Category-level product summary builders for inventory analytics."""

from collections import defaultdict
from typing import Any, Dict, List

from app.config.business_constants import CURRENCY_DECIMALS, ZERO_METRIC_VALUE
from app.services.analytics import metrics


def build_product_summary_rows(raw_products: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Aggregate raw product documents into category-level inventory indicators.

    Args:
        raw_products: Raw product documents returned by ``ProductsRepository``.

    Returns:
        Category summary rows sorted by descending inventory valuation.
    """
    grouped: Dict[Any, Dict[str, Any]] = defaultdict(
        lambda: {"totalProductos": 0, "stockTotal": 0, "valorTotal": 0.0, "prices": [], "low": 0}
    )
    for product in raw_products:
        stock = metrics.as_int(product.get("stockActual"))
        min_stock = metrics.as_int(product.get("stockMinimo"))
        price = metrics.as_float(product.get("precioUnitario"))
        bucket = grouped[product.get("category")]
        bucket["totalProductos"] += 1
        bucket["stockTotal"] += stock
        bucket["valorTotal"] += stock * price
        bucket["prices"].append(price)
        bucket["low"] += 1 if stock <= min_stock else ZERO_METRIC_VALUE
    return _format_category_summaries(grouped)


def _format_category_summaries(
    grouped: Dict[Any, Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Format and sort category summary dictionaries."""
    rows = [
        {
            "category": category,
            "totalProductos": bucket["totalProductos"],
            "stockTotal": bucket["stockTotal"],
            "valorTotalInventario": round(bucket["valorTotal"], CURRENCY_DECIMALS),
            "precioPromedio": metrics.calculate_average(bucket["prices"]),
            "productosStockBajo": bucket["low"],
        }
        for category, bucket in grouped.items()
    ]
    return sorted(rows, key=lambda row: row["valorTotalInventario"], reverse=True)
