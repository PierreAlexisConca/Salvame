import api from '../../../shared/api/axiosConfig';
import {
  validateAgrochemicalPayload,
  validateAgrochemicalList,
} from '../../../shared/utils/runtimeValidators';
import type { Agrochemical, AgrochemicalPayload } from '../types';

const ENDPOINT = '/v1/api/agrochemicals';

export const agrochemicalApi = {
  getAll: async (): Promise<Agrochemical[]> => {
    const response = await api.get<unknown>(ENDPOINT);
    return validateAgrochemicalList(response.data);
  },

  getActive: async (): Promise<Agrochemical[]> => {
    const response = await api.get<unknown>(`${ENDPOINT}/active`);
    return validateAgrochemicalList(response.data);
  },

  getById: async (id: string): Promise<Agrochemical> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.get<unknown>(`${ENDPOINT}/${cleanId}`);
    return validateAgrochemicalPayload(response.data);
  },

  create: async (data: AgrochemicalPayload): Promise<Agrochemical> => {
    const response = await api.post<unknown>(ENDPOINT, data);
    return validateAgrochemicalPayload(response.data);
  },

  update: async (id: string, data: AgrochemicalPayload): Promise<Agrochemical> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.put<unknown>(`${ENDPOINT}/${cleanId}`, data);
    return validateAgrochemicalPayload(response.data);
  },

  remove: async (id: string): Promise<void> => {
    const cleanId = encodeURIComponent(String(id).trim());
    await api.patch(`${ENDPOINT}/${cleanId}/delete`);
  },

  restore: async (id: string): Promise<void> => {
    const cleanId = encodeURIComponent(String(id).trim());
    await api.patch(`${ENDPOINT}/${cleanId}/restore`);
  },
};

export default agrochemicalApi;
