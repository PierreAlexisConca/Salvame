"""Order analytics routes."""

from typing import Annotated

from fastapi import APIRouter, Query, status

from app.routes.analytics_common import ANALYTICS_RESPONSES
from app.routes.analytics_endpoint_helpers import execute_analytics_call
from app.routes.endpoint_docs import ORDER_ENDPOINT_DOCS
from app.schemas.analytics_schema import ApiResponseContainer
from app.schemas.filter_schemas import OrderFilters
from app.services.analytics.analytics_service import AnalyticsService

router = APIRouter()


@router.get(
    "/pedidos/por-cliente",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Pedidos"],
    summary="17. Análisis de Pedidos por Cliente con Tasa de Cumplimiento",
    description=ORDER_ENDPOINT_DOCS["orders_by_customer"],
    responses=ANALYTICS_RESPONSES,
)
async def get_orders_by_customer(filters: Annotated[OrderFilters, Query()]):
    """Return consolidated order volume and fulfillment rates per customer.

    Args:
        filters: Optional customer identifier, period, status, and amount bounds.

    Returns:
        Standard analytics response container with customer order summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_orders_by_customer, filters, "Error al consolidar pedidos por cliente",
        not_found_if_empty=bool(filters.customer_id),
        not_found_message="No se encontró el cliente solicitado o no tiene pedidos en el período.",
    )
