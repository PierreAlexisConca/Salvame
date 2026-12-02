"""Backward-compatible import path for analytics filter schemas.

The concrete models now live in cohesive domain modules.
"""

from app.schemas.agrochemical_filters import AgrochemicalFilters
from app.schemas.application_filters import AgrochemicalApplicationFilters
from app.schemas.common import PeriodFilters
from app.schemas.customer_filters import CustomerFilters
from app.schemas.orders import OrderFilters
from app.schemas.product_filters import ProductFilters, StockMovementFilters

__all__ = [
    "PeriodFilters",
    "CustomerFilters",
    "ProductFilters",
    "AgrochemicalFilters",
    "OrderFilters",
    "StockMovementFilters",
    "AgrochemicalApplicationFilters",
]
