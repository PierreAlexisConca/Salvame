"""Shared FastAPI query parameter definitions for analytics endpoints."""

from fastapi import Query

from app.config.business_constants import (
    DEFAULT_SQL_LIMIT,
    MAX_FIELD_NAME_LENGTH,
    MAX_QUERY_LIMIT,
    MAX_VALID_MONTH,
    MAX_VALID_YEAR,
    MIN_QUERY_LIMIT,
    MIN_VALID_MONTH,
    MIN_VALID_YEAR,
)

YEAR_QUERY = Query(
    None,
    ge=MIN_VALID_YEAR,
    le=MAX_VALID_YEAR,
    description="Año del período (1900-2100). Con `month` se normaliza a un rango de fechas.",
    example=2026,
)
MONTH_QUERY = Query(
    None,
    ge=MIN_VALID_MONTH,
    le=MAX_VALID_MONTH,
    description="Mes del período (1-12). Requiere `year`.",
    example=11,
)
DATE_FROM_QUERY = Query(
    None,
    description="Fecha de inicio en formato ISO (YYYY-MM-DD).",
    example="2026-01-01",
)
DATE_TO_QUERY = Query(
    None,
    description="Fecha de fin inclusiva en formato ISO (YYYY-MM-DD).",
    example="2026-12-31",
)
LIMIT_QUERY = Query(
    DEFAULT_SQL_LIMIT,
    ge=MIN_QUERY_LIMIT,
    le=MAX_QUERY_LIMIT,
    description="Límite de resultados (1-100).",
    example=DEFAULT_SQL_LIMIT,
)
AGROCHEMICAL_CATEGORY_QUERY = Query(
    None,
    pattern="^(HERBICIDE|INSECTICIDE|FUNGICIDE|FERTILIZER|BIOSTIMULANT)$",
    description=(
        "Categoría fitosanitaria. Valores: HERBICIDE, INSECTICIDE, FUNGICIDE, "
        "FERTILIZER, BIOSTIMULANT."
    ),
    example="HERBICIDE",
)
APPLICATION_STATUS_QUERY = Query(
    None,
    pattern="^(SCHEDULED|IN_PROCESS|COMPLETED|CANCELLED)$",
    description=(
        "Estado de aplicación. Valores: SCHEDULED, IN_PROCESS, COMPLETED, CANCELLED."
    ),
    example="COMPLETED",
)
ORDER_STATUS_QUERY = Query(
    None,
    pattern="^(PENDING|CONFIRMED|IN_PROCESS|DELIVERED|CANCELLED)$",
    description=(
        "Estado del pedido. Valores: PENDING, CONFIRMED, IN_PROCESS, DELIVERED, CANCELLED."
    ),
    example="DELIVERED",
)
MOVEMENT_TYPE_QUERY = Query(
    None,
    pattern="^(IN|OUT)$",
    description="Tipo de movimiento. Valores: IN (entrada), OUT (salida).",
    example="OUT",
)
FIELD_NAME_QUERY = Query(
    None,
    min_length=MIN_QUERY_LIMIT,
    max_length=MAX_FIELD_NAME_LENGTH,
    description="Nombre o parte del nombre del campo/parcela (búsqueda parcial).",
    example="Campo Norte",
)

__all__ = [
    "AGROCHEMICAL_CATEGORY_QUERY",
    "APPLICATION_STATUS_QUERY",
    "DATE_FROM_QUERY",
    "DATE_TO_QUERY",
    "FIELD_NAME_QUERY",
    "LIMIT_QUERY",
    "MONTH_QUERY",
    "MOVEMENT_TYPE_QUERY",
    "ORDER_STATUS_QUERY",
    "YEAR_QUERY",
]
