import { useState } from 'react';
import { useApplications } from '../hooks/useApplications';
import ApplicationFormModal from '../components/ApplicationFormModal';
import Modal from '../../../shared/components/Modal';
import Toast from '../../../shared/components/Toast';
import { ClipboardList, Plus, RefreshCw, Calendar, AlertCircle, Search, X } from 'lucide-react';
import { formatDate } from '../../../shared/utils/formatDate';
import type { Application } from '../types';

type ToastState = { type: 'success' | 'error' | 'info'; message: string } | null;

export const ApplicationPage = () => {
  const {
    applications,
    agrochemicals,
    loading,
    error,
    refetch,
    createApplication,
    updateApplication,
  } = useApplications();
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Application | null>(null);

  const [toast, setToast] = useState<ToastState>(null);

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleSuccess = (msg: string) => {
    setToast({ type: 'success', message: msg });
    void refetch();
  };

  const filteredApplications = applications.filter((app) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const fieldSection = (app.fieldSector || '').toLowerCase();
    const crop = (app.cropType || '').toLowerCase();
    const applicator = (app.applicatorName || '').toLowerCase();
    return fieldSection.includes(term) || crop.includes(term) || applicator.includes(term);
  });

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setToast({ type: 'info', message: 'Operación de aplicación cancelada por el usuario' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <Toast notification={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <ClipboardList className="w-8 h-8 text-emerald-400" />
            Aplicaciones de Campo
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Registro y control fitosanitario de aplicaciones en parcelas y fundos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={loading}
            className="btn-secondary"
            title="Recargar datos"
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
            Nueva Aplicación
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Buscar por parcela/sector, cultivo o aplicador..."
          aria-label="Buscar aplicaciones por parcela, cultivo o aplicador"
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
            aria-label="Limpiar búsqueda de aplicaciones"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-900/50 text-rose-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid of Applications */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-900/60 animate-pulse border border-slate-800" />
          ))}
        </div>
      ) : error ? null : applications.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <ClipboardList className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No hay aplicaciones registradas</p>
          <p className="text-xs text-slate-500">Registra la primera aplicación fitosanitaria para comenzar el historial.</p>
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Search className="w-12 h-12 mx-auto text-slate-600" />
          <p className="text-base font-medium">No se encontraron resultados para "{searchTerm}"</p>
          <p className="text-xs text-slate-500">No hay aplicaciones que coincidan con el término de búsqueda.</p>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-400 transition-colors"
          >
            Restablecer búsqueda
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredApplications.map((app) => (
            <div
              key={app.id}
              className="glass-card rounded-2xl p-5 border border-slate-800 hover:border-emerald-500/40 transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-emerald-400 border border-slate-700/50">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-white text-base leading-snug">
                      {app.fieldSector || 'Sector no especificado'}
                      {app.cropType ? ` · ${app.cropType}` : app.agrochemicalName ? ` · ${app.agrochemicalName}` : ''}
                    </h4>
                    <span className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      {app.applicationDate ? formatDate(app.applicationDate) : 'Fecha no registrada'}
                      {app.applicationNumber ? ` · ${app.applicationNumber}` : ''}
                    </span>
                  </div>
                </div>

                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {app.appliedAreaHectares != null ? `${app.appliedAreaHectares} ha` : '—'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 my-4 text-xs text-slate-300 bg-slate-950/40 p-3 rounded-xl border border-slate-800/60">
                <div>
                  <span className="block text-[10px] text-slate-500 uppercase">Dosis Aplicada</span>
                  <span className="text-slate-200">
                    {app.dosePerHectare != null ? `${app.dosePerHectare} ${app.unitMeasure || 'L/ha'}` : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-500 uppercase">Aplicador</span>
                  <span className="text-slate-200">{app.applicatorName || 'No asignado'}</span>
                </div>
              </div>

              {app.notes && (
                <p className="text-xs text-slate-400 mt-2 bg-slate-950/20 p-2 rounded-lg border border-slate-800/40">
                  <span className="text-slate-500 font-medium">Observaciones:</span> {app.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingItem ? 'Editar Aplicación' : 'Registrar Aplicación'}
      >
        <ApplicationFormModal
          key={editingItem?.id ?? 'new'}
          onClose={handleCloseModal}
          editingItem={editingItem}
          agrochemicals={agrochemicals}
          createApplication={createApplication}
          updateApplication={updateApplication}
          onSuccess={handleSuccess}
        />
      </Modal>
    </div>
  );
};

export default ApplicationPage;
