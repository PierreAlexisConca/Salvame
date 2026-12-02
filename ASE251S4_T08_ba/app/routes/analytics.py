"""Analytics API router composed of domain-specific sub-routers."""

from fastapi import APIRouter

from app.routes.analytics_agrochemical_applications import router as agro_applications_router
from app.routes.analytics_agrochemicals import router as agrochemicals_router
from app.routes.analytics_customers import router as customers_router
from app.routes.analytics_orders import router as orders_router
from app.routes.analytics_products import router as products_router

router = APIRouter(prefix="/analytics")

router.include_router(agrochemicals_router)
router.include_router(agro_applications_router)
router.include_router(customers_router)
router.include_router(orders_router)
router.include_router(products_router)
