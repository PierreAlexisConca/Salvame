"""Shared response, error, and query definitions for analytics routers."""

from datetime import datetime, timezone
import logging
from typing import Any, Callable, Dict

from fastapi import HTTPException, status
from pydantic import ValidationError
from pymongo.errors import PyMongoError

from app.config.business_constants import (
    API_COUNT_SINGLE_ITEM,
    API_DATA_FIELD,
    API_STATUS_SUCCESS,
)
from app.repositories.sqlserver import SQLServerUnavailable
from app.routes.analytics_query_params import (
    AGROCHEMICAL_CATEGORY_QUERY,
    APPLICATION_STATUS_QUERY,
    DATE_FROM_QUERY,
    DATE_TO_QUERY,
    FIELD_NAME_QUERY,
    LIMIT_QUERY,
    MONTH_QUERY,
    MOVEMENT_TYPE_QUERY,
    ORDER_STATUS_QUERY,
    YEAR_QUERY,
)
from app.routes.analytics_responses import ANALYTICS_RESPONSES

logger = logging.getLogger("uvicorn")

RECOVERABLE_SERVICE_ERRORS = (
    PyMongoError,
    SQLServerUnavailable,
    ValidationError,
    ConnectionError,
    RuntimeError,
    ValueError,
    KeyError,
)


def _utc_timestamp() -> str:
    """Generate a UTC timestamp in the ISO-8601 format used by the API."""
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def _success_response(
    result_payload: Any, wrap_single_result: bool = False
) -> Dict[str, Any]:
    """Build the canonical success envelope for an analytics response."""
    response_records = (
        [result_payload]
        if wrap_single_result and isinstance(result_payload, dict)
        else result_payload
    )
    return {
        "status": API_STATUS_SUCCESS,
        "timestamp": _utc_timestamp(),
        "count": len(response_records) if isinstance(response_records, list) else API_COUNT_SINGLE_ITEM,
        API_DATA_FIELD: response_records,
    }


def _raise_bad_request(exc: Exception) -> None:
    """Raise the stable HTTP 400 validation error response."""
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"Parámetros inválidos: {exc}",
    ) from exc


def _raise_unavailable(exc: Exception) -> None:
    """Raise the stable HTTP 503 data-service unavailable response."""
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Servicio de datos no disponible.",
    ) from exc


def _raise_internal(exc: Exception, error_message: str) -> None:
    """Log an unexpected error and raise a sanitized HTTP 500 response."""
    logger.exception("Error al ejecutar indicador analítico: %s", error_message)
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=(
            f"{error_message}. No fue posible procesar la solicitud. "
            "Intente nuevamente o contacte al administrador."
        ),
    ) from exc


def _raise_service_error(exc: Exception, error_message: str) -> None:
    """Translate a service-layer exception into a safe HTTP response."""
    if isinstance(exc, (ValueError, ValidationError, KeyError)):
        _raise_bad_request(exc)
    if isinstance(exc, (ConnectionError, SQLServerUnavailable, PyMongoError)):
        _raise_unavailable(exc)
    _raise_internal(exc, error_message)


def _raise_not_found(message: str) -> None:
    """Raise the stable HTTP 404 empty-result response."""
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=message)


def _ensure_records_present(
    result_payload: Any, not_found_if_empty: bool, not_found_message: str
) -> None:
    """Raise HTTP 404 when an opt-in endpoint returns an empty collection."""
    empty_list = isinstance(result_payload, list) and not result_payload
    if not_found_if_empty and empty_list:
        _raise_not_found(not_found_message)


async def _invoke_service(service_method: Callable, error_message: str) -> Any:
    """Run one service method and translate only its expected failures."""
    try:
        return await service_method()
    except HTTPException:
        raise
    except RECOVERABLE_SERVICE_ERRORS as exc:
        _raise_service_error(exc, error_message)


async def _execute_analytics_endpoint(
    service_method: Callable,
    error_message: str,
    wrap_single_result: bool = False,
    not_found_if_empty: bool = False,
    not_found_message: str = "No se encontraron datos para los criterios solicitados.",
) -> Dict[str, Any]:
    """Coordinate service execution, empty-result policy, and response shaping."""
    result_payload = await _invoke_service(service_method, error_message)
    _ensure_records_present(result_payload, not_found_if_empty, not_found_message)
    return _success_response(result_payload, wrap_single_result)


__all__ = [
    "ANALYTICS_RESPONSES",
    "FIELD_NAME_QUERY",
    "AGROCHEMICAL_CATEGORY_QUERY",
    "APPLICATION_STATUS_QUERY",
    "ORDER_STATUS_QUERY",
    "DATE_FROM_QUERY",
    "DATE_TO_QUERY",
    "LIMIT_QUERY",
    "MONTH_QUERY",
    "YEAR_QUERY",
    "MOVEMENT_TYPE_QUERY",
    "_execute_analytics_endpoint",
    "_success_response",
]
