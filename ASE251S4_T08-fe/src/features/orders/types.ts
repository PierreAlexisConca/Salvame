export type {
  Order,
  OrderDetail,
  OrderHeader,
  OrderPayload,
  OrderFormErrors,
  OrderFormState,
} from '../../shared/types/models';
export { ORDER_STATUSES, type OrderStatus } from '../../shared/types/domain';

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  IN_PROCESS: 'En Proceso',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  CONFIRMED: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  IN_PROCESS: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  DELIVERED: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  CANCELLED: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};
