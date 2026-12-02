"""Analytics query filters for agrochemicals."""

from datetime import date
from typing import Any, Optional

from pydantic import Field, field_validator, model_validator

from app.config.business_constants import (
    MAX_EXPIRATION_ALERT_DAYS,
    MAX_VALID_MONTH,
    MAX_VALID_YEAR,
    MIN_EXPIRATION_ALERT_DAYS,
    MIN_VALID_MONTH,
    MIN_VALID_YEAR,
    SENASA_EXPIRATION_ALERT_DAYS,
)
from app.schemas.base import FilterModel
from app.schemas.common import (
    VALID_AGROCHEMICAL_CATEGORIES,
    _resolve_period,
    _strip_optional_text,
    _validate_allowed_choice,
    _validate_range_field,
)


class AgrochemicalFilters(FilterModel):
    """Dynamic query filter schema for agrochemical catalog analytics endpoints.

    Attributes:
        category: Optional phytosanitary category code.
        manufacturer: Optional manufacturer or laboratory filter.
        active_ingredient: Optional active-ingredient substring filter.
        minimum_waiting_period: Minimum SENASA waiting period in days.
        maximum_waiting_period: Maximum SENASA waiting period in days.
        minimum_dose: Minimum recommended dose per hectare.
        maximum_dose: Maximum recommended dose per hectare.
        expiration_days: Lookahead horizon in days for SENASA expiry alerts.
        expiration_year: Optional calendar year for expiry filtering.
        expiration_month: Optional calendar month for expiry filtering.
        expiration_date_from: Inclusive lower expiry date bound.
        expiration_date_to: Inclusive upper expiry date bound.
    """

    category: str = Field(
        None,
        description="Filtrar por categoría fitosanitaria",
        example="HERBICIDE",
        json_schema_extra={
            "pattern": "^(HERBICIDE|INSECTICIDE|FUNGICIDE|FERTILIZER|BIOSTIMULANT)$",
            "example": "HERBICIDE",
        },
    )
    manufacturer: str = Field(
        None,
        description="Filtrar por fabricante o laboratorio",
        example="Bayer CropScience",
        min_length=2,
        max_length=200,
    )
    active_ingredient: str = Field(
        None,
        description="Filtrar por ingrediente activo",
        example="Glifosato",
        min_length=2,
        max_length=200,
    )
    minimum_waiting_period: int = Field(
        None, description="Días de carencia mínimos SENASA", example=7, ge=0
    )
    maximum_waiting_period: int = Field(
        None, description="Días de carencia máximos SENASA", example=30, ge=0
    )
    minimum_dose: float = Field(
        None, description="Dosis mínima de aplicación (L/ha o kg/ha)", example=0.5, ge=0
    )
    maximum_dose: float = Field(
        None, description="Dosis máxima de aplicación (L/ha o kg/ha)", example=5.0, ge=0
    )
    expiration_days: int = Field(
        SENASA_EXPIRATION_ALERT_DAYS,
        description="Días para vencimiento de registro SENASA (para alerta de vencimiento)",
        example=SENASA_EXPIRATION_ALERT_DAYS,
        ge=MIN_EXPIRATION_ALERT_DAYS,
        le=MAX_EXPIRATION_ALERT_DAYS,
    )
    expiration_year: int = Field(
        None,
        ge=MIN_VALID_YEAR,
        le=MAX_VALID_YEAR,
        description="Año de vencimiento del registro SENASA.",
        example=2027,
    )
    expiration_month: int = Field(
        None,
        ge=MIN_VALID_MONTH,
        le=MAX_VALID_MONTH,
        description="Mes de vencimiento del registro SENASA (1-12). Requiere anioVencimiento.",
        example=3,
    )
    expiration_date_from: date = Field(
        None,
        description="Fecha mínima de vencimiento SENASA (YYYY-MM-DD)",
        example="2027-01-01",
    )
    expiration_date_to: date = Field(
        None,
        description="Fecha máxima de vencimiento SENASA, inclusiva (YYYY-MM-DD)",
        example="2027-03-31",
    )

    @field_validator("category")
    @classmethod
    def validate_category(cls, category: Optional[str]) -> Optional[str]:
        """Normalize and validate an agrochemical category value.

        Args:
            category: Raw category string.

        Returns:
            Uppercased valid category or ``None``.

        Raises:
            ValueError: If ``category`` is not a recognized phytosanitary category.
        """
        return _validate_allowed_choice(
            category, VALID_AGROCHEMICAL_CATEGORIES, "Categoría inválida"
        )

    @field_validator("manufacturer", "active_ingredient")
    @classmethod
    def strip_whitespace(cls, raw_text: Optional[str]) -> Optional[str]:
        """Remove leading and trailing whitespace from string filters.

        Args:
            raw_text: Optional text filter value.

        Returns:
            Trimmed string or ``None`` when absent.
        """
        return _strip_optional_text(raw_text)

    @field_validator("maximum_waiting_period")
    @classmethod
    def validate_waiting_period_range(
        cls, maximum_waiting_period: Optional[int], validation_context: Any
    ) -> Optional[int]:
        """Validate that ``maximum_waiting_period`` >= ``minimum_waiting_period``.

        Args:
            maximum_waiting_period: Proposed maximum waiting days.
            validation_context: Pydantic validation context.

        Returns:
            Validated upper bound or ``None``.

        Raises:
            ValueError: If ``maximum_waiting_period < minimum_waiting_period``.
        """
        return _validate_range_field(
            maximum_waiting_period,
            "minimum_waiting_period",
            validation_context,
            "maximum_waiting_period",
        )

    @field_validator("maximum_dose")
    @classmethod
    def validate_dose_range(
        cls, maximum_dose: Optional[float], validation_context: Any
    ) -> Optional[float]:
        """Validate that ``maximum_dose`` is greater than or equal to ``minimum_dose``.

        Args:
            maximum_dose: Proposed upper dose bound.
            validation_context: Pydantic validation context.

        Returns:
            Validated upper dose bound or ``None``.

        Raises:
            ValueError: If ``maximum_dose < minimum_dose``.
        """
        return _validate_range_field(
            maximum_dose, "minimum_dose", validation_context, "maximum_dose"
        )

    @field_validator("expiration_date_to")
    @classmethod
    def validate_expiration_date_range(
        cls, expiration_date_to: Optional[date], validation_context: Any
    ) -> Optional[date]:
        """Ensure the explicit SENASA end date is not earlier than start date.

        Args:
            expiration_date_to: Proposed upper expiry date bound.
            validation_context: Pydantic validation context.

        Returns:
            Validated upper expiry date or ``None``.

        Raises:
            ValueError: If ``expiration_date_to < expiration_date_from``.
        """
        return _validate_range_field(
            expiration_date_to,
            "expiration_date_from",
            validation_context,
            "expiration_date_to",
        )

    @model_validator(mode="after")
    def normalize_expiration_date(self) -> "AgrochemicalFilters":
        """Resolve SENASA year and month shortcuts into concrete date bounds.

        Returns:
            Updated filter instance with normalized expiry date bounds.
        """
        self.expiration_date_from, self.expiration_date_to = _resolve_period(
            self.expiration_year,
            self.expiration_month,
            self.expiration_date_from,
            self.expiration_date_to,
            label="vencimiento SENASA",
        )
        return self


__all__ = ["AgrochemicalFilters"]
