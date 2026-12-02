import type { OrderStatus } from '../types';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '../types';

interface OrderStatusBadgeProps {
  status: OrderStatus;
}

export const OrderStatusBadge = ({ status }: OrderStatusBadgeProps) => {
  const colorClass = ORDER_STATUS_COLORS[status] ?? 'bg-slate-500/10 text-slate-400 border-slate-500/20';
  const label = ORDER_STATUS_LABELS[status] ?? status;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colorClass}`}
    >
      {label}
    </span>
  );
};

export default OrderStatusBadge;
