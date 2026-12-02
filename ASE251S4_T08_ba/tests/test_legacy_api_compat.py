"""Compatibility tests for historical Spanish routes and query aliases."""

import pytest
from httpx import AsyncClient

from app.services.analytics.analytics_service import AnalyticsService

BASE_URL = "/api/v1/analytics"

LEGACY_PATHS = (
    ("productos/resumen-categoria", "get_product_summary_by_category"),
    ("clientes/por-pais", "get_customers_by_country"),
    ("clientes/por-ciudad", "get_customers_by_city"),
    ("agroquimicos/por-categoria", "get_agrochemicals_by_category"),
    ("agroquimicos/carencia-por-categoria", "get_waiting_periods_by_category"),
)


async def _capture_filters(
    monkeypatch: pytest.MonkeyPatch, service_method: str
) -> dict[str, object]:
    """Replace one service method and capture the filters it receives."""
    captured: dict[str, object] = {}

    async def fake_service(filters: object = None) -> list[object]:
        captured["filters"] = filters
        return []

    monkeypatch.setattr(AnalyticsService, service_method, staticmethod(fake_service))
    return captured


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(("path", "service_method"), LEGACY_PATHS)
async def test_legacy_spanish_paths_still_resolve(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
    path: str,
    service_method: str,
) -> None:
    """Historical routes remain callable without duplicating the public schema."""
    await _capture_filters(monkeypatch, service_method)

    response = await client.get(f"{BASE_URL}/{path}")

    assert response.status_code == 200


@pytest.mark.unit
@pytest.mark.asyncio
async def test_legacy_spanish_query_keys_are_translated(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Historical query names populate the current validated filter model."""
    captured = await _capture_filters(monkeypatch, "get_applications_by_period")

    response = await client.get(
        f"{BASE_URL}/agroquimicos/aplicaciones-periodo?anio=2026&categoria=HERBICIDE"
    )

    assert response.status_code == 200
    filters = captured["filters"]
    assert getattr(filters, "year") == 2026
    assert getattr(filters, "category") == "HERBICIDE"
