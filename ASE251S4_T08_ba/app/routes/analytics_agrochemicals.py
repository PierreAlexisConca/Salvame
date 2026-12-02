"""Agrochemical catalog and application analytics routes."""

from typing import Annotated

from fastapi import APIRouter, Query, status

from app.routes.analytics_common import ANALYTICS_RESPONSES
from app.routes.analytics_endpoint_helpers import execute_analytics_call
from app.routes.endpoint_docs import AGROCHEMICAL_ENDPOINT_DOCS
from app.schemas.analytics_schema import ApiResponseContainer
from app.schemas.filter_schemas import AgrochemicalFilters
from app.services.analytics.analytics_service import AnalyticsService

router = APIRouter()


@router.get(
    "/agroquimicos/ranking-fabricantes",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="2. Ranking Analítico de Fabricantes de Agroquímicos",
    description=AGROCHEMICAL_ENDPOINT_DOCS["manufacturer_ranking"],
    responses=ANALYTICS_RESPONSES,
)
async def get_manufacturer_ranking(filters: Annotated[AgrochemicalFilters, Query()]):
    """Return agrochemical manufacturers ranked by catalog size.

    Args:
        filters: Optional agrochemical category, manufacturer, and dose filters.

    Returns:
        Standard analytics response container with manufacturer summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_agrochemical_manufacturer_ranking,
        filters,
        "Error al ejecutar el pipeline analítico de fabricantes",
    )


@router.get("/agroquimicos/por-categoria", include_in_schema=False)
@router.get(
    "/agroquimicos/por-category",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="7. Distribución de Agroquímicos por Categoría Fitosanitaria",
    description=AGROCHEMICAL_ENDPOINT_DOCS["by_category"],
    responses=ANALYTICS_RESPONSES,
)
async def get_agrochemicals_by_category(filters: Annotated[AgrochemicalFilters, Query()]):
    """Return agrochemical indicators grouped by phytosanitary category.

    Args:
        filters: Optional agrochemical filter criteria.

    Returns:
        Standard analytics response container with category metrics.
    """
    return await execute_analytics_call(
        AnalyticsService.get_agrochemicals_by_category, filters, "Error al ejecutar el pipeline de categorías",
    )


@router.get(
    "/agroquimicos/vencimiento-senasa",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="8. Alerta de Vencimiento de Registros SENASA",
    description=AGROCHEMICAL_ENDPOINT_DOCS["senasa_expiration"],
    responses=ANALYTICS_RESPONSES,
)
async def get_senasa_expiration(filters: Annotated[AgrochemicalFilters, Query()]):
    """Return SENASA registration expiration alerts ordered by urgency.

    Args:
        filters: Optional agrochemical and expiry-window filters.

    Returns:
        Standard analytics response container with expiration alert rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_senasa_expiration_alerts, filters, "Error al ejecutar alerta de vencimiento SENASA",
    )


@router.get(
    "/agroquimicos/ingredientes-activos",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="9. Ranking de Ingredientes Activos Más Utilizados",
    description=AGROCHEMICAL_ENDPOINT_DOCS["active_ingredients"],
    responses=ANALYTICS_RESPONSES,
)
async def get_active_ingredients(filters: Annotated[AgrochemicalFilters, Query()]):
    """Return top active ingredients ranked by formulation count.

    Args:
        filters: Optional agrochemical filter criteria.

    Returns:
        Standard analytics response container with active-ingredient rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_active_ingredients, filters, "Error al analizar ingredientes activos",
    )


@router.get("/agroquimicos/carencia-por-categoria", include_in_schema=False)
@router.get(
    "/agroquimicos/carencia-por-category",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="10. Análisis de Tiempos de Carencia Fitosanitaria por Categoría",
    description=AGROCHEMICAL_ENDPOINT_DOCS["waiting_periods"],
    responses=ANALYTICS_RESPONSES,
)
async def get_waiting_periods_by_category(filters: Annotated[AgrochemicalFilters, Query()]):
    """Return SENASA waiting-period statistics grouped by category.

    Args:
        filters: Optional agrochemical filter criteria.

    Returns:
        Standard analytics response container with waiting-period summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_waiting_periods_by_category, filters, "Error al analizar carencia por categoría",
    )


@router.get(
    "/agroquimicos/dosificacion-por-tipo",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="11. Análisis de Dosificación y Costos de Aplicación por Tipo",
    description=AGROCHEMICAL_ENDPOINT_DOCS["dosage_by_type"],
    responses=ANALYTICS_RESPONSES,
)
async def get_dosage_by_type(filters: Annotated[AgrochemicalFilters, Query()]):
    """Return application dosage statistics grouped by agrochemical category.

    Args:
        filters: Optional agrochemical filter criteria.

    Returns:
        Standard analytics response container with dosage summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_dosage_by_type, filters, "Error al analizar dosificación por tipo",
    )
