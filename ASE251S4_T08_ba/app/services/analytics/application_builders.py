"""Report builders and statistical calculations for field applications."""
from collections import defaultdict
from typing import Any, Dict, List
from app.config.business_constants import CURRENCY_DECIMALS, DEFAULT_SQL_LIMIT
from app.services.analytics import metrics

def build_application_rows(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Shape raw field-application rows into the documented API contract.

    Args:
        rows: Raw SQL Server rows from ``agrochemical_applications``.

    Returns:
        List of formatted field-application dictionaries.
    """
    return [
        {
            "applicationNumber": row.get("application_number", ""),
            "fieldName": row.get("field_name", ""),
            "areaHectares": metrics.as_float(row.get("area_hectares")),
            "applicationDate": str(row.get("application_date", "")),
            "responsible": row.get("responsible", ""),
            "status": row.get("status", ""),
            "totalProducts": row.get("total_products", 0),
            "totalCost": round(metrics.as_float(row.get("total_cost")), CURRENCY_DECIMALS),
            "temperatureCelsius": metrics.optional_float(row.get("temperature_celsius")),
            "humidityPercentage": metrics.optional_float(row.get("humidity_percentage")),
        }
        for row in rows
    ]


def _process_preaggregated_rows(
    preaggregated_rows: List[Dict[str, Any]], limit: int
) -> List[Dict[str, Any]]:
    """Format and limit pre-aggregated rows."""
    return [_format_preaggregated_most_used(row) for row in preaggregated_rows][:limit]


def _process_raw_detail_rows(
    raw_detail_rows: List[Dict[str, Any]], limit: int
) -> List[Dict[str, Any]]:
    """Aggregate, format, and rank raw SQL detail rows."""
    grouped = _group_most_used(raw_detail_rows)
    formatted = [_format_most_used_group(group_key, bucket) for group_key, bucket in grouped.items()]
    ranked = sorted(
        formatted, key=lambda row: (row["frecuenciaUso"], row["costoTotal"]), reverse=True
    )
    return ranked[:limit]


def build_most_used_rows(
    rows: List[Dict[str, Any]], limit: int = DEFAULT_SQL_LIMIT
) -> List[Dict[str, Any]]:
    """Aggregate raw application-detail rows into top-used agrochemicals.

    Args:
        rows: Raw SQL detail rows or pre-aggregated rows.
        limit: Maximum number of ranked entries to return.

    Returns:
        Ranked list of most-used agrochemical summaries.
    """
    if rows and "frecuenciaUso" in rows[0]:
        return _process_preaggregated_rows(rows, limit)
    return _process_raw_detail_rows(rows, limit)


def _group_most_used(rows: List[Dict[str, Any]]) -> Dict[tuple[Any, ...], Dict[str, Any]]:
    """Group raw detail rows by agrochemical metadata."""
    grouped: Dict[tuple[Any, ...], Dict[str, Any]] = defaultdict(
        lambda: {"apps": set(), "doses": [], "hectares": 0.0, "cost": 0.0}
    )
    for row in rows:
        key = (
            row.get("agrochemical_id", ""),
            row.get("agrochemical_name", ""),
            row.get("category", ""),
            row.get("unit_measure", ""),
        )
        bucket = grouped[key]
        if row.get("application_id") is not None:
            bucket["apps"].add(row["application_id"])
        bucket["doses"].append(metrics.as_float(row.get("applied_dose")))
        bucket["hectares"] += metrics.as_float(row.get("treated_area_hectares"))
        bucket["cost"] += metrics.as_float(row.get("total_cost"))
    return grouped


def _format_most_used_group(
    group_key: tuple[Any, ...], bucket: Dict[str, Any]
) -> Dict[str, Any]:
    """Format one grouped most-used agrochemical summary."""
    agrochemical_id, agrochemical_name, category, unit_measure = group_key
    return {
        "agrochemicalId": agrochemical_id,
        "agrochemicalName": agrochemical_name,
        "category": category,
        "frecuenciaUso": len(bucket["apps"]),
        "dosisPromedio": metrics.calculate_average(bucket["doses"]),
        "hectareasTotales": round(bucket["hectares"], CURRENCY_DECIMALS),
        "costoTotal": round(bucket["cost"], CURRENCY_DECIMALS),
        "unitMeasure": unit_measure,
    }


def _format_preaggregated_most_used(row: Dict[str, Any]) -> Dict[str, Any]:
    """Preserve formatting compatibility for pre-aggregated most-used fixtures."""
    return {
        "agrochemicalId": row.get("agrochemical_id", ""),
        "agrochemicalName": row.get("agrochemical_name", ""),
        "category": row.get("category", ""),
        "frecuenciaUso": row.get("frecuenciaUso", 0),
        "dosisPromedio": round(metrics.as_float(row.get("dosisPromedio")), CURRENCY_DECIMALS),
        "hectareasTotales": round(metrics.as_float(row.get("hectareasTotales")), CURRENCY_DECIMALS),
        "costoTotal": round(metrics.as_float(row.get("costoTotal")), CURRENCY_DECIMALS),
        "unitMeasure": row.get("unit_measure", ""),
    }


def build_efficiency_rows(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Compute application dosage consistency and cost efficiency per category.

    Args:
        rows: Raw SQL detail rows or pre-aggregated efficiency fixtures.

    Returns:
        Efficiency summary rows sorted by descending application count.
    """
    if rows and "numeroAplicaciones" in rows[0]:
        return [_format_preaggregated_efficiency(row) for row in rows]
    grouped: Dict[Any, Dict[str, Any]] = defaultdict(
        lambda: {"apps": set(), "doses": [], "costs_per_ha": [], "hectares": 0.0, "cost": 0.0}
    )
    for row in rows:
        _accumulate_efficiency_row(grouped[row.get("category", "")], row)
    formatted = [_format_efficiency_group(cat, bucket) for cat, bucket in grouped.items()]
    return sorted(formatted, key=lambda row: row["numeroAplicaciones"], reverse=True)


def _accumulate_efficiency_row(bucket: Dict[str, Any], row: Dict[str, Any]) -> None:
    """Accumulate one raw detail row into its category efficiency bucket."""
    if row.get("application_id") is not None:
        bucket["apps"].add(row["application_id"])
    bucket["doses"].append(metrics.as_float(row.get("applied_dose")))
    area = metrics.as_float(row.get("treated_area_hectares"))
    cost = metrics.as_float(row.get("total_cost"))
    if area > 0:
        bucket["costs_per_ha"].append(cost / area)
    bucket["hectares"] += area
    bucket["cost"] += cost


def _format_efficiency_group(category: Any, bucket: Dict[str, Any]) -> Dict[str, Any]:
    """Format one category efficiency dictionary."""
    return {
        "category": category,
        "numeroAplicaciones": len(bucket["apps"]),
        "dosisPromedio": metrics.calculate_average(bucket["doses"]),
        "desviacionDosis": metrics.calculate_sample_stdev(bucket["doses"]),
        "costoPromedioHa": metrics.calculate_average(bucket["costs_per_ha"]),
        "hectareasTotales": round(bucket["hectares"], CURRENCY_DECIMALS),
        "costoTotal": round(bucket["cost"], CURRENCY_DECIMALS),
    }


def _format_preaggregated_efficiency(row: Dict[str, Any]) -> Dict[str, Any]:
    """Preserve formatting compatibility for pre-aggregated efficiency fixtures."""
    return {
        "category": row.get("category", ""),
        "numeroAplicaciones": row.get("numeroAplicaciones", 0),
        "dosisPromedio": round(metrics.as_float(row.get("dosisPromedio")), CURRENCY_DECIMALS),
        "desviacionDosis": metrics.optional_float(row.get("desviacionDosis")),
        "costoPromedioHa": round(metrics.as_float(row.get("costoPromedioHa")), CURRENCY_DECIMALS),
        "hectareasTotales": round(metrics.as_float(row.get("hectareasTotales")), CURRENCY_DECIMALS),
        "costoTotal": round(metrics.as_float(row.get("costoTotal")), CURRENCY_DECIMALS),
    }


def build_field_history_rows(rows: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Aggregate raw joined application rows into per-field history metrics.

    Args:
        rows: Raw SQL joined rows or pre-aggregated field history fixtures.

    Returns:
        Field history summary rows sorted by descending application count.
    """
    if rows and "totalAplicaciones" in rows[0]:
        return [_format_preaggregated_field_history(row) for row in rows]
    grouped: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"apps": {}, "dates": [], "categories": set()}
    )
    for row in rows:
        _accumulate_field_row(grouped[row.get("field_name", "")], row)
    formatted = [_format_field_group(field_name, bucket) for field_name, bucket in grouped.items()]
    return sorted(formatted, key=lambda row: row["totalAplicaciones"], reverse=True)


def _accumulate_field_row(bucket: Dict[str, Any], row: Dict[str, Any]) -> None:
    """Accumulate one joined application row into a field history bucket."""
    app_id = row.get("application_id", id(row))
    if app_id not in bucket["apps"]:
        bucket["apps"][app_id] = (
            metrics.as_float(row.get("area_hectares")),
            metrics.as_float(row.get("total_cost")),
        )
    if row.get("application_date"):
        bucket["dates"].append(str(row["application_date"]))
    if row.get("category"):
        bucket["categories"].add(row["category"])


def _format_field_group(field_name: str, bucket: Dict[str, Any]) -> Dict[str, Any]:
    """Format one field history summary dictionary."""
    hectares = sum(area for area, _ in bucket["apps"].values())
    total_cost = sum(cost for _, cost in bucket["apps"].values())
    dates = bucket["dates"]
    return {
        "fieldName": field_name,
        "totalAplicaciones": len(bucket["apps"]),
        "hectareasTratadas": round(hectares, CURRENCY_DECIMALS),
        "costoTotal": round(total_cost, CURRENCY_DECIMALS),
        "primeraAplicacion": min(dates) if dates else "",
        "ultimaAplicacion": max(dates) if dates else "",
        "categoriasDiferentes": len(bucket["categories"]),
    }


def _format_preaggregated_field_history(row: Dict[str, Any]) -> Dict[str, Any]:
    """Preserve formatting compatibility for pre-aggregated field history fixtures."""
    return {
        "fieldName": row.get("field_name", ""),
        "totalAplicaciones": row.get("totalAplicaciones", 0),
        "hectareasTratadas": round(metrics.as_float(row.get("hectareasTratadas")), CURRENCY_DECIMALS),
        "costoTotal": round(metrics.as_float(row.get("costoTotal")), CURRENCY_DECIMALS),
        "primeraAplicacion": str(row.get("primeraAplicacion", "")),
        "ultimaAplicacion": str(row.get("ultimaAplicacion", "")),
        "categoriasDiferentes": row.get("categoriasDiferentes", 0),
    }