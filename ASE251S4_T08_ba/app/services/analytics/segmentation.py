"""Segmentación y agrupación de datos para análisis de negocio.

Este módulo agrupa registros por criterios de negocio y construye filas
resumen ordenadas por el total calculado.
"""

from typing import Any

from app.config.business_constants import (
    DEFAULT_SEGMENT_LABEL,
    TOP_CUSTOMERS_LIMIT,
    ZERO_METRIC_VALUE,
)


def _aggregate_by_segment(
    records: list[dict[str, Any]],
    segment_key: str,
    value_key: str,
) -> dict[str, float]:
    """Agrupa registros por segmento y acumula sus valores."""
    aggregation: dict[str, float] = {}
    for record in records:
        segment_value = record.get(segment_key, DEFAULT_SEGMENT_LABEL)
        amount_value = record.get(value_key, ZERO_METRIC_VALUE)
        aggregation[segment_value] = aggregation.get(segment_value, ZERO_METRIC_VALUE) + amount_value
    return aggregation


def _build_segment_rows(
    aggregation: dict[str, float],
    segment_label: str,
    total_label: str,
) -> list[dict[str, Any]]:
    """Convierte los totales agrupados en filas ordenadas por valor."""
    rows = [
        {segment_label: segment_value, total_label: segment_total}
        for segment_value, segment_total in aggregation.items()
    ]
    return sorted(rows, key=lambda row: row[total_label], reverse=True)


def segment_totals(
    records: list[dict[str, Any]],
    segment_key: str,
    value_key: str = "amount",
    segment_label: str = "segment",
    total_label: str = "total",
) -> list[dict[str, Any]]:
    """Agrupa registros por un campo y suma los valores de cada grupo.

    Args:
        records: Registros a agrupar.
        segment_key: Clave utilizada como criterio de agrupación.
        value_key: Clave del valor a sumar.
        segment_label: Nombre de la clave de segmento en el resultado.
        total_label: Nombre de la clave del total en el resultado.

    Returns:
        Filas con ``segment_label`` y ``total_label``, ordenadas por total descendente.
    """
    aggregation = _aggregate_by_segment(records, segment_key, value_key)
    return _build_segment_rows(aggregation, segment_label, total_label)


def limit_top_customers(customers: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Limita la lista de clientes a los TOP N según configuración de negocio.

    Args:
        customers: Lista de diccionarios representando clientes.

    Returns:
        Lista limitada a TOP_CUSTOMERS_LIMIT elementos.
    """
    return customers[:TOP_CUSTOMERS_LIMIT]
