"""Report builders and calculations for agrochemical catalog analytics."""

from collections import defaultdict
from typing import Any, Dict, List

from app.config.business_constants import (
    DOSAGE_DECIMALS,
    TOP_ACTIVE_INGREDIENTS_LIMIT,
    WAITING_PERIOD_DECIMALS,
)
from app.services.analytics import metrics
from app.services.analytics.agrochemical_enrichers import (
    enrich_dosage_units,
    enrich_expiration_alerts,
)


def build_manufacturer_ranking_rows(raw_agrochemicals: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Aggregate raw agrochemical documents into manufacturer rankings.

    Args:
        raw_agrochemicals: Raw agrochemical documents from MongoDB.

    Returns:
        Manufacturer summary dictionaries sorted by descending product count.
    """
    grouped: Dict[Any, Dict[str, Any]] = defaultdict(
        lambda: {"count": 0, "categories": set(), "waiting_days": [], "max_doses": []}
    )
    for agrochemical_doc in raw_agrochemicals:
        bucket = grouped[agrochemical_doc.get("manufacturer")]
        bucket["count"] += 1
        if agrochemical_doc.get("category") is not None:
            bucket["categories"].add(agrochemical_doc["category"])
        bucket["waiting_days"].append(metrics.as_float(agrochemical_doc.get("waitingPeriodDays")))
        bucket["max_doses"].append(metrics.as_float(agrochemical_doc.get("maxDose")))
    rows = [_format_manufacturer_row(manufacturer, bucket) for manufacturer, bucket in grouped.items()]
    return sorted(rows, key=lambda row: row["totalProductos"], reverse=True)


def _format_manufacturer_row(manufacturer: Any, bucket: Dict[str, Any]) -> Dict[str, Any]:
    """Format one manufacturer ranking dictionary."""
    return {
        "fabricante": manufacturer,
        "totalProductos": bucket["count"],
        "categoriasManejadas": sorted(bucket["categories"]),
        "carenciaPromedioDias": metrics.calculate_average(
            bucket["waiting_days"], WAITING_PERIOD_DECIMALS
        ),
        "dosisMaximaPromedio": metrics.calculate_average(bucket["max_doses"], DOSAGE_DECIMALS),
    }


def _group_agrochemicals_by_category(
    raw_agrochemicals: List[Dict[str, Any]]
) -> Dict[Any, Dict[str, Any]]:
    """Group raw agrochemical documents by category with dose and waiting metrics."""
    grouped: Dict[Any, Dict[str, Any]] = defaultdict(
        lambda: {"count": 0, "doses": [], "waiting_days": []}
    )
    for item in raw_agrochemicals:
        bucket = grouped[item.get("category")]
        bucket["count"] += 1
        bucket["doses"].append(metrics.as_float(item.get("maxDose")))
        bucket["waiting_days"].append(metrics.as_float(item.get("waitingPeriodDays")))
    return grouped


def build_agrochemicals_by_category_rows(
    raw_agrochemicals: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """Aggregate raw agrochemicals by phytosanitary category.

    Args:
        raw_agrochemicals: Raw agrochemical documents from MongoDB.

    Returns:
        Category distribution rows sorted by descending product count.
    """
    grouped = _group_agrochemicals_by_category(raw_agrochemicals)
    rows = [
        {
            "category": category,
            "totalProductos": bucket["count"],
            "dosisPromedioHa": metrics.calculate_average(bucket["doses"], DOSAGE_DECIMALS),
            "carenciaPromedioDias": metrics.calculate_average(
                bucket["waiting_days"], WAITING_PERIOD_DECIMALS
            ),
        }
        for category, bucket in grouped.items()
    ]
    return sorted(rows, key=lambda row: row["totalProductos"], reverse=True)


def build_senasa_expiration_rows(raw_agrochemicals: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Compute remaining expiration days and SENASA alert severity in services.

    Args:
        raw_agrochemicals: Raw agrochemical registration documents from MongoDB.

    Returns:
        Expiration alert rows sorted by ascending remaining days.
    """
    rows = [_format_expiration_row(item) for item in raw_agrochemicals]
    return sorted(rows, key=lambda row: row["daysToExpire"])


def _format_expiration_row(item: Dict[str, Any]) -> Dict[str, Any]:
    """Build one SENASA expiration alert dictionary."""
    expiry_date = item.get("registrationExpiry", "")
    days_remaining = (
        item["daysToExpire"] if "daysToExpire" in item else metrics.days_until(expiry_date)
    )
    return {
        "nombreComercial": item.get("commercialName", item.get("nombreComercial", "")),
        "fabricante": item.get("manufacturer", item.get("fabricante", "")),
        "category": item.get("category", ""),
        "registroSenasa": item.get("senasaRegistrationNumber", item.get("registroSenasa", "")),
        "fechaVencimiento": expiry_date,
        "daysToExpire": days_remaining,
        "estadoAlerta": metrics.classify_expiration_alert(days_remaining),
    }


def build_active_ingredient_rows(raw_agrochemicals: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Aggregate raw agrochemicals by active ingredient and return top entries.

    Args:
        raw_agrochemicals: Raw agrochemical documents from MongoDB.

    Returns:
        Active-ingredient summaries capped at ``TOP_ACTIVE_INGREDIENTS_LIMIT``.
    """
    grouped: Dict[Any, Dict[str, Any]] = defaultdict(
        lambda: {"count": 0, "categories": set(), "manufacturers": set(), "waiting_days": []}
    )
    for item in raw_agrochemicals:
        bucket = grouped[item.get("activeIngredient")]
        bucket["count"] += 1
        if item.get("category") is not None:
            bucket["categories"].add(item["category"])
        if item.get("manufacturer") is not None:
            bucket["manufacturers"].add(item["manufacturer"])
        bucket["waiting_days"].append(metrics.as_float(item.get("waitingPeriodDays")))
    rows = [_format_ingredient_row(ingredient, bucket) for ingredient, bucket in grouped.items()]
    return sorted(rows, key=lambda row: row["totalFormulaciones"], reverse=True)[
        :TOP_ACTIVE_INGREDIENTS_LIMIT
    ]


def _format_ingredient_row(ingredient: Any, bucket: Dict[str, Any]) -> Dict[str, Any]:
    """Format one active-ingredient summary dictionary."""
    return {
        "ingredienteActivo": ingredient,
        "totalFormulaciones": bucket["count"],
        "totalCategorias": len(bucket["categories"]),
        "totalFabricantes": len(bucket["manufacturers"]),
        "carenciaPromedioDias": metrics.calculate_average(
            bucket["waiting_days"], WAITING_PERIOD_DECIMALS
        ),
    }


def build_waiting_period_rows(raw_agrochemicals: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Calculate minimum, maximum, and average waiting periods per category.

    Args:
        raw_agrochemicals: Raw agrochemical documents from MongoDB.

    Returns:
        Waiting-period summary rows sorted by descending average days.
    """
    grouped: Dict[Any, list[int]] = defaultdict(list)
    for item in raw_agrochemicals:
        grouped[item.get("category")].append(metrics.as_int(item.get("waitingPeriodDays")))
    rows = [_format_waiting_row(category, periods) for category, periods in grouped.items()]
    return sorted(rows, key=lambda row: row["carenciaPromedio"], reverse=True)


def _format_waiting_row(category: Any, periods: list[int]) -> Dict[str, Any]:
    """Format one waiting-period summary dictionary."""
    minimum_days = min(periods)
    maximum_days = max(periods)
    return {
        "category": category,
        "carenciaMinima": minimum_days,
        "carenciaMaxima": maximum_days,
        "carenciaPromedio": metrics.calculate_average(periods, WAITING_PERIOD_DECIMALS),
        "totalProductos": len(periods),
        "rangoCarencia": f"{minimum_days} - {maximum_days} días",
    }


def build_dosage_rows(raw_agrochemicals: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Calculate dosage ranges, averages, and units per agrochemical category.

    Args:
        raw_agrochemicals: Raw agrochemical documents from MongoDB.

    Returns:
        Dosage summary rows sorted by descending average dose.
    """
    grouped: Dict[Any, list[float]] = defaultdict(list)
    for item in raw_agrochemicals:
        grouped[item.get("category")].append(metrics.as_float(item.get("maxDose")))
    rows = [_format_dosage_row(category, doses) for category, doses in grouped.items()]
    return sorted(rows, key=lambda row: row["dosisPromedio"], reverse=True)


def _format_dosage_row(category: Any, doses: list[float]) -> Dict[str, Any]:
    """Format one dosage summary dictionary with its category unit."""
    return {
        "category": category,
        "dosisMinima": round(min(doses), DOSAGE_DECIMALS),
        "dosisMaxima": round(max(doses), DOSAGE_DECIMALS),
        "dosisPromedio": metrics.calculate_average(doses, DOSAGE_DECIMALS),
        "totalProductos": len(doses),
        "unidadMedida": metrics.get_unit_for_category(category or ""),
    }


