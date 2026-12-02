"""Utility functions for SQL Server repository operations."""

from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Callable, Dict, List

from app.config.business_constants import (
    DEFAULT_PAGINATION_LIMIT,
    DEFAULT_PAGINATION_OFFSET,
)
from app.database.serializers import serialize_row, serialize_value
from app.database.sqlserver import SQLServerConfig, build_connection_string


@dataclass(frozen=True)
class FetchContext:
    """Context shared by SQL Server fetch helpers.

    Attributes:
        availability_probe: Callable that reports whether SQL Server can be used.
        unavailable_exception: Exception type raised when the service is down.
        logger: Logger used to report unavailable-service warnings.
        warning_message: Message emitted when the service is unavailable.
        key_field: Optional row field used when callers index fetched rows.
    """

    availability_probe: Callable[[], bool]
    unavailable_exception: type[Exception]
    logger: Any
    warning_message: str
    key_field: str = ""


__all__ = [
    "FetchContext",
    "SQLServerConfig",
    "build_connection_string",
    "serialize_value",
    "serialize_row",
    "validate_query_safety",
    "build_pagination_query",
    "get_table_exists_query",
    "format_query_params",
    "fetch_sqlserver_rows",
    "fetch_sqlserver_indexed",
]


FORBIDDEN_SQL_KEYWORDS = (
    "INSERT",
    "UPDATE",
    "DELETE",
    "DROP",
    "CREATE",
    "ALTER",
    "TRUNCATE",
    "MERGE",
    "EXEC",
    "EXECUTE",
)


def _find_forbidden_keyword(normalized_query: str) -> str | None:
    """Return the first forbidden write keyword present in a query."""
    return next(
        (keyword for keyword in FORBIDDEN_SQL_KEYWORDS if keyword in normalized_query),
        None,
    )


def validate_query_safety(query: str) -> bool:
    """Validate that a SQL query contains no write or DDL keywords.

    Args:
        query: SQL statement to inspect before execution.

    Returns:
        True when the statement is read-only.

    Raises:
        ValueError: If any forbidden write keyword is detected.
    """
    normalized = " ".join(query.upper().split())
    keyword = _find_forbidden_keyword(normalized)
    if keyword:
        raise ValueError(
            "Write operations not allowed in SQL Server repository. "
            f"Found forbidden keyword: {keyword}"
        )
    return True


def build_pagination_query(
    base_query: str,
    offset: int = DEFAULT_PAGINATION_OFFSET,
    limit: int = DEFAULT_PAGINATION_LIMIT,
) -> str:
    """Append SQL Server OFFSET/FETCH pagination clauses to an ordered query.

    Args:
        base_query: Base SELECT query containing an ``ORDER BY`` clause.
        offset: Number of rows to skip before returning records.
        limit: Maximum number of rows to return.

    Returns:
        Paginated SQL Server SELECT statement.

    Raises:
        ValueError: If ``base_query`` does not contain ``ORDER BY``.
    """
    if "ORDER BY" not in base_query.upper():
        raise ValueError("Query must contain ORDER BY clause for pagination")
    return f"{base_query} OFFSET {offset} ROWS FETCH NEXT {limit} ROWS ONLY"


def get_table_exists_query(table_name: str) -> str:
    """Build a SQL query that checks whether a table exists in SQL Server.

    Args:
        table_name: Name of the target table to verify.

    Returns:
        SQL query counting matching table entries in ``INFORMATION_SCHEMA.TABLES``.
    """
    return (
        f"SELECT COUNT(*) as count FROM INFORMATION_SCHEMA.TABLES "
        f"WHERE TABLE_NAME = '{table_name}'"
    )


def format_query_params(query: str, params: List[Any]) -> str:
    """Interpolate positional SQL parameters for diagnostic logging only.

    Args:
        query: SQL query containing ``?`` placeholders.
        params: Ordered parameter values matching placeholders.

    Returns:
        Formatted query string for debugging logs.
    """
    formatted = query
    for param in params:
        replacement = f"'{param}'" if isinstance(param, str) else str(param)
        formatted = formatted.replace("?", replacement, 1)
    return formatted


def _ensure_sqlserver_available(context: FetchContext) -> bool:
    """Return whether SQL Server is available, logging a warning if not."""
    if context.availability_probe():
        return True
    context.logger.warning(context.warning_message)
    return False


async def _execute_fetch_method(
    context: FetchContext, fetch_method: Callable, *args: Any, **kwargs: Any
) -> List[Dict[str, Any]]:
    """Run a repository fetch method, degrading safely when unavailable."""
    try:
        return await fetch_method(*args, **kwargs)
    except context.unavailable_exception as exc:
        context.logger.warning("%s: %s", context.warning_message, exc)
        return []


async def fetch_sqlserver_rows(
    context: FetchContext, fetch_method: Callable, *args: Any, **kwargs: Any
) -> List[Dict[str, Any]]:
    """Fetch raw SQL Server row dictionaries when the connection is available.

    Args:
        context: Availability, logging, and error handling configuration.
        fetch_method: Async repository method returning row dictionaries.
        *args: Positional arguments forwarded to ``fetch_method``.
        **kwargs: Keyword arguments forwarded to ``fetch_method``.

    Returns:
        List of raw row dictionaries, or an empty list when unavailable.
    """
    if not _ensure_sqlserver_available(context):
        return []
    return await _execute_fetch_method(context, fetch_method, *args, **kwargs)


async def fetch_sqlserver_indexed(
    context: FetchContext, fetch_method: Callable, *args: Any, **kwargs: Any
) -> Dict[str, Dict[str, Any]]:
    """Fetch SQL Server rows and index them by the context's key field.

    Args:
        context: Availability, logging, and indexing configuration.
        fetch_method: Async repository method returning row dictionaries.
        *args: Positional arguments forwarded to ``fetch_method``.
        **kwargs: Keyword arguments forwarded to ``fetch_method``.

    Returns:
        Rows keyed by ``context.key_field``, or an empty dict when unavailable.
    """
    rows = await fetch_sqlserver_rows(context, fetch_method, *args, **kwargs)
    return {row[context.key_field]: row for row in rows}
