/**
 * OpenAPI / REST Contract Alignment:
 * Backend: Spring WebFlux Microservice (ASE251S4_T08-be)
 * Base Path: /v1/api/agrochemical-applications
 * Endpoints:
 *  - GET    /v1/api/agrochemical-applications        -> Flux<ApplicationResponse>
 *  - GET    /v1/api/agrochemical-applications/{id}   -> Mono<ApplicationResponse>
 *  - POST   /v1/api/agrochemical-applications        -> Mono<ApplicationResponse>
 *  - PUT    /v1/api/agrochemical-applications/{id}   -> Mono<ApplicationResponse>
 */
import api from '../../../shared/api/axiosConfig';
import {
  validateApplicationPayload,
  validateApplicationList,
} from '../../../shared/utils/runtimeValidators';
import type { Application, ApplicationPayload } from '../types';

const ENDPOINT = '/v1/api/agrochemical-applications';

export const applicationApi = {
  getAll: async (): Promise<Application[]> => {
    const response = await api.get<unknown>(ENDPOINT);
    return validateApplicationList(response.data);
  },

  getById: async (id: string): Promise<Application> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.get<unknown>(`${ENDPOINT}/${cleanId}`);
    return validateApplicationPayload(response.data);
  },

  create: async (data: ApplicationPayload): Promise<Application> => {
    const response = await api.post<unknown>(ENDPOINT, data);
    return validateApplicationPayload(response.data);
  },

  update: async (id: string, data: ApplicationPayload): Promise<Application> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.put<unknown>(`${ENDPOINT}/${cleanId}`, data);
    return validateApplicationPayload(response.data);
  },
};

export default applicationApi;
