/**
 * OpenAPI / REST Contract Alignment:
 * Backend: Spring WebFlux Microservice (ASE251S4_T08-be)
 * Controller: CustomerRest.java
 * Base Path: /v1/api/customer
 * Endpoints:
 *  - GET    /v1/api/customer                 -> Flux<CustomerResponse>
 *  - GET    /v1/api/customer/{id}            -> Mono<CustomerResponse>
 *  - GET    /v1/api/customer/state/{state}   -> Flux<CustomerResponse>
 *  - POST   /v1/api/customer                 -> Mono<CustomerResponse>
 *  - PUT    /v1/api/customer/{id}            -> Mono<CustomerResponse>
 *  - PATCH  /v1/api/customer/delete/{id}     -> Mono<Void>
 *  - PATCH  /v1/api/customer/restore/{id}    -> Mono<Void>
 */
import api from '../../../shared/api/axiosConfig';
import {
  validateClientPayload,
  validateClientList,
} from '../../../shared/utils/runtimeValidators';
import type { Client, ClientPayload } from '../types';

const ENDPOINT = '/v1/api/customer';

export const clientApi = {
  getAll: async (): Promise<Client[]> => {
    const response = await api.get<unknown>(ENDPOINT);
    return validateClientList(response.data);
  },

  getByState: async (state: string): Promise<Client[]> => {
    const cleanState = (state || '').trim();
    if (!cleanState) {
      throw new Error('El estado es obligatorio para consultar clientes por estado');
    }
    const response = await api.get<unknown>(`${ENDPOINT}/state/${encodeURIComponent(cleanState)}`);
    return validateClientList(response.data);
  },

  getById: async (id: string): Promise<Client> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.get<unknown>(`${ENDPOINT}/${cleanId}`);
    return validateClientPayload(response.data);
  },

  create: async (data: ClientPayload): Promise<Client> => {
    const response = await api.post<unknown>(ENDPOINT, data);
    return validateClientPayload(response.data);
  },

  update: async (id: string, data: ClientPayload): Promise<Client> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.put<unknown>(`${ENDPOINT}/${cleanId}`, data);
    return validateClientPayload(response.data);
  },

  remove: async (id: string): Promise<void> => {
    const cleanId = encodeURIComponent(String(id).trim());
    await api.patch(`${ENDPOINT}/delete/${cleanId}`);
  },

  restore: async (id: string): Promise<void> => {
    const cleanId = encodeURIComponent(String(id).trim());
    await api.patch(`${ENDPOINT}/restore/${cleanId}`);
  },
};

export default clientApi;
