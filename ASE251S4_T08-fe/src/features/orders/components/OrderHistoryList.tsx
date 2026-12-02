/**
 * Historial de pedidos registrados.
 * Muestra una lista de tarjetas con los pedidos, con buscador y filtro por estado.
 */
import { useState } from 'react';
import { Search, X, ShoppingCart, Calendar, User, ChevronDown, ChevronUp, Package } from 'lucide-react';
import type { Order } from '../types';
import { ORDER_STATUS_LABELS } from '../types';
import OrderStatusBadge from './OrderStatusBadge';
import { asOrderStatus } from '../../../shared/utils/runtimeValidators';

interface OrderHistoryListProps {
  orders: Order[];
}

import { formatCurrency, formatDate } from '../../../shared/utils/formatDate';
import { STATUS_FILTERS } from '../../../shared/types/domain';

const ALL_STATUS = STATUS_FILTERS.ALL;

export const OrderHistoryList = ({ orders }: OrderHistoryListProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUS);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const statusOptions: Array<{ value: string; label: string }> = [
    { value: ALL_STATUS, label: 'Todos los estados' },
    ...Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
  ];

  const filtered = orders.filter((order) => {
    const matchesSearch = !searchTerm.trim() || [
      order.orderNumber ?? '',
      order.clientName ?? '',
    ].some((f) => f.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === ALL_STATUS || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center space-y-3">
        <ShoppingCart className="w-12 h-12 mx-auto text-slate-600" />
        <p className="text-sm font-medium text-slate-400">No hay pedidos registrados</p>
        <p className="text-xs text-slate-500">
          Los pedidos que registres aparecerán aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="order-search-input"
            type="text"
            placeholder="Buscar por N° pedido o cliente..."
            aria-label="Buscar pedidos por número o cliente"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              aria-label="Limpiar búsqueda"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          id="order-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors appearance-none cursor-pointer min-w-44"
          aria-label="Filtrar pedidos por estado"
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Sin resultados del filtro */}
      {filtered.length === 0 && (
        <div className="rounded-xl border border-slate-800 p-8 text-center space-y-2">
          <Search className="w-8 h-8 mx-auto text-slate-600" />
          <p className="text-sm text-slate-400">Sin resultados para los filtros aplicados</p>
          <button
            type="button"
            onClick={() => { setSearchTerm(''); setStatusFilter(ALL_STATUS); }}
            className="text-xs text-emerald-400 hover:underline"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Lista de pedidos */}
      <div className="space-y-3">
        {filtered.map((order) => {
          const isExpanded = expandedId === order.id;
          return (
            <div
              key={order.id}
              className="glass-card rounded-2xl border border-slate-800 hover:border-slate-700 transition-colors overflow-hidden"
            >
              {/* Cabecera de la tarjeta */}
              <button
                type="button"
                onClick={() => toggleExpand(order.id)}
                className="w-full text-left px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                aria-expanded={isExpanded}
              >
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                    <ShoppingCart className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white font-mono">{order.orderNumber}</span>
                      <OrderStatusBadge status={asOrderStatus(order.status)} />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1">
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {order.clientName}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(order.orderDate)}
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <Package className="w-3 h-3" />
                        {(order.details?.length ?? 0)} {(order.details?.length ?? 0) === 1 ? 'producto' : 'productos'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                  <span className="text-lg font-extrabold text-emerald-400 font-mono">
                    {formatCurrency(order.total)}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  )}
                </div>
              </button>

              {/* Detalle expandido */}
              {isExpanded && (
                <div className="px-5 pb-4 border-t border-slate-800/60 pt-4 space-y-3">
                  {order.observations && (
                    <p className="text-xs text-slate-400 bg-slate-950/40 rounded-lg p-3 border border-slate-800/40">
                      <span className="text-slate-500 font-medium">Observaciones: </span>
                      {order.observations}
                    </p>
                  )}

                  <div className="rounded-xl border border-slate-800 overflow-hidden">
                    <div className="hidden sm:grid grid-cols-[1fr_5rem_6rem_7rem] gap-2 px-3 py-2 bg-slate-900/60 border-b border-slate-800 text-[10px] font-semibold uppercase text-slate-500">
                      <span>Producto</span>
                      <span className="text-center">Cantidad</span>
                      <span className="text-right">Precio Unit.</span>
                      <span className="text-right">Subtotal</span>
                    </div>
                    <div className="divide-y divide-slate-800/40">
                      {(order.details ?? []).map((d, idx) => (
                        <div
                          key={`${d.productId}-${idx}`}
                          className="px-3 py-2.5 grid grid-cols-1 sm:grid-cols-[1fr_5rem_6rem_7rem] gap-1 sm:gap-2 text-xs"
                        >
                          <div>
                            <span className="text-slate-200">{d.productName}</span>
                            {d.productCode && d.productCode !== '—' && (
                              <span className="text-slate-500 ml-1.5 font-mono">({d.productCode})</span>
                            )}
                          </div>
                          <span className="text-slate-400 sm:text-center">
                            <span className="sm:hidden text-slate-500">Cant: </span>
                            {d.quantity} {d.unitMeasure}
                          </span>
                          <span className="text-slate-400 sm:text-right font-mono">
                            <span className="sm:hidden text-slate-500">P.Unit: </span>
                            {formatCurrency(d.unitPrice)}
                          </span>
                          <span className="text-emerald-400 sm:text-right font-semibold font-mono">
                            {formatCurrency(d.unitPrice * d.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <span className="text-sm font-bold text-white">
                      Total:{' '}
                      <span className="text-emerald-400 font-mono">{formatCurrency(order.total)}</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OrderHistoryList;
