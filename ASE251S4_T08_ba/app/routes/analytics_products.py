"""Product and inventory analytics routes."""

from typing import Annotated

from fastapi import APIRouter, Query, status

from app.routes.analytics_common import ANALYTICS_RESPONSES
from app.routes.analytics_endpoint_helpers import execute_analytics_call
from app.routes.endpoint_docs import PRODUCT_ENDPOINT_DOCS
from app.schemas.analytics_schema import ApiResponseContainer
from app.schemas.filter_schemas import ProductFilters, StockMovementFilters
from app.services.analytics.analytics_service import AnalyticsService

router = APIRouter()


@router.get("/productos/resumen-categoria", include_in_schema=False)
@router.get(
    "/productos/resumen-category",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Productos"],
    summary="1. Resumen Analítico de Productos por Categoría",
    description=PRODUCT_ENDPOINT_DOCS["summary_by_category"],
    responses=ANALYTICS_RESPONSES,
)
async def get_product_summary_by_category(filters: Annotated[ProductFilters, Query()]):
    """Return product inventory summaries grouped by category.

    Args:
        filters: Optional product category, origin, price, and stock bounds.

    Returns:
        Standard analytics response container with category summary rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_product_summary_by_category,
        filters,
        "Error al ejecutar el pipeline analítico por categoría",
    )


@router.get(
    "/inventario/alerta-reabastecimiento",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Productos"],
    summary="3. Alerta Analítica de Reabastecimiento Crítico de Inventario",
    description=PRODUCT_ENDPOINT_DOCS["restock_alerts"],
    responses=ANALYTICS_RESPONSES,
)
async def get_restock_alerts(filters: Annotated[ProductFilters, Query()]):
    """Return replenishment alerts for products at or below minimum stock.

    Args:
        filters: Optional product category, origin, and price bounds.

    Returns:
        Standard analytics response container with restock alert rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_restock_alerts, filters, "Error al ejecutar la alerta analítica de reabastecimiento",
    )


@router.get(
    "/productos/mayor-valor-stock",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Productos"],
    summary="13. Ranking de Productos con Mayor Valor de Stock",
    description=PRODUCT_ENDPOINT_DOCS["highest_stock_value"],
    responses=ANALYTICS_RESPONSES,
)
async def get_highest_stock_value_products(filters: Annotated[ProductFilters, Query()]):
    """Return top-valued products ranked by immobilized inventory value.

    Args:
        filters: Optional product category, origin, price, and stock bounds.

    Returns:
        Standard analytics response container with top stock-value items.
    """
    return await execute_analytics_call(
        AnalyticsService.get_highest_stock_value_products, filters, "Error al calcular productos de mayor valor",
    )


@router.get(
    "/productos/por-origen",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Productos"],
    summary="14. Distribución de Productos por Origen",
    description=PRODUCT_ENDPOINT_DOCS["by_origin"],
    responses=ANALYTICS_RESPONSES,
)
async def get_products_by_origin(filters: Annotated[ProductFilters, Query()]):
    """Return active product counts and valuations grouped by origin.

    Args:
        filters: Optional product category, origin, price, and stock bounds.

    Returns:
        Standard analytics response container with origin summaries.
    """
    return await execute_analytics_call(
        AnalyticsService.get_products_by_origin, filters, "Error al agrupar productos por origen",
    )


@router.get(
    "/inventario/rotacion",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Productos"],
    summary="12. Rotación de Inventario en los Últimos 90 Días",
    description=PRODUCT_ENDPOINT_DOCS["inventory_rotation"],
    responses=ANALYTICS_RESPONSES,
)
async def get_inventory_rotation(filters: Annotated[StockMovementFilters, Query()]):
    """Return 90-day inventory turnover metrics per product.

    Args:
        filters: Optional product identifier, movement type, and date bounds.

    Returns:
        Standard analytics response container with inventory rotation rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_inventory_rotation, filters, "Error al calcular la rotación de inventario",
        not_found_if_empty=bool(filters.product_id),
        not_found_message="No se encontró el producto solicitado o no tiene movimientos en el período.",
    )


@router.get(
    "/inventario/movimientos-valorados",
    response_model=ApiResponseContainer,
    status_code=status.HTTP_200_OK,
    tags=["Productos"],
    summary="18. Movimientos de Stock Valorados por Producto",
    description=PRODUCT_ENDPOINT_DOCS["valued_movements"],
    responses=ANALYTICS_RESPONSES,
)
async def get_valued_stock_movements(filters: Annotated[StockMovementFilters, Query()]):
    """Return valued stock entry/exit summaries and balance status per product.

    Args:
        filters: Optional product identifier, movement type, and date bounds.

    Returns:
        Standard analytics response container with valued stock movement rows.
    """
    return await execute_analytics_call(
        AnalyticsService.get_valued_stock_movements, filters, "Error al analizar movimientos de stock valorados",
        not_found_if_empty=bool(filters.product_id),
        not_found_message="No se encontró el producto solicitado o no tiene movimientos en el período.",
    )
