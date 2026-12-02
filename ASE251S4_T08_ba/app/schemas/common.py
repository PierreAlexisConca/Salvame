"""Shared period helpers, validation utilities, and envelope schemas."""

from calendar import monthrange
from datetime import date
from typing import Any, List, Optional

from pydantic import Field, field_validator, model_validator

from app.config.business_constants import (
    MAX_VALID_MONTH,
    MAX_VALID_YEAR,
    MIN_VALID_MONTH,
    MIN_VALID_YEAR,
)
from app.schemas.base import FilterModel, ResponseModel

YEAR_MIN = MIN_VALID_YEAR
YEAR_MAX = MAX_VALID_YEAR
VALID_AGROCHEMICAL_CATEGORIES = frozenset(
    {"HERBICIDE", "INSECTICIDE", "FUNGICIDE", "FERTILIZER", "BIOSTIMULANT"}
)
VALID_APPLICATION_STATUSES = frozenset({"SCHEDULED", "IN_PROCESS", "COMPLETED", "CANCELLED"})
VALID_ORDER_STATUSES = frozenset({"PENDING", "CONFIRMED", "IN_PROCESS", "DELIVERED", "CANCELLED"})
VALID_MOVEMENT_TYPES = frozenset({"IN", "OUT"})


def _strip_optional_text(raw_text: Optional[str]) -> Optional[str]:
    """Trim surrounding whitespace when a string filter is provided."""
    return raw_text.strip() if raw_text else raw_text


def _validate_range_field(
    maximum_value: Optional[Any],
    minimum_field_name: str,
    validation_context: Any,
    field_display_name: str,
) -> Optional[Any]:
    """Validate that a maximum value is greater than or equal to its minimum."""
    minimum_value = validation_context.data.get(minimum_field_name)
    if maximum_value is not None and minimum_value is not None and maximum_value < minimum_value:
        raise ValueError(f"{field_display_name} debe ser mayor o igual a {minimum_field_name}")
    return maximum_value


def _validate_allowed_choice(
    raw_choice: Optional[str],
    allowed_choices: frozenset[str],
    error_prefix: str,
) -> Optional[str]:
    """Normalize and validate an uppercase enumerated query filter."""
    if raw_choice is None:
        return None
    normalized = raw_choice.upper().strip()
    if normalized not in allowed_choices:
        allowed_list = ", ".join(sorted(allowed_choices))
        raise ValueError(f"{error_prefix}. Valores válidos: {allowed_list}")
    return normalized


def _year_month_range(year: int, month: Optional[int]) -> tuple[date, date]:
    """Return inclusive calendar bounds for a year or year/month pair."""
    if month is None:
        return date(year, 1, 1), date(year, MAX_VALID_MONTH, 31)
    return date(year, month, 1), date(year, month, monthrange(year, month)[1])


def _intersect_bounds(
    start_date: date,
    end_date: date,
    date_from: Optional[date],
    date_to: Optional[date],
    label: str,
) -> tuple[date, date]:
    """Intersect calendar bounds with explicit dates and validate order."""
    if date_from is not None:
        start_date = max(start_date, date_from)
    if date_to is not None:
        end_date = min(end_date, date_to)
    if start_date > end_date:
        raise ValueError(f"{label}: las fechas explícitas no intersectan con year/month")
    return start_date, end_date


def _resolve_period(
    year: Optional[int],
    month: Optional[int],
    date_from: Optional[date],
    date_to: Optional[date],
    label: str = "período",
) -> tuple[Optional[date], Optional[date]]:
    """Resolve year/month shortcuts into an inclusive intersected date range."""
    if month is not None and year is None:
        raise ValueError(f"{label}: `month` requiere `year`")
    if year is None:
        return date_from, date_to
    start_date, end_date = _year_month_range(year, month)
    return _intersect_bounds(start_date, end_date, date_from, date_to, label)


class PeriodFilters(FilterModel):
    """Reusable temporal filter model shared across transactional endpoints.

    Resolves ``year`` and ``month`` selectors into inclusive ``date_from`` and
    ``date_to`` bounds, intersecting with explicit dates when both are supplied.

    Attributes:
        year: Optional calendar year shortcut normalized to inclusive date bounds.
        month: Optional calendar month shortcut (1-12) requiring ``year``.
        date_from: Inclusive period start date in ISO format.
        date_to: Inclusive period end date in ISO format.
    """

    year: int = Field(
        None,
        ge=MIN_VALID_YEAR,
        le=MAX_VALID_YEAR,
        description="Año del período (ej: 2026). Se normaliza a date_from/date_to.",
        example=2026,
    )
    month: int = Field(
        None,
        ge=MIN_VALID_MONTH,
        le=MAX_VALID_MONTH,
        description="Mes del período (1-12). Requiere `year`.",
        example=11,
    )
    date_from: date = Field(
        None,
        description="Fecha de start del período (YYYY-MM-DD)",
        example="2026-01-01",
    )
    date_to: date = Field(
        None,
        description="Fecha de end del período, inclusiva (YYYY-MM-DD)",
        example="2026-12-31",
    )

    @field_validator("date_to")
    @classmethod
    def validate_date_range(
        cls, end_date: Optional[date], validation_context: Any
    ) -> Optional[date]:
        """Validate that the explicit end date is not earlier than start date.

        Args:
            end_date: Proposed inclusive end date.
            validation_context: Pydantic validation state containing ``date_from``.

        Returns:
            Validated end date or ``None``.

        Raises:
            ValueError: If ``end_date`` precedes ``date_from``.
        """
        return _validate_range_field(end_date, "date_from", validation_context, "date_to")

    @model_validator(mode="after")
    def normalize_period(self) -> "PeriodFilters":
        """Normalize year and month shortcuts into explicit calendar date bounds.

        Returns:
            Updated filter instance with resolved ``date_from`` and ``date_to``.
        """
        self.date_from, self.date_to = _resolve_period(
            self.year, self.month, self.date_from, self.date_to
        )
        return self


class ErrorResponseModel(ResponseModel):
    """Standard error payload returned when request validation or execution fails.

    Attributes:
        detail: Sanitized error description free of credentials or internal hosts.
    """

    detail: str = Field(
        ...,
        example="Parámetros inválidos: date_to debe ser mayor o igual a date_from",
        description="Mensaje seguro de error. Nunca incluye credenciales ni cadenas de conexión.",
    )


class ApiResponseContainer(ResponseModel):
    """Standard response envelope wrapping analytics records and execution metadata.

    Attributes:
        status: Execution status label for the API response.
        timestamp: UTC ISO-8601 generation timestamp.
        count: Number of analytics records included in the payload.
        analytics_records: Processed indicator records serialized under ``data``.
    """

    status: str = Field(
        default="success",
        alias="status",
        example="success",
        description="Estado de la transacción de la API",
    )
    timestamp: str = Field(
        ...,
        example="2026-09-24T00:00:00Z",
        description="Estampa de tiempo de ejecución UTC ISO 8601",
    )
    count: int = Field(
        ..., example=3, description="Número total de registros analíticos retornados"
    )
    analytics_records: List[Any] = Field(
        ..., description="Resultados procesados por la agregación analítica"
    )


__all__ = [
    "PeriodFilters",
    "ErrorResponseModel",
    "ApiResponseContainer",
    "YEAR_MIN",
    "YEAR_MAX",
    "VALID_AGROCHEMICAL_CATEGORIES",
    "VALID_APPLICATION_STATUSES",
    "VALID_ORDER_STATUSES",
    "VALID_MOVEMENT_TYPES",
    "_strip_optional_text",
    "_validate_allowed_choice",
    "_year_month_range",
    "_intersect_bounds",
    "_resolve_period",
    "_validate_range_field",
]
