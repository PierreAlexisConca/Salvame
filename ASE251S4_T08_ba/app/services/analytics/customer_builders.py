"""Backward-compatible facade for the customer report builders."""

from app.services.analytics.customer_order_builders import (
    build_customer_order_rows,
    build_customer_potential_rows,
    group_customer_amounts,
    matches_amount_filters,
)
from app.services.analytics.customer_profile_builders import (
    build_customers_by_city_rows,
    build_customers_by_country_rows,
    build_customers_by_type_rows,
    build_kpis,
)

__all__ = [
    "build_customer_order_rows",
    "build_customer_potential_rows",
    "build_customers_by_city_rows",
    "build_customers_by_country_rows",
    "build_customers_by_type_rows",
    "build_kpis",
    "group_customer_amounts",
    "matches_amount_filters",
]
