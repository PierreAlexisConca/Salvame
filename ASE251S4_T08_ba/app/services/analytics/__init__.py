"""Analytics service package containing all business rules.

Submodules are resolved lazily so repositories can import ``metrics`` without
creating an import cycle through ``analytics_service``.
"""

from typing import Any

from app.services.analytics import metrics, report_builders

__all__ = [
    "AnalyticsService",
    "ProductAnalyticsService",
    "CustomerAnalyticsService",
    "AgrochemicalAnalyticsService",
    "OrderAnalyticsService",
    "metrics",
    "report_builders",
]  # pylint: disable=undefined-all-variable


def __getattr__(name: str) -> Any:
    """Resolve service facades on first access."""
    if name == "AnalyticsService":
        from app.services.analytics.analytics_service import AnalyticsService

        return AnalyticsService
    if name == "ProductAnalyticsService":
        from app.services.analytics.product_analytics_service import ProductAnalyticsService

        return ProductAnalyticsService
    if name == "CustomerAnalyticsService":
        from app.services.analytics.customer_analytics_service import CustomerAnalyticsService

        return CustomerAnalyticsService
    if name == "AgrochemicalAnalyticsService":
        from app.services.analytics.agrochemical_analytics_service import AgrochemicalAnalyticsService

        return AgrochemicalAnalyticsService
    if name == "OrderAnalyticsService":
        from app.services.analytics.order_analytics_service import OrderAnalyticsService

        return OrderAnalyticsService
    raise AttributeError(name)

