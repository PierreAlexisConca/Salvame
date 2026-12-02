"""Unit tests for hybrid repository branches not exercised by endpoint tests."""

from unittest.mock import AsyncMock, MagicMock

import pytest

from app.repositories import (
    analytics_applications as applications,
    analytics_customers as customers,
    analytics_orders as orders,
    analytics_products as products,
)
from app.repositories.sqlserver import SQLServerUnavailable
from app.schemas.filter_schemas import OrderFilters, StockMovementFilters


def _collection_with_rows(rows):
    """Return a Mongo collection double containing the given rows."""
    cursor = MagicMock()
    cursor.to_list = AsyncMock(return_value=rows)
    collection = MagicMock()
    collection.find = MagicMock(return_value=cursor)
    return collection


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("available", "error", "expected"),
    [
        (False, None, []),
        (True, None, [{"ok": 1}]),
        (True, SQLServerUnavailable("down"), []),
    ],
)
async def test_application_fetch_rows_branches(monkeypatch, available, error, expected) -> None:
    """Application SQL rows are skipped when unavailable and sanitized on failure."""
    method = AsyncMock(side_effect=error) if error else AsyncMock(return_value=[{"ok": 1}])
    monkeypatch.setattr(applications, "is_sqlserver_available", lambda: available)

    assert await applications._fetch_rows(method, None, "warn") == expected


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    "method_name",
    [
        "aggregate_applications_by_period",
        "aggregate_most_used_field_agrochemicals",
        "aggregate_application_efficiency",
        "aggregate_field_history",
    ],
)
async def test_application_aggregates_return_raw_sql_rows(monkeypatch, method_name) -> None:
    """Application repositories return raw SQL rows for the service to shape."""
    rows = [{"category": "HERBICIDE"}]
    fetch = AsyncMock(return_value=rows)
    monkeypatch.setattr(applications, "_fetch_rows", fetch)
    method = getattr(applications.ApplicationsRepository, method_name)

    assert await method() == rows
    assert fetch.await_count == 1


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("available", "error", "expected"),
    [
        (False, None, []),
        (True, None, [{"customer_id": "c1", "total": 10}]),
        (True, SQLServerUnavailable("down"), []),
    ],
)
async def test_detailed_order_rows_branches(monkeypatch, available, error, expected) -> None:
    """Detailed order rows are skipped when SQL Server cannot serve them."""
    rows = [{"customer_id": "c1", "total": 10}]
    method = AsyncMock(side_effect=error) if error else AsyncMock(return_value=rows)
    monkeypatch.setattr(orders, "is_sqlserver_available", lambda: available)
    monkeypatch.setattr(orders.SQLServerRepository, "get_customer_orders_detailed", method)

    assert await orders._fetch_detailed_order_rows(None) == expected


@pytest.mark.unit
@pytest.mark.asyncio
async def test_orders_aggregate_builds_customer_bundle(monkeypatch) -> None:
    """Customer order aggregates pair Mongo customers with raw SQL Server rows."""
    order_rows = [{"customer_id": "c1", "total": 10}]
    monkeypatch.setattr(orders, "_fetch_detailed_order_rows", AsyncMock(return_value=order_rows))
    monkeypatch.setattr(
        orders, "customers_collection", AsyncMock(return_value=_collection_with_rows([]))
    )
    monkeypatch.setattr(orders, "get_database", lambda: MagicMock())

    bundle = await orders.OrdersRepository.aggregate_orders_by_customer(
        OrderFilters(customer_id="650f1a2b3c4d5e6f7a8b9c01")
    )

    assert bundle == {"customers": [], "orders": order_rows}


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("available", "error", "expected"),
    [
        (False, None, []),
        (True, None, [{"customer_id": "c1", "total": 10}]),
        (True, SQLServerUnavailable("down"), []),
    ],
)
async def test_customer_order_rows_branches(monkeypatch, available, error, expected) -> None:
    """Customer order rows are skipped when SQL Server cannot serve them."""
    rows = [{"customer_id": "c1", "total": 10}]
    method = AsyncMock(side_effect=error) if error else AsyncMock(return_value=rows)
    monkeypatch.setattr(customers, "is_sqlserver_available", lambda: available)
    monkeypatch.setattr(customers.SQLServerRepository, "get_customer_orders", method)

    assert await customers._fetch_order_rows(None, "warn") == expected


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    "method_name",
    ["aggregate_top_potential_customers", "aggregate_customers_by_average_spending"],
)
async def test_customer_hybrid_aggregates_run(monkeypatch, method_name) -> None:
    """Customer potential and spending aggregates return raw dual-source bundles."""
    monkeypatch.setattr(customers, "_fetch_order_rows", AsyncMock(return_value=[]))
    monkeypatch.setattr(
        customers, "customers_collection", AsyncMock(return_value=_collection_with_rows([]))
    )
    monkeypatch.setattr(customers, "get_database", lambda: MagicMock())

    bundle = await getattr(customers.CustomersRepository, method_name)()

    assert bundle == {"customers": [], "orders": []}


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("available", "error", "expected"),
    [
        (False, None, []),
        (True, None, [{"product_id": "p1", "quantity": 2}]),
        (True, SQLServerUnavailable("down"), []),
    ],
)
async def test_movement_rows_branches(monkeypatch, available, error, expected) -> None:
    """Movement rows are skipped when SQL Server cannot serve them."""
    rows = [{"product_id": "p1", "quantity": 2}]
    method = AsyncMock(side_effect=error) if error else AsyncMock(return_value=rows)
    monkeypatch.setattr(products, "is_sqlserver_available", lambda: available)

    assert await products._fetch_movement_rows(method, None, "warn") == expected


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize(
    "method_name",
    ["aggregate_inventory_rotation", "aggregate_valued_stock_movements"],
)
async def test_product_hybrid_aggregates_run(monkeypatch, method_name) -> None:
    """Product hybrid aggregates return raw products paired with movement rows."""
    monkeypatch.setattr(products, "_fetch_movement_rows", AsyncMock(return_value=[]))
    monkeypatch.setattr(
        products, "products_collection", AsyncMock(return_value=_collection_with_rows([]))
    )
    monkeypatch.setattr(products, "get_database", lambda: MagicMock())

    bundle = await getattr(products.ProductsRepository, method_name)(
        StockMovementFilters(product_id="650f1a2b3c4d5e6f7a8b9c01")
    )

    assert bundle == {"products": [], "movements": []}
