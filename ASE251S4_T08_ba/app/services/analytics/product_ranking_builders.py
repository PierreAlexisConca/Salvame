"""Top-valued product ranking builders for inventory analytics."""

from typing import Any, Dict, List

from app.config.business_constants import (
    CURRENCY_DECIMALS,
    INITIAL_RANKING_POSITION,
    TOP_VALUE_PRODUCTS_LIMIT,
)
from app.services.analytics import metrics


def build_highest_stock_value_rows(raw_products: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Rank top products by inventory valuation and attach participation share.

    Args:
        raw_products: Raw active product documents.

    Returns:
        Top-valued product list capped at ``TOP_VALUE_PRODUCTS_LIMIT``.
    """
    valued_rows = [_valued_product_row(product) for product in raw_products]
    top_rows = sorted(valued_rows, key=lambda row: row["valorStock"], reverse=True)[
        :TOP_VALUE_PRODUCTS_LIMIT
    ]
    metrics.add_participation(top_rows, value_key="valorStock")
    for rank, row in enumerate(top_rows, start=INITIAL_RANKING_POSITION):
        row["ranking"] = rank
    return top_rows


def _valued_product_row(product: Dict[str, Any]) -> Dict[str, Any]:
    """Compute stock valuation for one raw product document."""
    current_stock = metrics.as_int(product.get("stockActual"))
    unit_price = metrics.as_float(product.get("precioUnitario"))
    return {
        "id": product.get("id", ""),
        "codigo": product.get("codigo", ""),
        "nombre": product.get("nombre", ""),
        "category": product.get("category", ""),
        "origen": product.get("origen", ""),
        "stockActual": current_stock,
        "stockMinimo": metrics.as_int(product.get("stockMinimo")),
        "precioUnitario": unit_price,
        "valorStock": round(current_stock * unit_price, CURRENCY_DECIMALS),
    }
