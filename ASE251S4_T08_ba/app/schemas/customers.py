"""Compatibility facade re-exporting customer filter and response schemas."""

from app.schemas.customer_filters import CustomerFilters
from app.schemas.customer_responses import (
    CustomerKpisModel,
    CustomersByCityModel,
    CustomersByCountryModel,
    CustomersByTypeModel,
    TopPotentialCustomerModel,
)

__all__ = [
    "CustomerFilters",
    "CustomersByCountryModel",
    "CustomersByTypeModel",
    "CustomerKpisModel",
    "TopPotentialCustomerModel",
    "CustomersByCityModel",
]
