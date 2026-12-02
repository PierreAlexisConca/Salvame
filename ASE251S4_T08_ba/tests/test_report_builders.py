"""Unit tests for the pure report-shaping and service calculation helpers."""

import pytest

from app.services.analytics import report_builders as builders


@pytest.mark.unit
def test_as_float_covers_fallbacks() -> None:
    """Float parsing substitutes stable values for missing or invalid inputs."""
    assert builders.as_float("2.5") == 2.5
    assert builders.as_float(None) == 0.0
    assert builders.as_float("bad", 9.0) == 9.0


@pytest.mark.unit
def test_optional_float_and_text_helpers() -> None:
    """Optional numbers and text values keep the API representation."""
    assert builders.optional_float(1.236) == 1.24
    assert builders.optional_float(0) is None
    assert builders.as_text("value") == "value"
    assert builders.as_text(None) == ""


@pytest.mark.unit
def test_participation_and_kpis() -> None:
    """Participation and KPI builders compute documented percentages."""
    rows = [{"totalProductos": 1}, {"totalProductos": 3}]
    builders.add_participation(rows)
    assert [row["participacion"] for row in rows] == [25.0, 75.0]
    builders.add_participation([], "missing")
    kpis = builders.build_kpis(4, 3, 1, ["PE", "CL"], ["VIP"])
    assert kpis["tasaActividad"] == 75.0 and kpis["totalPaises"] == 2


def _inventory_products() -> list[dict]:
    """Return representative product rows for hybrid join tests."""
    return [
        {"id": "p1", "codigo": "P1", "nombre": "One", "category": "C", "stockActual": 10},
        {"id": "p2", "codigo": "P2", "nombre": "Two", "category": "C", "stockActual": 0},
    ]


@pytest.mark.unit
def test_rotation_and_valued_movement_builders_from_raw_rows() -> None:
    """Rotation and balance builders aggregate raw SQL Server movement rows."""
    raw_movements = [
        {"product_id": "p1", "movement_type": "IN", "quantity": 2, "total_value": 10.0, "movement_date": "2026-10-01"},
        {"product_id": "p1", "movement_type": "OUT", "quantity": 5, "total_value": 40.0, "movement_date": "2026-10-15"},
    ]
    rotation = builders.build_rotation_rows(_inventory_products(), raw_movements)
    valued = builders.build_stock_movement_rows(_inventory_products(), raw_movements)
    assert [row["id"] for row in rotation] == ["p1", "p2"]
    assert rotation[0]["rotacion"] == 0.5
    assert rotation[0]["clasificacionRotacion"] == "MEDIA"
    assert valued[0]["valorNeto"] == -30.0
    assert valued[0]["estadoBalance"] == "DEFICIT"


@pytest.mark.unit
def test_customer_potential_and_segment_builders() -> None:
    """Customer potential rows aggregate raw orders, score, rank, and segment."""
    customers = [{"_id": "c1", "cliente": "One"}, {"_id": "c2", "cliente": "Two"}]
    raw_orders = [
        {"customer_id": "c1", "total": 60.0, "status": "DELIVERED", "order_date": "2026-01-01"},
        {"customer_id": "c1", "total": 40.0, "status": "DELIVERED", "order_date": "2026-01-05"},
    ]
    rows = builders.build_customer_potential_rows(customers, raw_orders)
    assert rows[0]["customerId"] == "c1"
    assert rows[0]["indicePotencial"] == 2100.0
    assert rows[0]["segmentoPotencial"] == "BAJO"
    segments = builders.group_customer_amounts(customers, raw_orders)
    assert [row["rangoGasto"] for row in segments] == ["BAJO"]


@pytest.mark.unit
def test_customer_order_rows_and_amount_filters() -> None:
    """Order rows compute fulfillment rates from raw rows and honor predicates."""
    amount_filter = type("FilterStub", (), {"minimum_amount": 5, "maximum_amount": 200})()
    customers = [{"customerId": "c1", "codigo": "C1", "cliente": "One", "country": "PE", "city": "Lima"}]
    raw_orders = [
        {"customer_id": "c1", "total": 60.0, "status": "DELIVERED", "order_date": "2026-01-01"},
        {"customer_id": "c1", "total": 40.0, "status": "CANCELLED", "order_date": "2026-01-02"},
    ]
    rows = builders.build_customer_order_rows(
        customers, raw_orders, lambda _, amount: builders.matches_amount_filters(amount_filter, amount)
    )
    assert rows[0]["tasaCumplimiento"] == 50.0
    assert rows[0]["primerPedido"] == "2026-01-01"


@pytest.mark.unit
def test_alert_and_unit_enrichers() -> None:
    """Alert and dosage enrichers append the expected business labels."""
    assert builders.enrich_restock_alerts([{"stockActual": 0}])[0]["nivelRiesgo"] == "CRITICO"
    assert builders.enrich_expiration_alerts([{"daysToExpire": 10}])[0]["estadoAlerta"] == "URGENTE"
    assert builders.enrich_dosage_units([{"category": "FERTILIZER"}])[0]["unidadMedida"] == "kg/ha"


@pytest.mark.unit
def test_application_service_aggregations() -> None:
    """Most-used, efficiency, and field history aggregate raw SQL rows in services."""
    raw_details = [
        {
            "agrochemical_id": "ag1", "agrochemical_name": "Glifo", "category": "HERBICIDE",
            "application_id": 1, "applied_dose": 2.0, "treated_area_hectares": 10.0,
            "total_cost": 100.0, "unit_measure": "L/ha",
        },
        {
            "agrochemical_id": "ag1", "agrochemical_name": "Glifo", "category": "HERBICIDE",
            "application_id": 2, "applied_dose": 4.0, "treated_area_hectares": 10.0,
            "total_cost": 200.0, "unit_measure": "L/ha",
        },
    ]
    most_used = builders.build_most_used_rows(raw_details, limit=5)
    efficiency = builders.build_efficiency_rows(raw_details)
    assert most_used[0]["frecuenciaUso"] == 2 and most_used[0]["dosisPromedio"] == 3.0
    assert efficiency[0]["numeroAplicaciones"] == 2 and efficiency[0]["desviacionDosis"] == 1.41


@pytest.mark.unit
def test_field_history_deduplicates_applications_per_field() -> None:
    """Field history counts unique applications and distinct categories per field."""
    joined_rows = [
        {"application_id": 1, "field_name": "Norte", "area_hectares": 10.0, "total_cost": 100.0, "application_date": "2026-01-01", "category": "HERBICIDE"},
        {"application_id": 1, "field_name": "Norte", "area_hectares": 10.0, "total_cost": 100.0, "application_date": "2026-01-01", "category": "FUNGICIDE"},
    ]
    history = builders.build_field_history_rows(joined_rows)
    assert history[0]["totalAplicaciones"] == 1
    assert history[0]["hectareasTratadas"] == 10.0
    assert history[0]["categoriasDiferentes"] == 2
