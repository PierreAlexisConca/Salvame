"""Analytics query filters for field agrochemical applications."""

from typing import Optional

from pydantic import Field, field_validator

from app.config.business_constants import (
    DEFAULT_SQL_LIMIT,
    MAX_FIELD_NAME_LENGTH,
    MAX_QUERY_LIMIT,
    MIN_QUERY_LIMIT,
)
from app.schemas.common import (
    PeriodFilters,
    VALID_AGROCHEMICAL_CATEGORIES,
    VALID_APPLICATION_STATUSES,
    _strip_optional_text,
    _validate_allowed_choice,
)


class AgrochemicalApplicationFilters(PeriodFilters):
    """Dynamic filters for agrochemical applications in the field.

    Attributes:
        status: Application state restricted to the SENASA workflow states.
        field_name: Field or plot name matched with a partial comparison.
        category: Agrochemical category applied during the period.
        limit: Maximum number of rows requested by the caller.
        year: Optional calendar year inherited from ``PeriodFilters``.
        month: Optional calendar month inherited from ``PeriodFilters``.
        date_from: Inclusive application start date.
        date_to: Inclusive application end date.

    Raises:
        ValueError: If a status, category, field name, or date range is invalid.
    """

    status: str = Field(
        None,
        description="Estado de la aplicación",
        example="COMPLETED",
        json_schema_extra={
            "pattern": "^(SCHEDULED|IN_PROCESS|COMPLETED|CANCELLED)$",
            "example": "COMPLETED",
        },
    )
    field_name: str = Field(
        None,
        description="Nombre del campo o parcela",
        example="Campo Norte",
        min_length=MIN_QUERY_LIMIT,
        max_length=MAX_FIELD_NAME_LENGTH,
    )
    category: str = Field(
        None,
        description="Categoría del agroquímico aplicado",
        example="HERBICIDE",
        json_schema_extra={
            "pattern": "^(HERBICIDE|INSECTICIDE|FUNGICIDE|FERTILIZER|BIOSTIMULANT)$",
            "example": "HERBICIDE",
        },
    )
    limit: int = Field(
        DEFAULT_SQL_LIMIT,
        description="Límite de resultados a retornar",
        example=DEFAULT_SQL_LIMIT,
        ge=MIN_QUERY_LIMIT,
        le=MAX_QUERY_LIMIT,
    )

    @field_validator("status")
    @classmethod
    def validate_status(cls, status: Optional[str]) -> Optional[str]:
        """Validate and normalize application workflow status values.

        Args:
            status: Raw status value supplied by the caller.

        Returns:
            Validated uppercase status or ``None``.

        Raises:
            ValueError: If ``status`` is not an allowed workflow status.
        """
        return _validate_allowed_choice(status, VALID_APPLICATION_STATUSES, "Estado inválido")

    @field_validator("category")
    @classmethod
    def validate_category(cls, category: Optional[str]) -> Optional[str]:
        """Validate and normalize phytosanitary category values.

        Args:
            category: Raw agrochemical category supplied by the caller.

        Returns:
            Validated uppercase category or ``None``.

        Raises:
            ValueError: If ``category`` is not an allowed agrochemical category.
        """
        return _validate_allowed_choice(
            category, VALID_AGROCHEMICAL_CATEGORIES, "Categoría inválida"
        )

    @field_validator("field_name")
    @classmethod
    def strip_whitespace(cls, raw_text: Optional[str]) -> Optional[str]:
        """Remove leading and trailing whitespace from field name filters.

        Args:
            raw_text: Optional field name string.

        Returns:
            Trimmed string or ``None`` when absent.
        """
        return _strip_optional_text(raw_text)


__all__ = ["AgrochemicalApplicationFilters"]
