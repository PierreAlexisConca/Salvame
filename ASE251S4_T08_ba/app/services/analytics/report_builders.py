"""Facade re-exporting all domain report builders for analytics services."""

from app.services.analytics.agrochemical_builders import (
    build_active_ingredient_rows,
    build_agrochemicals_by_category_rows,
    build_dosage_rows,
    build_manufacturer_ranking_rows,
    build_senasa_expiration_rows,
    build_waiting_period_rows,
    enrich_dosage_units,
    enrich_expiration_alerts,
)
from app.services.analytics.application_builders import (
    build_application_rows,
    build_efficiency_rows,
    build_field_history_rows,
    build_most_used_rows,
)
from app.services.analytics.customer_builders import (
    build_customer_order_rows,
    build_customer_potential_rows,
    build_customers_by_city_rows,
    build_customers_by_country_rows,
    build_customers_by_type_rows,
    build_kpis,
    group_customer_amounts,
    matches_amount_filters,
)
from app.services.analytics.metrics import (
    add_participation,
    as_float,
    as_text,
    optional_float,
)
from app.services.analytics.product_alert_builders import (
    build_restock_alert_rows,
    enrich_restock_alerts,
)
from app.services.analytics.product_movement_builders import (
    build_rotation_rows,
    build_stock_movement_rows,
)
from app.services.analytics.product_origin_builders import build_origin_product_rows
from app.services.analytics.product_ranking_builders import build_highest_stock_value_rows
from app.services.analytics.product_summary_builders import build_product_summary_rows

__all__ = [
    "add_participation",
    "as_float",
    "as_text",
    "optional_float",
    "build_product_summary_rows",
    "build_restock_alert_rows",
    "enrich_restock_alerts",
    "build_highest_stock_value_rows",
    "build_origin_product_rows",
    "build_rotation_rows",
    "build_stock_movement_rows",
    "build_kpis",
    "build_customers_by_country_rows",
    "build_customers_by_type_rows",
    "build_customers_by_city_rows",
    "build_customer_potential_rows",
    "group_customer_amounts",
    "matches_amount_filters",
    "build_customer_order_rows",
    "build_manufacturer_ranking_rows",
    "build_agrochemicals_by_category_rows",
    "build_senasa_expiration_rows",
    "enrich_expiration_alerts",
    "build_active_ingredient_rows",
    "build_waiting_period_rows",
    "build_dosage_rows",
    "enrich_dosage_units",
    "build_application_rows",
    "build_most_used_rows",
    "build_efficiency_rows",
    "build_field_history_rows",
]
