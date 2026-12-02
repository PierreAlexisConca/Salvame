"""Unit tests for SQL Server execution and serialization internals."""

from datetime import date
from decimal import Decimal
from unittest.mock import MagicMock

import pytest

from app.config.settings import settings
from app.database import sqlserver
from app.repositories.sqlserver import utils


@pytest.mark.unit
@pytest.mark.parametrize(("enabled", "available", "expected"), [(True, True, True), (False, True, False), (True, False, False)])
def test_is_sqlserver_available_reflects_flags(monkeypatch, enabled, available, expected):
    """SQL Server is usable only when enabled and the driver is installed."""
    monkeypatch.setattr(settings, "SQLSERVER_ENABLED", enabled)
    monkeypatch.setattr(sqlserver, "PYODBC_AVAILABLE", available)

    assert sqlserver.is_sqlserver_available() is expected


@pytest.mark.unit
def test_get_connection_string_uses_settings(monkeypatch):
    """The ODBC connection string is built from the configured settings."""
    monkeypatch.setattr(settings, "SQLSERVER_DRIVER", "Driver")
    monkeypatch.setattr(settings, "SQLSERVER_HOST", "host")
    monkeypatch.setattr(settings, "SQLSERVER_PORT", 1433)
    monkeypatch.setattr(settings, "SQLSERVER_DATABASE", "db")
    monkeypatch.setattr(settings, "SQLSERVER_USER", "user")
    monkeypatch.setattr(settings, "SQLSERVER_PASSWORD", "secret")

    assert "SERVER=host,1433" in sqlserver.get_connection_string()
    assert "PWD=secret" in sqlserver.get_connection_string()


@pytest.mark.unit
@pytest.mark.parametrize(("enabled", "available", "message"), [(False, True, "disabled"), (True, False, "pyodbc")])
def test_fetch_requires_enabled_driver(monkeypatch, enabled, available, message):
    """Fetching rejects disabled access and a missing driver."""
    monkeypatch.setattr(settings, "SQLSERVER_ENABLED", enabled)
    monkeypatch.setattr(sqlserver, "PYODBC_AVAILABLE", available)

    with pytest.raises(sqlserver.SQLServerUnavailable, match=message):
        sqlserver._fetch_all_sync("SELECT 1", ())


@pytest.mark.unit
def test_fetch_all_sync_serializes_cursor_rows(monkeypatch):
    """Query rows are converted into JSON-safe dictionaries."""
    cursor = MagicMock()
    cursor.description = [("id",), ("amount",), ("created",)]
    cursor.fetchall.return_value = [(1, Decimal("2.5"), date(2026, 1, 2))]
    connection = MagicMock()
    connection.__enter__.return_value.cursor.return_value = cursor
    connect = MagicMock(return_value=connection)
    monkeypatch.setattr(settings, "SQLSERVER_ENABLED", True)
    monkeypatch.setattr(sqlserver, "PYODBC_AVAILABLE", True)
    monkeypatch.setattr(sqlserver, "get_connection_string", lambda: "conn")
    monkeypatch.setattr(sqlserver.pyodbc, "connect", connect)

    rows = sqlserver._fetch_all_sync("SELECT ?", (7,))

    assert rows == [{"id": 1, "amount": 2.5, "created": "2026-01-02"}]
    cursor.execute.assert_called_once_with("SELECT ?", (7,))


@pytest.mark.unit
@pytest.mark.asyncio
async def test_fetch_all_runs_sync_helper_off_thread(monkeypatch):
    """The async facade delegates to the synchronous helper."""
    calls = []

    def fake_sync(query, params):
        calls.append((query, params))
        return [{"ok": True}]

    monkeypatch.setattr(sqlserver, "_fetch_all_sync", fake_sync)

    assert await sqlserver.fetch_all("SELECT 1") == [{"ok": True}]
    assert calls == [("SELECT 1", ())]


@pytest.mark.unit
def test_serialize_row_maps_columns_to_values():
    """Utility serialization maps SQL column names to Python values."""
    assert utils.serialize_row((Decimal("1.5"), "x"), ["amount", "name"]) == {
        "amount": 1.5,
        "name": "x",
    }


@pytest.mark.unit
def test_format_query_params_replaces_placeholders():
    """The debug-only formatter substitutes strings and numbers in order."""
    query = "SELECT * FROM t WHERE a = ? AND b = ?"
    assert utils.format_query_params(query, ["x", 3]) == (
        "SELECT * FROM t WHERE a = 'x' AND b = 3"
    )
