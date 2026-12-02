"""SQL Server repository: the only data-access entry point for SQL queries.

Domain repositories call these methods instead of importing the database
module directly, preserving the Route-Service-Repository-Database flow.
"""

from typing import Any, Callable

from app.database.sqlserver import (
    SQLServerUnavailable,
    fetch_all,
    is_sqlserver_available,
)
from app.repositories.sqlserver import queries
from app.schemas.filter_schemas import (
    AgrochemicalApplicationFilters,
    CustomerFilters,
    OrderFilters,
    StockMovementFilters,
)


def _date_bounds(filters: Any) -> tuple[str | None, str | None]:
    """Return ISO date bounds from a period-based filter schema."""
    if not filters:
        return None, None
    date_from = filters.date_from.isoformat() if filters.date_from else None
    date_to = filters.date_to.isoformat() if filters.date_to else None
    return date_from, date_to


async def _fetch_transaction_rows(
    query_builder: Callable[..., tuple[str, list[Any]]],
    filters: Any,
    extra_param_name: str,
) -> list[dict[str, Any]]:
    """Build and execute a parameterized transaction query."""
    date_from, date_to = _date_bounds(filters)
    extra_value = getattr(filters, extra_param_name, None) if filters else None
    query, params = query_builder(
        date_from=date_from,
        date_to=date_to,
        **{extra_param_name: extra_value},
    )
    return await fetch_all(query, params)


async def _fetch_application_rows(
    query_builder: Callable[..., tuple[str, list[Any]]],
    filters: AgrochemicalApplicationFilters | None,
) -> list[dict[str, Any]]:
    """Build and execute a parameterized agrochemical-application query."""
    query, params = query_builder(filters)
    return await fetch_all(query, params)


class SQLServerRepository:
    """Expose one raw-query method per SQL Server analytics dataset."""

    @staticmethod
    async def get_inventory_rotation(
        filters: StockMovementFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return stock-movement rows for inventory rotation analysis.

        Args:
            filters: Optional movement date and type filters.

        Returns:
            List of raw stock-movement row dictionaries.
        """
        return await _fetch_transaction_rows(
            queries.get_inventory_rotation_query, filters, "movement_type"
        )

    @staticmethod
    async def get_stock_movements_valued(
        filters: StockMovementFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return stock-movement rows for valued movement analysis.

        Args:
            filters: Optional movement date and type filters.

        Returns:
            List of raw stock-movement row dictionaries.
        """
        return await _fetch_transaction_rows(
            queries.get_stock_movements_valued_query, filters, "movement_type"
        )

    @staticmethod
    async def get_customer_orders(
        filters: CustomerFilters | OrderFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return raw customer-order rows for potential and spending reports.

        Args:
            filters: Optional customer or order period and status filters.

        Returns:
            List of raw customer-order row dictionaries.
        """
        return await _fetch_transaction_rows(queries.get_customer_orders_query, filters, "status")

    @staticmethod
    async def get_customer_orders_detailed(
        filters: OrderFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return raw customer-order rows for detailed fulfillment reports.

        Args:
            filters: Optional order period and status filters.

        Returns:
            List of raw customer-order row dictionaries.
        """
        return await _fetch_transaction_rows(
            queries.get_customer_orders_detailed_query, filters, "status"
        )

    @staticmethod
    async def get_applications_by_period(
        filters: AgrochemicalApplicationFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return agrochemical applications inside the requested period.

        Args:
            filters: Optional application period, field, status, and limit filters.

        Returns:
            List of application row dictionaries.
        """
        return await _fetch_application_rows(queries.get_applications_by_period_query, filters)

    @staticmethod
    async def get_most_used_agrochemicals(
        filters: AgrochemicalApplicationFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return raw detail rows for applied agrochemical usage reports.

        Args:
            filters: Optional application period, field, status, and category filters.

        Returns:
            List of raw application-detail row dictionaries.
        """
        return await _fetch_application_rows(queries.get_most_used_agrochemicals_query, filters)

    @staticmethod
    async def get_application_efficiency(
        filters: AgrochemicalApplicationFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return raw detail rows for application efficiency calculations.

        Args:
            filters: Optional application period, field, status, and category filters.

        Returns:
            List of raw application-detail row dictionaries.
        """
        return await _fetch_application_rows(queries.get_application_efficiency_query, filters)

    @staticmethod
    async def get_field_history(
        filters: AgrochemicalApplicationFilters | None = None,
    ) -> list[dict[str, Any]]:
        """Return raw application and detail rows for field history reports.

        Args:
            filters: Optional application period, field, status, and category filters.

        Returns:
            List of raw joined field-application row dictionaries.
        """
        return await _fetch_application_rows(queries.get_field_history_query, filters)


__all__ = [
    "SQLServerRepository",
    "SQLServerUnavailable",
    "fetch_all",
    "is_sqlserver_available",
]
