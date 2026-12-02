"""Customer-domain analytics service.

Receives raw MongoDB customer records and SQL Server order rows from
``AnalyticsRepository`` and applies grouping, scoring, and percentage logic.
"""

from typing import Any, Dict, List, Optional

from app.repositories.analytics_repository import AnalyticsRepository
from app.schemas.filter_schemas import CustomerFilters
from app.services.analytics import raw_document_adapters, report_builders


class CustomerAnalyticsService:
    """Business-logic service for customer portfolio analytics."""

    @staticmethod
    async def get_customer_kpis(filters: Optional[CustomerFilters] = None) -> Dict[str, Any]:
        """Compute customer KPIs and activity rate from raw repository counts.

        Args:
            filters: Optional customer dimension filters.

        Returns:
            Dictionary containing totals, distinct dimensions, and activity rate.
        """
        raw_counts = await AnalyticsRepository.aggregate_customer_kpis(filters)
        customer_types = raw_counts.get("customer_types", raw_counts.get("types", []))
        return report_builders.build_kpis(
            raw_counts["total"],
            raw_counts["active"],
            raw_counts["inactive"],
            raw_counts["countries"],
            customer_types,
        )

    @staticmethod
    async def get_customers_by_country(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Group active customers by country of origin.

        Args:
            filters: Optional customer dimension filters.

        Returns:
            Sorted list of country distribution dictionaries.
        """
        documents = await AnalyticsRepository.aggregate_customers_by_country(filters)
        return report_builders.build_customers_by_country_rows(
            raw_document_adapters.customer_rows(documents)
        )

    @staticmethod
    async def get_customers_by_type(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Segment active customers by commercial type with portfolio shares.

        Args:
            filters: Optional customer dimension filters.

        Returns:
            Sorted list of customer-type segmentation dictionaries.
        """
        documents = await AnalyticsRepository.aggregate_customers_by_type(filters)
        return report_builders.build_customers_by_type_rows(
            raw_document_adapters.customer_rows(documents)
        )

    @staticmethod
    async def get_customers_by_city(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Group active customers by city and country with portfolio shares.

        Args:
            filters: Optional customer dimension filters.

        Returns:
            Sorted list of city distribution dictionaries.
        """
        documents = await AnalyticsRepository.aggregate_customers_by_city(filters)
        return report_builders.build_customers_by_city_rows(
            raw_document_adapters.customer_rows(documents)
        )

    @staticmethod
    async def get_top_potential_customers(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Score and rank customers by commercial potential.

        Args:
            filters: Optional customer and transactional period filters.

        Returns:
            Ranked list of top commercial-potential customers.
        """
        bundle = await AnalyticsRepository.aggregate_top_potential_customers(filters)
        customers = raw_document_adapters.customer_rows(bundle["customers"])
        return report_builders.build_customer_potential_rows(customers, bundle["orders"])

    @staticmethod
    async def get_customers_by_average_spending(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Group customers into spending segments based on order totals.

        Args:
            filters: Optional customer and transactional period filters.

        Returns:
            Ordered list of spending-segment summary dictionaries.
        """
        bundle = await AnalyticsRepository.aggregate_customers_by_average_spending(filters)
        customers = raw_document_adapters.customer_rows(bundle["customers"])
        return report_builders.group_customer_amounts(customers, bundle["orders"])

    @staticmethod
    async def get_customer_purchase_frequency(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Return customer purchase-frequency metrics joined with orders.

        Args:
            filters: Optional customer and transactional period filters.

        Returns:
            Ranked list of customer purchase metrics.
        """
        bundle = await AnalyticsRepository.aggregate_customer_purchase_frequency(filters)
        customers = raw_document_adapters.customer_rows(bundle["customers"])
        return report_builders.build_customer_potential_rows(customers, bundle["orders"])
