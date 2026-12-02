"""Analytics response models for product and inventory endpoints."""

from pydantic import Field

from app.schemas.base import ResponseModel


class CategorySummaryModel(ResponseModel):
    """Response schema summarizing active inventory metrics grouped by category.

    Attributes:
        category: Product category label.
        total_products: Count of active products in the category.
        total_stock: Cumulative available units across the category.
        total_inventory_value: Total economic inventory valuation in PEN.
        average_price: Mean unit price across products in the category.
        low_stock_products: Count of products at or below minimum stock.
    """

    category: str = Field(
        ..., example="Fertilizantes", description="Nombre de la categoría del producto"
    )
    total_products: int = Field(
        ..., example=12, description="Cantidad total de productos registrados en la categoría"
    )
    total_stock: int = Field(..., example=1450, description="Suma acumulada del stock disponible")
    total_inventory_value: float = Field(
        ..., example=137750.00, description="Valor económico total del inventario en soles (S/)"
    )
    average_price: float = Field(
        ..., example=95.00, description="Precio unitario promedio de la categoría"
    )
    low_stock_products: int = Field(
        ..., example=2, description="Cantidad de productos en estado de alerta de stock mínimo"
    )


class RestockAlertModel(ResponseModel):
    """Response schema representing a low-stock replenishment alert for one product.

    Attributes:
        id: Unique MongoDB product identifier.
        code: Alphanumeric product code.
        name: Commercial product name.
        category: Assigned product category.
        unit_price: Product unit price in PEN.
        current_stock: Available units currently in warehouse.
        minimum_stock: Configured minimum safety stock threshold.
        stock_deficit: Units required to reach minimum stock.
        estimated_restock_cost: Estimated budget needed to cover the deficit.
        risk_level: Replenishment risk tier (``CRITICO``, ``ALTO``, or ``MEDIO``).
    """

    id: str = Field(
        ..., example="650f1a2b3c4d5e6f7a8b9c01", description="ID único del producto en MongoDB"
    )
    code: str = Field(..., example="PROD-2026", description="Código alfanumérico identificador")
    name: str = Field(
        ..., example="Fertilizante Bio-Power X", description="Nombre comercial del producto"
    )
    category: str = Field(..., example="Fertilizantes", description="Categoría asignada")
    unit_price: float = Field(..., example=95.00, description="Precio de venta unitario")
    current_stock: int = Field(..., example=5, description="Cantidad de existencias en almacén")
    minimum_stock: int = Field(..., example=20, description="Nivel mínimo requerido de seguridad")
    stock_deficit: int = Field(
        ..., example=15, description="Unidades faltantes para cubrir el mínimo requerimiento"
    )
    estimated_restock_cost: float = Field(
        ..., example=1425.00, description="Inversión estimada para cubrir el déficit (S/)"
    )
    risk_level: str = Field(
        ...,
        example="CRITICO",
        description="Clasificación del riesgo: CRITICO (Stock 0), ALTO o MEDIO",
    )


class InventoryRotationModel(ResponseModel):
    """Response schema reporting 90-day inventory turnover metrics per product.

    Attributes:
        id: MongoDB product identifier.
        code: Product code.
        name: Product name.
        category: Product category.
        current_stock: Current available stock units.
        entries_last_90_days: Units received over the rotation window.
        exits_last_90_days: Units dispatched over the rotation window.
        exits_value_last_90_days: Economic value of dispatched units in PEN.
        turnover: Exits divided by current stock ratio.
        turnover_classification: Rotation tier (``ALTA``, ``MEDIA``, or ``BAJA``).
        movements_last_90_days: Count of recorded movements in the window.
        last_movement: Date of the latest stock movement.
    """

    id: str = Field(
        ..., example="650f1a2b3c4d5e6f7a8b9c10", description="ID del producto en MongoDB"
    )
    code: str = Field(..., example="PROD-001", description="Código del producto")
    name: str = Field(..., example="Mandarina Satsuma", description="Nombre del producto")
    category: str = Field(..., example="Cítricos", description="Categoría del producto")
    current_stock: int = Field(..., example=500, description="Stock disponible actual")
    entries_last_90_days: int = Field(
        ..., example=120, description="Unidades ingresadas en los últimos 90 días"
    )
    exits_last_90_days: int = Field(
        ..., example=640, description="Unidades despachadas en los últimos 90 días"
    )
    exits_value_last_90_days: float = Field(
        ..., example=54400.0, description="Valor económico de las salidas (S/)"
    )
    turnover: float = Field(..., example=1.28, description="Salidas del período / stock actual")
    turnover_classification: str = Field(
        ..., example="ALTA", description="ALTA (>=1), MEDIA (>=0.3) o BAJA"
    )
    movements_last_90_days: int = Field(
        ..., example=18, description="Cantidad de movimientos registrados"
    )
    last_movement: str = Field(
        ..., example="2026-10-15", description="Fecha del último movimiento"
    )


class HighestStockValueProductModel(ResponseModel):
    """Response schema ranking top products by immobilized inventory valuation.

    Attributes:
        id: MongoDB product identifier.
        code: Product code.
        name: Product name.
        category: Product category.
        origin: Geographic origin label.
        current_stock: Current available units.
        minimum_stock: Configured minimum stock.
        unit_price: Unit price in PEN.
        stock_value: Total stock value in PEN.
        participation: Share of total top-value inventory percentage.
        ranking: 1-based position in the valuation ranking.
    """

    id: str = Field(
        ..., example="650f1a2b3c4d5e6f7a8b9c01", description="ID del producto en MongoDB"
    )
    code: str = Field(..., example="PROD-001", description="Código del producto")
    name: str = Field(..., example="Mandarina Satsuma", description="Nombre del producto")
    category: str = Field(..., example="Cítricos", description="Categoría del producto")
    origin: str = Field(
        ..., example="Cañete - San Vicente", description="Zona de origen o procedencia"
    )
    current_stock: int = Field(..., example=500, description="Stock disponible actual")
    minimum_stock: int = Field(..., example=50, description="Stock mínimo de seguridad")
    unit_price: float = Field(..., example=85.0, description="Precio unitario en soles (S/)")
    stock_value: float = Field(..., example=42500.0, description="Valor total del stock (S/)")
    participation: float = Field(
        ..., example=21.4, description="Participación sobre el valor total (%)"
    )
    ranking: int = Field(..., example=1, description="Posición en el ranking de valor")


class ProductsByOriginModel(ResponseModel):
    """Response schema summarizing product counts and valuation by geographic origin.

    Attributes:
        origin: Product origin zone.
        total_products: Active product count for the origin.
        total_stock: Cumulative available units from the origin.
        total_stock_value: Economic inventory valuation for the origin.
        average_price: Mean unit price for products from the origin.
        participation: Share of total active products percentage.
    """

    origin: str = Field(
        ..., example="Cañete - San Vicente", description="Zona de origen o procedencia"
    )
    total_products: int = Field(..., example=4, description="Cantidad de productos del origen")
    total_stock: int = Field(..., example=1970, description="Stock acumulado del origen")
    total_stock_value: float = Field(
        ..., example=130000.0, description="Valor económico del stock (S/)"
    )
    average_price: float = Field(..., example=93.75, description="Precio unitario promedio (S/)")
    participation: float = Field(
        ..., example=33.3, description="Participación sobre el total de productos (%)"
    )


class ValuedStockMovementModel(ResponseModel):
    """Response schema reporting valued warehouse entries, exits, and net balance.

    Attributes:
        product_id: MongoDB product identifier.
        code: Product code.
        product: Commercial product name.
        category: Product category.
        entries: Total units received.
        exits: Total units dispatched.
        entries_value: Monetary valuation of entries in PEN.
        exits_value: Monetary valuation of exits in PEN.
        net_value: Net economic difference (entries minus exits).
        total_movements: Count of recorded movements.
        last_movement: Date of the latest movement.
        balance_status: Net balance classification (``SUPERAVIT`` or ``DEFICIT``).
    """

    product_id: str = Field(
        ..., example="650f1a2b3c4d5e6f7a8b9c01", description="ID del producto en MongoDB"
    )
    code: str = Field(..., example="PROD-001", description="Código del producto")
    product: str = Field(..., example="Mandarina Satsuma", description="Nombre del producto")
    category: str = Field(..., example="Cítricos", description="Categoría del producto")
    entries: int = Field(..., example=800, description="Unidades ingresadas")
    exits: int = Field(..., example=640, description="Unidades despachadas")
    entries_value: float = Field(
        ..., example=68000.0, description="Valor económico de entradas (S/)"
    )
    exits_value: float = Field(..., example=54400.0, description="Valor económico de salidas (S/)")
    net_value: float = Field(
        ..., example=13600.0, description="Diferencia valorizada entradas - salidas (S/)"
    )
    total_movements: int = Field(..., example=24, description="Cantidad total de movimientos")
    last_movement: str = Field(
        ..., example="2026-10-15", description="Fecha del último movimiento"
    )
    balance_status: str = Field(
        ..., example="SUPERAVIT", description="SUPERAVIT si valorNeto >= 0, si no DEFICIT"
    )


__all__ = [
    "CategorySummaryModel",
    "RestockAlertModel",
    "InventoryRotationModel",
    "HighestStockValueProductModel",
    "ProductsByOriginModel",
    "ValuedStockMovementModel",
]
