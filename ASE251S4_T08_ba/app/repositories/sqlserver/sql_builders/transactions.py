"""Parameterized SQL builders for raw order and stock-movement rows."""

from typing import Any, Dict

from app.config.settings import settings
from app.repositories.sqlserver.sql_builders.common import (
    ACTIVE_RECORD_FILTER,
    INVENTORY_DEFAULT_WINDOW_SQL,
    _transaction_conditions,
)

_STOCK_MOVEMENTS_SQL = """
        SELECT product_id,
               movement_type,
               quantity,
               total_value,
               movement_date
        FROM {table}
        WHERE {where}
    """

_CUSTOMER_ORDERS_SQL = """
        SELECT customer_id,
               total,
               status,
               order_date
        FROM {table}
        WHERE {where}
    """


def _build_transaction_query(
    sql_template: str, table_name: str, criteria: Dict[str, Any]
) -> tuple[str, list]:
    """Build a parameterized raw-row query for orders or stock movements.

    Args:
        sql_template: SQL template containing table and WHERE placeholders.
        table_name: Target SQL Server table name from application settings.
        criteria: Filter criteria dictionary passed to ``_transaction_conditions``.

    Returns:
        Tuple containing the formatted SQL query and ordered parameter list.
    """
    clauses, params = _transaction_conditions(criteria)
    query = sql_template.format(table=table_name, where=" AND ".join(clauses))
    return query, params


def _movement_criteria(
    date_from: str | None,
    date_to: str | None,
    movement_type: str | None,
    default_window: str | None = None,
) -> Dict[str, Any]:
    """Build the shared criteria mapping for movement-history queries."""
    criteria: Dict[str, Any] = {
        "date_field": "movement_date",
        "date_from": date_from,
        "date_to": date_to,
        "movement_type": movement_type,
    }
    if default_window is not None:
        criteria["default_window"] = default_window
    return criteria


def get_inventory_rotation_query(
    date_from: str | None = None,
    date_to: str | None = None,
    movement_type: str | None = None,
) -> tuple[str, list]:
    """Return the parameterized query for inventory rotation movement rows.

    Args:
        date_from: Optional inclusive ISO start date.
        date_to: Optional inclusive ISO end date.
        movement_type: Optional movement direction (``IN`` or ``OUT``).

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    criteria = _movement_criteria(date_from, date_to, movement_type, INVENTORY_DEFAULT_WINDOW_SQL)
    return _build_transaction_query(
        _STOCK_MOVEMENTS_SQL, settings.SQLSERVER_MOVEMENTS_TABLE, criteria
    )


def get_customer_orders_query(
    date_from: str | None = None,
    date_to: str | None = None,
    status: str | None = None,
) -> tuple[str, list]:
    """Return the parameterized query for customer order rows.

    Args:
        date_from: Optional inclusive ISO start date.
        date_to: Optional inclusive ISO end date.
        status: Optional order workflow status.

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    return _build_transaction_query(
        _CUSTOMER_ORDERS_SQL,
        settings.SQLSERVER_ORDERS_TABLE,
        {"date_field": "order_date", "date_from": date_from, "date_to": date_to, "status": status},
    )


def get_stock_movements_valued_query(
    date_from: str | None = None,
    date_to: str | None = None,
    movement_type: str | None = None,
) -> tuple[str, list]:
    """Return the parameterized query for valued stock movement rows.

    Args:
        date_from: Optional inclusive ISO start date.
        date_to: Optional inclusive ISO end date.
        movement_type: Optional movement direction (``IN`` or ``OUT``).

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    criteria = _movement_criteria(date_from, date_to, movement_type)
    return _build_transaction_query(
        _STOCK_MOVEMENTS_SQL, settings.SQLSERVER_MOVEMENTS_TABLE, criteria
    )


def get_active_records_query(table_name: str) -> str:
    """Return a simple active-record query for a trusted table name.

    Args:
        table_name: Trusted SQL Server table identifier.

    Returns:
        SQL query filtering active records.
    """
    return f"SELECT * FROM {table_name} WHERE {ACTIVE_RECORD_FILTER}"


def get_customer_orders_detailed_query(
    date_from: str | None = None,
    date_to: str | None = None,
    status: str | None = None,
) -> tuple[str, list]:
    """Return the parameterized query for detailed customer order rows.

    Args:
        date_from: Optional inclusive ISO start date.
        date_to: Optional inclusive ISO end date.
        status: Optional order workflow status.

    Returns:
        Tuple containing the SQL query and ordered parameter list.
    """
    return get_customer_orders_query(date_from=date_from, date_to=date_to, status=status)
