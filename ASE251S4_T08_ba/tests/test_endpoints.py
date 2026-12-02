"""HTTP smoke tests for all analytics endpoints."""

import pytest
from httpx import AsyncClient

from app.services.analytics.analytics_service import AnalyticsService

BASE_URL = "/api/v1/analytics"

ENDPOINTS = (
    ("productos/resumen-category", "get_product_summary_by_category"),
    ("inventario/alerta-reabastecimiento", "get_restock_alerts"),
    ("productos/mayor-valor-stock", "get_highest_stock_value_products"),
    ("productos/por-origen", "get_products_by_origin"),
    ("inventario/rotacion", "get_inventory_rotation"),
    ("inventario/movimientos-valorados", "get_valued_stock_movements"),
    ("clientes/kpis", "get_customer_kpis"),
    ("clientes/por-country", "get_customers_by_country"),
    ("clientes/por-tipo", "get_customers_by_type"),
    ("clientes/por-city", "get_customers_by_city"),
    ("clientes/top-potencial", "get_top_potential_customers"),
    ("clientes/gasto-promedio", "get_customers_by_average_spending"),
    ("agroquimicos/ranking-fabricantes", "get_agrochemical_manufacturer_ranking"),
    ("agroquimicos/por-category", "get_agrochemicals_by_category"),
    ("agroquimicos/vencimiento-senasa", "get_senasa_expiration_alerts"),
    ("agroquimicos/ingredientes-activos", "get_active_ingredients"),
    ("agroquimicos/carencia-por-category", "get_waiting_periods_by_category"),
    ("agroquimicos/dosificacion-por-tipo", "get_dosage_by_type"),
    ("pedidos/por-cliente", "get_orders_by_customer"),
    ("agroquimicos/aplicaciones-periodo", "get_applications_by_period"),
    ("agroquimicos/mas-utilizados-campo", "get_most_used_field_agrochemicals"),
    ("agroquimicos/eficiencia-aplicaciones", "get_application_efficiency"),
    ("agroquimicos/historial-campo", "get_field_history"),
)

PAYLOAD = [{"indicador": "valor real desde la fuente de datos"}]


def _mock_service(monkeypatch: pytest.MonkeyPatch, service_method: str) -> None:
    """Replace one service method with a deterministic payload."""

    async def fake_service(*args: object, **kwargs: object) -> object:
        del args, kwargs
        return PAYLOAD

    monkeypatch.setattr(AnalyticsService, service_method, staticmethod(fake_service))


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(("path", "service_method"), ENDPOINTS)
async def test_endpoint_returns_http_200(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch, path: str, service_method: str
) -> None:
    """Every documented endpoint is reachable over real HTTP."""
    _mock_service(monkeypatch, service_method)

    response = await client.get(f"{BASE_URL}/{path}")

    assert response.status_code == 200


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(("path", "service_method"), ENDPOINTS)
async def test_endpoint_returns_success_envelope(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch, path: str, service_method: str
) -> None:
    """Every endpoint returns the documented success envelope."""
    _mock_service(monkeypatch, service_method)

    response = await client.get(f"{BASE_URL}/{path}")
    body = response.json()

    assert set(body) == {"status", "timestamp", "count", "data"}
    assert body["status"] == "success"
    assert body["count"] == 1
    assert body["data"] == PAYLOAD
