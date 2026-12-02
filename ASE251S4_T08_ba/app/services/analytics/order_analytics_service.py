"""Order-domain analytics service."""

from typing import Any, Dict, List, Optional

from app.repositories.analytics_repository import AnalyticsRepository
from app.schemas.filter_schemas import OrderFilters
from app.services.analytics import raw_document_adapters, report_builders


class OrderAnalyticsService:
    """Business-logic service for customer-order fulfillment analytics."""

    @staticmethod
    async def get_orders_by_customer(
        filters: Optional[OrderFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Aggregate customer order totals and fulfillment rates.

        Args:
            filters: Optional customer ID, period, status, and amount bounds.

        Returns:
            Sorted list of customer order summary dictionaries.
        """
        bundle = await AnalyticsRepository.aggregate_orders_by_customer(filters)
        customers = raw_document_adapters.customer_rows(bundle["customers"])
        return report_builders.build_customer_order_rows(
            customers,
            bundle["orders"],
            lambda customer, amount: report_builders.matches_amount_filters(filters, amount),
        )
