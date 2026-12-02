"""Backward-compatible facade for product and inventory analytics builders.

Implementations are split into cohesive modules by reporting responsibility;
this module preserves the public import path used by services and integrations.
"""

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
    "build_product_summary_rows",
    "build_restock_alert_rows",
    "enrich_restock_alerts",
    "build_highest_stock_value_rows",
    "build_origin_product_rows",
    "build_rotation_rows",
    "build_stock_movement_rows",
]
