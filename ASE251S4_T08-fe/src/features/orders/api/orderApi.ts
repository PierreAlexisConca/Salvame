/**
 * OpenAPI / REST Contract Alignment:
 * Backend: Spring WebFlux Microservice (ASE251S4_T08-be)
 * Controller: CustomerOrderRest.java
 * Base Path: /v1/api/customer-orders
 * Endpoints:
 *  - GET    /v1/api/customer-orders        -> Flux<CustomerOrderResponse>
 *  - GET    /v1/api/customer-orders/{id}   -> Mono<CustomerOrderResponse>
 *  - POST   /v1/api/customer-orders        -> Mono<CustomerOrderResponse>
 */
import api from '../../../shared/api/axiosConfig';
import {
  validateOrderPayload,
  validateOrderList,
} from '../../../shared/utils/runtimeValidators';
import type { Order, OrderPayload } from '../types';

// Endpoint REST del backend para pedidos (customer-orders transactional).
const ENDPOINT = '/v1/api/customer-orders';

export const orderApi = {
  getAll: async (): Promise<Order[]> => {
    const response = await api.get<unknown>(ENDPOINT);
    return validateOrderList(response.data);
  },

  getById: async (id: string): Promise<Order> => {
    const cleanId = encodeURIComponent(String(id).trim());
    const response = await api.get<unknown>(`${ENDPOINT}/${cleanId}`);
    return validateOrderPayload(response.data);
  },

  create: async (data: OrderPayload): Promise<Order> => {
    const response = await api.post<unknown>(ENDPOINT, data);
    return validateOrderPayload(response.data);
  },
};

export default orderApi;
