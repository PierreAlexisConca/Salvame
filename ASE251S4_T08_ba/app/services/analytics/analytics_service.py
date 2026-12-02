"""Compact compatibility facade exposing all 23 analytics service operations.

Domain logic and calculations reside in the specialized domain services and
``report_builders``; this facade preserves the public ``AnalyticsService`` entry point.
"""

from app.services.analytics.agrochemical_analytics_service import AgrochemicalAnalyticsService
from app.services.analytics.customer_analytics_service import CustomerAnalyticsService
from app.services.analytics.order_analytics_service import OrderAnalyticsService
from app.services.analytics.product_analytics_service import ProductAnalyticsService


class AnalyticsService:
    """Facade exposing the 23 documented analytics operations by domain."""

    get_product_summary_by_category = staticmethod(
        ProductAnalyticsService.get_product_summary_by_category
    )
    get_restock_alerts = staticmethod(ProductAnalyticsService.get_restock_alerts)
    get_inventory_rotation = staticmethod(ProductAnalyticsService.get_inventory_rotation)
    get_highest_stock_value_products = staticmethod(
        ProductAnalyticsService.get_highest_stock_value_products
    )
    get_products_by_origin = staticmethod(ProductAnalyticsService.get_products_by_origin)
    get_valued_stock_movements = staticmethod(ProductAnalyticsService.get_valued_stock_movements)

    get_customer_kpis = staticmethod(CustomerAnalyticsService.get_customer_kpis)
    get_customers_by_country = staticmethod(CustomerAnalyticsService.get_customers_by_country)
    get_customers_by_type = staticmethod(CustomerAnalyticsService.get_customers_by_type)
    get_customers_by_city = staticmethod(CustomerAnalyticsService.get_customers_by_city)
    get_top_potential_customers = staticmethod(
        CustomerAnalyticsService.get_top_potential_customers
    )
    get_customers_by_average_spending = staticmethod(
        CustomerAnalyticsService.get_customers_by_average_spending
    )

    get_agrochemical_manufacturer_ranking = staticmethod(
        AgrochemicalAnalyticsService.get_agrochemical_manufacturer_ranking
    )
    get_agrochemicals_by_category = staticmethod(
        AgrochemicalAnalyticsService.get_agrochemicals_by_category
    )
    get_senasa_expiration_alerts = staticmethod(
        AgrochemicalAnalyticsService.get_senasa_expiration_alerts
    )
    get_active_ingredients = staticmethod(AgrochemicalAnalyticsService.get_active_ingredients)
    get_waiting_periods_by_category = staticmethod(
        AgrochemicalAnalyticsService.get_waiting_periods_by_category
    )
    get_dosage_by_type = staticmethod(AgrochemicalAnalyticsService.get_dosage_by_type)

    get_orders_by_customer = staticmethod(OrderAnalyticsService.get_orders_by_customer)

    get_applications_by_period = staticmethod(
        AgrochemicalAnalyticsService.get_applications_by_period
    )
    get_most_used_field_agrochemicals = staticmethod(
        AgrochemicalAnalyticsService.get_most_used_field_agrochemicals
    )
    get_application_efficiency = staticmethod(
        AgrochemicalAnalyticsService.get_application_efficiency
    )
    get_field_history = staticmethod(AgrochemicalAnalyticsService.get_field_history)


__all__ = ["AnalyticsService"]
