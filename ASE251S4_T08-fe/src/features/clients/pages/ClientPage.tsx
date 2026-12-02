import ClientCard from '../components/ClientCard';
import Modal from '../../../shared/components/Modal';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import Toast from '../../../shared/components/Toast';
import { Plus, Search, Users, RefreshCw, AlertCircle, X } from 'lucide-react';
import { STATUS_FILTERS } from '../../../shared/types/domain';
import type { Client } from '../types';
import { useClientPageController } from '../hooks/useClientPageController';

export const ClientPage = () => {
  const {
    clients,
    loading,
    error,
    refetch,
    searchTerm,
    setSearchTerm,
    filterActive,
    setFilterActive,
    toast,
    setToast,
    confirmDialog,
    actionLoading,
    form,
    filteredClients,
    isFilterActive,
    handleRequestDelete,
    handleRequestRestore,
    handleConfirmAction,
    closeConfirmDialog,
    handleResetFilters,
  } = useClientPageController();

  const {
    isModalOpen,
    editingClient,
    formData,
    setFormData,
    formError,
    submitting,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleCancelModal,
    handleSubmit,
  } = form;

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast notification={toast} onClose={() => setToast(null)} />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.action === 'delete' ? '¿Desactivar cliente?' : '¿Restaurar cliente?'}
        message={
          confirmDialog.action === 'delete'
            ? `¿Está seguro de desactivar al cliente "${confirmDialog.client?.businessName || confirmDialog.client?.fullName}"? El cliente no podrá registrar nuevos pedidos mientras esté inactivo.`
            : `¿Desea reactivar al cliente "${confirmDialog.client?.businessName || confirmDialog.client?.fullName}"?`
        }
        confirmLabel={confirmDialog.action === 'delete' ? 'Desactivar' : 'Restaurar'}
        isDestructive={confirmDialog.action === 'delete'}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={closeConfirmDialog}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Users className="w-8 h-8 text-emerald-400" />
            Directorio de Clientes
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Gestión de fundos, productores y empresas agrícolas registradas en AVSA.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="btn-secondary"
            title="Recargar clientes"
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
            Nuevo Cliente
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nombre o DNI/RUC..."
            aria-label="Buscar clientes por nombre o DNI/RUC"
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
              aria-label="Limpiar búsqueda de clientes"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setFilterActive(STATUS_FILTERS.ALL)}
              className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors min-h-10 sm:min-h-0 ${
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
              className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors min-h-10 sm:min-h-0 ${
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
              className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors min-h-10 sm:min-h-0 ${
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
              className="text-xs text-slate-400 hover:text-emerald-400 underline whitespace-nowrap px-2 py-2 min-h-10 sm:min-h-0"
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
      ) : error ? null : clients.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Users className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No hay clientes registrados</p>
          <p className="text-xs text-slate-500">Crea un nuevo cliente para comenzar a registrar pedidos.</p>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Search className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No se encontraron clientes con los filtros aplicados</p>
          <p className="text-xs text-slate-500">Prueba con otro término de búsqueda o restablece los filtros.</p>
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
          {filteredClients
            .filter((client): client is Client & { id: string } => client.id !== undefined)
            .map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                onEdit={handleOpenEditModal}
                onRequestDelete={handleRequestDelete}
                onRequestRestore={handleRequestRestore}
              />
            ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        submitting={submitting}
        onClose={handleCancelModal}
        title={editingClient ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
          {formError && (
            <div
              id="client-form-error"
              role="alert"
              aria-live="assertive"
              className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/50 text-rose-300"
            >
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="client-business-name" className="block text-slate-400 mb-1">
              Razón Social / Nombre Completo *
            </label>
            <input
              id="client-business-name"
              type="text"
              required
              placeholder="Ej. Agrícola Santa Rosa S.A.C."
              aria-invalid={!!formError && (formError.includes('razón social') || formError.includes('nombre'))}
              aria-describedby={
                formError && (formError.includes('razón social') || formError.includes('nombre'))
                  ? 'client-form-error'
                  : undefined
              }
              value={formData.businessName}
              onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="client-doc-number" className="block text-slate-400 mb-1">
                DNI o RUC
              </label>
              <input
                id="client-doc-number"
                type="text"
                maxLength={11}
                placeholder="8 u 11 dígitos"
                aria-invalid={
                  !!formError &&
                  (formError.includes('documento') || formError.includes('RUC') || formError.includes('DNI'))
                }
                aria-describedby={
                  formError &&
                  (formError.includes('documento') || formError.includes('RUC') || formError.includes('DNI'))
                    ? 'client-form-error'
                    : undefined
                }
                value={formData.documentNumber}
                onChange={(e) => setFormData({ ...formData, documentNumber: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label htmlFor="client-phone" className="block text-slate-400 mb-1">
                Teléfono / Celular
              </label>
              <input
                id="client-phone"
                type="text"
                placeholder="Ej. 987654321"
                aria-invalid={!!formError && formError.includes('teléfono')}
                aria-describedby={formError && formError.includes('teléfono') ? 'client-form-error' : undefined}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="client-email" className="block text-slate-400 mb-1">
                Correo Electrónico
              </label>
              <input
                id="client-email"
                type="email"
                placeholder="contacto@empresa.pe"
                aria-invalid={!!formError && formError.includes('correo')}
                aria-describedby={formError && formError.includes('correo') ? 'client-form-error' : undefined}
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="client-contact" className="block text-slate-400 mb-1">
                Contacto Principal
              </label>
              <input
                id="client-contact"
                type="text"
                placeholder="Ej. Ing. Carlos Huamán"
                value={formData.primaryContact}
                onChange={(e) => setFormData({ ...formData, primaryContact: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="client-address" className="block text-slate-400 mb-1">
              Dirección del Fundo / Oficina
            </label>
            <input
              id="client-address"
              type="text"
              placeholder="Ej. Carretera Panamericana Sur Km 140, Cañete"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              disabled={submitting}
              onClick={handleCancelModal}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? 'Guardando...' : editingClient ? 'Guardar Cambios' : 'Crear Cliente'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ClientPage;
