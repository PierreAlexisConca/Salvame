"""Agrochemical-application data access for analytics endpoints."""

import logging
from typing import Any, Callable, Dict, List, Optional

from app.repositories.sqlserver import SQLServerUnavailable, is_sqlserver_available
from app.repositories.sqlserver.sqlserver_repository import SQLServerRepository
from app.schemas.filter_schemas import AgrochemicalApplicationFilters

logger = logging.getLogger("uvicorn")

_APPLICATION_QUERY_SPECS: Dict[str, tuple[str, str]] = {
    "period": ("get_applications_by_period", "aplicaciones por período"),
    "most_used": ("get_most_used_agrochemicals", "agroquímicos más utilizados"),
    "efficiency": ("get_application_efficiency", "eficiencia de aplicaciones"),
    "field_history": ("get_field_history", "historial por campo"),
}


async def _fetch_rows(
    method: Callable[[AgrochemicalApplicationFilters | None], Any],
    filters: Optional[AgrochemicalApplicationFilters],
    warning_message: str,
) -> list[dict[str, Any]]:
    """Return SQL Server rows when the service is available."""
    if not is_sqlserver_available():
        logger.warning(warning_message)
        return []
    try:
        return await method(filters)
    except SQLServerUnavailable as exc:
        logger.error("Error fetching application analytics: %s", exc)
        return []


async def _fetch_application_report(
    report_key: str,
    filters: Optional[AgrochemicalApplicationFilters],
) -> List[Dict[str, Any]]:
    """Resolve and execute one configured application SQL query."""
    method_name, report_label = _APPLICATION_QUERY_SPECS[report_key]
    sql_method = getattr(SQLServerRepository, method_name)
    return await _fetch_rows(sql_method, filters, f"SQL Server no disponible para {report_label}")


class ApplicationsRepository:
    """Data access for transversal agrochemical-application analytics."""

    @staticmethod
    async def aggregate_applications_by_period(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch raw field application records filtered by period.

        Args:
            filters: Optional application period, status, field, and limit filters.

        Returns:
            List of raw application row dictionaries.
        """
        return await _fetch_application_report("period", filters)

    @staticmethod
    async def aggregate_most_used_field_agrochemicals(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch raw application-detail rows for usage-frequency analysis.

        Args:
            filters: Optional application period, status, field, and category filters.

        Returns:
            List of raw application-detail row dictionaries.
        """
        return await _fetch_application_report("most_used", filters)

    @staticmethod
    async def aggregate_application_efficiency(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch raw application-detail rows for efficiency analysis.

        Args:
            filters: Optional application period, status, field, and category filters.

        Returns:
            List of raw application-detail row dictionaries.
        """
        return await _fetch_application_report("efficiency", filters)

    @staticmethod
    async def aggregate_field_history(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch raw joined application rows for field history analysis.

        Args:
            filters: Optional application period, status, field, and category filters.

        Returns:
            List of raw joined field-application row dictionaries.
        """
        return await _fetch_application_report("field_history", filters)


__all__ = ["ApplicationsRepository"]
