import logging

from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import PyMongoError

from app.config.business_constants import MONGODB_SERVER_SELECTION_TIMEOUT_MS
from app.config.settings import settings

logger = logging.getLogger("uvicorn")


class MongoDBConnectionError(RuntimeError):
    """Raised when the MongoDB client cannot be created or configured."""


class MongoDBPingError(MongoDBConnectionError):
    """Raised when MongoDB is unreachable during the startup ping."""


class MongoDBConnectionManager:
    """Manage the lifecycle of the MongoDB client and active database.

    Attributes:
        client: AsyncIOMotorClient used by the repository layer.
        database: Active MongoDB database instance.
    """

    client: AsyncIOMotorClient | None = None
    database = None


# Historical import path kept for existing integrations.
MongoConnectionManager = MongoDBConnectionManager

db_manager = MongoDBConnectionManager()


def _create_mongo_client() -> AsyncIOMotorClient:
    """Build the MongoDB client with the configured selection timeout.

    Returns:
        AsyncIOMotorClient: Client ready to issue database commands.

    Raises:
        MongoDBConnectionError: If Motor rejects the client configuration.
    """
    try:
        return AsyncIOMotorClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=MONGODB_SERVER_SELECTION_TIMEOUT_MS,
        )
    except PyMongoError as exc:
        raise MongoDBConnectionError(f"No se pudo crear el cliente MongoDB: {exc}") from exc


async def _verify_mongo_connection(client: AsyncIOMotorClient) -> None:
    """Ping MongoDB and release the client when the server is unreachable.

    Args:
        client: Client used to run the availability command.

    Returns:
        None: The server answered the ping successfully.

    Raises:
        MongoDBPingError: If the ping command fails.
    """
    try:
        await client.admin.command("ping")
    except PyMongoError as exc:
        client.close()
        raise MongoDBPingError(f"MongoDB no disponible al hacer ping: {exc}") from exc


async def connect_to_mongo() -> None:
    """Connect to MongoDB and verify availability with a ping command.

    Returns:
        None: Ready client and database are stored in ``db_manager``.

    Raises:
        MongoDBConnectionError: If the client cannot be created.
        MongoDBPingError: If the ping command cannot reach MongoDB.
    """
    logger.info("Conectando al backend analítico (MongoDB)...")
    client = _create_mongo_client()
    await _verify_mongo_connection(client)
    db_manager.client = client
    db_manager.database = client[settings.DATABASE_NAME]
    logger.info("Conexión exitosa a la base de datos MongoDB: %s", settings.DATABASE_NAME)


async def close_mongo_connection() -> None:
    """Close active MongoDB connection and release resources.

    Safely terminates the connection to MongoDB and resets the manager state.
    This should be called during application shutdown.

    Returns:
        None: Connection is closed and manager state is reset.
    """
    if db_manager.client is not None:
        db_manager.client.close()
        db_manager.client = None
        db_manager.database = None
        logger.info("Conexión con MongoDB cerrada correctamente.")


def get_database():
    """Return the active MongoDB database.

    Precondition: ``connect_to_mongo`` must have finished successfully. Before
    startup completes the manager has no database and this returns ``None``.

    Returns:
        Database | None: Active MongoDB database, or ``None`` before connection.

    Raises:
        AttributeError: Only if the internal manager state is corrupted.
    """
    return db_manager.database
