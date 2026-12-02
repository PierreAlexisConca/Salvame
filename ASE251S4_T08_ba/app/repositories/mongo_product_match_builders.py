"""MongoDB ``$match`` builders for product and stock analytics."""

from typing import Any, Dict, Optional

from app.repositories.analytics_fields import (
    _FIELD_ACTIVE,
    _FIELD_CATEGORY,
    _FIELD_MINIMUM_STOCK,
    _FIELD_ORIGIN,
    _FIELD_PRICE,
    _FIELD_STOCK,
)
from app.schemas.filter_schemas import ProductFilters


def build_product_match_stage(filters: Optional[ProductFilters] = None) -> Dict[str, Any]:
    """Build the active-product match stage with optional dynamic filters.

    Args:
        filters: Optional product category, origin, price, and stock bounds.

    Returns:
        MongoDB ``$expr`` match stage dictionary.
    """
    conditions: list[dict[str, Any]] = [{"$eq": [_FIELD_ACTIVE, True]}]
    if filters:
        _append_product_text_conditions(conditions, filters)
        _append_product_range_conditions(conditions, filters)
    expression = conditions[0] if len(conditions) == 1 else {"$and": conditions}
    return {"$expr": expression}


def _append_product_text_conditions(
    conditions: list[dict[str, Any]], filters: ProductFilters
) -> None:
    """Append category and origin equality conditions."""
    if filters.category:
        conditions.append({"$eq": [_FIELD_CATEGORY, filters.category]})
    if filters.origin:
        conditions.append({"$eq": [_FIELD_ORIGIN, filters.origin]})


def _append_product_range_conditions(
    conditions: list[dict[str, Any]], filters: ProductFilters
) -> None:
    """Append price and stock boundary conditions."""
    if filters.minimum_price is not None:
        conditions.append({"$gte": [{"$toDouble": _FIELD_PRICE}, filters.minimum_price]})
    if filters.maximum_price is not None:
        conditions.append({"$lte": [{"$toDouble": _FIELD_PRICE}, filters.maximum_price]})
    if filters.minimum_stock is not None:
        conditions.append({"$gte": [_FIELD_STOCK, filters.minimum_stock]})
    if filters.maximum_stock is not None:
        conditions.append({"$lte": [_FIELD_STOCK, filters.maximum_stock]})


def build_active_product_stock_match(filters: Optional[ProductFilters] = None) -> Dict[str, Any]:
    """Build the low-stock alert match stage with optional product filters.

    Args:
        filters: Optional product category, origin, and price filters.

    Returns:
        MongoDB ``$expr`` match stage for products at or below minimum stock.
    """
    conditions: list[dict[str, Any]] = [
        {"$eq": [_FIELD_ACTIVE, True]},
        {"$lte": [_FIELD_STOCK, _FIELD_MINIMUM_STOCK]},
    ]
    if filters:
        _append_product_text_conditions(conditions, filters)
        if filters.minimum_price is not None:
            conditions.append({"$gte": [{"$toDouble": _FIELD_PRICE}, filters.minimum_price]})
        if filters.maximum_price is not None:
            conditions.append({"$lte": [{"$toDouble": _FIELD_PRICE}, filters.maximum_price]})
    return {"$expr": {"$and": conditions}}


def build_active_product_id_match(filters: Any) -> Dict[str, Any]:
    """Build a minimal active-product match stage for hybrid reports.

    Args:
        filters: Optional filter object providing ``product_id``.

    Returns:
        MongoDB match stage filtering active products and optional ID.
    """
    match_condition: Dict[str, Any] = {"$expr": {"$eq": [_FIELD_ACTIVE, True]}}
    if filters and filters.product_id:
        match_condition["_id"] = {"$eq": filters.product_id}
    return match_condition
