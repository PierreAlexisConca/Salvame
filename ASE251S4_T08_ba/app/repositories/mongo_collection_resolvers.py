"""Collection-name resolvers with legacy-name fallback for analytics data."""

from typing import Any

from app.config.business_constants import (
    COLLECTION_AGROCHEMICALS,
    COLLECTION_AGROCHEMICALS_LEGACY,
    COLLECTION_CUSTOMERS,
    COLLECTION_CUSTOMERS_LEGACY,
    COLLECTION_PRODUCTS,
    COLLECTION_PRODUCTS_LEGACY,
)


async def get_collection_by_name(database: Any, *collection_names: str) -> Any:
    """Return the first existing collection, falling back to the first name.

    Args:
        database: Active Motor database handle.
        *collection_names: Candidate collection names ordered by preference.

    Returns:
        Motor collection object.
    """
    existing = await database.list_collection_names()
    for name in collection_names:
        if name in existing:
            return database[name]
    return database[collection_names[0]]


async def products_collection(database: Any) -> Any:
    """Return the products collection using either supported name.

    Args:
        database: Active Motor database handle.

    Returns:
        Motor collection for products.
    """
    return await get_collection_by_name(
        database, COLLECTION_PRODUCTS, COLLECTION_PRODUCTS_LEGACY
    )


async def customers_collection(database: Any) -> Any:
    """Return the customers collection using either supported name.

    Args:
        database: Active Motor database handle.

    Returns:
        Motor collection for customers.
    """
    return await get_collection_by_name(
        database, COLLECTION_CUSTOMERS, COLLECTION_CUSTOMERS_LEGACY
    )


async def agrochemicals_collection(database: Any) -> Any:
    """Return the agrochemicals collection using either supported name.

    Args:
        database: Active Motor database handle.

    Returns:
        Motor collection for agrochemicals.
    """
    return await get_collection_by_name(
        database, COLLECTION_AGROCHEMICALS, COLLECTION_AGROCHEMICALS_LEGACY
    )
