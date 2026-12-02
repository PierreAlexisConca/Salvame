/**
 * Constantes de dominio compartidas para filtros, estados y categorías
 */

// Filtros de estado para listados
export const STATUS_FILTERS = {
  ALL: 'ALL',
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
} as const;

export type StatusFilterType = (typeof STATUS_FILTERS)[keyof typeof STATUS_FILTERS];

// Estados de cliente (contrato backend + compatibilidad legacy)
export const CLIENT_STATES = {
  ACTIVE: 'A',
  INACTIVE: 'I',
  LEGACY_ACTIVE: 'ACTIVE',
  LEGACY_INACTIVE: 'INACTIVE',
} as const;

export type ClientState = (typeof CLIENT_STATES)[keyof typeof CLIENT_STATES];

export interface ClientStateLike {
  active?: boolean;
  state?: string | null;
}

export const isClientActive = (client: ClientStateLike): boolean => {
  if (typeof client.active === 'boolean') return client.active;
  const state = client.state?.trim().toUpperCase();
  return state === CLIENT_STATES.ACTIVE || state === CLIENT_STATES.LEGACY_ACTIVE;
};

export const isClientInactive = (client: ClientStateLike): boolean => !isClientActive(client);

// Valores canónicos de categorías de agroquímicos (incluye OTHER)
export const AGROCHEMICAL_CATEGORY_VALUES = [
  'HERBICIDE',
  'INSECTICIDE',
  'FUNGICIDE',
  'FERTILIZER',
  'BIOSTIMULANT',
  'OTHER',
] as const;

export type AgrochemicalCategoryType = (typeof AGROCHEMICAL_CATEGORY_VALUES)[number];

// Opciones legibles para selectores en formularios
export const AGROCHEMICAL_CATEGORIES = [
  { value: 'INSECTICIDE', label: 'Insecticidas' },
  { value: 'FUNGICIDE', label: 'Fungicidas' },
  { value: 'HERBICIDE', label: 'Herbicidas' },
  { value: 'FERTILIZER', label: 'Fertilizantes' },
  { value: 'BIOSTIMULANT', label: 'Bioestimulantes' },
  { value: 'OTHER', label: 'Otros' },
] as const;

// Estados oficiales de pedidos
export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PROCESS',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS: Record<OrderStatus, OrderStatus> = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  IN_PROCESS: 'IN_PROCESS',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;

// Estados oficiales de aplicaciones fitosanitarias
export const APPLICATION_STATUSES = [
  'SCHEDULED',
  'IN_PROCESS',
  'COMPLETED',
  'CANCELLED',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
