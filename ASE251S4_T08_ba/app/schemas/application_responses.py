"""Analytics response models for field agrochemical application endpoints."""

from pydantic import Field

from app.schemas.base import ResponseModel


class ApplicationByPeriodModel(ResponseModel):
    """Response schema representing a field agrochemical application record in a period.

    Attributes:
        application_number: Unique field application identifier code.
        field_name: Name of the treated agricultural plot or field.
        area_hectares: Treated surface area in hectares.
        application_date: Execution date in ISO format.
        responsible: Agronomist or operator responsible for the application.
        status: Application workflow status.
        total_products: Number of distinct products applied.
        total_cost: Total application cost in PEN.
        temperature_celsius: Ambient temperature recorded during application.
        humidity_percentage: Relative humidity recorded during application.
    """

    application_number: str = Field(..., example="APP-2024-001", description="Número de aplicación")
    field_name: str = Field(..., example="Parcela Norte", description="Nombre del campo")
    area_hectares: float = Field(..., example=12.5, description="Área tratada en hectáreas")
    application_date: str = Field(..., example="2024-09-15", description="Fecha de aplicación")
    responsible: str = Field(..., example="Juan Pérez", description="Responsable de la aplicación")
    status: str = Field(..., example="COMPLETED", description="Estado de la aplicación")
    total_products: int = Field(..., example=3, description="Cantidad de productos aplicados")
    total_cost: float = Field(..., example=2450.50, description="Costo total de la aplicación (S/)")
    temperature_celsius: float = Field(
        None, example=25.5, description="Temperatura al momento de aplicación (°C)"
    )
    humidity_percentage: float = Field(None, example=65.0, description="Humedad relativa (%)")


class MostUsedAgrochemicalModel(ResponseModel):
    """Response schema summarizing usage frequency and cost for field agrochemicals.

    Attributes:
        agrochemical_id: Agrochemical product identifier.
        agrochemical_name: Commercial agrochemical name.
        category: Phytosanitary category code.
        usage_frequency: Count of distinct field applications using the product.
        average_dose: Mean applied dose per hectare.
        total_hectares: Cumulative treated area in hectares.
        total_cost: Cumulative cost across applications in PEN.
        unit_measure: Unit of dose measurement.
    """

    agrochemical_id: str = Field(
        ..., example="650f1a2b3c4d5e6f7a8b9c30", description="ID del agroquímico"
    )
    agrochemical_name: str = Field(..., example="Roundup Max", description="Nombre comercial")
    category: str = Field(..., example="HERBICIDE", description="Categoría")
    usage_frequency: int = Field(..., example=15, description="Veces que fue aplicado")
    average_dose: float = Field(..., example=2.3, description="Dosis promedio aplicada")
    total_hectares: float = Field(..., example=187.5, description="Hectáreas totales tratadas")
    total_cost: float = Field(..., example=18750.0, description="Costo total acumulado (S/)")
    unit_measure: str = Field(..., example="L/ha", description="Unidad de medida")


class ApplicationEfficiencyModel(ResponseModel):
    """Response schema evaluating dosage consistency and cost efficiency by category.

    Attributes:
        category: Phytosanitary category identifier.
        application_count: Count of distinct applications in the category.
        average_dose: Mean applied dose across detail records.
        dose_deviation: Sample standard deviation of applied doses, if computable.
        average_cost_per_hectare: Mean application cost per treated hectare in PEN.
        total_hectares: Total treated area in hectares.
        total_cost: Total cumulative cost in PEN.
    """

    category: str = Field(..., example="HERBICIDE", description="Categoría del agroquímico")
    application_count: int = Field(
        ..., example=45, description="Número de aplicaciones realizadas"
    )
    average_dose: float = Field(..., example=2.5, description="Dosis promedio aplicada")
    dose_deviation: float = Field(None, example=0.5, description="Desviación estándar de dosis")
    average_cost_per_hectare: float = Field(
        ..., example=125.50, description="Costo promedio por hectárea (S/)"
    )
    total_hectares: float = Field(..., example=560.0, description="Hectáreas totales tratadas")
    total_cost: float = Field(..., example=70280.0, description="Costo total de aplicaciones (S/)")


class FieldHistoryModel(ResponseModel):
    """Response schema summarizing treatment traceability per agricultural field.

    Attributes:
        field_name: Agricultural plot or field name.
        total_applications: Total distinct applications executed on the field.
        treated_hectares: Cumulative hectares treated on the field.
        total_cost: Cumulative cost across field treatments in PEN.
        first_application: Earliest recorded application date.
        last_application: Latest recorded application date.
        distinct_categories: Number of distinct agrochemical categories applied.
    """

    field_name: str = Field(..., example="Parcela Norte", description="Nombre del campo")
    total_applications: int = Field(..., example=12, description="Total de aplicaciones realizadas")
    treated_hectares: float = Field(..., example=150.0, description="Hectáreas tratadas")
    total_cost: float = Field(..., example=29400.0, description="Costo total acumulado (S/)")
    first_application: str = Field(
        ..., example="2024-01-15", description="Fecha de la primera aplicación"
    )
    last_application: str = Field(
        ..., example="2024-10-20", description="Fecha de la última aplicación"
    )
    distinct_categories: int = Field(
        ..., example=4, description="Cantidad de categorías diferentes aplicadas"
    )


__all__ = [
    "ApplicationByPeriodModel",
    "MostUsedAgrochemicalModel",
    "ApplicationEfficiencyModel",
    "FieldHistoryModel",
]
