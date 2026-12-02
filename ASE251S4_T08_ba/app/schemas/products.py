"""Compatibility facade re-exporting product filter and response schemas."""

from app.schemas.product_filters import ProductFilters, StockMovementFilters
from app.schemas.product_responses import (
    CategorySummaryModel,
    HighestStockValueProductModel,
    InventoryRotationModel,
    ProductsByOriginModel,
    RestockAlertModel,
    ValuedStockMovementModel,
)

__all__ = [
    "ProductFilters",
    "StockMovementFilters",
    "CategorySummaryModel",
    "RestockAlertModel",
    "InventoryRotationModel",
    "HighestStockValueProductModel",
    "ProductsByOriginModel",
    "ValuedStockMovementModel",
]
