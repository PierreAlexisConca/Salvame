"""Public SQL Server repository API.

Connection management lives in :mod:`app.database.sqlserver`; this package
exposes query builders, serialization utilities and the repository facade used
by domain repositories.
"""

from app.repositories.sqlserver.sqlserver_repository import (
    SQLServerUnavailable,
    fetch_all,
    is_sqlserver_available,
)
from app.repositories.sqlserver.queries import (
    get_inventory_rotation_query,
    get_customer_orders_query,
    get_customer_orders_detailed_query,
    get_stock_movements_valued_query,
    get_active_records_query,
)
from app.repositories.sqlserver.utils import (
    SQLServerConfig,
    serialize_value,
    serialize_row,
    build_connection_string,
    validate_query_safety,
    build_pagination_query,
    get_table_exists_query,
    format_query_params,
)

__all__ = [
    "SQLServerUnavailable",
    "fetch_all",
    "is_sqlserver_available",
    "get_inventory_rotation_query",
    "get_customer_orders_query",
    "get_customer_orders_detailed_query",
    "get_stock_movements_valued_query",
    "get_active_records_query",
    "SQLServerConfig",
    "serialize_value",
    "serialize_row",
    "build_connection_string",
    "validate_query_safety",
    "build_pagination_query",
    "get_table_exists_query",
    "format_query_params",
]
