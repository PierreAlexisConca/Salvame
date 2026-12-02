"""Product-domain analytics service.

Orchestrates raw data retrieval from ``AnalyticsRepository`` and delegates all
aggregations, stock valuations, and classifications to ``report_builders``.
"""

from typing import Any, Dict, List, Optional

from app.repositories.analytics_repository import AnalyticsRepository
from app.schemas.filter_schemas import ProductFilters, StockMovementFilters
from app.services.analytics import raw_document_adapters, report_builders


class ProductAnalyticsService:
    """Business-logic service for product and inventory analytics."""

    @staticmethod
    async def get_product_summary_by_category(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Aggregate active product indicators grouped by category.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            List of category summary dictionaries sorted by inventory value.
        """
        documents = await AnalyticsRepository.aggregate_product_summary_by_category(filters)
        return report_builders.build_product_summary_rows(
            raw_document_adapters.product_rows(documents)
        )

    @staticmethod
    async def get_restock_alerts(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Compute stock deficits, restock costs, and risk tiers for low-stock items.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            Sorted list of replenishment alert dictionaries.
        """
        documents = await AnalyticsRepository.aggregate_restock_alerts(filters)
        return report_builders.build_restock_alert_rows(
            raw_document_adapters.product_rows(documents)
        )

    @staticmethod
    async def get_highest_stock_value_products(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Rank products by inventory valuation and compute participation shares.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            Ranked list of top-valued products.
        """
        documents = await AnalyticsRepository.aggregate_highest_stock_value_products(filters)
        return report_builders.build_highest_stock_value_rows(
            raw_document_adapters.product_rows(documents)
        )

    @staticmethod
    async def get_products_by_origin(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Aggregate active products by origin and attach participation percentages.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            Sorted list of origin summary dictionaries.
        """
        documents = await AnalyticsRepository.aggregate_products_by_origin(filters)
        return report_builders.build_origin_product_rows(
            raw_document_adapters.product_rows(documents)
        )

    @staticmethod
    async def get_inventory_rotation(
        filters: Optional[StockMovementFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Compute inventory rotation metrics by joining MongoDB and SQL Server rows.

        Args:
            filters: Optional product and date-window filters.

        Returns:
            Sorted list of product inventory-rotation dictionaries.
        """
        bundle = await AnalyticsRepository.aggregate_inventory_rotation(filters)
        products = raw_document_adapters.product_rows(bundle["products"])
        return report_builders.build_rotation_rows(products, bundle["movements"])

    @staticmethod
    async def get_valued_stock_movements(
        filters: Optional[StockMovementFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Compute valued stock movements and net balance classification per product.

        Args:
            filters: Optional product and date-window filters.

        Returns:
            Sorted list of valued stock-movement dictionaries.
        """
        bundle = await AnalyticsRepository.aggregate_valued_stock_movements(filters)
        products = raw_document_adapters.product_rows(bundle["products"])
        return report_builders.build_stock_movement_rows(products, bundle["movements"])
