"""Analytics query filters and response models for customer orders."""

from typing import Any, Optional

from pydantic import Field, field_validator

from app.schemas.base import ResponseModel
from app.schemas.common import (
    PeriodFilters,
    VALID_ORDER_STATUSES,
    _validate_allowed_choice,
    _validate_range_field,
)


class OrderFilters(PeriodFilters):
    """Dynamic query filter schema for customer-order analytics endpoints.

    Attributes:
        customer_id: Optional MongoDB customer identifier.
        customer_code: Optional customer code filter.
        minimum_amount: Inclusive lower bound for cumulative order amount.
        maximum_amount: Inclusive upper bound for cumulative order amount.
        status: Optional SQL Server order workflow status.
    """

    customer_id: str = Field(
        None,
        description="ID específico del cliente en MongoDB",
        example="650f1a2b3c4d5e6f7a8b9c21",
        min_length=10,
        max_length=100,
    )
    customer_code: str = Field(
        None,
        description="Código del cliente",
        example="CLI-001",
        min_length=1,
        max_length=50,
        validation_alias="codigo",
        json_schema_extra={
            "pattern": "^[A-Z0-9-]+$",
        },
    )
    minimum_amount: float = Field(
        None, description="Monto mínimo del pedido en soles (S/)", example=1000.0, ge=0
    )
    maximum_amount: float = Field(
        None, description="Monto máximo del pedido en soles (S/)", example=50000.0, ge=0
    )
    status: str = Field(
        None,
        description="Estado del pedido",
        example="DELIVERED",
        json_schema_extra={
            "pattern": "^(PENDING|CONFIRMED|IN_PROCESS|DELIVERED|CANCELLED)$",
            "example": "DELIVERED",
        },
    )

    @field_validator("status")
    @classmethod
    def validate_status(cls, status: Optional[str]) -> Optional[str]:
        """Validate and normalize order workflow status values.

        Args:
            status: Raw status value supplied by the caller.

        Returns:
            Validated uppercase order status or ``None``.

        Raises:
            ValueError: If ``status`` is not a recognized order workflow status.
        """
        return _validate_allowed_choice(status, VALID_ORDER_STATUSES, "Estado inválido")

    @field_validator("maximum_amount")
    @classmethod
    def validate_amount_range(
        cls, maximum_amount: Optional[float], validation_context: Any
    ) -> Optional[float]:
        """Validate that ``maximum_amount`` is >= ``minimum_amount``.

        Args:
            maximum_amount: Proposed upper order-amount bound.
            validation_context: Pydantic validation context containing ``minimum_amount``.

        Returns:
            Validated upper amount bound or ``None``.

        Raises:
            ValueError: If ``maximum_amount < minimum_amount``.
        """
        return _validate_range_field(
            maximum_amount, "minimum_amount", validation_context, "maximum_amount"
        )


class OrdersByCustomerModel(ResponseModel):
    """Response schema consolidating order volume and fulfillment rates per customer.

    Attributes:
        customer_id: MongoDB customer identifier.
        code: Customer alphanumeric code.
        customer: Customer business name.
        country: Customer country.
        city: Customer city.
        total_orders: Total recorded orders for the customer.
        total_amount: Total cumulative order value in PEN.
        average_ticket: Mean order amount in PEN.
        delivered_orders: Count of delivered orders.
        cancelled_orders: Count of cancelled orders.
        fulfillment_rate: Percentage of delivered orders over total orders.
        first_order: Earliest order date in the evaluated window.
        last_order: Latest order date in the evaluated window.
    """

    customer_id: str = Field(
        ..., example="650f1a2b3c4d5e6f7a8b9c21", description="ID del cliente en MongoDB"
    )
    code: str = Field(..., example="CLI-001", description="Código del cliente")
    customer: str = Field(..., example="Agroindustrias del Sur S.A.C.", description="Razón social")
    country: str = Field(..., example="Perú", description="País del cliente")
    city: str = Field(..., example="Lima", description="Ciudad del cliente")
    total_orders: int = Field(..., example=12, description="Total de pedidos registrados")
    total_amount: float = Field(..., example=68450.0, description="Monto total pedido (S/)")
    average_ticket: float = Field(..., example=5704.17, description="Ticket promedio (S/)")
    delivered_orders: int = Field(..., example=11, description="Pedidos con estado DELIVERED")
    cancelled_orders: int = Field(..., example=1, description="Pedidos con estado CANCELLED")
    fulfillment_rate: float = Field(
        ..., example=91.7, description="Pedidos entregados / total (%)"
    )
    first_order: str = Field(..., example="2026-06-01", description="Fecha del primer pedido")
    last_order: str = Field(..., example="2026-10-12", description="Fecha del último pedido")


__all__ = ["OrderFilters", "OrdersByCustomerModel"]
