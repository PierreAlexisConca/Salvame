"""Enrichers that attach derived SENASA and dosage labels to agrochemical rows."""

from typing import Any, Dict, List

from app.services.analytics import metrics


def enrich_expiration_alerts(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Attach SENASA alert labels to pre-shaped expiration alert rows.

    Args:
        rows: Expiration rows containing ``daysToExpire``.

    Returns:
        Enriched list of expiration alert dictionaries.
    """
    return [
        {**row, "estadoAlerta": metrics.classify_expiration_alert(row.get("daysToExpire", 0))}
        for row in rows
    ]


def enrich_dosage_units(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Attach the dose measurement unit appropriate for each category.

    Args:
        rows: Dosage summary rows containing ``category``.

    Returns:
        Enriched dosage rows including ``unidadMedida``.
    """
    return [
        {**row, "unidadMedida": metrics.get_unit_for_category(row.get("category", ""))}
        for row in rows
    ]
