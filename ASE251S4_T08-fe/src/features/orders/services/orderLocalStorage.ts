/**
 * Persistencia local de pedidos mediante localStorage.
 * Se utiliza como fallback cuando el endpoint del backend no está disponible.
 * Los pedidos se aíslan por usuario para evitar fugas de información entre sesiones.
 */

import type { Order, OrderPayload } from '../types';
import { ORDER_STATUS } from '../../../shared/types/domain';

/**
 * Type guard que valida la estructura de un pedido almacenado antes de admitirlo.
 */
const isValidOrder = (item: unknown): item is Order => {
  if (!item || typeof item !== 'object') return false;
  const o = item as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.orderNumber === 'string' &&
    typeof o.clientId === 'string' &&
    typeof o.clientName === 'string' &&
    typeof o.orderDate === 'string' &&
    typeof o.status === 'string' &&
    typeof o.total === 'number' &&
    Array.isArray(o.details)
  );
};

/**
 * Obtiene la clave de almacenamiento única para el usuario actualmente autenticado.
 * Si no hay usuario activo, usa una clave aislada de invitado.
 */
const getStorageKey = (): string => {
  try {
    const rawUser = localStorage.getItem('avsa_user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser) as { email?: string; name?: string };
      const identifier = (parsed.email || parsed.name || 'default').trim().toLowerCase();
      return `avsa_orders_${identifier}`;
    }
  } catch {
    // Si ocurre un error al parsear, retornar clave de fallback
  }
  return 'avsa_orders_guest';
};

const generateId = (): string =>
  `ord_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const generateOrderNumber = (existingOrders: Order[]): string => {
  const nextNum = existingOrders.length + 1;
  return `PED-${String(nextNum).padStart(5, '0')}`;
};

const readOrders = (): Order[] => {
  try {
    const key = getStorageKey();
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidOrder);
  } catch {
    return [];
  }
};

const writeOrders = (orders: Order[]): void => {
  const key = getStorageKey();
  localStorage.setItem(key, JSON.stringify(orders));
};

export const orderLocalStorage = {
  getAll: (): Order[] => readOrders(),

  getById: (id: string): Order | undefined =>
    readOrders().find((o) => o.id === id),

  create: (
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
  ): Order => {
    const existing = readOrders();

    // Calcular total a partir de los detalles (fallback local)
    const details = payload.details.map((d) => {
      const product = productDetails.find((p) => p.productId === d.productId);
      const unitPrice = product?.unitPrice ?? 0;
      return {
        productId: d.productId,
        productCode: product?.productCode ?? '',
        productName: product?.productName ?? d.productId,
        unitMeasure: product?.unitMeasure ?? '',
        unitPrice,
        availableStock: product?.availableStock ?? 0,
        quantity: d.quantity,
      };
    });

    const total = details.reduce((acc, d) => acc + d.unitPrice * d.quantity, 0);

    const newOrder: Order = {
      id: generateId(),
      orderNumber: generateOrderNumber(existing),
      clientId: payload.customerId,
      clientName,
      orderDate: payload.orderDate || payload.estimatedDeliveryDate || new Date().toISOString().slice(0, 10),
      status: ORDER_STATUS.PENDING,
      observations: payload.remarks || '',
      details,
      total: Math.round(total * 100) / 100,
      createdAt: new Date().toISOString(),
    };

    writeOrders([newOrder, ...existing]);
    return newOrder;
  },

  /**
   * Limpia el almacenamiento de pedidos para la sesión actual y cualquier remanente
   */
  clearAll: (): void => {
    try {
      localStorage.removeItem(getStorageKey());
      localStorage.removeItem('avsa_orders'); // Limpiar clave legacy global
      Object.keys(localStorage).forEach((key) => {
        if (key.startsWith('avsa_orders')) {
          localStorage.removeItem(key);
        }
      });
    } catch {
      // Ignorar errores de acceso a almacenamiento
    }
  },
};

/**
 * Permite suscribirse al evento de cierre de sesión con una función de limpieza explícita.
 */
export const subscribeToOrderLogout = (): (() => void) => {
  if (typeof window === 'undefined') return () => {};
  const handler = () => {
    orderLocalStorage.clearAll();
  };
  window.addEventListener('avsa-logout', handler);
  return () => {
    window.removeEventListener('avsa-logout', handler);
  };
};

export default orderLocalStorage;
