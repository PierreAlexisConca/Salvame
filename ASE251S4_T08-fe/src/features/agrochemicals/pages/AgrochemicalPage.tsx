import { useAgrochemicalPageController } from '../hooks/useAgrochemicalPageController';
import AgrochemicalCard from '../components/AgrochemicalCard';
import AgrochemicalFormModal from '../components/AgrochemicalFormModal';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import Toast from '../../../shared/components/Toast';
import { Plus, Search, FlaskConical, RefreshCw, AlertCircle, X } from 'lucide-react';
import { AGROCHEMICAL_CATEGORIES, STATUS_FILTERS } from '../../../shared/types/domain';
import type { Agrochemical } from '../types';

export const AgrochemicalPage = () => {
  const {
    agrochemicals,
    loading,
    error,
    refetch,
    addAgrochemical,
    updateAgrochemical,
    searchTerm,
    setSearchTerm,
    filterCategory,
    setFilterCategory,
    filterActive,
    setFilterActive,
    filteredAgrochemicals,
    isFilterActive,
    handleResetFilters,
    isModalOpen,
    setIsModalOpen,
    editingItem,
    confirmDialog,
    actionLoading,
    toast,
    setToast,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleRequestDelete,
    handleRequestRestore,
    handleConfirmAction,
    handleCancelConfirm,
  } = useAgrochemicalPageController();

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast notification={toast} onClose={() => setToast(null)} />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.action === 'delete' ? '¿Desactivar agroquímico?' : '¿Restaurar agroquímico?'}
        message={
          confirmDialog.action === 'delete'
            ? `¿Está seguro de desactivar "${confirmDialog.item?.commercialName}"? Pasará a estado inactivo pero se mantendrá su historial de aplicaciones fitosanitarias.`
            : `¿Desea restaurar el agroquímico "${confirmDialog.item?.commercialName}"? Volverá a estar disponible para nuevas aplicaciones.`
        }
        confirmLabel={confirmDialog.action === 'delete' ? 'Desactivar' : 'Restaurar'}
        isDestructive={confirmDialog.action === 'delete'}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={handleCancelConfirm}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <FlaskConical className="w-8 h-8 text-emerald-400" />
            Catálogo de Agroquímicos
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Gestión fitosanitaria, ingredientes activos y normativas SENASA / LMR.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="btn-secondary"
            title="Recargar agroquímicos"
            aria-label="Recargar lista de agroquímicos"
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
            Nuevo Agroquímico
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nombre, ingrediente o SENASA..."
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
              aria-label="Limpiar término de búsqueda"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Category Dropdown */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
            aria-label="Filtrar por categoría"
          >
            <option value="ALL">Todas las categorías</option>
            {AGROCHEMICAL_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

          {/* Active Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setFilterActive(STATUS_FILTERS.ALL)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterActive === STATUS_FILTERS.ALL
                  ? 'bg-slate-800 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Todos
            </button>
            <button
              type="button"
              onClick={() => setFilterActive(STATUS_FILTERS.ACTIVE)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterActive === STATUS_FILTERS.ACTIVE
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Activos
            </button>
            <button
              type="button"
              onClick={() => setFilterActive(STATUS_FILTERS.INACTIVE)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                filterActive === STATUS_FILTERS.INACTIVE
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

      {/* Grid view */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-900/60 animate-pulse border border-slate-800" />
          ))}
        </div>
      ) : error ? null : agrochemicals.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <FlaskConical className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No hay agroquímicos registrados</p>
          <p className="text-xs text-slate-500">Agrega un nuevo agroquímico para iniciar el catálogo fitosanitario.</p>
        </div>
      ) : filteredAgrochemicals.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Search className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No se encontraron agroquímicos con los filtros aplicados</p>
          <p className="text-xs text-slate-500">Prueba con otro término de búsqueda o limpia los filtros.</p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="btn-secondary text-xs"
          >
            Restablecer filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAgrochemicals
            .filter((item): item is Agrochemical & { id: string } => item.id !== undefined)
            .map((item) => (
              <AgrochemicalCard
                key={item.id}
                item={item}
                onEdit={handleOpenEditModal}
                onRequestDelete={handleRequestDelete}
                onRequestRestore={handleRequestRestore}
              />
            ))}
        </div>
      )}

      {/* Modal desacoplado */}
      <AgrochemicalFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingItem={editingItem}
        onSuccess={(msg) => {
          setToast({ type: 'success', message: msg });
          void refetch();
        }}
        addAgrochemical={addAgrochemical}
        updateAgrochemical={updateAgrochemical}
      />
    </div>
  );
};

export default AgrochemicalPage;
