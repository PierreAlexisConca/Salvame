/**
 * Formulario de creación de nuevo pedido (componente de presentación).
 * Delega la gestión de estado y validación al hook useOrderForm.
 */
import {
  User,
  Calendar,
  FileText,
  Plus,
  AlertCircle,
  Info,
} from 'lucide-react';
import type { ClientCatalogItem, ProductCatalogItem } from '../../../shared/services/catalogService';
import type { OrderStatus, OrderPayload } from '../types';
import { ORDER_STATUS_LABELS } from '../types';
import { isClientActive } from '../../../shared/types/domain';
import { useOrderForm, getClientDisplayName } from '../hooks/useOrderForm';
import { asOrderStatus } from '../../../shared/utils/runtimeValidators';
import ProductSelector from './ProductSelector';
import OrderDetailTable from './OrderDetailTable';
import OrderSummary from './OrderSummary';

interface NewOrderFormProps {
  clients: ClientCatalogItem[];
  products: ProductCatalogItem[];
  loadingData: boolean;
  submitting: boolean;
  useLocalFallback: boolean;
  onSubmit: (
    payload: OrderPayload,
    clientName: string,
    productMeta: Array<{
      productId: string;
      productName: string;
      productCode: string;
      unitMeasure: string;
      availableStock: number;
      unitPrice: number;
    }>
  ) => Promise<void>;
  onCancel: () => void;
}

export const NewOrderForm = ({
  clients,
  products,
  loadingData,
  submitting,
  useLocalFallback,
  onSubmit,
  onCancel,
}: NewOrderFormProps) => {
  const {
    header,
    details,
    errors,
    hasErrors,
    addedProductIds,
    handleHeaderChange,
    handleClientChange,
    handleAddProduct,
    handleQuantityChange,
    handleRemoveProduct,
    handleSubmit,
    handleCancel,
  } = useOrderForm({
    clients,
    submitting,
    onSubmit,
    onCancel,
  });

  const activeClients = clients.filter((c) => isClientActive(c));

  return (
    <div className="space-y-6">
      {/* Aviso de persistencia local */}
      {useLocalFallback && (
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            El endpoint de pedidos del backend no está disponible. Los pedidos se guardarán
            localmente en este dispositivo y se sincronizarán cuando el backend esté activo.
          </span>
        </div>
      )}

      {/* Estado vacío por falta de catálogos necesarios para registrar pedido */}
      {!loadingData && (activeClients.length === 0 || products.length === 0) && (
        <div role="alert" className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <p className="font-semibold text-white">Catálogo incompleto para generar pedidos</p>
            <p className="text-xs text-amber-200 mt-0.5">
              {activeClients.length === 0 && products.length === 0
                ? 'No hay clientes activos ni productos registrados. Registre clientes y productos antes de crear un pedido.'
                : activeClients.length === 0
                ? 'No hay clientes activos disponibles. Registre o active al menos un cliente para asociarlo al pedido.'
                : 'No hay productos disponibles en el catálogo. Registre productos con stock para poder agregarlos al pedido.'}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
        {/* Columna principal: cabecera + detalle */}
        <div className="space-y-6">
          {/* ── CABECERA DEL PEDIDO ── */}
          <div className="glass-card rounded-2xl border border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2 pb-1 border-b border-slate-800">
              <FileText className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                Información del Pedido
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Cliente */}
              <div className="md:col-span-2 space-y-1.5">
                <label htmlFor="order-client" className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Cliente <span className="text-rose-400">*</span>
                </label>
                {loadingData ? (
                  <div className="h-10 rounded-xl bg-slate-800/60 animate-pulse" />
                ) : (
                  <select
                    id="order-client"
                    value={header.clientId}
                    onChange={(e) => handleClientChange(e.target.value)}
                    disabled={submitting}
                    className={`w-full bg-slate-950 border rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none transition-colors appearance-none cursor-pointer disabled:opacity-50
                      ${errors.clientId ? 'border-rose-500 focus:border-rose-400' : 'border-slate-700 focus:border-emerald-500'}`}
                    aria-invalid={!!errors.clientId}
                    aria-describedby={errors.clientId ? 'err-client' : undefined}
                  >
                    <option value="">— Seleccionar cliente —</option>
                    {activeClients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {getClientDisplayName(c)}
                        {c.documentNumber ? ` · ${c.documentNumber}` : ''}
                      </option>
                    ))}
                  </select>
                )}
                {errors.clientId && (
                  <p id="err-client" className="text-xs text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.clientId}
                  </p>
                )}
              </div>

              {/* Fecha */}
              <div className="space-y-1.5">
                <label htmlFor="order-date" className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Fecha del pedido <span className="text-rose-400">*</span>
                </label>
                <input
                  id="order-date"
                  type="date"
                  required
                  value={header.orderDate}
                  onChange={(e) => handleHeaderChange('orderDate', e.target.value)}
                  disabled={submitting}
                  className={`w-full bg-slate-950 border rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none transition-colors disabled:opacity-50
                    ${errors.orderDate ? 'border-rose-500 focus:border-rose-400' : 'border-slate-700 focus:border-emerald-500'}`}
                  aria-invalid={!!errors.orderDate}
                  aria-describedby={errors.orderDate ? 'err-order-date' : undefined}
                />
                {errors.orderDate && (
                  <p id="err-order-date" role="alert" className="text-xs text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.orderDate}
                  </p>
                )}
              </div>

              {/* Estado */}
              <div className="space-y-1.5">
                <label htmlFor="order-status" className="text-xs font-medium text-slate-400">
                  Estado del pedido
                </label>
                <select
                  id="order-status"
                  value={header.status}
                  onChange={(e) => handleHeaderChange('status', asOrderStatus(e.target.value))}
                  disabled={submitting}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors appearance-none cursor-pointer disabled:opacity-50"
                >
                  {(Object.entries(ORDER_STATUS_LABELS) as Array<[OrderStatus, string]>).map(
                    ([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Observaciones */}
              <div className="md:col-span-2 space-y-1.5">
                <label htmlFor="order-observations" className="text-xs font-medium text-slate-400">
                  Observaciones <span className="text-slate-600">(opcional)</span>
                </label>
                <textarea
                  id="order-observations"
                  value={header.observations}
                  onChange={(e) => handleHeaderChange('observations', e.target.value)}
                  disabled={submitting}
                  rows={2}
                  placeholder="Instrucciones de entrega, notas adicionales..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors resize-none disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* ── DETALLE DEL PEDIDO ── */}
          <div className="glass-card rounded-2xl border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider">
                  Detalle de Productos
                </h3>
                {details.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {details.length}
                  </span>
                )}
              </div>
            </div>

            {/* Buscador / Selector de productos */}
            {loadingData ? (
              <div className="h-10 rounded-xl bg-slate-800/60 animate-pulse" />
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="order-product-search" className="text-xs font-medium text-slate-400">
                  Agregar producto <span className="text-rose-400">*</span>
                </label>
                <ProductSelector
                  inputId="order-product-search"
                  products={products}
                  onSelect={handleAddProduct}
                  disabledProductIds={addedProductIds}
                  disabled={submitting}
                  ariaInvalid={!!errors.details}
                  ariaDescribedBy={errors.details ? 'err-order-details' : undefined}
                />
                {errors.details && (
                  <p id="err-order-details" role="alert" aria-live="assertive" className="text-xs text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {errors.details}
                  </p>
                )}
              </div>
            )}

            {/* Tabla de líneas */}
            <OrderDetailTable
              details={details}
              detailErrors={errors.detailErrors}
              onQuantityChange={handleQuantityChange}
              onRemove={handleRemoveProduct}
              disabled={submitting}
            />
          </div>
        </div>

        {/* Columna lateral: resumen + botones */}
        <div>
          <OrderSummary
            details={details}
            onConfirm={() => void handleSubmit()}
            onCancel={handleCancel}
            submitting={submitting}
            isValid={!hasErrors || details.length > 0}
          />
        </div>
      </div>
    </div>
  );
};

export default NewOrderForm;
