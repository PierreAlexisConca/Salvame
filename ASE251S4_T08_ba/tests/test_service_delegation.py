"""Unit tests proving every service method delegates to the repository facade."""

from unittest.mock import AsyncMock

import pytest

from app.repositories.analytics_repository import AnalyticsRepository
from app.services.analytics.analytics_service import AnalyticsService

SERVICE_METHODS = (
    "get_product_summary_by_category",
    "get_restock_alerts",
    "get_inventory_rotation",
    "get_highest_stock_value_products",
    "get_products_by_origin",
    "get_valued_stock_movements",
    "get_customer_kpis",
    "get_customers_by_country",
    "get_customers_by_type",
    "get_customers_by_city",
    "get_top_potential_customers",
    "get_customers_by_average_spending",
    "get_agrochemical_manufacturer_ranking",
    "get_agrochemicals_by_category",
    "get_senasa_expiration_alerts",
    "get_active_ingredients",
    "get_waiting_periods_by_category",
    "get_dosage_by_type",
    "get_orders_by_customer",
    "get_applications_by_period",
    "get_most_used_field_agrochemicals",
    "get_application_efficiency",
    "get_field_history",
)

RAW_RESULTS = {
    "get_inventory_rotation": {"products": [], "movements": []},
    "get_valued_stock_movements": {"products": [], "movements": []},
    "get_customer_kpis": {
        "total": 0,
        "active": 0,
        "inactive": 0,
        "countries": [],
        "customer_types": [],
    },
    "get_top_potential_customers": {"customers": [], "orders": []},
    "get_customers_by_average_spending": {"customers": [], "orders": []},
    "get_orders_by_customer": {"customers": [], "orders": []},
}


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize("method_name", SERVICE_METHODS)
async def test_service_methods_delegate_filters(monkeypatch, method_name: str) -> None:
    """Every service call forwards its filter object to the repository."""
    filter_object = object()
    repository_method = method_name.replace("get_", "aggregate_", 1)
    repo_mock = AsyncMock(return_value=RAW_RESULTS.get(method_name, []))
    monkeypatch.setattr(AnalyticsRepository, repository_method, repo_mock)

    service_output = await getattr(AnalyticsService, method_name)(filter_object)

    assert isinstance(service_output, (list, dict))
    if method_name == "get_senasa_expiration_alerts":
        assert repo_mock.await_args.args[0] is filter_object
        assert isinstance(repo_mock.await_args.args[1], str)
    else:
        repo_mock.assert_awaited_once_with(filter_object)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_product_origin_participation_is_built_in_service(monkeypatch) -> None:
    """Origin summaries group raw products and compute participation in services."""
    raw_products = [
        {"origen": "Ica", "stockActual": 10, "precioUnitario": 5.0},
        {"origen": "Ica", "stockActual": 10, "precioUnitario": 5.0},
        {"origen": "Ica", "stockActual": 10, "precioUnitario": 5.0},
        {"origen": "Lima", "stockActual": 10, "precioUnitario": 5.0},
    ]
    repo_mock = AsyncMock(return_value=raw_products)
    monkeypatch.setattr(AnalyticsRepository, "aggregate_products_by_origin", repo_mock)

    origin_rows = await AnalyticsService.get_products_by_origin()

    assert [row["participacion"] for row in origin_rows] == [75.0, 25.0]
    repo_mock.assert_awaited_once_with(None)
