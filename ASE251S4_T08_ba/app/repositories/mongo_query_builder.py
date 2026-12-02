"""Reusable MongoDB query builders for the analytics repositories.

These helpers translate validated filters into ``$match`` stages and resolve
supported collection names without executing business calculations.
"""

from app.repositories.analytics_fields import _FIELD_ACTIVE
from app.repositories.mongo_agrochemical_match_builders import (
    _append_agrochemical_range_filters,
    _append_agrochemical_text_filters,
    _append_expiry_filters,
    _range_bounds,
    build_agrochemical_match_stage,
)
from app.repositories.mongo_collection_resolvers import (
    agrochemicals_collection,
    customers_collection,
    get_collection_by_name,
    products_collection,
)
from app.repositories.mongo_customer_match_builders import (
    _append_customer_type_and_city,
    _append_or_clause,
    build_customer_kpi_match,
    build_customer_match_stage,
)
from app.repositories.mongo_product_match_builders import (
    _append_product_range_conditions,
    _append_product_text_conditions,
    build_active_product_id_match,
    build_active_product_stock_match,
    build_product_match_stage,
)

__all__ = [
    "_append_agrochemical_range_filters",
    "_append_agrochemical_text_filters",
    "_append_customer_type_and_city",
    "_append_expiry_filters",
    "_append_or_clause",
    "_append_product_range_conditions",
    "_append_product_text_conditions",
    "_range_bounds",
    "agrochemicals_collection",
    "build_agrochemical_match_stage",
    "build_active_product_id_match",
    "build_active_product_stock_match",
    "build_customer_kpi_match",
    "build_customer_match_stage",
    "build_product_match_stage",
    "customers_collection",
    "get_collection_by_name",
    "products_collection",
]
