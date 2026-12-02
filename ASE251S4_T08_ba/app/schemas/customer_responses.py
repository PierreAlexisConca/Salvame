"""Analytics response models for customer portfolio endpoints."""

from pydantic import Field

from app.schemas.base import ResponseModel


class CustomersByCountryModel(ResponseModel):
    """Response schema summarizing active customer counts by country.

    Attributes:
        country: Country of origin or registration.
        total_customers: Active customers in the country.
    """

    country: str = Field(..., example="Perú", description="País de origen o sede del cliente")
    total_customers: int = Field(
        ..., example=20, description="Cantidad de clientes activos en ese país"
    )


class CustomersByTypeModel(ResponseModel):
    """Response schema reporting active customer segmentation by commercial type.

    Attributes:
        customer_type: Commercial customer segment label.
        total_customers: Count of active customers in the segment.
        percentage: Portfolio participation percentage.
    """

    customer_type: str = Field(
        ..., example="exportador", description="Clasificación comercial del cliente"
    )
    total_customers: int = Field(
        ..., example=10, description="Cantidad de clientes activos de ese tipo"
    )
    percentage: float = Field(
        ...,
        example=33.3,
        description="Porcentaje que representa sobre el total de clientes activos",
    )


class CustomerKpisModel(ResponseModel):
    """Response schema encapsulating executive customer portfolio KPIs.

    Attributes:
        total_customers: Total registered customers.
        active_customers: Active customer count.
        inactive_customers: Inactive customer count.
        total_countries: Count of distinct active customer countries.
        total_customer_types: Count of distinct active commercial types.
        activity_rate: Active customers percentage over total.
    """

    total_customers: int = Field(
        ..., example=33, description="Total de clientes registrados en el sistema"
    )
    active_customers: int = Field(..., example=30, description="Clientes con estado activo")
    inactive_customers: int = Field(..., example=3, description="Clientes con estado inactivo")
    total_countries: int = Field(
        ..., example=8, description="Número de países distintos con clientes activos"
    )
    total_customer_types: int = Field(
        ..., example=6, description="Número de tipos de cliente distintos registrados"
    )
    activity_rate: float = Field(
        ..., example=90.9, description="Porcentaje de clientes activos sobre el total (%)"
    )


class TopPotentialCustomerModel(ResponseModel):
    """Response schema ranking customers by composite commercial potential.

    Attributes:
        customer_id: MongoDB customer identifier.
        code: Customer code.
        customer: Customer business name.
        country: Customer country.
        city: Customer city.
        customer_type: Commercial segment.
        total_orders: Orders recorded in SQL Server.
        total_amount_purchased: Cumulative order amount in PEN.
        average_ticket: Mean order amount in PEN.
        delivered_orders: Count of delivered orders.
        last_order: Date of the latest order.
        days_since_last_order: Days elapsed since the latest order.
        potential_segment: Commercial potential segment (``VIP``, ``ALTO``, ``MEDIO``, ``BAJO``).
        potential_index: Composite commercial potential score.
    """

    customer_id: str = Field(
        ..., example="650f1a2b3c4d5e6f7a8b9c21", description="ID del cliente en MongoDB"
    )
    code: str = Field(..., example="CLI-001", description="Código del cliente")
    customer: str = Field(..., example="Agroindustrias del Sur S.A.C.", description="Razón social")
    country: str = Field(..., example="Perú", description="País del cliente")
    city: str = Field(..., example="Lima", description="Ciudad del cliente")
    customer_type: str = Field(..., example="NACIONAL", description="Segmento comercial")
    total_orders: int = Field(..., example=12, description="Pedidos registrados en SQL Server")
    total_amount_purchased: float = Field(
        ..., example=68450.0, description="Monto total comprado (S/)"
    )
    average_ticket: float = Field(
        ..., example=5704.17, description="Ticket promedio por pedido (S/)"
    )
    delivered_orders: int = Field(..., example=11, description="Pedidos entregados")
    last_order: str = Field(..., example="2026-10-12", description="Fecha del último pedido")
    days_since_last_order: int = Field(
        ..., example=10, description="Días transcurridos desde el último pedido"
    )
    potential_segment: str = Field(
        ..., example="VIP", description="Segmento: VIP, ALTO, MEDIO o BAJO"
    )
    potential_index: float = Field(
        ..., example=80450.0, description="Índice compuesto de potencial comercial"
    )


class CustomersByCityModel(ResponseModel):
    """Response schema summarizing active customer distribution by city and country.

    Attributes:
        city: Customer city name.
        country: Customer country name.
        total_customers: Active customers located in the city.
        percentage: Portfolio participation percentage.
    """

    city: str = Field(..., example="Lima", description="Ciudad de residencia del cliente")
    country: str = Field(..., example="Perú", description="País del cliente")
    total_customers: int = Field(..., example=5, description="Clientes activos en la ciudad")
    percentage: float = Field(
        ..., example=33.3, description="Participación sobre el total de clientes activos (%)"
    )


__all__ = [
    "CustomersByCountryModel",
    "CustomersByTypeModel",
    "CustomerKpisModel",
    "TopPotentialCustomerModel",
    "CustomersByCityModel",
]
