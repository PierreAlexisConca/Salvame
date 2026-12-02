"""Business-logic services for the analytics backend.

Submodules are imported lazily to keep the repository and service layers free
of circular import dependencies.
"""

from typing import Any

__all__ = ["AnalyticsService"]  # pylint: disable=undefined-all-variable


def __getattr__(name: str) -> Any:
    """Resolve the public service class on first access."""
    if name == "AnalyticsService":
        from app.services.analytics.analytics_service import AnalyticsService

        return AnalyticsService
    raise AttributeError(name)
