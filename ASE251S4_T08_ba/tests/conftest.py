"""Pytest configuration and shared fixtures for the analytics backend tests."""

from typing import Any, AsyncGenerator, Generator
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


class _AsyncCursor:
    """Minimal async cursor that yields an in-memory result list."""

    def __init__(self, docs: list[dict[str, Any]] | None = None) -> None:
        self._docs = docs or []

    def __aiter__(self) -> "_AsyncCursor":
        self._iterator = iter(self._docs)
        return self

    async def __anext__(self) -> dict[str, Any]:
        try:
            return next(self._iterator)
        except StopIteration as exc:
            raise StopAsyncIteration from exc

    async def to_list(self, length: int | None = None) -> list[dict[str, Any]]:
        """Return all buffered documents, respecting an optional limit."""
        return self._docs[:length] if length else list(self._docs)


class _MockCollection:
    """In-memory stand-in for a Motor collection."""

    def __init__(self, docs: list[dict[str, Any]] | None = None) -> None:
        self._docs = docs or []

    def aggregate(self, pipeline: list[dict[str, Any]], **kwargs: Any) -> _AsyncCursor:
        """Accept an aggregation pipeline and return an empty async cursor."""
        del pipeline, kwargs
        return _AsyncCursor(self._docs)

    def find(self, query: dict[str, Any] | None = None, **kwargs: Any) -> _AsyncCursor:
        """Accept a find query and return an empty async cursor."""
        del query, kwargs
        return _AsyncCursor(self._docs)

    async def count_documents(self, query: dict[str, Any]) -> int:
        """Return the number of buffered documents matching a query."""
        del query
        return len(self._docs)

    async def distinct(self, field: str, query: dict[str, Any] | None = None) -> list[Any]:
        """Return distinct values for a field, optionally filtered by a query."""
        del field, query
        return []


class _MockDatabase:
    """In-memory stand-in for a Motor database."""

    def __init__(self) -> None:
        self._collections = {
            name: _MockCollection() for name in ("products", "customers", "agrochemicals")
        }

    async def list_collection_names(self) -> list[str]:
        """Return the names of the simulated collections."""
        return list(self._collections)

    def __getattr__(self, name: str) -> _MockCollection:
        if name not in self._collections:
            self._collections[name] = _MockCollection()
        return self._collections[name]

    def __getitem__(self, name: str) -> _MockCollection:
        return self.__getattr__(name)


@pytest.fixture(autouse=True)
def no_external_databases() -> Generator[None, None, None]:
    """Replace database entry points with in-memory doubles for every test."""
    database = _MockDatabase()
    with (
        patch("app.database.connection.get_database", return_value=database),
        patch("app.repositories.analytics_products.get_database", return_value=database),
        patch("app.repositories.analytics_customers.get_database", return_value=database),
        patch("app.repositories.analytics_agrochemicals.get_database", return_value=database),
        patch("app.repositories.analytics_orders.get_database", return_value=database),
        patch("app.database.connection.connect_to_mongo", new=AsyncMock()),
        patch("app.database.connection.close_mongo_connection", new=AsyncMock()),
        patch("app.config.settings.settings.SQLSERVER_ENABLED", False),
    ):
        yield


@pytest.fixture
def test_database() -> _MockDatabase:
    """Return the in-memory database used by repository integration tests."""
    return _MockDatabase()


@pytest.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    """HTTP client backed by the ASGI app without running DB startup hooks."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


@pytest.fixture
async def async_client() -> AsyncGenerator[AsyncClient, None]:
    """Backward-compatible alias for the ASGI HTTP client."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


@pytest.fixture
def sample_product_document() -> dict[str, Any]:
    """Provide a representative product document for unit tests."""
    return {
        "code": "TEST-001",
        "name": "Test Product",
        "category": "Test Category",
        "currentStock": 100,
        "minimumStock": 20,
        "unitPrice": 50.0,
        "origin": "Test Origin",
        "active": True,
    }


def pytest_configure(config: pytest.Config) -> None:
    """Register the custom markers used by the suite."""
    markers = (
        "unit: fast tests without external dependencies",
        "integration: tests that exercise the data-access layer",
        "slow: tests that may take several seconds",
        "requires_mongodb: tests that need MongoDB",
        "requires_sqlserver: tests that need SQL Server",
    )
    for marker in markers:
        config.addinivalue_line("markers", marker)


# Keep MagicMock importable for tests that build their own doubles.
__all__ = ["MagicMock"]
