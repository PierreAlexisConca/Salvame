"""Unit tests for the SQL Server repository query orchestration."""

from datetime import date
from unittest.mock import AsyncMock

import pytest

from app.repositories.sqlserver import sqlserver_repository as repository
from app.schemas.filter_schemas import (
    AgrochemicalApplicationFilters,
    CustomerFilters,
    OrderFilters,
    StockMovementFilters,
)


def _transaction_case(method, filter_type, keyword, value):
    """Build one date-range method/filter/expected-parameter case."""
    filters = filter_type(
        date_from=date(2026, 1, 1),
        date_to=date(2026, 1, 31),
        **{keyword: value},
    )
    return method, filters, ["2026-01-01", "2026-01-31", value]


def _cases():
    """Return transaction method, filter, and expected-parameter combinations."""
    methods = repository.SQLServerRepository
    return [
        _transaction_case(methods.get_inventory_rotation, StockMovementFilters, "movement_type", "OUT"),
        _transaction_case(methods.get_stock_movements_valued, StockMovementFilters, "movement_type", "IN"),
        _transaction_case(methods.get_customer_orders, CustomerFilters, "status", "DELIVERED"),
        _transaction_case(methods.get_customer_orders_detailed, OrderFilters, "status", "DELIVERED"),
    ]


def _application_cases():
    """Return application method, filter, and expected-parameter combinations."""
    filters = AgrochemicalApplicationFilters(
        date_from=date(2026, 1, 1),
        date_to=date(2026, 1, 31),
        status="COMPLETED",
        field_name="Norte",
        category="HERBICIDE",
        limit=15,
    )
    expected = ["HERBICIDE", "COMPLETED", "%Norte%", "2026-01-01", "2026-01-31"]
    return [
        (
            repository.SQLServerRepository.get_applications_by_period,
            filters,
            ["2026-01-01", "2026-01-31", "COMPLETED", "%Norte%", 15],
        ),
        (repository.SQLServerRepository.get_most_used_agrochemicals, filters, expected),
        (repository.SQLServerRepository.get_application_efficiency, filters, expected),
        (repository.SQLServerRepository.get_field_history, filters, expected),
    ]


@pytest.mark.unit
@pytest.mark.asyncio
async def test_repository_methods_pass_filters_to_queries(monkeypatch) -> None:
    """Every method delegates to fetch_all with parameterized SQL."""
    fetch = AsyncMock(return_value=[{"ok": 1}])
    monkeypatch.setattr(repository, "fetch_all", fetch)
    for method, filters, expected in _cases() + _application_cases():
        fetch.reset_mock()
        assert await method(filters) == [{"ok": 1}]
        query, params = fetch.await_args.args
        assert "SELECT" in query
        assert params == expected


@pytest.mark.unit
@pytest.mark.asyncio
async def test_repository_methods_support_absent_filters(monkeypatch) -> None:
    """Every method also supports being called without a filter object."""
    fetch = AsyncMock(return_value=[])
    monkeypatch.setattr(repository, "fetch_all", fetch)
    defaults = {
        repository.SQLServerRepository.get_inventory_rotation: [],
        repository.SQLServerRepository.get_stock_movements_valued: [],
        repository.SQLServerRepository.get_customer_orders: [],
        repository.SQLServerRepository.get_customer_orders_detailed: [],
        repository.SQLServerRepository.get_applications_by_period: [20],
        repository.SQLServerRepository.get_most_used_agrochemicals: [],
        repository.SQLServerRepository.get_application_efficiency: [],
        repository.SQLServerRepository.get_field_history: [],
    }
    for method, expected in defaults.items():
        fetch.reset_mock()
        assert await method() == []
        assert fetch.await_args.args[1] == expected
