"""Unit tests for every validation branch in the analytics filter schemas."""

from datetime import date

import pytest
from pydantic import ValidationError

from app.schemas.filter_schemas import (
    AgrochemicalApplicationFilters,
    AgrochemicalFilters,
    OrderFilters,
    PeriodFilters,
    ProductFilters,
    StockMovementFilters,
)

INVALID_FILTERS = (
    (PeriodFilters, {"month": 11}),
    (ProductFilters, {"precioMin": 10, "precioMax": 1}),
    (ProductFilters, {"stockMin": 10, "stockMax": 1}),
    (AgrochemicalFilters, {"category": "UNKNOWN"}),
    (AgrochemicalFilters, {"carenciaMin": 10, "carenciaMax": 1}),
    (AgrochemicalFilters, {"dosisMin": 10, "dosisMax": 1}),
    (
        AgrochemicalFilters,
        {"fechaVencimientoDesde": date(2026, 2, 1), "fechaVencimientoHasta": date(2026, 1, 1)},
    ),
    (OrderFilters, {"status": "UNKNOWN"}),
    (OrderFilters, {"montoMin": 10, "montoMax": 1}),
    (StockMovementFilters, {"tipoMovimiento": "UNKNOWN"}),
    (AgrochemicalApplicationFilters, {"status": "UNKNOWN"}),
    (AgrochemicalApplicationFilters, {"category": "UNKNOWN"}),
)


@pytest.mark.unit
@pytest.mark.parametrize(("model", "values"), INVALID_FILTERS)
def test_invalid_filters_raise_validation_error(model, values):
    """Each documented range and enumeration rejects invalid input."""
    with pytest.raises(ValidationError):
        model(**values)


@pytest.mark.unit
def test_year_only_period_uses_calendar_bounds():
    """A year without a month expands to the full calendar year."""
    filters = PeriodFilters(year=2026)

    assert filters.date_from == date(2026, 1, 1)
    assert filters.date_to == date(2026, 12, 31)


@pytest.mark.unit
def test_year_with_explicit_end_date_intersects_bounds():
    """An explicit end date narrows the year-long range."""
    filters = PeriodFilters(year=2026, date_to=date(2026, 6, 30))

    assert filters.date_from == date(2026, 1, 1)
    assert filters.date_to == date(2026, 6, 30)


@pytest.mark.unit
def test_blank_strings_are_normalized():
    """Whitespace around optional strings is removed during validation."""
    customer = OrderFilters(status=" delivered ")
    application = AgrochemicalApplicationFilters(
        status="completed", category="herbicide", field_name="  Norte  "
    )

    assert customer.status == "DELIVERED"
    assert application.status == "COMPLETED"
    assert application.category == "HERBICIDE"
    assert application.field_name == "Norte"
