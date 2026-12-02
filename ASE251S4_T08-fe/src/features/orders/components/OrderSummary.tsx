/**
 * Panel de resumen del pedido: total de líneas, unidades y monto total.
 */
import { ShoppingCart, Package, Hash } from 'lucide-react';
import type { OrderDetail } from '../types';

interface OrderSummaryProps {
  details: OrderDetail[];
  onConfirm: () => void;
  onCancel: () => void;
  submitting: boolean;
  isValid: boolean;
}

import { formatCurrency } from '../../../shared/utils/formatDate';

export const OrderSummary = ({
  details,
  onConfirm,
  onCancel,
  submitting,
  isValid,
}: OrderSummaryProps) => {
  const totalLines = details.length;
  const totalUnits = details.reduce((acc, d) => acc + d.quantity, 0);
  const total = details.reduce((acc, d) => acc + d.unitPrice * d.quantity, 0);

  return (
    <div className="glass-card rounded-2xl border border-slate-800 p-5 space-y-5 sticky top-24">
      <div className="flex items-center gap-2">
        <ShoppingCart className="w-5 h-5 text-emerald-400" />
        <h3 className="text-base font-semibold text-white">Resumen del Pedido</h3>
      </div>

      {/* Métricas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Hash className="w-3.5 h-3.5" />
            Líneas de producto
          </span>
          <span className="font-semibold text-white tabular-nums">{totalLines}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Package className="w-3.5 h-3.5" />
            Total de unidades
          </span>
          <span className="font-semibold text-white tabular-nums">{totalUnits}</span>
        </div>

        <div className="pt-3 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">Total del pedido</span>
            <span className="text-xl font-extrabold text-emerald-400 tabular-nums font-mono">
              {formatCurrency(total)}
            </span>
          </div>
        </div>
      </div>

      {/* Desglose de productos */}
      {details.length > 0 && (
        <div className="bg-slate-950/60 rounded-xl border border-slate-800/60 p-3 space-y-1.5 max-h-48 overflow-y-auto">
          {details.map((d) => (
            <div key={d.productId} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400 truncate flex-1">
                {d.productName}
                <span className="text-slate-600 ml-1">×{d.quantity}</span>
              </span>
              <span className="text-slate-300 font-mono shrink-0">
                {formatCurrency(d.unitPrice * d.quantity)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Acciones */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onConfirm}
          disabled={submitting || !isValid}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold text-sm hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-950 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-emerald-600 disabled:hover:to-teal-600"
        >
          {submitting ? (
            <>
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Registrando pedido...
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" />
              Confirmar Pedido
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="w-full px-4 py-2.5 rounded-xl border border-slate-700 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
};

export default OrderSummary;
