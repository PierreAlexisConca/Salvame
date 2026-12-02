"""Unit tests for the pure business-metric helpers."""

from datetime import date, datetime, timedelta, timezone

import pytest

from app.services.analytics import metrics


@pytest.mark.unit
@pytest.mark.parametrize(
    ("current", "minimum", "expected"),
    [(0, 10, "CRITICO"), (4, 10, "ALTO"), (5, 10, "MEDIO"), (12, 10, "MEDIO")],
)
def test_classify_stock_risk(current: int, minimum: int, expected: str) -> None:
    """Stock risk follows the configured critical and high thresholds."""
    assert metrics.classify_stock_risk(current, minimum) == expected


@pytest.mark.unit
@pytest.mark.parametrize(
    ("value", "expected"),
    [(1.0, "ALTA"), (0.3, "MEDIA"), (0.29, "BAJA")],
)
def test_classify_rotation(value: float, expected: str) -> None:
    """Rotation classification covers every configured threshold."""
    assert metrics.classify_rotation(value) == expected


@pytest.mark.unit
@pytest.mark.parametrize(
    ("amount", "expected"),
    [(50000.0, "VIP"), (15000.0, "ALTO"), (5000.0, "MEDIO"), (100.0, "BAJO")],
)
def test_classify_customer_potential(amount: float, expected: str) -> None:
    """Customer segments cover the VIP, high, medium and low bands."""
    assert metrics.classify_customer_potential(amount) == expected


@pytest.mark.unit
@pytest.mark.parametrize(
    ("days", "expected"),
    [(30, "URGENTE"), (31, "ATENCION"), (90, "ATENCION"), (91, "PROXIMAMENTE")],
)
def test_classify_expiration_alert(days: int, expected: str) -> None:
    """SENASA alerts cover urgent, attention and upcoming windows."""
    assert metrics.classify_expiration_alert(days) == expected


@pytest.mark.unit
def test_classify_balance_and_unit() -> None:
    """Balance and dose-unit helpers return their stable labels."""
    assert metrics.classify_balance(1) == "SUPERAVIT"
    assert metrics.classify_balance(-1) == "DEFICIT"
    assert metrics.get_unit_for_category("FERTILIZER") == "kg/ha"
    assert metrics.get_unit_for_category("HERBICIDE") == "L/ha"


@pytest.mark.unit
def test_rate_and_statistics_helpers() -> None:
    """Rate and statistics helpers compute rounded metrics and guard edge cases."""
    assert metrics.calculate_rotation(10, 4) == 2.5
    assert metrics.calculate_activity_rate(1, 4) == 25.0
    assert metrics.calculate_fulfillment_rate(2, 4) == 50.0
    assert metrics.calculate_potential_index(100.0, 2) == 2100.0
    assert metrics.calculate_average([2.0, 4.0]) == 3.0
    assert metrics.calculate_sample_stdev([2.0, 4.0]) == 1.41
    assert metrics.calculate_sample_stdev([2.0]) is None
    assert metrics.calculate_rotation(10, 0) == 0
    assert metrics.calculate_activity_rate(1, 0) == 0.0


@pytest.mark.unit
def test_days_since_and_days_until() -> None:
    """Date delta helpers handle ISO strings, dates, datetimes, and invalid values."""
    past = datetime.now(timezone.utc) - timedelta(days=3)
    future = date.today() + timedelta(days=10)
    assert metrics.days_since(past) == 3
    assert metrics.days_since(past.isoformat().replace("+00:00", "Z")) == 3
    assert metrics.days_since(None) == 0
    assert metrics.days_until(future.isoformat()) == 10
    assert metrics.days_until("invalid") == 0


@pytest.mark.unit
def test_segment_totals_skips_empty_segments_and_sorts_them() -> None:
    """Segment summaries omit empty groups and preserve business ordering."""
    totals = {"VIP": [60000.0], "ALTO": [], "MEDIO": [5000.0, 7000.0], "BAJO": [100.0]}
    segments = metrics.segment_totals(totals, 4)
    assert [row["rangoGasto"] for row in segments] == ["VIP", "MEDIO", "BAJO"]
    assert segments[1]["montoPromedioSegmento"] == 6000.0
    assert segments[1]["porcentaje"] == 50.0
    assert not metrics.segment_totals({"BAJO": []}, 0)


@pytest.mark.unit
def test_limit_and_format_helpers() -> None:
    """Limiting and formatting helpers preserve the API-facing representations."""
    customer_rows = [{"value": index} for index in range(35)]
    assert len(metrics.limit_top_customers(customer_rows)) == 30
    assert metrics.format_date("2026-01-01") == "2026-01-01"
    assert metrics.format_date(None) == ""
