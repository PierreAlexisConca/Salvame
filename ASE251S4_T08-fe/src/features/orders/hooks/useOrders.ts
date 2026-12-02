/**
 * Hook principal para la feature de Pedidos.
 * Consume catálogos a través de catalogService para mantener desacoplamiento de otras features.
 *
 * Estrategia de persistencia:
 *   1. Intenta usar el endpoint REST /v1/api/customer-orders del backend.
 *   2. Si el backend no responde (error de red / 404 / 405), cae a localStorage con aviso explícito.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { isAxiosError } from 'axios';
import {
  catalogService,
  type ClientCatalogItem,
  type ProductCatalogItem,
} from '../../../shared/services/catalogService';
import orderApi from '../api/orderApi';
import orderLocalStorage, { subscribeToOrderLogout } from '../services/orderLocalStorage';
import { getApiErrorMessage } from '../../../shared/api/getApiErrorMessage';
import type { MutationResult } from '../../../shared/types/mutation';
import type { Order, OrderPayload } from '../types';

export type { MutationResult };

const isEndpointUnavailable = (err: unknown): boolean => {
  if (isAxiosError(err)) {
    const status = err.response?.status;
    return status === 404 || status === 405 || status === 501 || status === 502;
  }
  return false;
};

export const useOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [clients, setClients] = useState<ClientCatalogItem[]>([]);
  const [products, setProducts] = useState<ProductCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [useLocalFallback, setUseLocalFallback] = useState(false);

  const activeRequestId = useRef(0);
  const isFetchingRef = useRef(false);

  const fetchData = useCallback(async () => {
    const requestId = ++activeRequestId.current;
    isFetchingRef.current = true;

    try {
      const [clientsRes, productsRes, ordersRes] = await Promise.allSettled([
        catalogService.getClients(),
        catalogService.getProducts(),
        orderApi.getAll(),
      ]);

      if (requestId !== activeRequestId.current) return;

      let catErr: string | null = null;
      let ordErr: string | null = null;

      if (clientsRes.status === 'fulfilled') {
        setClients(clientsRes.value || []);
      } else {
        catErr = getApiErrorMessage(clientsRes.reason, 'Error al cargar catálogo de clientes');
      }

      if (productsRes.status === 'fulfilled') {
        setProducts(productsRes.value || []);
      } else {
        const pErr = getApiErrorMessage(productsRes.reason, 'Error al cargar catálogo de productos');
        catErr = catErr ? `${catErr}. ${pErr}` : pErr;
      }

      setCatalogError(catErr);

      if (ordersRes.status === 'fulfilled') {
        setOrders(ordersRes.value || []);
        setUseLocalFallback(false);
        setOrdersError(null);
      } else if (isEndpointUnavailable(ordersRes.reason)) {
        // Endpoint no disponible: operar en modo offline/local sin mostrar error bloqueante.
        setOrders(orderLocalStorage.getAll());
        setUseLocalFallback(true);
        setOrdersError(null);
      } else {
        // Error real de red/servidor (p. ej. 500): no reintentar en bucle ni mezclar datos locales.
        ordErr = getApiErrorMessage(ordersRes.reason, 'No fue posible consultar el historial de pedidos en el servidor');
        setOrders([]);
        setUseLocalFallback(false);
        setOrdersError(ordErr);
      }
    } catch (err) {
      if (requestId === activeRequestId.current) {
        setOrders([]);
        setOrdersError(getApiErrorMessage(err, 'No fue posible consultar el historial de pedidos'));
      }
    } finally {
      if (requestId === activeRequestId.current) {
        isFetchingRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  const refetch = useCallback(async () => {
    if (isFetchingRef.current) return;
    setLoading(true);
    setCatalogError(null);
    setOrdersError(null);
    await fetchData();
  }, [fetchData]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void fetchData();
  }, [fetchData]);

  // Suscripción con limpieza del listener de cierre de sesión
  useEffect(() => {
    const unsubscribe = subscribeToOrderLogout();
    return () => {
      unsubscribe();
    };
  }, []);

  const createOrder = async (
    payload: OrderPayload,
    clientName: string,
    productDetails: Array<{
      productId: string;
      productName: string;
      productCode: string;
      unitMeasure: string;
      availableStock: number;
      unitPrice: number;
    }>
  ): Promise<MutationResult<Order>> => {
    if (isSubmittingRef.current || submitting) {
      return { success: false, error: 'Ya hay un envío en curso' };
    }
    isSubmittingRef.current = true;
    setSubmitting(true);

    try {
      if (!useLocalFallback) {
        try {
          const created = await orderApi.create(payload);
          setOrders((prev) => [created, ...prev]);
          return { success: true, data: created, isLocalFallback: false };
        } catch (backendErr) {
          if (isEndpointUnavailable(backendErr)) {
            setUseLocalFallback(true);
          } else {
            return {
              success: false,
              error: getApiErrorMessage(backendErr, 'Error al registrar el pedido'),
            };
          }
        }
      }

      // localStorage fallback
      const created = orderLocalStorage.create(payload, clientName, productDetails);
      setOrders((prev) => [created, ...prev]);
      return { success: true, data: created, isLocalFallback: true };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al registrar el pedido') };
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  return {
    orders,
    clients,
    products,
    loading,
    submitting,
    error: catalogError || ordersError,
    catalogError,
    ordersError,
    useLocalFallback,
    refetch,
    createOrder,
  };
};

export default useOrders;
