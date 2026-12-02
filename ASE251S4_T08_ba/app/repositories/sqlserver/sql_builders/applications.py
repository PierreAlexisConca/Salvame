"""Parameterized SQL builders for agrochemical application row retrieval."""

from app.config.settings import settings
from app.repositories.sqlserver.sql_builders.common import (
    ACTIVE_APPLICATION_FILTER,
    ACTIVE_RECORD_FILTER,
    _append_condition,
    _append_date_bounds,
    _application_conditions,
    _criteria,
    _like_value,
)
from app.schemas.application_filters import AgrochemicalApplicationFilters

_APPLICATIONS_SQL = """
        SELECT id,
               application_number,
               field_name,
               area_hectares,
               application_date,
               responsible,
               temperature_celsius,
               humidity_percentage,
               wind_conditions,
               status,
               remarks,
               total_products,
               total_cost,
               active,
               created_at,
               updated_at
        FROM {table}
        WHERE {active_filter}
    """

_APPLICATION_DETAILS_SQL = """
        SELECT id,
               application_id,
               agrochemical_id,
               agrochemical_name,
               category,
               applied_dose,
               unit_measure,
               treated_area_hectares,
               unit_cost,
               total_cost,
               remark,
               created_at
        FROM {table}
    """

_APPLICATIONS_BY_PERIOD_SQL = """
        SELECT id,
               application_number,
               field_name,
               area_hectares,
               application_date,
               responsible,
               temperature_celsius,
               humidity_percentage,
               wind_conditions,
               status,
               total_products,
               total_cost
        FROM {table}
        WHERE {where}
        ORDER BY application_date DESC
        OFFSET 0 ROWS FETCH NEXT ? ROWS ONLY
    """

_MOST_USED_SQL = """
        SELECT d.agrochemical_id,
               d.agrochemical_name,
               d.category,
               d.application_id,
               d.applied_dose,
               d.treated_area_hectares,
               d.total_cost,
               d.unit_measure
        FROM {details_table} d
        INNER JOIN {applications_table} a ON d.application_id = a.id
        WHERE {where}
    """

_EFFICIENCY_SQL = """
        SELECT d.category,
               d.application_id,
               d.applied_dose,
               d.treated_area_hectares,
               d.total_cost
        FROM {details_table} d
        INNER JOIN {applications_table} a ON d.application_id = a.id
        WHERE {where}
    """

_FIELD_HISTORY_SQL = """
        SELECT a.id AS application_id,
               a.field_name,
               a.area_hectares,
               a.total_cost,
               a.application_date,
               d.category
        FROM {applications_table} a
        LEFT JOIN {details_table} d ON a.id = d.application_id
        WHERE {where}
    """


def _build_joined_application_query(
    sql_template: str, filters: AgrochemicalApplicationFilters | None
) -> tuple[str, list]:
    """Build a parameterized query joining applications and application details.

    Args:
        sql_template: Parameterized SQL template containing table and WHERE tokens.
        filters: Optional validated application filter object.

    Returns:
        Tuple containing the formatted SQL query and ordered parameter list.
    """
    clauses = [ACTIVE_APPLICATION_FILTER]
    params: list[object] = []
    _application_conditions(clauses, params, _criteria(filters))
    query = sql_template.format(
        details_table=settings.SQLSERVER_APPLICATION_DETAILS_TABLE,
        applications_table=settings.SQLSERVER_APPLICATIONS_TABLE,
        where=" AND ".join(clauses),
    )
    return query, params


def get_agrochemical_applications_query() -> str:
    """Return the query for active agrochemical applications.

    Returns:
        SQL query selecting active application records.
    """
    return _APPLICATIONS_SQL.format(
        table=settings.SQLSERVER_APPLICATIONS_TABLE, active_filter=ACTIVE_RECORD_FILTER
    )


def get_agrochemical_application_details_query() -> str:
    """Return the query for agrochemical application detail rows.

    Returns:
        SQL query selecting application detail records.
    """
    return _APPLICATION_DETAILS_SQL.format(table=settings.SQLSERVER_APPLICATION_DETAILS_TABLE)


def get_applications_by_period_query(
    filters: AgrochemicalApplicationFilters | None = None,
) -> tuple[str, list]:
    """Return the parameterized query for applications filtered by period.

    Args:
        filters: Optional application period, status, field name, and limit filters.

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    criteria = _criteria(filters)
    clauses = [ACTIVE_RECORD_FILTER]
    params: list[object] = []
    _append_date_bounds(clauses, params, "application_date", criteria)
    _append_condition(clauses, params, "status = ?", criteria["status"])
    _append_condition(clauses, params, "field_name LIKE ?", _like_value(criteria["field_name"]))
    params.append(criteria["limit"])
    query = _APPLICATIONS_BY_PERIOD_SQL.format(
        table=settings.SQLSERVER_APPLICATIONS_TABLE, where=" AND ".join(clauses)
    )
    return query, params


def get_most_used_agrochemicals_query(
    filters: AgrochemicalApplicationFilters | None = None,
) -> tuple[str, list]:
    """Return the parameterized raw-row query for applied agrochemical details.

    Args:
        filters: Optional category, status, field name, and period filters.

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    return _build_joined_application_query(_MOST_USED_SQL, filters)


def get_application_efficiency_query(
    filters: AgrochemicalApplicationFilters | None = None,
) -> tuple[str, list]:
    """Return the parameterized raw-row query for efficiency calculations.

    Args:
        filters: Optional category, status, field name, and period filters.

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    return _build_joined_application_query(_EFFICIENCY_SQL, filters)


def get_field_history_query(
    filters: AgrochemicalApplicationFilters | None = None,
) -> tuple[str, list]:
    """Return the parameterized raw-row query for field application history.

    Args:
        filters: Optional category, status, field name, and period filters.

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    return _build_joined_application_query(_FIELD_HISTORY_SQL, filters)
