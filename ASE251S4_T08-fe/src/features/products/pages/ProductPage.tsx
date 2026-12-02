import { useProductPageController } from '../hooks/useProductPageController';
import { isProductLowStock, getProductDisplayName } from '../utils/productUtils';
import Modal from '../../../shared/components/Modal';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import Toast from '../../../shared/components/Toast';
import { Package, Plus, Search, RefreshCw, Edit, Trash2, RotateCcw, AlertCircle, X } from 'lucide-react';
import { formatCurrency } from '../../../shared/utils/formatDate';
import { STATUS_FILTERS } from '../../../shared/types/domain';

export const ProductPage = () => {
  const {
    products,
    loading,
    error,
    refetch,
    searchTerm,
    setSearchTerm,
    filterState,
    setFilterState,
    filteredProducts,
    isFilterActive,
    isModalOpen,
    editingItem,
    confirmDialog,
    setConfirmDialog,
    actionLoading,
    toast,
    setToast,
    formController,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleRequestDelete,
    handleRequestRestore,
    handleConfirmAction,
    handleResetFilters,
    handleCancelModal,
  } = useProductPageController();

  const {
    formData,
    formError,
    submitting,
    handleSubmit,
    setFormData,
  } = formController;

  const isNameError = !!formError && formError.includes('nombre');
  const isCategoryError = !!formError && formError.includes('categoría');
  const isPriceError = !!formError && formError.includes('precio');
  const isStockError = !!formError && formError.includes('stock');

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast notification={toast} onClose={() => setToast(null)} />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.action === 'delete' ? '¿Desactivar producto?' : '¿Restaurar producto?'}
        message={
          confirmDialog.action === 'delete'
            ? `¿Está seguro de desactivar el producto "${confirmDialog.item?.name}"? Pasará a estado inactivo sin eliminarse de la base de datos.`
            : `¿Desea reactivar el producto "${confirmDialog.item?.name}" en el inventario?`
        }
        confirmLabel={confirmDialog.action === 'delete' ? 'Desactivar' : 'Restaurar'}
        isDestructive={confirmDialog.action === 'delete'}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          const actionText = confirmDialog.action === 'delete' ? 'desactivación' : 'reactivación';
          setConfirmDialog({ isOpen: false, item: null, action: 'delete' });
          setToast({
            type: 'error',
            message: `Operación de ${actionText} cancelada.`,
          });
        }}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Package className="w-8 h-8 text-emerald-400" />
            Catálogo de Productos
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Gestión del inventario de productos e insumos agrícolas (MongoDB Atlas).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors disabled:opacity-50"
            title="Recargar productos"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            Recargar
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            Nuevo Producto
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Buscar productos por nombre, código o categoría"
            placeholder="Buscar por producto, código o categoría..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white p-1"
              title="Limpiar búsqueda"
              aria-label="Limpiar búsqueda de productos"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setFilterState(STATUS_FILTERS.ALL)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterState === STATUS_FILTERS.ALL
                  ? 'bg-slate-800 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setFilterState(STATUS_FILTERS.ACTIVE)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterState === STATUS_FILTERS.ACTIVE
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Activos
            </button>
            <button
              type="button"
              onClick={() => setFilterState(STATUS_FILTERS.INACTIVE)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterState === STATUS_FILTERS.INACTIVE
                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Inactivos
            </button>
          </div>

          {isFilterActive && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-slate-400 hover:text-emerald-400 underline whitespace-nowrap px-2"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-900/50 text-rose-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          {error}
        </div>
      )}

      {/* Grid of Products */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-900/60 animate-pulse border border-slate-800" />
          ))}
        </div>
      ) : error ? null : products.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Package className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No hay productos disponibles</p>
          <p className="text-xs text-slate-500">Agrega un nuevo producto para poblar el inventario.</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Search className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No se encontraron productos con los filtros aplicados</p>
          <p className="text-xs text-slate-500">Prueba con otro término de búsqueda o limpia los filtros.</p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-400 transition-colors"
          >
            Restablecer filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts
            .filter((prod) => prod.id !== undefined)
            .map((prod) => {
              const isActive = prod.active !== false;
              const stock = prod.currentStock ?? 0;
              const isLowStock = isProductLowStock(prod);
              const productName = getProductDisplayName(prod);

              return (
                <div
                  key={prod.id}
                  className={`glass-card rounded-2xl p-5 border transition-all duration-200 hover:border-emerald-500/40 hover:shadow-xl hover:shadow-emerald-950/20 ${
                    !isActive ? 'opacity-60 border-rose-900/30 bg-slate-900/40' : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400 border border-slate-700/50">
                        <Package className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-white text-base leading-snug">{productName}</h4>
                        <span className="text-xs text-slate-400 font-mono">
                          {prod.code ?? 'S/C'} · {prod.category ?? 'Sin Cat.'}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide ${
                        isActive
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {isActive ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 my-4 text-xs text-slate-300 bg-slate-950/40 p-3 rounded-xl border border-slate-800/60">
                    <div>
                      <span className="block text-[10px] text-slate-500 uppercase">Precio Unitario</span>
                      <span className="font-semibold text-emerald-400">
                        {formatCurrency(prod.unitPrice ?? 0)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 uppercase">Stock Disponible</span>
                      <span className={`font-semibold flex items-center gap-1 ${isLowStock ? 'text-rose-400' : 'text-slate-200'}`}>
                        {stock} {prod.unitMeasure ?? 'KG'}
                        {isLowStock && (
                          <span className="text-[10px] bg-rose-500/20 text-rose-400 px-1.5 rounded font-normal">
                            Bajo
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/60">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(prod)}
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                      title="Editar producto"
                      aria-label={`Editar ${productName}`}
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => handleRequestDelete(prod)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Desactivar producto"
                        aria-label={`Desactivar ${productName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRequestRestore(prod)}
                        className="p-2 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                        title="Restaurar producto"
                        aria-label={`Restaurar ${productName}`}
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        submitting={submitting}
        onClose={handleCancelModal}
        title={editingItem ? 'Editar Producto' : 'Registrar Nuevo Producto'}
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
          {formError && (
            <div
              id="product-form-error"
              role="alert"
              aria-live="assertive"
              className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/50 text-rose-300"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="prod-name" className="block text-slate-400 mb-1">
              Nombre del Producto <span className="text-rose-400">*</span>
            </label>
            <input
              id="prod-name"
              type="text"
              required
              aria-invalid={isNameError}
              aria-describedby={isNameError ? 'product-form-error' : undefined}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ej. Abamectina 1.8% CE"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-code" className="block text-slate-400 mb-1">
                Código Interno <span className="text-rose-400">*</span>
              </label>
              <input
                id="prod-code"
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="Ej. INS-001"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="prod-category" className="block text-slate-400 mb-1">
                Categoría <span className="text-rose-400">*</span>
              </label>
              <input
                id="prod-category"
                type="text"
                required
                aria-invalid={isCategoryError}
                aria-describedby={isCategoryError ? 'product-form-error' : undefined}
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="Ej. Insecticidas"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-unit-price" className="block text-slate-400 mb-1">
                Precio Unitario (S/.) <span className="text-rose-400">*</span>
              </label>
              <input
                id="prod-unit-price"
                type="number"
                step="0.01"
                min="0"
                required
                aria-invalid={isPriceError}
                aria-describedby={isPriceError ? 'product-form-error' : undefined}
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="prod-unit-measure" className="block text-slate-400 mb-1">
                Unidad de Medida <span className="text-rose-400">*</span>
              </label>
              <select
                id="prod-unit-measure"
                value={formData.unitMeasure}
                onChange={(e) => setFormData({ ...formData, unitMeasure: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="L">Litro (L)</option>
                <option value="KG">Kilogramo (KG)</option>
                <option value="GL">Galón (GL)</option>
                <option value="UN">Unidad (UN)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-current-stock" className="block text-slate-400 mb-1">
                Stock Inicial <span className="text-rose-400">*</span>
              </label>
              <input
                id="prod-current-stock"
                type="number"
                min="0"
                required
                aria-invalid={isStockError}
                aria-describedby={isStockError ? 'product-form-error' : undefined}
                value={formData.currentStock}
                onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label htmlFor="prod-min-stock" className="block text-slate-400 mb-1">
                Stock Mínimo Alerta <span className="text-rose-400">*</span>
              </label>
              <input
                id="prod-min-stock"
                type="number"
                min="0"
                required
                aria-invalid={isStockError}
                aria-describedby={isStockError ? 'product-form-error' : undefined}
                value={formData.minimumStock}
                onChange={(e) => setFormData({ ...formData, minimumStock: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={handleCancelModal}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? 'Guardando...' : editingItem ? 'Actualizar Producto' : 'Crear Producto'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProductPage;
