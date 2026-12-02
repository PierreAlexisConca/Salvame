import api, { ApiError, toApiError } from './api.service';
import { ENDPOINTS } from '../constants/config';
import { toNumber } from '../utils/format';
import type { ManufacturerSummary, ProductCategorySummary } from '../types';

const BASE = ENDPOINTS.AGGREGATIONS;

/**
 * Contratos de transporte (DTOs) que describen las respuestas sin procesar
 * de las consultas agregadas de MongoDB.
 */
export interface ProductCategorySummaryTransport {
  category?: string | null;
  totalProducts?: number | string | null;
  totalStock?: number | string | null;
  averagePrice?: number | string | null;
  [key: string]: unknown;
}

export interface ManufacturerSummaryTransport {
  manufacturer?: string | null;
  totalProducts?: number | string | null;
  categories?: (string | null)[] | null;
  averageWaitingDays?: number | string | null;
  [key: string]: unknown;
}

/**
 * Estos endpoints devuelven `Flux<Map<String, Object>>` normalizado defensivamente
 * para garantizar que los tipos del dominio no reciban campos corruptos o ausentes.
 */
function normalizeCategorySummary(raw: ProductCategorySummaryTransport): ProductCategorySummary {
  return {
    category: typeof raw.category === 'string' ? raw.category : null,
    totalProducts: toNumber(raw.totalProducts) ?? 0,
    totalStock: toNumber(raw.totalStock) ?? 0,
    averagePrice: toNumber(raw.averagePrice),
  };
}

function normalizeManufacturerSummary(raw: ManufacturerSummaryTransport): ManufacturerSummary {
  return {
    manufacturer: typeof raw.manufacturer === 'string' ? raw.manufacturer : null,
    totalProducts: toNumber(raw.totalProducts) ?? 0,
    categories: Array.isArray(raw.categories)
      ? raw.categories.filter((c): c is string => typeof c === 'string')
      : [],
    averageWaitingDays: toNumber(raw.averageWaitingDays),
  };
}

export class AggregationService {
  /** Resumen de `products` agrupado por categoría. No filtra por `active`. */
  async productsByCategory(): Promise<ProductCategorySummary[]> {
    try {
      const { data } = await api.get<ProductCategorySummaryTransport[]>(
        `${BASE}/productos/por-categoria`,
      );
      if (!Array.isArray(data)) {
        throw new ApiError('La respuesta del servidor no es válida.');
      }
      return data.map(normalizeCategorySummary);
    } catch (error) {
      throw toApiError(error);
    }
  }

  /** Ranking de fabricantes de `agrochemicals`. Sólo cuenta activos. */
  async agrochemicalsByManufacturer(): Promise<ManufacturerSummary[]> {
    try {
      const { data } = await api.get<ManufacturerSummaryTransport[]>(
        `${BASE}/agroquimicos/por-fabricante`,
      );
      if (!Array.isArray(data)) {
        throw new ApiError('La respuesta del servidor no es válida.');
      }
      return data.map(normalizeManufacturerSummary);
    } catch (error) {
      throw toApiError(error);
    }
  }
}

export const aggregationService = new AggregationService();
export default aggregationService;
