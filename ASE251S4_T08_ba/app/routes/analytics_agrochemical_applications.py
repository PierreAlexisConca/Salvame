"""Agrochemical field-application analytics routes."""

from typing import Annotated

from fastapi import APIRouter, Query, status

from app.routes.analytics_common import ANALYTICS_RESPONSES
from app.routes.analytics_endpoint_helpers import execute_analytics_call
from app.routes.endpoint_docs import AGROCHEMICAL_ENDPOINT_DOCS
from app.schemas.analytics_schema import ApiResponseContainer
from app.schemas.filter_schemas import AgrochemicalApplicationFilters
from app.services.analytics.analytics_service import AnalyticsService

router = APIRouter()


@router.get(
    "/agroquimicos/aplicaciones-periodo",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="19. [NEW] Aplicaciones de Agroquímicos por Período",
    description=AGROCHEMICAL_ENDPOINT_DOCS["applications_period"],
    responses=ANALYTICS_RESPONSES,
)
async def get_applications_by_period(
    filters: Annotated[AgrochemicalApplicationFilters, Query()],
):
    """Return field agrochemical applications filtered by period and status.

    Args:
        filters: Optional application period, status, field, and limit filters.

    Returns:
        Standard analytics response container with field application records.
    """
    return await execute_analytics_call(
        AnalyticsService.get_applications_by_period, filters, "Error al analizar aplicaciones por período",
        not_found_if_empty=bool(filters.field_name),
        not_found_message="No se encontraron aplicaciones para el campo o período solicitado.",
    )


@router.get(
    "/agroquimicos/mas-utilizados-campo",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="20. [NEW] Agroquímicos Más Utilizados en Campo",
    description=AGROCHEMICAL_ENDPOINT_DOCS["most_used_field"],
    responses=ANALYTICS_RESPONSES,
)
async def get_most_used_field_agrochemicals(
    filters: Annotated[AgrochemicalApplicationFilters, Query()],
):
    """Return the most frequently applied agrochemicals in field operations.

    Args:
        filters: Optional application period, status, category, and limit filters.

    Returns:
        Standard analytics response container with usage ranking rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_most_used_field_agrochemicals, filters, "Error al analizar agroquímicos más utilizados",
    )


@router.get(
    "/agroquimicos/eficiencia-aplicaciones",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="21. [NEW] Eficiencia de Aplicaciones por Categoría",
    description=AGROCHEMICAL_ENDPOINT_DOCS["efficiency"],
    responses=ANALYTICS_RESPONSES,
)
async def get_application_efficiency(
    filters: Annotated[AgrochemicalApplicationFilters, Query()],
):
    """Return dosage consistency and cost efficiency metrics per category.

    Args:
        filters: Optional application period, status, field, and category filters.

    Returns:
        Standard analytics response container with efficiency summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_application_efficiency, filters, "Error al analizar eficiencia de aplicaciones",
    )


@router.get(
    "/agroquimicos/historial-campo",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Agroquímicos"],
    summary="22. [NEW] Historial de Aplicaciones por Campo",
    description=AGROCHEMICAL_ENDPOINT_DOCS["field_history"],
    responses=ANALYTICS_RESPONSES,
)
async def get_field_history(
    filters: Annotated[AgrochemicalApplicationFilters, Query()],
):
    """Return chronological agrochemical application history grouped by field.

    Args:
        filters: Optional application period, status, field, and category filters.

    Returns:
        Standard analytics response container with field history summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_field_history, filters, "Error al analizar historial por campo",
        not_found_if_empty=bool(filters.field_name),
        not_found_message="No se encontró historial para el campo o período solicitado.",
    )
