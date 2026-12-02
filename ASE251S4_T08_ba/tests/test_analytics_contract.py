"""Contract tests for dynamic analytics parameters and query parameterization."""

from datetime import date

import pytest
from pydantic import ValidationError

from app.repositories.sqlserver.queries import (
    get_applications_by_period_query,
    get_customer_orders_query,
    get_inventory_rotation_query,
    get_most_used_agrochemicals_query,
)
from app.schemas.filter_schemas import (
    AgrochemicalApplicationFilters,
    AgrochemicalFilters,
)


@pytest.mark.unit
def test_year_and_month_are_normalized_to_inclusive_dates() -> None:
    """Year and month shortcuts become inclusive calendar dates."""
    filters = AgrochemicalApplicationFilters(year=2026, month=11)

    assert filters.date_from == date(2026, 11, 1)
    assert filters.date_to == date(2026, 11, 30)


@pytest.mark.unit
def test_year_month_intersection_and_explicit_range_validation() -> None:
    """Explicit dates intersect year/month bounds and invalid pairs fail."""
    filters = AgrochemicalFilters(
        expiration_year=2027,
        expiration_month=3,
        expiration_date_from=date(2027, 3, 10),
    )

    assert filters.expiration_date_from == date(2027, 3, 10)
    assert filters.expiration_date_to == date(2027, 3, 31)
    with pytest.raises(ValidationError):
        AgrochemicalApplicationFilters(month=11)


@pytest.mark.unit
def test_inventory_builder_parameterizes_filters() -> None:
    """Inventory dates and movement types stay out of the SQL text."""
    query, params = get_inventory_rotation_query(
        date_from="2026-01-01",
        date_to="2026-12-31",
        movement_type="OUT",
    )

    assert "movement_date >= ?" in query
    assert "movement_type = ?" in query
    assert "GROUP BY" not in query
    assert params == ["2026-01-01", "2026-12-31", "OUT"]


@pytest.mark.unit
def test_customer_order_builder_parameterizes_filters() -> None:
    """Customer order filters are passed as ordered query parameters."""
    query, params = get_customer_orders_query(
        date_from="2026-01-01",
        date_to="2026-12-31",
        status="DELIVERED",
    )

    assert "status = ?" in query
    assert "GROUP BY" not in query
    assert params == ["2026-01-01", "2026-12-31", "DELIVERED"]


@pytest.mark.unit
def test_application_builder_escapes_user_values() -> None:
    """A hostile field name is bound as a LIKE parameter, never interpolated."""
    filters = AgrochemicalApplicationFilters(
        date_from=date(2026, 1, 1),
        field_name="IN' OR 1=1",
        limit=5,
    )
    query, params = get_applications_by_period_query(filters)

    assert "IN' OR 1=1" not in query
    assert "FETCH NEXT ? ROWS ONLY" in query
    assert params == ["2026-01-01", "%IN' OR 1=1%", 5]


@pytest.mark.unit
def test_most_used_builder_parameterizes_filters() -> None:
    """Most-used agrochemical raw-row queries keep ordered filter parameters."""
    filters = AgrochemicalApplicationFilters(
        category="HERBICIDE",
        status="COMPLETED",
        field_name="Norte",
        limit=10,
    )
    query, params = get_most_used_agrochemicals_query(filters)

    assert "d.category = ?" in query
    assert "a.status = ?" in query
    assert "a.field_name LIKE ?" in query
    assert "GROUP BY" not in query
    assert params == ["HERBICIDE", "COMPLETED", "%Norte%"]
