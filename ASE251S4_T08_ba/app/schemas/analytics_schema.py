"""Backward-compatible import path for analytics response schemas.

The concrete models now live in cohesive domain modules.
"""

from app.schemas.agrochemical_responses import (
    ActiveIngredientModel,
    AgrochemicalsByCategoryModel,
    DosageByTypeModel,
    ManufacturerRankingModel,
    SenasaExpirationModel,
    WaitingPeriodByCategoryModel,
)
from app.schemas.application_responses import (
    ApplicationByPeriodModel,
    ApplicationEfficiencyModel,
    FieldHistoryModel,
    MostUsedAgrochemicalModel,
)
from app.schemas.common import ApiResponseContainer, ErrorResponseModel
from app.schemas.customer_responses import (
    CustomerKpisModel,
    CustomersByCityModel,
    CustomersByCountryModel,
    CustomersByTypeModel,
    TopPotentialCustomerModel,
)
from app.schemas.orders import OrdersByCustomerModel
from app.schemas.product_responses import (
    CategorySummaryModel,
    HighestStockValueProductModel,
    InventoryRotationModel,
    ProductsByOriginModel,
    RestockAlertModel,
    ValuedStockMovementModel,
)

__all__ = [
    "CategorySummaryModel",
    "ManufacturerRankingModel",
    "RestockAlertModel",
    "CustomersByCountryModel",
    "CustomersByTypeModel",
    "CustomerKpisModel",
    "AgrochemicalsByCategoryModel",
    "SenasaExpirationModel",
    "ActiveIngredientModel",
    "WaitingPeriodByCategoryModel",
    "DosageByTypeModel",
    "InventoryRotationModel",
    "HighestStockValueProductModel",
    "ProductsByOriginModel",
    "TopPotentialCustomerModel",
    "CustomersByCityModel",
    "OrdersByCustomerModel",
    "ValuedStockMovementModel",
    "ApplicationByPeriodModel",
    "MostUsedAgrochemicalModel",
    "ApplicationEfficiencyModel",
    "FieldHistoryModel",
    "ErrorResponseModel",
    "ApiResponseContainer",
]
