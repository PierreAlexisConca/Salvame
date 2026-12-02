/**
 * Página principal del módulo de Gestión de Pedidos de Clientes.
 * Incluye el formulario de nuevo pedido y el historial de pedidos registrados.
 */
import { useState } from 'react';
import { ShoppingCart, Plus, RefreshCw, AlertCircle, List, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import useOrders from '../hooks/useOrders';
import NewOrderForm from '../components/NewOrderForm';
import OrderHistoryList from '../components/OrderHistoryList';
import Toast from '../../../shared/components/Toast';
import type { OrderPayload } from '../types';

type ActiveTab = 'new' | 'history';
type ToastState = { type: 'success' | 'error' | 'info'; message: string } | null;

export const OrdersPage = () => {
  const {
    orders,
    clients,
    products,
    loading,
    submitting,
    catalogError,
    ordersError,
    useLocalFallback,
    refetch,
    createOrder,
  } = useOrders();

  const [activeTab, setActiveTab] = useState<ActiveTab>('new');
  const [toast, setToast] = useState<ToastState>(null);
  // Para mantener el formulario limpio solo tras éxito
  const [formKey, setFormKey] = useState(0);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ type, message });
  };

  const handleSubmitOrder = async (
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
  ) => {
    const result = await createOrder(payload, clientName, productMeta);
    if (result.success) {
      if (result.isLocalFallback) {
        showToast(
          `Pedido ${result.data?.orderNumber ?? ''} guardado localmente (modo sin conexión con el backend).`,
          'info'
        );
      } else {
        showToast(
          `Pedido ${result.data?.orderNumber ?? ''} registrado correctamente en el servidor.`,
          'success'
        );
      }
      // Reiniciar formulario solo tras éxito (incrementar key destruye + recrea el componente)
      setFormKey((k) => k + 1);
      // Cambiar a historial para mostrar el pedido creado
      setActiveTab('history');
    } else {
      showToast(result.error ?? 'Error al registrar el pedido', 'error');
      // NO limpiar el formulario: se conservan todos los datos
    }
  };

  const handleCancelForm = () => {
    setActiveTab('history');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast notification={toast} onClose={() => setToast(null)} />

      {/* ── Encabezado de página ── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-2" aria-label="Ruta de navegación">
            <Link to="/" className="hover:text-slate-300 transition-colors">Inicio</Link>
            <span>/</span>
            <span className="text-slate-300">Pedidos de Clientes</span>
          </nav>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <ShoppingCart className="w-8 h-8 text-emerald-400" />
            Gestión de Pedidos
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Registro y seguimiento de pedidos de clientes con detalle de productos.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="btn-secondary"
            title="Recargar datos"
            aria-label="Recargar datos del módulo"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            Recargar
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('new')}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            Nuevo Pedido
          </button>
        </div>
      </div>

      {/* ── Error de carga de catálogos ── */}
      {catalogError && (
        <div role="alert" className="p-4 rounded-xl bg-rose-950/40 border border-rose-900/50 text-rose-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{catalogError}</span>
        </div>
      )}

      {/* ── Error de carga de pedidos persistente para ambas pestañas ── */}
      {ordersError && (
        <div role="alert" className="p-4 rounded-xl bg-rose-950/40 border border-rose-900/50 text-rose-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{ordersError}. No se muestran datos en caché para evitar información inconsistente.</span>
          <button
            type="button"
            disabled={loading}
            onClick={() => void refetch()}
            className="ml-auto px-3 py-1.5 rounded-lg border border-rose-800/60 text-rose-200 hover:bg-rose-900/30 disabled:opacity-50 transition-colors"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex border-b border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('new')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${
            activeTab === 'new'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" />
          Nuevo Pedido
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${
            activeTab === 'history'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <List className="w-4 h-4" />
          Historial
          {orders.length > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300">
              {orders.length}
            </span>
          )}
        </button>
      </div>

      {/* ── Contenido de tab activo ── */}
      {activeTab === 'new' && (
        <NewOrderForm
          key={formKey}
          clients={clients}
          products={products}
          loadingData={loading}
          submitting={submitting}
          useLocalFallback={useLocalFallback}
          onSubmit={handleSubmitOrder}
          onCancel={handleCancelForm}
        />
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 rounded-2xl bg-slate-900/60 animate-pulse border border-slate-800" />
              ))}
            </div>
          ) : ordersError ? (
            <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center space-y-3">
              <AlertCircle className="w-12 h-12 mx-auto text-rose-400" />
              <p className="text-sm font-medium text-slate-300">No se pudo cargar el historial de pedidos</p>
              <p className="text-xs text-slate-500">{ordersError}</p>
              <button
                type="button"
                disabled={loading}
                onClick={() => void refetch()}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-emerald-400 transition-colors"
              >
                Reintentar
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center space-y-3">
              <List className="w-12 h-12 mx-auto text-slate-600" />
              <p className="text-sm font-medium text-slate-400">No hay pedidos registrados</p>
              <p className="text-xs text-slate-500">
                Cuando registres un pedido, aparecerá en este historial.
              </p>
            </div>
          ) : (
            <OrderHistoryList orders={orders} />
          )}
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
