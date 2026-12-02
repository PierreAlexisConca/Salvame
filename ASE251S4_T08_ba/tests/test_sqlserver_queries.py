"""Unit tests for the parameterized SQL Server raw-row query builders."""

from datetime import date

import pytest

from app.repositories.sqlserver import queries
from app.schemas.filter_schemas import AgrochemicalApplicationFilters

APPLICATION_PARAMS = ["HERBICIDE", "COMPLETED", "%Norte%", "2026-01-01", "2026-01-31"]


def _application_filters(limit: int = 20) -> AgrochemicalApplicationFilters:
    """Return a representative application filter object for SQL tests."""
    return AgrochemicalApplicationFilters(
        category="HERBICIDE",
        date_from=date(2026, 1, 1),
        date_to=date(2026, 1, 31),
        status="COMPLETED",
        field_name="Norte",
        limit=limit,
    )


@pytest.mark.unit
def test_inventory_query_default_window() -> None:
    """Inventory queries default to a ninety-day rolling window."""
    query, params = queries.get_inventory_rotation_query()
    assert "DATEADD(DAY, -90, GETDATE())" in query
    assert "GROUP BY" not in query
    assert not params


@pytest.mark.unit
def test_inventory_query_parameterizes_filters() -> None:
    """Explicit inventory bounds and movement types become parameters."""
    query, params = queries.get_inventory_rotation_query("2026-01-01", "2026-01-31", "OUT")
    assert "movement_date >= ?" in query
    assert "movement_type = ?" in query
    assert params == ["2026-01-01", "2026-01-31", "OUT"]


@pytest.mark.unit
def test_customer_and_detailed_order_queries() -> None:
    """Customer order builders select raw order columns without SQL grouping."""
    query, params = queries.get_customer_orders_query("2026-01-01", "2026-01-31", "DELIVERED")
    assert "customer_id" in query and "GROUP BY" not in query
    assert params == ["2026-01-01", "2026-01-31", "DELIVERED"]
    detailed, detail_params = queries.get_customer_orders_detailed_query(
        "2026-01-01", "2026-01-31", "DELIVERED"
    )
    assert "order_date" in detailed and "GROUP BY" not in detailed
    assert detail_params == ["2026-01-01", "2026-01-31", "DELIVERED"]


@pytest.mark.unit
def test_valued_movements_and_generic_query() -> None:
    """Valued movements and generic active-record queries select raw rows."""
    query, params = queries.get_stock_movements_valued_query("2026-01-01", "2026-01-31", "IN")
    assert "total_value" in query and "SUM(" not in query
    assert params == ["2026-01-01", "2026-01-31", "IN"]
    assert queries.get_active_records_query("products") == "SELECT * FROM products WHERE active = 1"


@pytest.mark.unit
def test_agrochemical_application_queries() -> None:
    """Static application queries include active filters and detail columns."""
    assert "WHERE active = 1" in queries.get_agrochemical_applications_query()
    assert "applied_dose" in queries.get_agrochemical_application_details_query()


@pytest.mark.unit
def test_applications_by_period_query() -> None:
    """Period queries add field, status and limit parameters in order."""
    filters = AgrochemicalApplicationFilters(
        date_from=date(2026, 1, 1),
        date_to=date(2026, 1, 31),
        status="COMPLETED",
        field_name="Norte",
        limit=15,
    )
    query, params = queries.get_applications_by_period_query(filters)
    assert "field_name LIKE ?" in query
    assert "FETCH NEXT ? ROWS ONLY" in query
    assert params == ["2026-01-01", "2026-01-31", "COMPLETED", "%Norte%", 15]


@pytest.mark.unit
def test_most_used_query_parameterizes_filters() -> None:
    """The most-used query selects raw detail columns with shared filter order."""
    query, params = queries.get_most_used_agrochemicals_query(_application_filters(12))
    assert "d.agrochemical_id" in query
    assert "AVG(" not in query and "SUM(" not in query
    assert params == APPLICATION_PARAMS


@pytest.mark.unit
def test_efficiency_query_parameterizes_filters() -> None:
    """The efficiency query returns raw detail rows without SQL aggregates."""
    query, params = queries.get_application_efficiency_query(_application_filters())
    assert "d.applied_dose" in query
    assert "STDEV(" not in query and "AVG(" not in query
    assert params == APPLICATION_PARAMS


@pytest.mark.unit
def test_field_history_query_parameterizes_filters() -> None:
    """The field-history query selects raw joined rows without SQL aggregates."""
    query, params = queries.get_field_history_query(_application_filters())
    assert "a.field_name" in query
    assert "COUNT(" not in query and "GROUP BY" not in query
    assert params == APPLICATION_PARAMS
