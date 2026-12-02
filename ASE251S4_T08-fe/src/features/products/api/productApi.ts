/**
 * productApi — capa de adaptación entre el backend y el tipo Product.
 * Normaliza y valida en tiempo de ejecución las respuestas para garantizar tipado estricto.
 */
import api from '../../../shared/api/axiosConfig';
import {
  validateProductPayload,
  validateProductList,
} from '../../../shared/utils/runtimeValidators';
import type { Product, ProductPayload } from '../types';

const ENDPOINT = '/api/productos';

export const productApi = {
  getAll: async (): Promise<Product[]> => {
    const response = await api.get<unknown>(ENDPOINT);
    return validateProductList(response.data);
  },

  getByState: async (state: string): Promise<Product[]> => {
    const cleanState = (state || '').trim();
    if (!cleanState) {
      throw new Error('El estado es obligatorio para consultar productos por estado');
    }
    const response = await api.get<unknown>(`${ENDPOINT}/state/${encodeURIComponent(cleanState)}`);
    return validateProductList(response.data);
  },

  getById: async (id: string): Promise<Product> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.get<unknown>(`${ENDPOINT}/${cleanId}`);
    return validateProductPayload(response.data);
  },

  create: async (data: ProductPayload): Promise<Product> => {
    const response = await api.post<unknown>(ENDPOINT, data);
    return validateProductPayload(response.data);
  },

  update: async (id: string, data: ProductPayload): Promise<Product> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.put<unknown>(`${ENDPOINT}/${cleanId}`, data);
    return validateProductPayload(response.data);
  },

  remove: async (id: string): Promise<void> => {
    const cleanId = encodeURIComponent(String(id).trim());
    await api.patch(`${ENDPOINT}/${cleanId}/eliminar`);
  },

  restore: async (id: string): Promise<void> => {
    const cleanId = encodeURIComponent(String(id).trim());
    await api.patch(`${ENDPOINT}/${cleanId}/restaurar`);
  },
};

export default productApi;
