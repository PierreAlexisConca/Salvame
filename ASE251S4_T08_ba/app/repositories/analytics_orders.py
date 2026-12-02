"""Order-domain data access for analytics endpoints."""

import logging
from typing import Any, Dict, List, Optional

from app.config.business_constants import HYBRID_SCAN_LIMIT
from app.database.connection import get_database
from app.repositories.mongo_query_builder import customers_collection
from app.repositories.sqlserver import SQLServerUnavailable, is_sqlserver_available
from app.repositories.sqlserver.sqlserver_repository import SQLServerRepository
from app.repositories.sqlserver.utils import FetchContext, fetch_sqlserver_rows
from app.schemas.filter_schemas import OrderFilters

logger = logging.getLogger("uvicorn")

async def _fetch_detailed_order_rows(filters: Optional[OrderFilters]) -> List[Dict[str, Any]]:
    """Fetch raw detailed SQL Server order rows when available."""
    context = FetchContext(
        availability_probe=is_sqlserver_available,
        unavailable_exception=SQLServerUnavailable,
        logger=logger,
        warning_message="SQL Server no disponible para pedidos por cliente",
        key_field="customer_id",
    )
    return await fetch_sqlserver_rows(
        context, SQLServerRepository.get_customer_orders_detailed, filters
    )


class OrdersRepository:
    """Data access returning raw customers and order rows for order analytics."""

    @staticmethod
    async def aggregate_orders_by_customer(
        filters: Optional[OrderFilters] = None,
    ) -> Dict[str, Any]:
        """Fetch raw active customers and raw SQL Server order rows.

        Args:
            filters: Optional customer ID, period, status, and amount filters.

        Returns:
            Dictionary containing raw ``customers`` and ``orders`` lists.
        """
        orders = await _fetch_detailed_order_rows(filters)
        collection = await customers_collection(get_database())
        cursor = collection.find(_customer_match_condition(filters))
        customers = await cursor.to_list(length=HYBRID_SCAN_LIMIT)
        return {"customers": customers, "orders": orders}


def _customer_match_condition(filters: Optional[OrderFilters]) -> Dict[str, Any]:
    """Build the raw customer filter used by the order bundle query."""
    match_condition: Dict[str, Any] = {"active": True}
    if filters:
        if filters.customer_id:
            match_condition["_id"] = {"$eq": filters.customer_id}
        if filters.customer_code:
            match_condition["codigo"] = {"$regex": f"^{filters.customer_code}", "$options": "i"}
    return match_condition


__all__ = ["OrdersRepository"]
