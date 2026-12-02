"""Analytics query filters for products and stock movements."""

from typing import Any, Optional

from pydantic import Field, field_validator

from app.schemas.base import FilterModel
from app.schemas.common import (
    PeriodFilters,
    VALID_MOVEMENT_TYPES,
    _strip_optional_text,
    _validate_allowed_choice,
    _validate_range_field,
)


class ProductFilters(FilterModel):
    """Dynamic query filter schema for product and inventory analytics endpoints.

    Attributes:
        category: Optional product category filter.
        origin: Optional product origin filter.
        minimum_price: Inclusive lower bound for unit price.
        maximum_price: Inclusive upper bound for unit price.
        minimum_stock: Inclusive lower bound for stock quantity.
        maximum_stock: Inclusive upper bound for stock quantity.
    """

    category: str = Field(
        None,
        description="Filtrar por categoría de producto (Fertilizantes, Semillas, etc.)",
        example="Fertilizantes",
        min_length=2,
        max_length=100,
    )
    origin: str = Field(
        None,
        description="Filtrar por origen del producto (Nacional, Importado, o zona específica)",
        example="Nacional",
        min_length=2,
        max_length=100,
    )
    minimum_price: float = Field(
        None, description="Precio unitario mínimo en soles (S/)", example=50.0, ge=0
    )
    maximum_price: float = Field(
        None, description="Precio unitario máximo en soles (S/)", example=500.0, ge=0
    )
    minimum_stock: int = Field(None, description="Stock mínimo de unidades", example=10, ge=0)
    maximum_stock: int = Field(None, description="Stock máximo de unidades", example=1000, ge=0)

    @field_validator("category", "origin")
    @classmethod
    def strip_whitespace(cls, raw_text: Optional[str]) -> Optional[str]:
        """Remove leading and trailing whitespace from text filters.

        Args:
            raw_text: Optional raw string parameter.

        Returns:
            Trimmed string or ``None`` when absent.
        """
        return _strip_optional_text(raw_text)

    @field_validator("maximum_price")
    @classmethod
    def validate_price_range(
        cls, maximum_price: Optional[float], validation_context: Any
    ) -> Optional[float]:
        """Validate that ``maximum_price`` is not lower than ``minimum_price``.

        Args:
            maximum_price: Proposed upper price bound.
            validation_context: Pydantic validation context containing ``minimum_price``.

        Returns:
            Validated upper price bound or ``None``.

        Raises:
            ValueError: If ``maximum_price < minimum_price``.
        """
        return _validate_range_field(
            maximum_price, "minimum_price", validation_context, "maximum_price"
        )

    @field_validator("maximum_stock")
    @classmethod
    def validate_stock_range(
        cls, maximum_stock: Optional[int], validation_context: Any
    ) -> Optional[int]:
        """Validate that ``maximum_stock`` is not lower than ``minimum_stock``.

        Args:
            maximum_stock: Proposed upper stock bound.
            validation_context: Pydantic validation context containing ``minimum_stock``.

        Returns:
            Validated upper stock bound or ``None``.

        Raises:
            ValueError: If ``maximum_stock < minimum_stock``.
        """
        return _validate_range_field(
            maximum_stock, "minimum_stock", validation_context, "maximum_stock"
        )


class StockMovementFilters(PeriodFilters):
    """Dynamic query filter schema for stock movement and rotation endpoints.

    Attributes:
        product_id: Optional MongoDB product identifier.
        movement_type: Optional SQL movement direction (``IN`` or ``OUT``).
    """

    product_id: str = Field(
        None,
        description="ID específico del producto en MongoDB",
        example="650f1a2b3c4d5e6f7a8b9c01",
        min_length=10,
        max_length=100,
    )
    movement_type: str = Field(
        None,
        description="Tipo de movimiento (IN=entrada, OUT=salida)",
        example="OUT",
        json_schema_extra={"pattern": "^(IN|OUT)$", "example": "OUT"},
    )

    @field_validator("movement_type")
    @classmethod
    def validate_movement_type(cls, movement_type: Optional[str]) -> Optional[str]:
        """Normalize and validate stock movement direction values.

        Args:
            movement_type: Raw movement type string.

        Returns:
            Uppercased valid movement type or ``None``.

        Raises:
            ValueError: If ``movement_type`` is not ``IN`` or ``OUT``.
        """
        return _validate_allowed_choice(
            movement_type, VALID_MOVEMENT_TYPES, "Tipo de movimiento inválido"
        )


__all__ = ["ProductFilters", "StockMovementFilters"]
