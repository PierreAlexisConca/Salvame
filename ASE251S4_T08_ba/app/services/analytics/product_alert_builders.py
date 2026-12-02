"""Replenishment alert builders for low-stock product analytics."""

from typing import Any, Dict, List

from app.config.business_constants import CURRENCY_DECIMALS, ZERO_METRIC_VALUE
from app.services.analytics import metrics


def build_restock_alert_rows(raw_products: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Calculate stock deficits, restock costs, and risk levels for low-stock items.

    Args:
        raw_products: Raw low-stock product documents or pre-projected rows.

    Returns:
        Sorted list of replenishment alert dictionaries.
    """
    rows = [_build_restock_row(product) for product in raw_products]
    return sorted(rows, key=lambda row: row["deficitStock"], reverse=True)


def _build_restock_row(product: Dict[str, Any]) -> Dict[str, Any]:
    """Build one replenishment alert row from a raw product document."""
    current_stock = metrics.as_int(product.get("stockActual"))
    minimum_stock = metrics.as_int(product.get("stockMinimo"))
    unit_price = metrics.as_float(product.get("precioUnitario"))
    deficit = product.get("deficitStock", minimum_stock - current_stock)
    estimated_cost = round(deficit * unit_price, CURRENCY_DECIMALS)
    return {
        "id": product.get("id", ""),
        "codigo": product.get("codigo", ""),
        "nombre": product.get("nombre", ""),
        "category": product.get("category", ""),
        "precioUnitario": unit_price,
        "stockActual": current_stock,
        "stockMinimo": minimum_stock,
        "deficitStock": deficit,
        "costoReabastecimientoEstimado": estimated_cost,
        "nivelRiesgo": metrics.classify_stock_risk(current_stock, minimum_stock),
    }


def enrich_restock_alerts(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Apply the stock-risk rule to pre-shaped replenishment alert rows.

    Args:
        rows: Replenishment alert rows lacking ``nivelRiesgo``.

    Returns:
        Enriched list of replenishment alert dictionaries.
    """
    return [
        {
            **row,
            "nivelRiesgo": metrics.classify_stock_risk(
                row.get("stockActual", ZERO_METRIC_VALUE),
                row.get("stockMinimo", ZERO_METRIC_VALUE),
            ),
        }
        for row in rows
    ]
