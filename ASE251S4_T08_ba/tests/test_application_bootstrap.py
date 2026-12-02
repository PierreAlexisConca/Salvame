"""Unit tests for application lifecycle and lazy public imports."""

from unittest.mock import AsyncMock, MagicMock

import pytest

from app import main as main_module
from app.config.settings import settings
from app.database import connection as connection_module
from app.database.connection import (
    close_mongo_connection as real_close_mongo_connection,
    connect_to_mongo as real_connect_to_mongo,
    get_database as real_get_database,
)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_connect_to_mongo_sets_manager_state(monkeypatch):
    """MongoDB startup stores the client and selected database."""
    client = MagicMock()
    client.admin.command = AsyncMock(return_value={"ok": 1})
    monkeypatch.setattr(connection_module, "AsyncIOMotorClient", lambda *args, **kwargs: client)
    monkeypatch.setattr(connection_module.db_manager, "client", None)
    monkeypatch.setattr(connection_module.db_manager, "database", None)

    await real_connect_to_mongo()

    assert connection_module.db_manager.client is client
    assert connection_module.db_manager.database is client[settings.DATABASE_NAME]
    assert real_get_database() is client[settings.DATABASE_NAME]


@pytest.mark.unit
@pytest.mark.asyncio
async def test_close_mongo_connection_resets_manager(monkeypatch):
    """MongoDB shutdown closes the client and clears the manager."""
    client = MagicMock()
    monkeypatch.setattr(connection_module.db_manager, "client", client)
    monkeypatch.setattr(connection_module.db_manager, "database", MagicMock())

    await real_close_mongo_connection()

    client.close.assert_called_once_with()
    assert connection_module.db_manager.client is None
    assert connection_module.db_manager.database is None


@pytest.mark.unit
@pytest.mark.asyncio
async def test_close_mongo_connection_without_client_is_noop(monkeypatch):
    """Shutdown is safe when no MongoDB client was created."""
    monkeypatch.setattr(connection_module.db_manager, "client", None)

    await real_close_mongo_connection()

    assert connection_module.db_manager.client is None


@pytest.mark.unit
@pytest.mark.asyncio
async def test_lifespan_connects_and_closes_database(monkeypatch):
    """The ASGI lifespan connects on startup and disconnects on shutdown."""
    connect = AsyncMock()
    close = AsyncMock()
    monkeypatch.setattr(main_module, "connect_to_mongo", connect)
    monkeypatch.setattr(main_module, "close_mongo_connection", close)

    async with main_module.lifespan(main_module.app):
        connect.assert_awaited_once_with()
        close.assert_not_awaited()

    close.assert_awaited_once_with()


@pytest.mark.unit
@pytest.mark.asyncio
async def test_root_redirects_to_docs():
    """The hidden root route redirects developers to Swagger UI."""
    response = await main_module.root()
    assert response.headers["location"] == "/docs"


@pytest.mark.unit
def test_custom_openapi_is_cached_and_has_no_422(monkeypatch):
    """The custom OpenAPI schema removes validation responses and caches once."""
    generated = []
    original = main_module._original_openapi
    monkeypatch.setattr(main_module, "app", main_module.app)
    monkeypatch.setattr(main_module, "_original_openapi", lambda: generated.append(True) or {
        "paths": {"/x": {"get": {"responses": {"200": {}, "422": {}}}}}
    })
    monkeypatch.setattr(main_module.app, "openapi_schema", None)

    first = main_module.custom_openapi()
    second = main_module.custom_openapi()

    assert "422" not in first["paths"]["/x"]["get"]["responses"]
    assert second is first
    assert len(generated) == 1
    del original


@pytest.mark.unit
def test_lazy_public_imports_resolve_expected_objects():
    """Public service facades resolve lazily from both package roots."""
    import app.services as services_package
    from app.services.analytics.analytics_service import AnalyticsService
    from app.services import analytics as analytics_package

    assert services_package.AnalyticsService is AnalyticsService
    assert analytics_package.AnalyticsService is AnalyticsService


@pytest.mark.unit
def test_lazy_public_imports_reject_unknown_names():
    """Unknown lazy attributes raise the standard attribute error."""
    import app.services as services_package
    from app.services import analytics as analytics_package

    with pytest.raises(AttributeError):
        services_package.__getattr__("unknown")
    with pytest.raises(AttributeError):
        analytics_package.__getattr__("unknown")
