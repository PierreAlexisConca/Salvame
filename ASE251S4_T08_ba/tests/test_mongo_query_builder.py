"""Unit tests for the MongoDB filter-to-pipeline builders."""

from datetime import date
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.repositories import mongo_query_builder as builder
from app.schemas.filter_schemas import (
    AgrochemicalFilters,
    CustomerFilters,
    ProductFilters,
    StockMovementFilters,
)


@pytest.mark.unit
def test_product_match_stage_without_filters():
    """An unfiltered product stage only requires an active record."""
    assert builder.build_product_match_stage() == {"$expr": {"$eq": [builder._FIELD_ACTIVE, True]}}


@pytest.mark.unit
def test_product_match_stage_with_all_filters():
    """Every product filter becomes one expression condition."""
    filters = ProductFilters(
        category="Fertilizantes",
        origin="Nacional",
        minimum_price=1,
        maximum_price=99,
        minimum_stock=2,
        maximum_stock=50,
    )
    stage = builder.build_product_match_stage(filters)
    assert len(stage["$expr"]["$and"]) == 7


@pytest.mark.unit
def test_customer_match_stage_variants():
    """Customer matching supports inactive records and bilingual fields."""
    assert builder.build_customer_match_stage() == {"active": True}
    filtered = builder.build_customer_match_stage(
        CustomerFilters(country="Perú", city="Lima", customer_type="VIP", active=False)
    )
    assert filtered["$and"][0]["active"] is False
    assert len(filtered["$and"]) == 3


@pytest.mark.unit
def test_customer_kpi_match_variants():
    """KPI matching omits the active flag and combines all compatibility clauses."""
    assert not builder.build_customer_kpi_match(None)
    match = builder.build_customer_kpi_match(
        CustomerFilters(country="Perú", city="Lima", customer_type="VIP")
    )
    assert len(match["$and"]) == 3


@pytest.mark.unit
def test_append_or_clause_merges_existing_and_branches():
    """OR clauses are appended to an existing AND list when one is present."""
    clause = {"$or": [{"a": 1}]}
    assert builder._append_or_clause({}, clause) == clause
    existing = {"$and": [{"b": 2}]}
    builder._append_or_clause(existing, clause)
    assert len(existing["$and"]) == 2


def _agrochemical_filters():
    """Return a fully populated agrochemical filter object."""
    return AgrochemicalFilters(
        category="HERBICIDE",
        manufacturer="Bayer",
        active_ingredient="Glifosato",
        minimum_waiting_period=1,
        maximum_waiting_period=30,
        minimum_dose=0.5,
        maximum_dose=5.0,
        expiration_date_from=date(2027, 1, 1),
        expiration_date_to=date(2027, 3, 31),
    )


@pytest.mark.unit
def test_agrochemical_match_stage_default():
    """An unfiltered agrochemical stage only requires an active record."""
    assert builder.build_agrochemical_match_stage() == {"active": True}


@pytest.mark.unit
def test_agrochemical_match_stage_text_clauses():
    """Category and manufacturer filters use exact and regex predicates."""
    match = builder.build_agrochemical_match_stage(_agrochemical_filters())

    assert match["category"] == "HERBICIDE"
    assert match["manufacturer"]["$options"] == "i"
    assert match["activeIngredient"]["$options"] == "i"


@pytest.mark.unit
def test_agrochemical_match_stage_numeric_and_date_clauses():
    """Ranges become MongoDB comparison operators."""
    match = builder.build_agrochemical_match_stage(_agrochemical_filters())

    assert match["waitingPeriodDays"] == {"$gte": 1, "$lte": 30}
    assert match["maxDose"] == {"$gte": 0.5, "$lte": 5.0}
    assert match["registrationExpiry"]["$lte"] == "2027-03-31"


@pytest.mark.unit
def test_range_bounds_supports_each_endpoint():
    """Range bounds can be open at either end."""
    assert builder._range_bounds(1, None) == {"$gte": 1}
    assert builder._range_bounds(None, 5) == {"$lte": 5}


@pytest.mark.unit
def test_active_product_stock_and_id_match():
    """Low-stock and hybrid joins use the expected active-product predicates."""
    assert len(builder.build_active_product_stock_match()["$expr"]["$and"]) == 2
    filters = ProductFilters(category="Semillas", minimum_price=1, maximum_price=10)
    assert len(builder.build_active_product_stock_match(filters)["$expr"]["$and"]) == 5
    assert "$id" not in builder.build_active_product_id_match(None)
    movement = StockMovementFilters(product_id="650f1a2b3c4d5e6f7a8b9c01")
    assert builder.build_active_product_id_match(movement)["_id"] == {
        "$eq": "650f1a2b3c4d5e6f7a8b9c01"
    }


def _database_with_products():
    """Return a database double listing only the legacy products name."""
    database = MagicMock()
    database.list_collection_names = AsyncMock(return_value=["productos"])
    return database


@pytest.mark.unit
@pytest.mark.asyncio
async def test_products_collection_prefers_existing_name():
    """The product helper selects the available legacy collection name."""
    database = _database_with_products()

    assert builder.products_collection is not None
    assert await builder.products_collection(database) is database["productos"]


@pytest.mark.unit
@pytest.mark.asyncio
async def test_other_collections_fall_back_to_canonical_names():
    """Other helpers fall back to canonical collection names."""
    database = _database_with_products()

    assert await builder.customers_collection(database) is database["customers"]
    assert await builder.agrochemicals_collection(database) is database["agrochemicals"]
    assert await builder.get_collection_by_name(database, "orders", "pedidos") is database["orders"]
