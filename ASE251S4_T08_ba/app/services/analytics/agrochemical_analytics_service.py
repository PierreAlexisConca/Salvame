"""Agrochemical-domain analytics service.

Receives raw catalog records and raw field-application SQL rows from
``AnalyticsRepository`` and executes all domain aggregations and metrics.
"""

from typing import Any, Dict, List, Optional

from app.config.business_constants import DEFAULT_SQL_LIMIT
from app.repositories.analytics_repository import AnalyticsRepository
from app.schemas.filter_schemas import AgrochemicalApplicationFilters, AgrochemicalFilters
from app.services.analytics import metrics, report_builders


class AgrochemicalAnalyticsService:
    """Business-logic service for agrochemical catalog and field applications."""

    @staticmethod
    async def get_agrochemical_manufacturer_ranking(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Rank agrochemical manufacturers by catalog size and regulatory metrics.

        Args:
            filters: Optional dynamic agrochemical filter criteria.

        Returns:
            Sorted list of manufacturer summary dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_agrochemical_manufacturer_ranking(filters)
        return report_builders.build_manufacturer_ranking_rows(raw_rows)

    @staticmethod
    async def get_agrochemicals_by_category(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Compute agrochemical distribution metrics by category.

        Args:
            filters: Optional dynamic agrochemical filter criteria.

        Returns:
            Sorted list of category summary dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_agrochemicals_by_category(filters)
        return report_builders.build_agrochemicals_by_category_rows(raw_rows)

    @staticmethod
    async def get_senasa_expiration_alerts(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Evaluate SENASA registration expiry dates and assign alert severity.

        Args:
            filters: Optional agrochemical filters including ``expiration_days``.

        Returns:
            Expiration alert dictionaries ordered by urgency.
        """
        days = getattr(filters, "expiration_days", None)
        cutoff = metrics.expiration_cutoff(days)
        raw_rows = await AnalyticsRepository.aggregate_senasa_expiration_alerts(filters, cutoff)
        return report_builders.build_senasa_expiration_rows(raw_rows)

    @staticmethod
    async def get_active_ingredients(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Rank the most prevalent active ingredients across the catalog.

        Args:
            filters: Optional dynamic agrochemical filter criteria.

        Returns:
            Top active-ingredient summary dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_active_ingredients(filters)
        return report_builders.build_active_ingredient_rows(raw_rows)

    @staticmethod
    async def get_waiting_periods_by_category(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Calculate SENASA waiting-period ranges and averages per category.

        Args:
            filters: Optional dynamic agrochemical filter criteria.

        Returns:
            Sorted waiting-period summary dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_waiting_periods_by_category(filters)
        return report_builders.build_waiting_period_rows(raw_rows)

    @staticmethod
    async def get_dosage_by_type(
        filters: Optional[AgrochemicalFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Calculate dosage ranges, averages, and measurement units by category.

        Args:
            filters: Optional dynamic agrochemical filter criteria.

        Returns:
            Sorted dosage summary dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_dosage_by_type(filters)
        return report_builders.build_dosage_rows(raw_rows)

    @staticmethod
    async def get_applications_by_period(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Format field agrochemical applications filtered by period.

        Args:
            filters: Optional field-application period, status, and field filters.

        Returns:
            Formatted list of field-application dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_applications_by_period(filters)
        return report_builders.build_application_rows(raw_rows)

    @staticmethod
    async def get_most_used_field_agrochemicals(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Rank field-applied agrochemicals by frequency and cumulative cost.

        Args:
            filters: Optional field-application filters including ``limit``.

        Returns:
            Ranked list of most-used agrochemical summaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_most_used_field_agrochemicals(filters)
        limit = getattr(filters, "limit", None) or DEFAULT_SQL_LIMIT
        return report_builders.build_most_used_rows(raw_rows, limit=limit)

    @staticmethod
    async def get_application_efficiency(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Calculate dosage consistency and cost efficiency per category.

        Args:
            filters: Optional field-application period, status, and category filters.

        Returns:
            Sorted list of category efficiency dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_application_efficiency(filters)
        return report_builders.build_efficiency_rows(raw_rows)

    @staticmethod
    async def get_field_history(
        filters: Optional[AgrochemicalApplicationFilters] = None,
    ) -> List[Dict[str, Any]]:
        """Aggregate chronological treatment history metrics per field.

        Args:
            filters: Optional field-application period, status, and field filters.

        Returns:
            Sorted list of field history summary dictionaries.
        """
        raw_rows = await AnalyticsRepository.aggregate_field_history(filters)
        return report_builders.build_field_history_rows(raw_rows)
