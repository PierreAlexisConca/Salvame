import api from '../api/axiosConfig';
import {
  isRecord,
  validateCatalogProduct,
  validateCatalogAgrochemical,
  validateCatalogClient,
} from '../utils/runtimeValidators';

export interface ProductCatalogItem {
  id?: string;
  code?: string;
  name?: string;
  category?: string;
  unitPrice?: number;
  currentStock?: number;
  unitMeasure?: string;
}

export interface AgrochemicalCatalogItem {
  id?: string;
  commercialName: string;
  activeIngredient: string;
  category?: string;
  maxDose?: number;
  active?: boolean;
}

export interface ClientCatalogItem {
  id?: string;
  businessName?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  documentNumber?: string;
  active?: boolean;
  state?: string;
}

/**
 * Servicio público compartido para consultas entre módulos sin acoplar internals.
 * Valida en runtime la estructura de cada elemento devuelto.
 */
export const catalogService = {
  getAgrochemicals: async (): Promise<AgrochemicalCatalogItem[]> => {
    const response = await api.get<unknown>('/v1/api/agrochemicals');
    if (!Array.isArray(response.data)) {
      throw new Error('Respuesta inválida al cargar catálogo de agroquímicos');
    }
    return response.data.filter(isRecord).map(validateCatalogAgrochemical);
  },

  getProducts: async (): Promise<ProductCatalogItem[]> => {
    const response = await api.get<unknown>('/api/productos');
    if (!Array.isArray(response.data)) {
      throw new Error('Respuesta inválida al cargar catálogo de productos');
    }
    return response.data.filter(isRecord).map(validateCatalogProduct);
  },

  getClients: async (): Promise<ClientCatalogItem[]> => {
    const response = await api.get<unknown>('/v1/api/customer');
    if (!Array.isArray(response.data)) {
      throw new Error('Respuesta inválida al cargar catálogo de clientes');
    }
    return response.data.filter(isRecord).map(validateCatalogClient);
  },
};

export default catalogService;
