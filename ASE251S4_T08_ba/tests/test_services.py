"""Unit tests for analytics service layer calculations and delegation."""

from unittest.mock import AsyncMock, patch

import pytest

from app.services.analytics.analytics_service import AnalyticsService

SERVICE_METHOD_NAMES = (
    "get_product_summary_by_category",
    "get_agrochemical_manufacturer_ranking",
    "get_restock_alerts",
    "get_customers_by_country",
    "get_customers_by_type",
    "get_customer_kpis",
    "get_agrochemicals_by_category",
    "get_senasa_expiration_alerts",
    "get_active_ingredients",
    "get_waiting_periods_by_category",
    "get_dosage_by_type",
    "get_inventory_rotation",
    "get_highest_stock_value_products",
    "get_products_by_origin",
    "get_top_potential_customers",
    "get_customers_by_city",
    "get_orders_by_customer",
    "get_valued_stock_movements",
)


class TestAnalyticsService:
    """Test suite for AnalyticsService business calculations."""

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_product_summary_by_category_aggregates_raw_docs(self) -> None:
        """Product summary aggregates stock, valuation, and low-stock count."""
        raw_products = [
            {"category": "Fertilizantes", "stockActual": 50, "stockMinimo": 20, "precioUnitario": 40.0},
            {"category": "Fertilizantes", "stockActual": 10, "stockMinimo": 15, "precioUnitario": 60.0},
        ]
        target = "app.repositories.analytics_repository.AnalyticsRepository.aggregate_product_summary_by_category"
        with patch(target, new_callable=AsyncMock, return_value=raw_products):
            summaries = await AnalyticsService.get_product_summary_by_category()
        assert summaries[0]["category"] == "Fertilizantes"
        assert summaries[0]["totalProductos"] == 2
        assert summaries[0]["valorTotalInventario"] == 2600.0
        assert summaries[0]["productosStockBajo"] == 1

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_customer_kpis_returns_dict(self) -> None:
        """Customer KPIs compute activity rate from raw repository counts."""
        raw_counts = {
            "total": 30,
            "active": 28,
            "inactive": 2,
            "countries": ["PE", "AR"],
            "customer_types": ["exportador", "importador", "minorista"],
        }
        target = "app.repositories.analytics_repository.AnalyticsRepository.aggregate_customer_kpis"
        with patch(target, new_callable=AsyncMock, return_value=raw_counts):
            kpis = await AnalyticsService.get_customer_kpis()
        assert kpis["totalCustomers"] == 30
        assert kpis["totalPaises"] == 2
        assert kpis["tasaActividad"] == 93.3

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_restock_alerts_empty_list(self) -> None:
        """Restock alerts return an empty list when no low-stock items exist."""
        target = "app.repositories.analytics_repository.AnalyticsRepository.aggregate_restock_alerts"
        with patch(target, new_callable=AsyncMock, return_value=[]):
            alerts = await AnalyticsService.get_restock_alerts()
        assert alerts == []

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_agrochemical_manufacturer_ranking(self) -> None:
        """Manufacturer ranking aggregates categories and averages in services."""
        raw_agrochemicals = [
            {
                "manufacturer": "Bayer",
                "category": "HERBICIDE",
                "waitingPeriodDays": 14,
                "maxDose": 2.5,
            },
            {
                "manufacturer": "Bayer",
                "category": "FUNGICIDE",
                "waitingPeriodDays": 15,
                "maxDose": 3.0,
            },
        ]
        target = (
            "app.repositories.analytics_repository.AnalyticsRepository."
            "aggregate_agrochemical_manufacturer_ranking"
        )
        with patch(target, new_callable=AsyncMock, return_value=raw_agrochemicals):
            ranking = await AnalyticsService.get_agrochemical_manufacturer_ranking()
        assert ranking[0]["fabricante"] == "Bayer"
        assert ranking[0]["totalProductos"] == 2
        assert "HERBICIDE" in ranking[0]["categoriasManejadas"]

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_customers_by_type(self) -> None:
        """Customer segmentation computes group counts and percentages in services."""
        raw_customers = [
            {"customerType": "exportador"},
            {"customerType": "exportador"},
            {"customerType": "importador"},
        ]
        target = "app.repositories.analytics_repository.AnalyticsRepository.aggregate_customers_by_type"
        with patch(target, new_callable=AsyncMock, return_value=raw_customers):
            segments = await AnalyticsService.get_customers_by_type()
        assert segments[0]["customerType"] == "exportador"
        assert segments[0]["porcentaje"] == 66.7

    @pytest.mark.unit
    @pytest.mark.asyncio
    async def test_get_highest_stock_value_products(self) -> None:
        """Highest stock-value products compute valuation, share, and 1-based ranking."""
        raw_products = [
            {
                "id": "p1",
                "codigo": "PROD-001",
                "nombre": "Test Product",
                "category": "C",
                "origen": "Lima",
                "stockActual": 100,
                "stockMinimo": 10,
                "precioUnitario": 500.0,
            }
        ]
        target = (
            "app.repositories.analytics_repository.AnalyticsRepository."
            "aggregate_highest_stock_value_products"
        )
        with patch(target, new_callable=AsyncMock, return_value=raw_products):
            ranked = await AnalyticsService.get_highest_stock_value_products()
        assert ranked[0]["ranking"] == 1
        assert ranked[0]["valorStock"] == 50000.0
        assert ranked[0]["participacion"] == 100.0

    @pytest.mark.unit
    @pytest.mark.parametrize("method_name", SERVICE_METHOD_NAMES)
    def test_all_service_methods_are_callable(self, method_name: str) -> None:
        """Every documented service method exists and is callable."""
        assert callable(getattr(AnalyticsService, method_name))
