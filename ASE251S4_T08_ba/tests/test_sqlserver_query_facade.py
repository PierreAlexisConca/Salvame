"""Regression tests for the stable SQL query facade."""

import pytest

from app.repositories.sqlserver import queries

QUERY_BUILDERS = (
    "get_inventory_rotation_query",
    "get_customer_orders_query",
    "get_customer_orders_detailed_query",
    "get_stock_movements_valued_query",
    "get_active_records_query",
    "get_agrochemical_applications_query",
    "get_agrochemical_application_details_query",
    "get_applications_by_period_query",
    "get_most_used_agrochemicals_query",
    "get_application_efficiency_query",
    "get_field_history_query",
)


@pytest.mark.unit
@pytest.mark.parametrize("builder", QUERY_BUILDERS)
def test_query_facade_preserves_public_builders(builder: str) -> None:
    """Domain splitting does not remove any documented query builder."""
    assert callable(getattr(queries, builder))
