"""Regression tests for specific MongoDB startup failures."""

from unittest.mock import AsyncMock, MagicMock

import pytest
from pymongo.errors import ConfigurationError, ServerSelectionTimeoutError

from app.database import connection as connection_module
from app.database.connection import (
    MongoDBConnectionError,
    MongoDBPingError,
    connect_to_mongo,
)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_client_configuration_error_is_specific(monkeypatch: pytest.MonkeyPatch) -> None:
    """Motor configuration errors surface as MongoDBConnectionError."""

    def broken_client(*args: object, **kwargs: object) -> None:
        del args, kwargs
        raise ConfigurationError("invalid URI")

    monkeypatch.setattr(connection_module, "AsyncIOMotorClient", broken_client)

    with pytest.raises(MongoDBConnectionError, match="No se pudo crear el cliente MongoDB"):
        await connect_to_mongo()


@pytest.mark.unit
@pytest.mark.asyncio
async def test_ping_failure_is_specific_and_closes_client(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Failed ping surfaces as MongoDBPingError and releases the client."""
    client = MagicMock()
    client.admin.command = AsyncMock(side_effect=ServerSelectionTimeoutError("timeout"))
    monkeypatch.setattr(connection_module, "AsyncIOMotorClient", lambda *args, **kwargs: client)
    monkeypatch.setattr(connection_module.db_manager, "client", None)
    monkeypatch.setattr(connection_module.db_manager, "database", None)

    with pytest.raises(MongoDBPingError, match="MongoDB no disponible al hacer ping"):
        await connect_to_mongo()

    client.close.assert_called_once_with()
    assert connection_module.db_manager.client is None
