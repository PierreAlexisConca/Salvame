"""Shared OpenAPI response declarations for analytics endpoints."""

from typing import Any, Dict

from fastapi import status

from app.schemas.analytics_schema import ErrorResponseModel

ANALYTICS_RESPONSES: Dict[int, Dict[str, Any]] = {
    status.HTTP_200_OK: {
        "description": (
            "Consulta ejecutada. `data` puede ser una lista vacía cuando no hay registros."
        ),
        "content": {
            "application/json": {
                "example": {
                    "status": "success",
                    "timestamp": "2026-11-21T12:00:00Z",
                    "count": 1,
                    "records": [{"indicador": "valor real desde la fuente de datos"}],
                }
            }
        },
    },
    status.HTTP_400_BAD_REQUEST: {
        "model": ErrorResponseModel,
        "description": (
            "Parámetros inválidos: fecha, month, rango, enumeración o límites fuera de rango."
        ),
    },
    status.HTTP_404_NOT_FOUND: {
        "model": ErrorResponseModel,
        "description": "No se encontró el recurso o el indicador solicitado.",
    },
    status.HTTP_500_INTERNAL_SERVER_ERROR: {
        "model": ErrorResponseModel,
        "description": "Error interno del servidor. El detalle nunca expone credenciales.",
    },
    status.HTTP_503_SERVICE_UNAVAILABLE: {
        "model": ErrorResponseModel,
        "description": "La base de datos requerida no está disponible.",
    },
}

__all__ = ["ANALYTICS_RESPONSES"]
