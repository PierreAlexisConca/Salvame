"""Integration tests for the analytics repository facade."""

import pytest

from app.repositories.analytics_repository import AnalyticsRepository

AGGREGATION_METHODS = (
    "aggregate_product_summary_by_category",
    "aggregate_restock_alerts",
    "aggregate_inventory_rotation",
    "aggregate_highest_stock_value_products",
    "aggregate_products_by_origin",
    "aggregate_valued_stock_movements",
    "aggregate_customer_kpis",
    "aggregate_customers_by_country",
    "aggregate_customers_by_type",
    "aggregate_customers_by_city",
    "aggregate_top_potential_customers",
    "aggregate_customers_by_average_spending",
    "aggregate_agrochemical_manufacturer_ranking",
    "aggregate_agrochemicals_by_category",
    "aggregate_senasa_expiration_alerts",
    "aggregate_active_ingredients",
    "aggregate_waiting_periods_by_category",
    "aggregate_dosage_by_type",
    "aggregate_orders_by_customer",
    "aggregate_applications_by_period",
    "aggregate_most_used_field_agrochemicals",
    "aggregate_application_efficiency",
    "aggregate_field_history",
)


@pytest.mark.unit
@pytest.mark.asyncio
@pytest.mark.parametrize("method_name", AGGREGATION_METHODS)
async def test_aggregation_method_returns_expected_container(method_name: str) -> None:
    """Every facade method returns a list or a bundle/KPI dictionary."""
    repository_output = await getattr(AnalyticsRepository, method_name)()
    assert isinstance(repository_output, (list, dict))


@pytest.mark.unit
@pytest.mark.asyncio
async def test_customer_kpis_return_raw_counts() -> None:
    """The repository returns raw KPI counts for the service to shape."""
    raw_counts = await AnalyticsRepository.aggregate_customer_kpis()
    assert set(raw_counts) >= {"total", "active", "inactive", "countries", "customer_types"}
