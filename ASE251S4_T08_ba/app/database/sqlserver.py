"""SQL Server connection management for the database layer.

The module owns connection configuration, serialization and query execution.
Repository modules call :func:`fetch_all`; no business rules belong here.
"""

import asyncio
import logging
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Any, Sequence

from app.config.settings import settings
from app.database.serializers import serialize_value

logger = logging.getLogger("uvicorn")

try:
    import pyodbc

    PYODBC_AVAILABLE = True
except ImportError:
    pyodbc = None
    PYODBC_AVAILABLE = False


class SQLServerUnavailable(RuntimeError):
    """Raised when SQL Server is disabled, unconfigured or unreachable."""


@dataclass(frozen=True)
class SQLServerConfig:
    """Connection parameters required to reach a SQL Server instance.

    Attributes:
        driver: Installed ODBC driver name.
        host: SQL Server hostname or IP address.
        port: TCP port number for SQL Server.
        database: Target database name.
        user: Database login username.
        password: Login password supplied from settings.
    """

    driver: str
    host: str
    port: int
    database: str
    user: str
    password: str


def _security_flags(encrypt: bool, trust_certificate: bool) -> tuple[str, str]:
    """Translate boolean connection options into ODBC yes/no values."""
    return ("yes" if encrypt else "no", "yes" if trust_certificate else "no")


def _format_connection_string(config: SQLServerConfig, encrypt_str: str, trust_str: str) -> str:
    """Render the ordered ODBC key/value pairs for one connection."""
    return (
        f"DRIVER={{{config.driver}}};"
        f"SERVER={config.host},{config.port};"
        f"DATABASE={config.database};"
        f"UID={config.user};"
        f"PWD={config.password};"
        f"Encrypt={encrypt_str};"
        f"TrustServerCertificate={trust_str};"
    )


def build_connection_string(
    config: SQLServerConfig,
    encrypt: bool = False,
    trust_certificate: bool = True,
) -> str:
    """Build an ODBC connection string from a validated configuration object.

    Args:
        config: SQLServerConfig with driver, host, port, database, user, and password.
        encrypt: Whether to use encrypted connections. Defaults to False.
        trust_certificate: Whether to trust server certificate. Defaults to True.

    Returns:
        str: Formatted ODBC connection string ready for pyodbc.
    """
    encrypt_str, trust_str = _security_flags(encrypt, trust_certificate)
    return _format_connection_string(config, encrypt_str, trust_str)


def is_sqlserver_available() -> bool:
    """Return whether SQL Server access is enabled and its driver is installed.

    Returns:
        True when ``SQLSERVER_ENABLED`` is enabled and ``pyodbc`` is importable.
    """
    return bool(settings.SQLSERVER_ENABLED and PYODBC_AVAILABLE)


def get_connection_string() -> str:
    """Build the ODBC connection string from application settings.

    Returns:
        Formatted ODBC connection string ready for ``pyodbc.connect``.
    """
    config = SQLServerConfig(
        driver=settings.SQLSERVER_DRIVER,
        host=settings.SQLSERVER_HOST,
        port=settings.SQLSERVER_PORT,
        database=settings.SQLSERVER_DATABASE,
        user=settings.SQLSERVER_USER,
        password=settings.SQLSERVER_PASSWORD,
    )
    return build_connection_string(config)


def _ensure_sqlserver_enabled() -> None:
    """Reject query execution when SQL Server cannot be reached."""
    if not settings.SQLSERVER_ENABLED:
        raise SQLServerUnavailable("SQL Server disabled (SQLSERVER_ENABLED=false)")
    if not PYODBC_AVAILABLE:
        raise SQLServerUnavailable("pyodbc package not installed")


def _serialize_rows(cursor: Any) -> list[dict[str, Any]]:
    """Convert a DB cursor result into JSON-serializable dictionaries."""
    columns = [column[0] for column in cursor.description]
    return [
        {column: serialize_value(value) for column, value in zip(columns, row)}
        for row in cursor.fetchall()
    ]


def _fetch_all_sync(query: str, params: Sequence[Any]) -> list[dict[str, Any]]:
    """Execute a SELECT statement and return serialized rows."""
    _ensure_sqlserver_enabled()
    with pyodbc.connect(get_connection_string(), timeout=settings.SQLSERVER_TIMEOUT) as connection:
        cursor = connection.cursor()
        cursor.execute(query, tuple(params))
        return _serialize_rows(cursor)


async def fetch_all(query: str, params: Sequence[Any] | None = None) -> list[dict[str, Any]]:
    """Run a read-only SQL query asynchronously off the event loop.

    Args:
        query: Parameterized SQL ``SELECT`` statement.
        params: Optional positional parameter values.

    Returns:
        List of serialized row dictionaries.

    Raises:
        SQLServerUnavailable: If SQL Server is disabled or pyodbc is missing.
    """
    return await asyncio.to_thread(_fetch_all_sync, query, params or ())


sql_fetch_all = fetch_all

__all__ = [
    "SQLServerConfig",
    "SQLServerUnavailable",
    "build_connection_string",
    "fetch_all",
    "sql_fetch_all",
    "is_sqlserver_available",
    "get_connection_string",
]
