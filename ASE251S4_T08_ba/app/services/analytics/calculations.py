"""
Funciones de cálculo matemático y estadístico para métricas de negocio.

Este módulo concentra operaciones de cálculo como porcentajes, promedios,
desviación estándar y tasas de actividad/cumplimiento.
"""

from typing import Any

from app.config.business_constants import (
    PERCENTAGE_DECIMALS,
    PERCENTAGE_SCALE,
    POTENTIAL_AMOUNT_SCALE,
    POTENTIAL_ORDER_SCALE,
    ZERO_METRIC_VALUE,
    ZERO_RATE_VALUE,
)


def calculate_percentage(
    numerator: float,
    denominator: float,
    default: float = ZERO_RATE_VALUE,
    decimals: int = PERCENTAGE_DECIMALS
) -> float:
    """
    Calcula un porcentaje seguro (0-100%) con redondeo.

    Args:
        numerator: Valor del numerador
        denominator: Valor del denominador
        default: Valor predeterminado si el denominador es cero
        decimals: Cantidad de decimales para redondeo (default: 1)

    Returns:
        Porcentaje calculado entre 0 y 100 redondeado, o default si denominador es 0
    """
    if denominator == 0:
        return default
    result = (numerator / denominator) * PERCENTAGE_SCALE
    rounded = round(result, decimals)
    return max(ZERO_RATE_VALUE, min(rounded, PERCENTAGE_SCALE))


def calculate_average(
    total: float,
    count: int,
    default: float = ZERO_RATE_VALUE
) -> float:
    """
    Calcula el promedio de un total dividido por cantidad.

    Args:
        total: Suma total de valores
        count: Cantidad de elementos
        default: Valor predeterminado si count es cero

    Returns:
        Promedio calculado o default si count es 0
    """
    if count == 0:
        return default
    return total / count


def calculate_sample_stdev(
    values: list[float],
    default: float = ZERO_RATE_VALUE
) -> float:
    """
    Calcula la desviación estándar muestral (n-1).

    Args:
        values: Lista de valores numéricos
        default: Valor predeterminado si no hay suficientes valores

    Returns:
        Desviación estándar muestral o default si len(values) < 2
    """
    count = len(values)
    if count < 2:
        return default
    mean = sum(values) / count
    variance = sum((x - mean) ** 2 for x in values) / (count - 1)
    return variance ** 0.5


def add_participation(
    segments: list[dict[str, Any]],
    total_key: str = "total",
    participation_key: str = "participation"
) -> None:
    """
    Agrega porcentaje de participación a cada segmento basado en el total.

    Modifica la lista in-place agregando el campo de participación.

    Args:
        segments: Lista de diccionarios representando segmentos
        total_key: Clave que contiene el valor total
        participation_key: Clave donde se guardará el porcentaje de participación
    
    Returns:
        None. Modifica segments in-place agregando participation_key a cada elemento.
    """
    grand_total = sum(seg.get(total_key, 0) for seg in segments)
    for segment in segments:
        segment_total = segment.get(total_key, 0)
        segment[participation_key] = calculate_percentage(
            segment_total,
            grand_total
        )


def calculate_rotation(sales: float, current_stock: float) -> float:
    """
    Calcula la rotación de inventario (ventas / stock actual).

    Args:
        sales: Total de ventas del producto
        current_stock: Stock actual del producto

    Returns:
        Índice de rotación, o 0.0 si el stock actual es cero
    """
    if current_stock == 0:
        return ZERO_RATE_VALUE
    return sales / current_stock


def calculate_activity_rate(active: int, total: int) -> float:
    """
    Calcula la tasa de actividad como porcentaje.

    Args:
        active: Cantidad de elementos activos
        total: Total de elementos

    Returns:
        Porcentaje de actividad (0-100)
    """
    return calculate_percentage(active, total)


def calculate_fulfillment_rate(delivered: int, total_orders: int) -> float:
    """
    Calcula la tasa de cumplimiento de pedidos como porcentaje.

    Args:
        delivered: Cantidad de pedidos entregados
        total_orders: Total de pedidos

    Returns:
        Porcentaje de cumplimiento (0-100)
    """
    return calculate_percentage(delivered, total_orders)


def calculate_potential_index(total_amount: float, order_count: int) -> float:
    """
    Calcula el índice de potencial del cliente.

    Formula: (monto_total / POTENTIAL_AMOUNT_SCALE) + (cantidad_pedidos / POTENTIAL_ORDER_SCALE)

    Args:
        total_amount: Monto total de compras del cliente
        order_count: Cantidad de pedidos realizados

    Returns:
        Índice de potencial del cliente
    """
    amount_component = total_amount / POTENTIAL_AMOUNT_SCALE
    order_component = order_count / POTENTIAL_ORDER_SCALE
    return amount_component + order_component
