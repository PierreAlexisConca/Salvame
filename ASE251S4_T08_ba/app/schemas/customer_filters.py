"""Analytics query filters for customers."""

from typing import Optional

from pydantic import Field, field_validator

from app.schemas.common import PeriodFilters, _strip_optional_text


class CustomerFilters(PeriodFilters):
    """Dynamic query filter schema for customer portfolio and spending endpoints.

    Inherits temporal period filters from ``PeriodFilters`` for indicators
    joined against SQL Server customer order history.

    Attributes:
        country: Optional country filter.
        city: Optional city filter.
        customer_type: Optional commercial customer segment filter.
        active: Active status flag (defaults to ``True``).
        status: Optional SQL Server order status filter.
    """

    country: str = Field(
        None,
        description="Filtrar por país específico (ej: 'Perú', 'Chile')",
        example="Perú",
        min_length=2,
        max_length=100,
    )
    city: str = Field(
        None,
        description="Filtrar por ciudad específica (ej: 'Lima', 'Arequipa')",
        example="Lima",
        min_length=2,
        max_length=100,
    )
    customer_type: str = Field(
        None,
        description="Filtrar por tipo de cliente (exportador, importador, mayorista, etc.)",
        example="exportador",
        min_length=2,
        max_length=50,
    )
    active: bool = Field(
        True, description="Filtrar por estado activo (True) o inactivo (False)", example=True
    )
    status: str = Field(
        None,
        description=(
            "Estado del pedido usado en indicadores transversales con SQL Server. "
            "Valores: PENDING, CONFIRMED, IN_PROCESS, DELIVERED, CANCELLED."
        ),
        example="DELIVERED",
        pattern="^(PENDING|CONFIRMED|IN_PROCESS|DELIVERED|CANCELLED)$",
    )

    @field_validator("country", "city", "customer_type")
    @classmethod
    def strip_whitespace(cls, raw_text: Optional[str]) -> Optional[str]:
        """Remove leading and trailing whitespace from string filters.

        Args:
            raw_text: Optional raw string filter value.

        Returns:
            Trimmed string or ``None`` when absent.
        """
        return _strip_optional_text(raw_text)


__all__ = ["CustomerFilters"]
