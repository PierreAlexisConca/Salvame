"""Customer analytics routes."""

from typing import Annotated

from fastapi import APIRouter, Query, status

from app.routes.analytics_common import ANALYTICS_RESPONSES
from app.routes.analytics_endpoint_helpers import execute_analytics_call
from app.routes.endpoint_docs import CUSTOMER_ENDPOINT_DOCS
from app.schemas.analytics_schema import ApiResponseContainer
from app.schemas.filter_schemas import CustomerFilters
from app.services.analytics.analytics_service import AnalyticsService

router = APIRouter()


@router.get(
    "/clientes/kpis",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Clientes"],
    summary="4. KPIs Generales de Cartera de Clientes",
    description=CUSTOMER_ENDPOINT_DOCS["kpis"],
    responses=ANALYTICS_RESPONSES,
)
async def get_customer_kpis(filters: Annotated[CustomerFilters, Query()]):
    """Return high-level KPI metrics for the customer portfolio.

    Args:
        filters: Optional customer country, city, type, and active filters.

    Returns:
        Standard analytics response container wrapping the KPI dictionary.
    """
    return await execute_analytics_call(
        AnalyticsService.get_customer_kpis, filters, "Error al obtener KPIs de clientes",
        wrap_single_result=True,
    )


@router.get("/clientes/por-pais", include_in_schema=False)
@router.get(
    "/clientes/por-country",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Clientes"],
    summary="5. Distribución Analítica de Clientes por País",
    description=CUSTOMER_ENDPOINT_DOCS["by_country"],
    responses=ANALYTICS_RESPONSES,
)
async def get_customers_by_country(filters: Annotated[CustomerFilters, Query()]):
    """Return active customer counts grouped by country.

    Args:
        filters: Optional customer country, city, type, and active filters.

    Returns:
        Standard analytics response container with country summary rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_customers_by_country, filters, "Error al ejecutar el pipeline analítico por país",
    )


@router.get(
    "/clientes/por-tipo",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Clientes"],
    summary="6. Segmentación Analítica de Clientes por Tipo Comercial",
    description=CUSTOMER_ENDPOINT_DOCS["by_type"],
    responses=ANALYTICS_RESPONSES,
)
async def get_customers_by_type(filters: Annotated[CustomerFilters, Query()]):
    """Return active customer counts and shares segmented by commercial type.

    Args:
        filters: Optional customer country, city, type, and active filters.

    Returns:
        Standard analytics response container with commercial segment rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_customers_by_type, filters, "Error al ejecutar el pipeline analítico por tipo",
    )


@router.get("/clientes/por-ciudad", include_in_schema=False)
@router.get(
    "/clientes/por-city",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Clientes"],
    summary="16. Distribución de Clientes por Ciudad/Región",
    description=CUSTOMER_ENDPOINT_DOCS["by_city"],
    responses=ANALYTICS_RESPONSES,
)
async def get_customers_by_city(filters: Annotated[CustomerFilters, Query()]):
    """Return active customer counts and shares grouped by city and country.

    Args:
        filters: Optional customer country, city, type, and active filters.

    Returns:
        Standard analytics response container with city distribution rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_customers_by_city, filters, "Error al analizar clientes por ciudad",
    )


@router.get(
    "/clientes/top-potencial",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Clientes"],
    summary="15. Top Clientes con Mayor Potencial Comercial",
    description=CUSTOMER_ENDPOINT_DOCS["top_potential"],
    responses=ANALYTICS_RESPONSES,
)
async def get_top_potential_customers(filters: Annotated[CustomerFilters, Query()]):
    """Return top customers ranked by commercial potential index.

    Args:
        filters: Optional customer and transactional period filters.

    Returns:
        Standard analytics response container with ranked customer rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_top_potential_customers, filters, "Error al calcular el top de clientes potenciales",
    )


@router.get(
    "/clientes/gasto-promedio",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Clientes"],
    summary="6. Segmentación Analítica de Clientes por Rango de Gasto Promedio",
    description=CUSTOMER_ENDPOINT_DOCS["average_spending"],
    responses=ANALYTICS_RESPONSES,
)
async def get_customers_by_average_spending(filters: Annotated[CustomerFilters, Query()]):
    """Return customer portfolio distribution across average-spending tiers.

    Args:
        filters: Optional customer and transactional period filters.

    Returns:
        Standard analytics response container with spending segment summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_customers_by_average_spending,
        filters,
        "Error al calcular segmentación de clientes por gasto promedio",
    )
