"""Movement aggregation and valuation builders for inventory analytics."""

from typing import Any, Dict, List

from app.config.business_constants import CURRENCY_DECIMALS
from app.services.analytics import metrics


def _summarize_movements(raw_movements: Any) -> Dict[str, Dict[str, Any]]:
    """Aggregate raw SQL movement rows by product identifier."""
    if isinstance(raw_movements, dict):
        return raw_movements
    summary: Dict[str, Dict[str, Any]] = {}
    for movement in raw_movements:
        product_id = movement.get("product_id", "")
        bucket = summary.setdefault(
            product_id,
            {
                "entradas": 0,
                "salidas": 0,
                "valorEntradas": 0.0,
                "valorSalidas": 0.0,
                "movimientos": 0,
                "totalMovimientos": 0,
                "ultimoMovimiento": "",
            },
        )
        _accumulate_movement(bucket, movement)
    return summary


def _accumulate_movement(bucket: Dict[str, Any], movement: Dict[str, Any]) -> None:
    """Accumulate one SQL movement row into a product summary bucket."""
    quantity = metrics.as_int(movement.get("quantity"))
    total_value = metrics.as_float(movement.get("total_value"))
    movement_date = metrics.as_text(movement.get("movement_date"))
    if movement.get("movement_type") == "IN":
        bucket["entradas"] += quantity
        bucket["valorEntradas"] += total_value
    elif movement.get("movement_type") == "OUT":
        bucket["salidas"] += quantity
        bucket["valorSalidas"] += total_value
    bucket["movimientos"] += 1
    bucket["totalMovimientos"] += 1
    if movement_date > bucket["ultimoMovimiento"]:
        bucket["ultimoMovimiento"] = movement_date


def build_rotation_rows(
    raw_products: List[Dict[str, Any]], raw_movements: Any
) -> List[Dict[str, Any]]:
    """Join product documents with summarized SQL Server movement metrics.

    Args:
        raw_products: Product documents from MongoDB.
        raw_movements: Raw SQL movement rows or pre-summarized movement mapping.

    Returns:
        Inventory rotation rows sorted by descending turnover ratio.
    """
    movements_by_product = _summarize_movements(raw_movements)
    rows = [
        _rotation_row(product, movements_by_product.get(product["id"], {}))
        for product in raw_products
    ]
    return sorted(rows, key=lambda row: row["rotacion"], reverse=True)


def _rotation_row(product: Dict[str, Any], movement: Dict[str, Any]) -> Dict[str, Any]:
    """Shape one inventory-rotation response item."""
    stock = metrics.as_int(product.get("stockActual"))
    exits = metrics.as_int(movement.get("salidas"))
    rotation = metrics.calculate_rotation(exits, stock)
    return {
        "id": product["id"],
        "codigo": product["codigo"],
        "nombre": product["nombre"],
        "category": product["category"],
        "stockActual": stock,
        "entradas90Dias": metrics.as_int(movement.get("entradas")),
        "salidas90Dias": exits,
        "valorSalidas90Dias": round(metrics.as_float(movement.get("valorSalidas")), CURRENCY_DECIMALS),
        "rotacion": rotation,
        "clasificacionRotacion": metrics.classify_rotation(rotation),
        "movimientos90Dias": metrics.as_int(movement.get("movimientos")),
        "ultimoMovimiento": metrics.as_text(movement.get("ultimoMovimiento")),
    }


def build_stock_movement_rows(
    raw_products: List[Dict[str, Any]], raw_movements: Any
) -> List[Dict[str, Any]]:
    """Join product documents with valued SQL Server movement metrics.

    Args:
        raw_products: Product documents from MongoDB.
        raw_movements: Raw SQL movement rows or pre-summarized movement mapping.

    Returns:
        Valued stock movement rows sorted by descending exit valuation.
    """
    movements_by_product = _summarize_movements(raw_movements)
    rows = [
        _stock_movement_row(product, movements_by_product.get(product["id"], {}))
        for product in raw_products
    ]
    return sorted(rows, key=lambda row: row["valorSalidas"], reverse=True)


def _stock_movement_row(product: Dict[str, Any], movement: Dict[str, Any]) -> Dict[str, Any]:
    """Shape one valued stock-movement response item."""
    entries_value = metrics.as_float(movement.get("valorEntradas"))
    exits_value = metrics.as_float(movement.get("valorSalidas"))
    net_value = entries_value - exits_value
    return {
        "productId": product["id"],
        "codigo": product["codigo"],
        "producto": product["nombre"],
        "category": product["category"],
        "entradas": metrics.as_int(movement.get("entradas")),
        "salidas": metrics.as_int(movement.get("salidas")),
        "valorEntradas": round(entries_value, CURRENCY_DECIMALS),
        "valorSalidas": round(exits_value, CURRENCY_DECIMALS),
        "valorNeto": round(net_value, CURRENCY_DECIMALS),
        "totalMovimientos": metrics.as_int(movement.get("totalMovimientos")),
        "ultimoMovimiento": metrics.as_text(movement.get("ultimoMovimiento")),
        "estadoBalance": metrics.classify_balance(net_value),
    }
