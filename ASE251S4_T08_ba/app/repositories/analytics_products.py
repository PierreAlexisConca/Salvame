"""Product-domain data access for analytics endpoints.

This repository layer retrieves raw MongoDB documents and raw SQL Server rows.
All aggregations, calculations, and business rules live in ProductAnalyticsService.
"""

import logging
from typing import Any, Callable, Dict, List, Optional

from app.config.business_constants import HYBRID_SCAN_LIMIT
from app.database.connection import get_database
from app.repositories.mongo_query_builder import (
    build_active_product_id_match,
    build_active_product_stock_match,
    build_product_match_stage,
    products_collection,
)
from app.repositories.sqlserver import SQLServerUnavailable, is_sqlserver_available
from app.repositories.sqlserver.sqlserver_repository import SQLServerRepository
from app.repositories.sqlserver.utils import FetchContext, fetch_sqlserver_rows
from app.schemas.filter_schemas import ProductFilters, StockMovementFilters

logger = logging.getLogger("uvicorn")

async def _fetch_products(
    match_condition: Dict[str, Any], limit: int = HYBRID_SCAN_LIMIT
) -> List[Dict[str, Any]]:
    """Return raw product documents selected by a filter condition."""
    collection = await products_collection(get_database())
    cursor = collection.find(match_condition)
    return await cursor.to_list(length=limit)


async def _fetch_movement_rows(
    method: Callable[..., Any],
    filters: Optional[StockMovementFilters],
    warning_message: str,
) -> List[Dict[str, Any]]:
    """Fetch raw SQL Server movement rows when SQL Server is available."""
    context = FetchContext(
        availability_probe=is_sqlserver_available,
        unavailable_exception=SQLServerUnavailable,
        logger=logger,
        warning_message=warning_message,
        key_field="product_id",
    )
    return await fetch_sqlserver_rows(context, method, filters)


async def _fetch_product_movement_bundle(
    filters: Optional[StockMovementFilters],
    method: Callable[..., Any],
    warning_message: str,
) -> Dict[str, Any]:
    """Fetch raw product documents alongside raw SQL Server stock movements."""
    movements = await _fetch_movement_rows(method, filters, warning_message)
    products = await _fetch_products(build_active_product_id_match(filters))
    return {"products": products, "movements": movements}


class ProductsRepository:
    """Data access returning raw product and movement records for services."""

    @staticmethod
    async def aggregate_product_summary_by_category(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active product records for category summary calculations.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            List of raw product documents matching ``filters``.
        """
        return await _fetch_products(build_product_match_stage(filters))

    @staticmethod
    async def aggregate_restock_alerts(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active products whose stock is at or below minimum stock.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            List of raw low-stock product documents.
        """
        return await _fetch_products(build_active_product_stock_match(filters))

    @staticmethod
    async def aggregate_highest_stock_value_products(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active product records for stock-value ranking.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            List of raw product documents matching ``filters``.
        """
        return await _fetch_products(build_product_match_stage(filters))

    @staticmethod
    async def aggregate_products_by_origin(
        filters: Optional[ProductFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active product records for geographic origin grouping.

        Args:
            filters: Optional dynamic product filter criteria.

        Returns:
            List of raw product documents matching ``filters``.
        """
        return await _fetch_products(build_product_match_stage(filters))

    @staticmethod
    async def aggregate_inventory_rotation(
        filters: Optional[StockMovementFilters] = None,
    ) -> Dict[str, Any]:
        """Fetch raw products and stock-movement rows for rotation analysis.

        Args:
            filters: Optional stock movement product and period filters.

        Returns:
            Dictionary containing raw ``products`` and ``movements`` lists.
        """
        return await _fetch_product_movement_bundle(
            filters,
            SQLServerRepository.get_inventory_rotation,
            "SQL Server no disponible para rotación de inventario",
        )

    @staticmethod
    async def aggregate_valued_stock_movements(
        filters: Optional[StockMovementFilters] = None,
    ) -> Dict[str, Any]:
        """Fetch raw products and stock-movement rows for valuation analysis.

        Args:
            filters: Optional stock movement product and period filters.

        Returns:
            Dictionary containing raw ``products`` and ``movements`` lists.
        """
        return await _fetch_product_movement_bundle(
            filters,
            SQLServerRepository.get_stock_movements_valued,
            "SQL Server no disponible para movimientos valorados",
        )


__all__ = ["ProductsRepository"]
