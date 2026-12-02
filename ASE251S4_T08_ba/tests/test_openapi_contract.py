"""OpenAPI metadata and HTTP error-handling contract tests."""

from datetime import date
from typing import Any

from fastapi import HTTPException
from httpx import AsyncClient
import pytest

from app.main import app
from app.services.analytics.analytics_service import AnalyticsService


def _capture_filters(monkeypatch: pytest.MonkeyPatch, method_name: str, payload: Any):
    """Replace one service method and capture the filter object passed to it."""
    captured: dict[str, Any] = {}

    async def fake_service(filters):
        captured["filters"] = filters
        return payload

    monkeypatch.setattr(AnalyticsService, method_name, staticmethod(fake_service))
    return captured


def _operations(schema: dict[str, Any]) -> list[dict[str, Any]]:
    """Return every documented HTTP operation from an OpenAPI schema."""
    return [
        operation
        for path_entry in schema["paths"].values()
        for operation in path_entry.values()
        if isinstance(operation, dict)
    ]


def _application_parameters() -> dict[str, dict[str, Any]]:
    """Return the application endpoint OpenAPI parameters indexed by name."""
    path = "/api/v1/analytics/agroquimicos/aplicaciones-periodo"
    params = app.openapi()["paths"][path]["get"]["parameters"]
    return {param["name"]: param for param in params}


@pytest.mark.unit
def test_openapi_lists_all_analytics_paths() -> None:
    """The generated schema documents exactly the 23 analytics endpoints."""
    paths = [path for path in app.openapi()["paths"] if path.startswith("/api/v1/analytics/")]
    assert len(paths) == 23


@pytest.mark.unit
def test_openapi_omits_422_and_keeps_documented_responses() -> None:
    """Validation errors are documented as 400, never as 422."""
    operations = _operations(app.openapi())
    assert all({"200", "400", "500"}.issubset(op["responses"]) for op in operations)
    assert all("422" not in op["responses"] for op in operations)


@pytest.mark.unit
def test_openapi_documents_enum_metadata() -> None:
    """Category and status parameters advertise their accepted values."""
    by_name = _application_parameters()
    assert by_name["category"]["schema"]["pattern"].startswith("^(HERBICIDE")
    assert by_name["status"]["schema"]["example"] == "COMPLETED"


@pytest.mark.unit
def test_openapi_documents_date_and_limit_metadata() -> None:
    """Date and limit parameters advertise their format and bounds."""
    by_name = _application_parameters()
    assert by_name["startDate"]["schema"]["format"] == "date"
    assert by_name["limit"]["schema"]["maximum"] == 100


@pytest.mark.unit
@pytest.mark.asyncio
async def test_endpoint_without_filters_returns_service_payload(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """An endpoint with no filters returns unpolluted service records."""
    payload = [{"agrochemicalName": "Glifosato", "frecuenciaUso": 3}]
    captured = _capture_filters(monkeypatch, "get_most_used_field_agrochemicals", payload)

    response = await client.get("/api/v1/analytics/agroquimicos/mas-utilizados-campo")

    assert response.status_code == 200
    assert response.json()["data"] == payload
    assert response.json()["count"] == 1
    assert captured["filters"].limit == 20


@pytest.mark.unit
@pytest.mark.asyncio
async def test_period_filters_reach_service(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Year and month query parameters reach the service as dates."""
    captured = _capture_filters(monkeypatch, "get_most_used_field_agrochemicals", [])

    response = await client.get(
        "/api/v1/analytics/agroquimicos/mas-utilizados-campo",
        params={"year": 2026, "month": 11},
    )

    assert response.status_code == 200
    assert captured["filters"].date_from == date(2026, 11, 1)
    assert captured["filters"].date_to == date(2026, 11, 30)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_category_and_limit_filters_reach_service(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Category and limit values reach the service unchanged."""
    captured = _capture_filters(monkeypatch, "get_most_used_field_agrochemicals", [])

    response = await client.get(
        "/api/v1/analytics/agroquimicos/mas-utilizados-campo",
        params={"category": "HERBICIDE", "limit": 5},
    )

    assert response.status_code == 200
    assert captured["filters"].category == "HERBICIDE"
    assert captured["filters"].limit == 5


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    "params",
    [
        {"month": 13, "year": 2026},
        {"month": 11},
        {"startDate": "2026-12-01", "endDate": "2026-11-01"},
        {"startDate": "no-es-una-fecha"},
        {"category": "INVALID"},
        {"limit": 0},
    ],
)
async def test_invalid_parameters_return_400(client: AsyncClient, params: dict[str, Any]) -> None:
    """Invalid query parameters map to the stable 400 message."""
    response = await client.get(
        "/api/v1/analytics/agroquimicos/aplicaciones-periodo", params=params
    )

    assert response.status_code == 400
    assert "Parámetros inválidos" in response.json()["detail"]


@pytest.mark.unit
@pytest.mark.asyncio
async def test_empty_collection_returns_200_with_zero_count(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Ordinary empty results remain a successful response with count zero."""
    _capture_filters(monkeypatch, "get_most_used_field_agrochemicals", [])

    response = await client.get("/api/v1/analytics/agroquimicos/mas-utilizados-campo")
    body = response.json()

    assert body["status"] == "success"
    assert body["count"] == 0
    assert body["data"] == []


@pytest.mark.unit
@pytest.mark.asyncio
async def test_specific_product_not_found_returns_404(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A requested product with no movement data yields the stable 404."""
    _capture_filters(monkeypatch, "get_inventory_rotation", [])

    response = await client.get(
        "/api/v1/analytics/inventario/rotacion",
        params={"productId": "650f1a2b3c4d5e6f7a8b9c01"},
    )

    assert response.status_code == 404
    assert "No se encontró" in response.json()["detail"]


@pytest.mark.unit
@pytest.mark.asyncio
async def test_server_error_is_sanitized(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Unexpected exceptions do not leak connection details."""

    async def failing(filters):
        del filters
        raise RuntimeError("password=super_secreto host=10.0.0.5")

    monkeypatch.setattr(
        AnalyticsService, "get_most_used_field_agrochemicals", staticmethod(failing)
    )
    response = await client.get("/api/v1/analytics/agroquimicos/mas-utilizados-campo")

    assert response.status_code == 500
    assert "super_secreto" not in response.json()["detail"]
    assert "10.0.0.5" not in response.json()["detail"]


@pytest.mark.unit
@pytest.mark.asyncio
async def test_database_connection_error_returns_503(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Connection failures map to the stable service-unavailable message."""

    async def failing(filters):
        del filters
        raise ConnectionError("mongodb://user:password@host")

    monkeypatch.setattr(AnalyticsService, "get_applications_by_period", staticmethod(failing))
    response = await client.get("/api/v1/analytics/agroquimicos/aplicaciones-periodo")

    assert response.status_code == 503
    assert response.json()["detail"] == "Servicio de datos no disponible."


@pytest.mark.unit
@pytest.mark.asyncio
async def test_service_http_exception_is_preserved(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Domain HTTP exceptions are re-raised instead of being wrapped."""

    async def failing(filters):
        del filters
        raise HTTPException(status_code=418, detail="teapot")

    monkeypatch.setattr(
        AnalyticsService, "get_most_used_field_agrochemicals", staticmethod(failing)
    )
    response = await client.get("/api/v1/analytics/agroquimicos/mas-utilizados-campo")

    assert response.status_code == 418
    assert response.json()["detail"] == "teapot"


@pytest.mark.unit
@pytest.mark.asyncio
async def test_senasa_expiry_period_reaches_repository_filter(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """SENASA year and month shortcuts reach the repository filter."""
    captured = _capture_filters(monkeypatch, "get_senasa_expiration_alerts", [])

    response = await client.get(
        "/api/v1/analytics/agroquimicos/vencimiento-senasa",
        params={"anioVencimiento": 2027, "mesVencimiento": 3},
    )

    assert response.status_code == 200
    assert captured["filters"].expiration_date_from == date(2027, 3, 1)
    assert captured["filters"].expiration_date_to == date(2027, 3, 31)
