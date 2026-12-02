"""Alias-aware Pydantic bases shared by every analytics schema.

Python identifiers are written in English while the public HTTP query
parameters and JSON response keys preserve the documented API contract.
"""

from typing import Callable

from pydantic import BaseModel, ConfigDict

FILTER_ALIASES: dict[str, str] = {
    "year": "year",
    "month": "month",
    "date_from": "startDate",
    "date_to": "endDate",
    "country": "country",
    "city": "city",
    "customer_type": "customerType",
    "customer_code": "codigo",
    "active": "activo",
    "status": "status",
    "category": "category",
    "origin": "origen",
    "minimum_price": "precioMin",
    "maximum_price": "precioMax",
    "minimum_stock": "stockMin",
    "maximum_stock": "stockMax",
    "manufacturer": "fabricante",
    "active_ingredient": "ingredienteActivo",
    "minimum_waiting_period": "carenciaMin",
    "maximum_waiting_period": "carenciaMax",
    "minimum_dose": "dosisMin",
    "maximum_dose": "dosisMax",
    "expiration_days": "diasVencimiento",
    "expiration_year": "anioVencimiento",
    "expiration_month": "mesVencimiento",
    "expiration_date_from": "fechaVencimientoDesde",
    "expiration_date_to": "fechaVencimientoHasta",
    "customer_id": "customerId",
    "minimum_amount": "montoMin",
    "maximum_amount": "montoMax",
    "product_id": "productId",
    "movement_type": "tipoMovimiento",
    "field_name": "campoNombre",
}

RESPONSE_ALIASES: dict[str, str] = {
    "analytics_records": "data",
    "category": "category",
    "total_products": "totalProductos",
    "total_stock": "stockTotal",
    "total_inventory_value": "valorTotalInventario",
    "average_price": "precioPromedio",
    "low_stock_products": "productosStockBajo",
    "manufacturer": "fabricante",
    "managed_categories": "categoriasManejadas",
    "average_waiting_days": "carenciaPromedioDias",
    "average_maximum_dose": "dosisMaximaPromedio",
    "code": "codigo",
    "name": "nombre",
    "unit_price": "precioUnitario",
    "current_stock": "stockActual",
    "minimum_stock": "stockMinimo",
    "stock_deficit": "deficitStock",
    "estimated_restock_cost": "costoReabastecimientoEstimado",
    "risk_level": "nivelRiesgo",
    "country": "country",
    "city": "city",
    "customer_type": "customerType",
    "total_customers": "totalCustomers",
    "percentage": "porcentaje",
    "active_customers": "clientesActivos",
    "inactive_customers": "clientesInactivos",
    "total_countries": "totalPaises",
    "total_customer_types": "totalTiposCliente",
    "activity_rate": "tasaActividad",
    "average_dose_per_hectare": "dosisPromedioHa",
    "senasa_registration": "registroSenasa",
    "expiration_date": "fechaVencimiento",
    "days_to_expiration": "diasParaVencer",
    "alert_status": "estadoAlerta",
    "commercial_name": "nombreComercial",
    "total_formulations": "totalFormulaciones",
    "total_categories": "totalCategorias",
    "total_manufacturers": "totalFabricantes",
    "minimum_waiting_period": "carenciaMinima",
    "maximum_waiting_period": "carenciaMaxima",
    "average_waiting_period": "carenciaPromedio",
    "waiting_period_range": "rangoCarencia",
    "minimum_dose": "dosisMinima",
    "maximum_dose": "dosisMaxima",
    "average_dose": "dosisPromedio",
    "unit_of_measure": "unidadMedida",
    "origin": "origen",
    "total_stock_value": "valorTotalStock",
    "participation": "participacion",
    "customer_id": "customerId",
    "customer": "cliente",
    "total_orders": "totalPedidos",
    "total_amount_purchased": "montoTotalComprado",
    "average_ticket": "ticketPromedio",
    "delivered_orders": "pedidosEntregados",
    "last_order": "ultimoPedido",
    "days_since_last_order": "diasDesdeUltimoPedido",
    "potential_segment": "segmentoPotencial",
    "potential_index": "indicePotencial",
    "total_amount": "montoTotal",
    "cancelled_orders": "pedidosCancelados",
    "fulfillment_rate": "tasaCumplimiento",
    "first_order": "primerPedido",
    "product_id": "productId",
    "product": "producto",
    "entries": "entradas",
    "exits": "salidas",
    "entries_value": "valorEntradas",
    "exits_value": "valorSalidas",
    "net_value": "valorNeto",
    "total_movements": "totalMovimientos",
    "last_movement": "ultimoMovimiento",
    "balance_status": "estadoBalance",
    "application_number": "applicationNumber",
    "field_name": "fieldName",
    "area_hectares": "areaHectares",
    "application_date": "applicationDate",
    "total_cost": "totalCost",
    "temperature_celsius": "temperatureCelsius",
    "humidity_percentage": "humidityPercentage",
    "agrochemical_id": "agrochemicalId",
    "agrochemical_name": "agrochemicalName",
    "usage_frequency": "frecuenciaUso",
    "total_hectares": "hectareasTotales",
    "unit_measure": "unitMeasure",
    "application_count": "numeroAplicaciones",
    "dose_deviation": "desviacionDosis",
    "average_cost_per_hectare": "costoPromedioHa",
    "treated_hectares": "hectareasTratadas",
    "first_application": "primeraAplicacion",
    "last_application": "ultimaAplicacion",
    "distinct_categories": "categoriasDiferentes",
    "total_applications": "totalAplicaciones",
    "entries_last_90_days": "entradas90Dias",
    "exits_last_90_days": "salidas90Dias",
    "exits_value_last_90_days": "valorSalidas90Dias",
    "turnover": "rotacion",
    "turnover_classification": "clasificacionRotacion",
    "movements_last_90_days": "movimientos90Dias",
    "status": "status",
}


def alias_generator(aliases: dict[str, str]) -> Callable[[str], str]:
    """Build a Pydantic alias generator callable for one schema family.

    Args:
        aliases: Mapping from Python field identifiers to public API keys.

    Returns:
        Function mapping a schema field name to its configured alias.
    """

    def generate(field_name: str) -> str:
        """Resolve the public alias for one model field.

        Args:
            field_name: Python field name declared in the schema.

        Returns:
            The configured alias, or the original name when none exists.
        """
        return aliases.get(field_name, field_name)

    return generate


class FilterModel(BaseModel):
    """Base Pydantic model for query filter schemas with public API aliases."""

    model_config = ConfigDict(
        populate_by_name=True,
        alias_generator=alias_generator(FILTER_ALIASES),
        extra="ignore",
    )


class ResponseModel(BaseModel):
    """Base Pydantic model for response schemas serialized using public aliases."""

    model_config = ConfigDict(
        populate_by_name=True,
        serialize_by_alias=True,
        alias_generator=alias_generator(RESPONSE_ALIASES),
    )


def as_alias(name: str, aliases: dict[str, str] | None = None) -> str:
    """Return the public API alias for a Python schema field name.

    Args:
        name: Internal Python field identifier.
        aliases: Optional custom alias mapping; defaults to ``RESPONSE_ALIASES``.

    Returns:
        Mapped public key or ``name`` when unmapped.
    """
    return (aliases or RESPONSE_ALIASES).get(name, name)


__all__ = [
    "FILTER_ALIASES",
    "RESPONSE_ALIASES",
    "FilterModel",
    "ResponseModel",
    "alias_generator",
    "as_alias",
]
