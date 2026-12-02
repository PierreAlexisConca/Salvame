import { ANALYTICS_BASE_URL, createConfiguredClient } from '../../../shared/api/axiosConfig';
import { getApiErrorMessage } from '../../../shared/api/getApiErrorMessage';
import {
  extractEnvelopePayload,
  normalizeActiveIngredient,
  normalizeAgrochemicalCategory,
  normalizeApplicationEfficiency,
  normalizeClientCountry,
  normalizeClientKpi,
  normalizeDosageByType,
  normalizeFieldApplication,
  normalizeFieldHistory,
  normalizeInventoryRotation,
  normalizeManufacturerRanking,
  normalizeMostUsedAgrochemical,
  normalizeOrderByClient,
  normalizeProductCategorySummary,
  normalizeProductOrigin,
  normalizeRestockAlert,
  normalizeSenasaExpiry,
  normalizeStockMovement,
  normalizeTopClientPotential,
  normalizeTopStockProduct,
  normalizeWithholdingPeriod,
  type ItemNormalizer,
} from '../utils/normalizers';
import type {
  ActiveIngredient,
  AgrochemicalCategory,
  AnalyticsParams,
  AnalyticsResponse,
  ApplicationEfficiency,
  CaretakerByCategory,
  ClientCountry,
  ClientKpi,
  DosageByType,
  FieldApplication,
  FieldHistory,
  InventoryRotation,
  ManufacturerRanking,
  MostUsedAgrochemical,
  OrderByClient,
  ProductCategorySummary,
  ProductOrigin,
  RestockAlert,
  SenasaExpiry,
  StockMovement,
  TopClientPotential,
  TopStockProduct,
  WithholdingPeriodByCategory,
} from '../types';

/**
 * Analytics apunta al microservicio analítico (ASE251S4_T08_ba) bajo /api/v1/analytics.
 * Usa ANALYTICS_URL si fue configurada explícitamente o la URL base centralizada (proxy Nginx).
 */
const ANALYTICS_PREFIX = '/api/v1/analytics';
const ANALYTICS_API_BASE_URL = ANALYTICS_BASE_URL;

const client = createConfiguredClient(`${ANALYTICS_API_BASE_URL}${ANALYTICS_PREFIX}`, 20000);

const compact = (params: AnalyticsParams): AnalyticsParams =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) =>
        value !== undefined &&
        value !== null &&
        (typeof value !== 'string' || value.trim() !== ''),
    ),
  );

async function getAnalytics<T>(
  path: string,
  params: AnalyticsParams = {},
  signal: AbortSignal | undefined,
  normalizeItem: ItemNormalizer<T>,
): Promise<AnalyticsResponse<T>> {
  try {
    const response = await client.get<unknown>(path, {
      params: compact(params),
      signal,
    });
    const envelope = extractEnvelopePayload(response.data);
    const normalizedItems = envelope.items.map((item, index) => normalizeItem(item, index));

    return {
      status: envelope.status,
      timestamp: envelope.timestamp,
      count: envelope.count,
      data: normalizedItems,
    };
  } catch (error) {
    throw new Error(
      getApiErrorMessage(error, 'No fue posible consultar el servicio analítico.'),
    );
  }
}

export const analyticsApi = {
  getManufacturers: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<ManufacturerRanking>('/agroquimicos/ranking-fabricantes', params, signal, normalizeManufacturerRanking),

  getAgrochemicalCategories: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<AgrochemicalCategory>('/agroquimicos/por-categoria', params, signal, normalizeAgrochemicalCategory),

  getSenasaExpiry: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<SenasaExpiry>('/agroquimicos/vencimiento-senasa', params, signal, normalizeSenasaExpiry),

  getActiveIngredients: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<ActiveIngredient>('/agroquimicos/ingredientes-activos', params, signal, normalizeActiveIngredient),

  getCaretakerByCategory: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<CaretakerByCategory>('/agroquimicos/carencia-por-categoria', params, signal, normalizeWithholdingPeriod),

  getWithholdingPeriodsByCategory: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<WithholdingPeriodByCategory>('/agroquimicos/carencia-por-categoria', params, signal, normalizeWithholdingPeriod),

  getDosageByType: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<DosageByType>('/agroquimicos/dosificacion-por-tipo', params, signal, normalizeDosageByType),

  getApplications: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<FieldApplication>('/agroquimicos/aplicaciones-periodo', params, signal, normalizeFieldApplication),

  getMostUsed: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<MostUsedAgrochemical>('/agroquimicos/mas-utilizados-campo', params, signal, normalizeMostUsedAgrochemical),

  getEfficiency: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<ApplicationEfficiency>('/agroquimicos/eficiencia-aplicaciones', params, signal, normalizeApplicationEfficiency),

  getFieldHistory: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<FieldHistory>('/agroquimicos/historial-campo', params, signal, normalizeFieldHistory),

  getProductCategories: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<ProductCategorySummary>('/productos/resumen-categoria', params, signal, normalizeProductCategorySummary),

  getRestockAlerts: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<RestockAlert>('/inventario/alerta-reabastecimiento', params, signal, normalizeRestockAlert),

  getTopStockProducts: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<TopStockProduct>('/productos/mayor-valor-stock', params, signal, normalizeTopStockProduct),

  getProductOrigins: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<ProductOrigin>('/productos/por-origen', params, signal, normalizeProductOrigin),

  getInventoryRotation: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<InventoryRotation>('/inventario/rotacion', params, signal, normalizeInventoryRotation),

  getStockMovements: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<StockMovement>('/inventario/movimientos-valorados', params, signal, normalizeStockMovement),

  getClientKpis: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<ClientKpi>('/clientes/kpis', params, signal, normalizeClientKpi),

  getClientCountries: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<ClientCountry>('/clientes/por-pais', params, signal, normalizeClientCountry),

  getOrdersByClient: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<OrderByClient>('/pedidos/por-cliente', params, signal, normalizeOrderByClient),

  getTopClients: (params: AnalyticsParams = {}, signal?: AbortSignal) =>
    getAnalytics<TopClientPotential>('/clientes/top-potencial', params, signal, normalizeTopClientPotential),
};

export { ANALYTICS_API_BASE_URL, extractEnvelopePayload };
export default analyticsApi;
