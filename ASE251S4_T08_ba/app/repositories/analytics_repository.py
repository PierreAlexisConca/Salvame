"""Compatibility facade exposing all analytics repositories.

New code should import the domain-specific repository classes directly.
"""

from app.repositories.analytics_agrochemicals import AgrochemicalsRepository
from app.repositories.analytics_applications import ApplicationsRepository
from app.repositories.analytics_customers import CustomersRepository
from app.repositories.analytics_orders import OrdersRepository
from app.repositories.analytics_products import ProductsRepository


class AnalyticsRepository:
    """Backward-compatible facade exposing all domain repository operations."""

    aggregate_product_summary_by_category = staticmethod(
        ProductsRepository.aggregate_product_summary_by_category
    )
    aggregate_restock_alerts = staticmethod(
        ProductsRepository.aggregate_restock_alerts
    )
    aggregate_highest_stock_value_products = staticmethod(
        ProductsRepository.aggregate_highest_stock_value_products
    )
    aggregate_products_by_origin = staticmethod(ProductsRepository.aggregate_products_by_origin)
    aggregate_inventory_rotation = staticmethod(ProductsRepository.aggregate_inventory_rotation)
    aggregate_valued_stock_movements = staticmethod(
        ProductsRepository.aggregate_valued_stock_movements
    )
    _build_customer_kpi_match = staticmethod(CustomersRepository._build_customer_kpi_match)
    aggregate_customer_kpis = staticmethod(CustomersRepository.aggregate_customer_kpis)
    aggregate_customers_by_country = staticmethod(CustomersRepository.aggregate_customer_summary)
    aggregate_customers_by_type = staticmethod(CustomersRepository.aggregate_customers_by_type)
    aggregate_customers_by_city = staticmethod(CustomersRepository.aggregate_customers_by_city)
    aggregate_top_potential_customers = staticmethod(
        CustomersRepository.aggregate_top_customers_by_potential
    )
    aggregate_customers_by_average_spending = staticmethod(
        CustomersRepository.aggregate_customers_by_spending
    )
    aggregate_agrochemical_manufacturer_ranking = staticmethod(
        AgrochemicalsRepository.aggregate_agrochemical_manufacturer_ranking
    )
    aggregate_agrochemicals_by_category = staticmethod(
        AgrochemicalsRepository.aggregate_agrochemicals_by_category
    )
    aggregate_senasa_expiration_alerts = staticmethod(
        AgrochemicalsRepository.aggregate_senasa_expiration_alerts
    )
    aggregate_active_ingredients = staticmethod(
        AgrochemicalsRepository.aggregate_active_ingredients
    )
    aggregate_waiting_periods_by_category = staticmethod(
        AgrochemicalsRepository.aggregate_waiting_periods_by_category
    )
    aggregate_dosage_by_type = staticmethod(
        AgrochemicalsRepository.aggregate_dosage_by_type
    )
    aggregate_orders_by_customer = staticmethod(OrdersRepository.aggregate_orders_by_customer)
    aggregate_applications_by_period = staticmethod(
        ApplicationsRepository.aggregate_applications_by_period
    )
    aggregate_most_used_field_agrochemicals = staticmethod(
        ApplicationsRepository.aggregate_most_used_field_agrochemicals
    )
    aggregate_application_efficiency = staticmethod(
        ApplicationsRepository.aggregate_application_efficiency
    )
    aggregate_field_history = staticmethod(ApplicationsRepository.aggregate_field_history)
    aggregate_customer_orders = staticmethod(OrdersRepository.aggregate_orders_by_customer)
    aggregate_customer_purchase_frequency = staticmethod(
        CustomersRepository.aggregate_customers_by_spending
    )


__all__ = [
    "AnalyticsRepository",
    "AgrochemicalsRepository",
    "ApplicationsRepository",
    "CustomersRepository",
    "OrdersRepository",
    "ProductsRepository",
]
