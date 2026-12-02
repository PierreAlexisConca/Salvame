/**
 * Tabla de líneas de detalle del pedido.
 * Permite modificar cantidades y eliminar productos.
 */
import { Trash2, AlertCircle, Package } from 'lucide-react';
import type { OrderDetail } from '../types';

interface OrderDetailTableProps {
  details: OrderDetail[];
  detailErrors: Record<string, string>;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  disabled?: boolean;
}

import { formatCurrency } from '../../../shared/utils/formatDate';

export const OrderDetailTable = ({
  details,
  detailErrors,
  onQuantityChange,
  onRemove,
  disabled = false,
}: OrderDetailTableProps) => {
  if (details.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center space-y-2">
        <Package className="w-10 h-10 mx-auto text-slate-600" />
        <p className="text-sm font-medium text-slate-400">No hay productos en el pedido</p>
        <p className="text-xs text-slate-500">
          Usa el buscador para agregar productos al detalle.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 overflow-hidden">
      {/* Cabecera de tabla — solo en pantallas medianas+ */}
      <div className="hidden md:grid grid-cols-[1fr_6rem_7rem_7rem_8rem_2.5rem] gap-3 px-4 py-2.5 bg-slate-900/80 border-b border-slate-800 text-[11px] font-semibold uppercase text-slate-500 tracking-wider">
        <span>Producto</span>
        <span className="text-center">Unidad</span>
        <span className="text-right">Precio Unit.</span>
        <span className="text-center">Cantidad</span>
        <span className="text-right">Subtotal</span>
        <span />
      </div>

      <div className="divide-y divide-slate-800/60">
        {details.map((detail) => {
          const subtotal = detail.unitPrice * detail.quantity;
          const hasError = !!detailErrors[detail.productId];

          return (
            <div key={detail.productId} className="px-4 py-3 bg-slate-950/40">
              {/* Fila de escritorio */}
              <div className="hidden md:grid grid-cols-[1fr_6rem_7rem_7rem_8rem_2.5rem] gap-3 items-center">
                {/* Producto */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-white truncate">{detail.productName}</span>
                    {detail.productCode && detail.productCode !== '—' && (
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded shrink-0">
                        {detail.productCode}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    Stock disponible: {detail.availableStock} {detail.unitMeasure}
                  </span>
                </div>

                {/* Unidad */}
                <span className="text-xs text-slate-400 text-center">{detail.unitMeasure || '—'}</span>

                {/* Precio unitario */}
                <span className="text-sm text-slate-300 text-right font-mono">
                  {formatCurrency(detail.unitPrice)}
                </span>

                {/* Cantidad */}
                <div className="flex justify-center">
                  <input
                    id={`order-qty-desktop-${detail.productId}`}
                    type="number"
                    min={1}
                    max={detail.availableStock}
                    value={detail.quantity}
                    disabled={disabled}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        onQuantityChange(detail.productId, val);
                      }
                    }}
                    className={`w-20 text-center bg-slate-900 border rounded-lg py-1.5 text-sm text-slate-200 focus:outline-none transition-colors disabled:opacity-50
                      ${hasError ? 'border-rose-500 focus:border-rose-400' : 'border-slate-700 focus:border-emerald-500'}`}
                    aria-label={`Cantidad de ${detail.productName}`}
                    aria-invalid={hasError}
                    aria-describedby={hasError ? `err-order-qty-${detail.productId}` : undefined}
                  />
                </div>

                {/* Subtotal */}
                <span className="text-sm font-semibold text-emerald-400 text-right font-mono">
                  {formatCurrency(subtotal)}
                </span>

                {/* Eliminar */}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemove(detail.productId)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label={`Eliminar ${detail.productName}`}
                  title="Eliminar producto"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Fila móvil */}
              <div className="md:hidden space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-white">{detail.productName}</p>
                    {detail.productCode && detail.productCode !== '—' && (
                      <span className="text-[10px] font-mono text-slate-400">{detail.productCode}</span>
                    )}
                    <p className="text-xs text-slate-500 mt-0.5">
                      Stock: {detail.availableStock} {detail.unitMeasure} · {formatCurrency(detail.unitPrice)}/u
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onRemove(detail.productId)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 disabled:opacity-50"
                    aria-label={`Eliminar ${detail.productName}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <label htmlFor={`order-qty-${detail.productId}`} className="text-xs text-slate-500">
                      Cantidad:
                    </label>
                    <input
                      id={`order-qty-${detail.productId}`}
                      type="number"
                      min={1}
                      max={detail.availableStock}
                      value={detail.quantity}
                      disabled={disabled}
                      aria-label={`Cantidad para ${detail.productName}`}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? `err-order-qty-${detail.productId} err-order-qty-mobile-${detail.productId}` : undefined}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!Number.isNaN(val)) {
                          onQuantityChange(detail.productId, val);
                        }
                      }}
                      className={`w-20 text-center bg-slate-900 border rounded-lg py-1.5 text-sm text-slate-200 focus:outline-none transition-colors disabled:opacity-50
                        ${hasError ? 'border-rose-500 focus:border-rose-400' : 'border-slate-700 focus:border-emerald-500'}`}
                    />
                  </div>
                  <span className="text-sm font-semibold text-emerald-400 font-mono">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
              </div>

              {/* Mensaje de error por línea */}
              {hasError && (
                <div
                  id={`err-order-qty-${detail.productId}`}
                  role="alert"
                  aria-live="assertive"
                  className="mt-2 flex items-center gap-1.5 text-xs text-rose-400"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span id={`err-order-qty-mobile-${detail.productId}`}>{detailErrors[detail.productId]}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OrderDetailTable;
