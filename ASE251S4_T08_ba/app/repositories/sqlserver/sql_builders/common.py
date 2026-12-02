"""Shared SQL predicates and criteria for SQL Server query builders."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Dict, List

from app.config.business_constants import (
    DEFAULT_SQL_LIMIT,
    INVENTORY_ROTATION_PERIOD_DAYS,
)

if TYPE_CHECKING:
    from app.schemas.application_filters import AgrochemicalApplicationFilters

ACTIVE_RECORD_FILTER = "active = 1"
ACTIVE_APPLICATION_FILTER = f"a.{ACTIVE_RECORD_FILTER}"
EXCLUSIVE_END_DATE_SQL = "DATEADD(DAY, 1, ?)"
INVENTORY_DEFAULT_WINDOW_SQL = (
    f"movement_date >= DATEADD(DAY, -{INVENTORY_ROTATION_PERIOD_DAYS}, GETDATE())"
)


def _iso_date(value: Any) -> str | None:
    """Convert a date filter into an ISO-8601 string when present."""
    return value.isoformat() if value else None


def _append_condition(
    clauses: list[str], params: list[object], condition: str, value: object
) -> None:
    """Append a parameterized SQL predicate only when its value is present."""
    if value is None:
        return
    clauses.append(condition)
    params.append(value)


def _like_value(value: str | None) -> str | None:
    """Build a SQL LIKE pattern for a partial-match text filter."""
    return f"%{value}%" if value else None


def _append_date_bounds(
    clauses: List[str],
    params: List[object],
    date_field: str,
    criteria: Dict[str, Any],
    default_window: str | None = None,
) -> None:
    """Append shared inclusive-start and exclusive-end date predicates."""
    _append_condition(clauses, params, f"{date_field} >= ?", criteria.get("date_from"))
    if default_window and not criteria.get("date_from") and not criteria.get("date_to"):
        clauses.append(default_window)
    _append_condition(
        clauses, params, f"{date_field} < {EXCLUSIVE_END_DATE_SQL}", criteria.get("date_to")
    )


def _transaction_conditions(criteria: Dict[str, Any]) -> tuple[List[str], List[object]]:
    """Build active-record predicates shared by order and movement queries."""
    clauses = [ACTIVE_RECORD_FILTER]
    params: List[object] = []
    _append_date_bounds(
        clauses, params, criteria["date_field"], criteria, criteria.get("default_window")
    )
    _append_condition(clauses, params, "status = ?", criteria.get("status"))
    _append_condition(clauses, params, "movement_type = ?", criteria.get("movement_type"))
    return clauses, params


def _criteria(filters: AgrochemicalApplicationFilters | None) -> Dict[str, Any]:
    """Extract normalized SQL criteria from an application filter schema."""
    if not filters:
        return {
            "category": None,
            "status": None,
            "field_name": None,
            "date_from": None,
            "date_to": None,
            "limit": DEFAULT_SQL_LIMIT,
        }
    return {
        "category": filters.category,
        "status": filters.status,
        "field_name": filters.field_name,
        "date_from": _iso_date(filters.date_from),
        "date_to": _iso_date(filters.date_to),
        "limit": filters.limit or DEFAULT_SQL_LIMIT,
    }


def _application_conditions(
    clauses: List[str], params: List[object], criteria: Dict[str, Any]
) -> None:
    """Append shared filter predicates for application analytics queries."""
    _append_condition(clauses, params, "d.category = ?", criteria["category"])
    _append_condition(clauses, params, "a.status = ?", criteria["status"])
    _append_condition(
        clauses, params, "a.field_name LIKE ?", _like_value(criteria["field_name"])
    )
    _append_date_bounds(clauses, params, "a.application_date", criteria)
