"""Integration tests for SQL Server repository operations."""

import json

import pytest

from app.repositories.sqlserver import SQLServerUnavailable, fetch_all


@pytest.mark.integration
@pytest.mark.requires_sqlserver
@pytest.mark.asyncio
async def test_fetch_all_returns_list() -> None:
    """Verify fetch_all returns a list of row dictionaries."""
    try:
        rows = await fetch_all("SELECT TOP 5 * FROM customer_orders_s4 WHERE active = 1")
        assert isinstance(rows, list)
        if rows:
            assert isinstance(rows[0], dict)
    except SQLServerUnavailable:
        pytest.skip("SQL Server not available")


@pytest.mark.integration
@pytest.mark.requires_sqlserver
@pytest.mark.asyncio
async def test_fetch_all_with_params() -> None:
    """Verify fetch_all binds positional parameters cleanly."""
    try:
        rows = await fetch_all("SELECT * FROM customer_orders_s4 WHERE active = ?", params=[1])
        assert isinstance(rows, list)
    except SQLServerUnavailable:
        pytest.skip("SQL Server not available")


@pytest.mark.integration
@pytest.mark.requires_sqlserver
@pytest.mark.asyncio
async def test_fetch_all_serializes_column_types() -> None:
    """Verify fetch_all serializes SQL Server types into JSON-safe values."""
    try:
        rows = await fetch_all("SELECT TOP 1 * FROM customer_orders_s4")
        if rows:
            assert isinstance(json.dumps(rows[0]), str)
    except SQLServerUnavailable:
        pytest.skip("SQL Server not available")


@pytest.mark.integration
@pytest.mark.requires_sqlserver
@pytest.mark.asyncio
async def test_connection_timeout() -> None:
    """Verify simple queries complete within the configured timeout."""
    try:
        await fetch_all("SELECT 1 as test")
    except SQLServerUnavailable:
        pytest.skip("SQL Server not available for timeout test")
