"""Analytics response models for agrochemical catalog endpoints."""

from typing import List

from pydantic import Field

from app.schemas.base import ResponseModel


class ManufacturerRankingModel(ResponseModel):
    """Response schema ranking agrochemical manufacturers by catalog presence.

    Attributes:
        manufacturer: Manufacturer brand or laboratory name.
        total_products: Count of active agrochemicals offered by the manufacturer.
        managed_categories: Distinct phytosanitary categories supplied.
        average_waiting_days: Mean SENASA pre-harvest waiting period in days.
        average_maximum_dose: Mean maximum recommended dose across products.
    """

    manufacturer: str = Field(
        ..., example="Bayer CropScience", description="Nombre de la marca o fabricante agrícola"
    )
    total_products: int = Field(
        ..., example=8, description="Número de agroquímicos comercializados por el fabricante"
    )
    managed_categories: List[str] = Field(
        ...,
        example=["HERBICIDE", "FUNGICIDE"],
        description="Categorías de pesticidas/fertilizantes que produce",
    )
    average_waiting_days: float = Field(
        ..., example=14.5, description="Promedio de días de carencia requeridos por SENASA"
    )
    average_maximum_dose: float = Field(
        ..., example=2.75, description="Promedio de dosis máxima recomendada (L/ha o kg/ha)"
    )


class AgrochemicalsByCategoryModel(ResponseModel):
    """Response schema summarizing agrochemical portfolio metrics by category.

    Attributes:
        category: Phytosanitary category identifier.
        total_products: Count of registered products in the category.
        average_dose_per_hectare: Mean application dose per hectare.
        average_waiting_days: Mean SENASA pre-harvest waiting period in days.
    """

    category: str = Field(..., example="HERBICIDE", description="Categoría fitosanitaria")
    total_products: int = Field(..., example=8, description="Cantidad de productos en la categoría")
    average_dose_per_hectare: float = Field(
        ..., example=2.3, description="Dosis promedio de aplicación por hectárea"
    )
    average_waiting_days: float = Field(
        ..., example=14.5, description="Tiempo promedio de carencia SENASA en días"
    )


class SenasaExpirationModel(ResponseModel):
    """Response schema representing a SENASA registration expiration warning.

    Attributes:
        commercial_name: Commercial agrochemical product name.
        manufacturer: Manufacturer or laboratory name.
        category: Phytosanitary category identifier.
        senasa_registration: Official SENASA registration code.
        expiration_date: Registration expiry date in ISO format.
        days_to_expiration: Remaining days until expiration.
        alert_status: Severity classification (``URGENTE``, ``ATENCION``, or ``PROXIMAMENTE``).
    """

    commercial_name: str = Field(
        ..., example="Roundup Max", description="Nombre comercial del agroquímico"
    )
    manufacturer: str = Field(..., example="Bayer", description="Marca o laboratorio fabricante")
    category: str = Field(..., example="HERBICIDE", description="Tipo fitosanitario")
    senasa_registration: str = Field(
        ..., example="SEN-2024-001", description="Número de registro oficial SENASA"
    )
    expiration_date: str = Field(
        ..., example="2025-03-15", description="Fecha de expiración del registro"
    )
    days_to_expiration: int = Field(
        ..., example=45, description="Días restantes hasta el vencimiento"
    )
    alert_status: str = Field(
        ..., example="ATENCION", description="Nivel de alerta: URGENTE, ATENCION o PROXIMAMENTE"
    )


class ActiveIngredientModel(ResponseModel):
    """Response schema ranking active chemical or biological ingredients.

    Attributes:
        active_ingredient: Base active compound name.
        total_formulations: Number of formulations using this ingredient.
        total_categories: Count of distinct categories covered.
        total_manufacturers: Count of distinct supplying manufacturers.
        average_waiting_days: Mean waiting period before harvest in days.
    """

    active_ingredient: str = Field(
        ..., example="Glifosato 74.7%", description="Compuesto químico o biológico base"
    )
    total_formulations: int = Field(
        ..., example=5, description="Número de productos con este ingrediente"
    )
    total_categories: int = Field(..., example=1, description="Diversidad de usos fitosanitarios")
    total_manufacturers: int = Field(..., example=3, description="Cantidad de proveedores")
    average_waiting_days: float = Field(
        ..., example=14.0, description="Tiempo promedio de espera antes de cosecha"
    )


class WaitingPeriodByCategoryModel(ResponseModel):
    """Response schema summarizing SENASA waiting-period bounds by category.

    Attributes:
        category: Phytosanitary category identifier.
        minimum_waiting_period: Shortest waiting period in days.
        maximum_waiting_period: Longest waiting period in days.
        average_waiting_period: Mean waiting period in days.
        total_products: Number of products evaluated in the category.
        waiting_period_range: Formatted range string in days.
    """

    category: str = Field(..., example="INSECTICIDE", description="Tipo fitosanitario")
    minimum_waiting_period: int = Field(
        ..., example=14, description="Menor tiempo de espera registrado (días)"
    )
    maximum_waiting_period: int = Field(
        ..., example=28, description="Mayor tiempo de espera registrado (días)"
    )
    average_waiting_period: float = Field(
        ..., example=21.0, description="Promedio de días de carencia"
    )
    total_products: int = Field(..., example=6, description="Cantidad de productos en la categoría")
    waiting_period_range: str = Field(
        ..., example="14 - 28 días", description="Rango textual del período de espera"
    )


class DosageByTypeModel(ResponseModel):
    """Response schema reporting application dosage bounds and units by category.

    Attributes:
        category: Agrochemical category identifier.
        minimum_dose: Lowest registered maximum dose.
        maximum_dose: Highest registered maximum dose.
        average_dose: Mean recommended dose across products.
        total_products: Number of analyzed products.
        unit_of_measure: Dose unit (``kg/ha`` or ``L/ha``).
    """

    category: str = Field(..., example="FERTILIZER", description="Tipo de agroquímico")
    minimum_dose: float = Field(..., example=150.0, description="Menor dosis registrada")
    maximum_dose: float = Field(..., example=250.0, description="Mayor dosis registrada")
    average_dose: float = Field(..., example=200.0, description="Dosis promedio de aplicación")
    total_products: int = Field(..., example=4, description="Cantidad de productos analizados")
    unit_of_measure: str = Field(
        ..., example="kg/ha", description="Unidad de medida (kg/ha o L/ha)"
    )


__all__ = [
    "ManufacturerRankingModel",
    "AgrochemicalsByCategoryModel",
    "SenasaExpirationModel",
    "ActiveIngredientModel",
    "WaitingPeriodByCategoryModel",
    "DosageByTypeModel",
]
