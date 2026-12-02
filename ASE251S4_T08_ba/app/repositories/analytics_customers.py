"""Customer-domain data access for analytics endpoints.

This repository layer provides raw MongoDB customer records and SQL Server
order records. Business grouping and percentages live in CustomerAnalyticsService.
"""

import logging
from typing import Any, Dict, List, Optional

from app.config.business_constants import HYBRID_SCAN_LIMIT
from app.database.connection import get_database
from app.repositories.mongo_query_builder import (
    build_customer_kpi_match,
    build_customer_match_stage,
    customers_collection,
)
from app.repositories.sqlserver import SQLServerUnavailable, is_sqlserver_available
from app.repositories.sqlserver.sqlserver_repository import SQLServerRepository
from app.repositories.sqlserver.utils import FetchContext, fetch_sqlserver_rows
from app.schemas.filter_schemas import CustomerFilters

logger = logging.getLogger("uvicorn")

def _with_active(base_match: dict[str, Any], active: bool) -> dict[str, Any]:
    """Attach the active status flag to a customer KPI match condition."""
    return {**base_match, "active": active}


async def _distinct_fallback(
    collection: Any, english_field: str, spanish_field: str, match_condition: dict[str, Any]
) -> list[Any]:
    """Return distinct values from the English or legacy Spanish field."""
    values = await collection.distinct(english_field, match_condition)
    return values if values else await collection.distinct(spanish_field, match_condition)


async def _fetch_order_rows(
    filters: Optional[CustomerFilters], warning_message: str
) -> List[Dict[str, Any]]:
    """Fetch raw SQL Server order rows when SQL Server is available."""
    context = FetchContext(
        availability_probe=is_sqlserver_available,
        unavailable_exception=SQLServerUnavailable,
        logger=logger,
        warning_message=warning_message,
        key_field="customer_id",
    )
    return await fetch_sqlserver_rows(context, SQLServerRepository.get_customer_orders, filters)


async def _fetch_customer_documents(
    filters: Optional[CustomerFilters],
) -> List[Dict[str, Any]]:
    """Return raw customer documents selected by the validated filters."""
    collection = await customers_collection(get_database())
    cursor = collection.find(build_customer_match_stage(filters))
    return await cursor.to_list(length=HYBRID_SCAN_LIMIT)


async def _fetch_customer_order_bundle(
    filters: Optional[CustomerFilters], warning_message: str
) -> Dict[str, Any]:
    """Fetch raw customer documents alongside raw SQL Server order rows."""
    orders = await _fetch_order_rows(filters, warning_message)
    customers = await _fetch_customer_documents(filters)
    return {"customers": customers, "orders": orders}


class CustomersRepository:
    """Data access returning raw customer and order records for services."""

    _build_customer_kpi_match = staticmethod(build_customer_kpi_match)

    @staticmethod
    async def aggregate_customer_kpis(filters: Optional[CustomerFilters] = None) -> Dict[str, Any]:
        """Return raw customer counts and distinct dimension lists.

        Args:
            filters: Optional filters for country, city, type, and active status.

        Returns:
            Dictionary with raw counts (``total``, ``active``, ``inactive``) and
            distinct ``countries`` and ``customer_types`` lists.
        """
        collection = await customers_collection(get_database())
        base_match = build_customer_kpi_match(filters)
        active_match = _with_active(base_match, True)
        countries = await _distinct_fallback(collection, "country", "pais", active_match)
        types = await _distinct_fallback(collection, "customerType", "tipoCliente", active_match)
        return {
            "total": await collection.count_documents(base_match or {}),
            "active": await collection.count_documents(active_match),
            "inactive": await collection.count_documents(_with_active(base_match, False)),
            "countries": countries,
            "types": types,
            "customer_types": types,
        }

    @staticmethod
    async def aggregate_customer_summary(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch raw customer records for country grouping.

        Args:
            filters: Optional dynamic customer filter criteria.

        Returns:
            List of raw customer documents matching ``filters``.
        """
        return await _fetch_customer_documents(filters)

    @staticmethod
    async def aggregate_customers_by_type(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch raw customer records for commercial-type segmentation.

        Args:
            filters: Optional dynamic customer filter criteria.

        Returns:
            List of raw customer documents matching ``filters``.
        """
        return await _fetch_customer_documents(filters)

    @staticmethod
    async def aggregate_customers_by_city(
        filters: Optional[CustomerFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch raw customer records for city grouping.

        Args:
            filters: Optional dynamic customer filter criteria.

        Returns:
            List of raw customer documents matching ``filters``.
        """
        return await _fetch_customer_documents(filters)

    @staticmethod
    async def aggregate_top_customers_by_potential(
        filters: Optional[CustomerFilters] = None,
    ) -> Dict[str, Any]:
        """Fetch raw customers and orders for commercial potential ranking.

        Args:
            filters: Optional dynamic customer and order filter criteria.

        Returns:
            Dictionary containing raw ``customers`` and ``orders`` lists.
        """
        return await _fetch_customer_order_bundle(
            filters, "SQL Server no disponible para top clientes potenciales"
        )

    @staticmethod
    async def aggregate_customers_by_spending(
        filters: Optional[CustomerFilters] = None,
    ) -> Dict[str, Any]:
        """Fetch raw customers and orders for spending-segment classification.

        Args:
            filters: Optional dynamic customer and order filter criteria.

        Returns:
            Dictionary containing raw ``customers`` and ``orders`` lists.
        """
        return await _fetch_customer_order_bundle(
            filters, "SQL Server no disponible para gasto promedio clientes"
        )

    # Historical facade names stay available for existing integrations.
    aggregate_top_potential_customers = aggregate_top_customers_by_potential
    aggregate_customers_by_average_spending = aggregate_customers_by_spending


__all__ = ["CustomersRepository"]
