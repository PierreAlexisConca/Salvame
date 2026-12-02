"""Agrochemical-domain data access for analytics endpoints.

Returns raw agrochemical documents; grouping, averages, and SENASA expiration
calculations are performed in the service layer.
"""

from typing import Any, Dict, List, Optional

from app.config.business_constants import HYBRID_SCAN_LIMIT
from app.database.connection import get_database
from app.repositories.mongo_query_builder import (
    agrochemicals_collection,
    build_agrochemical_match_stage,
)
from app.schemas.filter_schemas import AgrochemicalFilters


def _expiration_match(
    filters: Optional[AgrochemicalFilters], expiration_cutoff: Optional[str] = None
) -> Dict[str, Any]:
    """Apply a service-provided expiration bound to a filter match condition."""
    match_stage = build_agrochemical_match_stage(filters)
    if expiration_cutoff is None:
        return match_stage
    expiry = match_stage.get("registrationExpiry", {})
    match_stage["registrationExpiry"] = {**expiry, "$lte": expiration_cutoff}
    return match_stage


async def _fetch_agrochemical_documents(
    match_stage: Dict[str, Any], limit: int = HYBRID_SCAN_LIMIT
) -> List[Dict[str, Any]]:
    """Return raw documents selected by a filter match condition."""
    cursor = (await agrochemicals_collection(get_database())).find(match_stage)
    return await cursor.to_list(length=limit)


class AgrochemicalsRepository:
    """Data access returning raw agrochemical catalog records."""

    @staticmethod
    async def aggregate_agrochemical_manufacturer_ranking(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active agrochemical documents for manufacturer ranking.

        Args:
            filters: Optional agrochemical filter criteria.

        Returns:
            List of raw agrochemical documents matching ``filters``.
        """
        return await _fetch_agrochemical_documents(build_agrochemical_match_stage(filters))

    @staticmethod
    async def aggregate_agrochemicals_by_category(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active agrochemical documents for category distribution.

        Args:
            filters: Optional agrochemical filter criteria.

        Returns:
            List of raw agrochemical documents matching ``filters``.
        """
        return await _fetch_agrochemical_documents(build_agrochemical_match_stage(filters))

    @staticmethod
    async def aggregate_senasa_expiration_alerts(
        filters: Optional[AgrochemicalFilters] = None,
        expiration_cutoff: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch agrochemical registrations inside the expiration window.

        Args:
            filters: Optional agrochemical filter criteria.
            expiration_cutoff: Inclusive ISO cutoff date calculated by services.

        Returns:
            List of raw agrochemical documents matching the expiration filter.
        """
        return await _fetch_agrochemical_documents(_expiration_match(filters, expiration_cutoff))

    @staticmethod
    async def aggregate_active_ingredients(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active agrochemical documents for active-ingredient ranking.

        Args:
            filters: Optional agrochemical filter criteria.

        Returns:
            List of raw agrochemical documents matching ``filters``.
        """
        return await _fetch_agrochemical_documents(build_agrochemical_match_stage(filters))

    @staticmethod
    async def aggregate_waiting_periods_by_category(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active agrochemical documents for waiting-period analysis.

        Args:
            filters: Optional agrochemical filter criteria.

        Returns:
            List of raw agrochemical documents matching ``filters``.
        """
        return await _fetch_agrochemical_documents(build_agrochemical_match_stage(filters))

    @staticmethod
    async def aggregate_dosage_by_type(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch active agrochemical documents for dosage statistics.

        Args:
            filters: Optional agrochemical filter criteria.

        Returns:
            List of raw agrochemical documents matching ``filters``.
        """
        return await _fetch_agrochemical_documents(build_agrochemical_match_stage(filters))


__all__ = ["AgrochemicalsRepository"]
