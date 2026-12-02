import type { Application, ApplicationPayload } from '../types';
import type { AgrochemicalCatalogItem } from '../../../shared/services/catalogService';
import type { MutationResult } from '../hooks/useApplications';
import { useApplicationForm } from '../hooks/useApplicationForm';

interface ApplicationFormModalProps {
  onClose: () => void;
  editingItem: Application | null;
  agrochemicals: AgrochemicalCatalogItem[];
  createApplication: (payload: ApplicationPayload) => Promise<MutationResult<Application>>;
  updateApplication: (id: string, payload: ApplicationPayload) => Promise<MutationResult<Application>>;
  onSuccess: (message: string) => void;
}

export const ApplicationFormModal = ({
  onClose,
  editingItem,
  agrochemicals,
  createApplication,
  updateApplication,
  onSuccess,
}: ApplicationFormModalProps) => {
  const {
    formData,
    formError,
    submitting,
    activeAgrochemicals,
    selectedAgrochemical,
    handleFieldChange,
    handleSubmit,
  } = useApplicationForm({
    editingItem,
    agrochemicals,
    createApplication,
    updateApplication,
    onSuccess,
    onClose,
  });

  const isDateError = !!formError && formError.includes('fecha');
  const isAgroError = !!formError && formError.includes('agroquímico');
  const isFieldSectionError = !!formError && (formError.includes('sector') || formError.includes('parcela'));
  const isCropError = !!formError && formError.includes('cultivo');
  const isResponsibleError = !!formError && (formError.includes('aplicador') || formError.includes('responsable'));
  const isAreaError = !!formError && formError.includes('área');
  const isDoseError = !!formError && formError.includes('dosis');

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
      {formError && (
        <div
          id="application-form-error"
          role="alert"
          aria-live="assertive"
          className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/50 text-rose-300"
        >
          {formError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="app-date" className="block text-slate-400 mb-1">
            Fecha de Aplicación *
          </label>
          <input
            id="app-date"
            type="date"
            required
            aria-invalid={isDateError}
            aria-describedby={isDateError ? 'application-form-error' : undefined}
            value={formData.applicationDate}
            onChange={(e) => handleFieldChange('applicationDate', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="app-agrochemical" className="block text-slate-400 mb-1">
            Agroquímico *
          </label>
          <select
            id="app-agrochemical"
            required
            aria-invalid={isAgroError}
            aria-describedby={isAgroError ? 'application-form-error' : undefined}
            value={formData.agrochemicalId}
            onChange={(e) => handleFieldChange('agrochemicalId', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          >
            {activeAgrochemicals.length === 0 ? (
              <option value="">No hay agroquímicos activos disponibles</option>
            ) : (
              activeAgrochemicals.map((agro) => (
                <option key={agro.id} value={agro.id}>
                  {agro.commercialName} ({agro.activeIngredient})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="app-sector" className="block text-slate-400 mb-1">
            Sector o Parcela *
          </label>
          <input
            id="app-sector"
            type="text"
            required
            placeholder="Ej. Parcela A-12"
            aria-invalid={isFieldSectionError}
            aria-describedby={isFieldSectionError ? 'application-form-error' : undefined}
            value={formData.fieldSector}
            onChange={(e) => handleFieldChange('fieldSector', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="app-crop" className="block text-slate-400 mb-1">
            Cultivo Tratado *
          </label>
          <input
            id="app-crop"
            type="text"
            required
            placeholder="Ej. Espárrago, Palto, Uva"
            aria-invalid={isCropError}
            aria-describedby={isCropError ? 'application-form-error' : undefined}
            value={formData.cropType}
            onChange={(e) => handleFieldChange('cropType', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="app-area" className="block text-slate-400 mb-1">
            Área Tratada (Hectáreas) *
          </label>
          <input
            id="app-area"
            type="number"
            min="0.0001"
            step="0.0001"
            required
            placeholder="Ej. 5.5"
            aria-invalid={isAreaError}
            aria-describedby={isAreaError ? 'application-form-error' : undefined}
            value={formData.appliedAreaHectares}
            onChange={(e) => handleFieldChange('appliedAreaHectares', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label htmlFor="app-dose" className="block text-slate-400 mb-1">
            Dosis por Hectárea *
          </label>
          <input
            id="app-dose"
            type="number"
            min="0.0001"
            step="0.0001"
            required
            placeholder="Ej. 2.0"
            aria-invalid={isDoseError}
            aria-describedby={isDoseError ? 'application-form-error' : undefined}
            value={formData.dosePerHectare}
            onChange={(e) => handleFieldChange('dosePerHectare', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          />
          {selectedAgrochemical?.maxDose != null && selectedAgrochemical.maxDose > 0 && (
            <p className="mt-1 text-[11px] text-slate-500">
              Máx. recomendado: {selectedAgrochemical.maxDose} {formData.unitMeasure}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="app-unit" className="block text-slate-400 mb-1">
            Unidad de Medida *
          </label>
          <select
            id="app-unit"
            value={formData.unitMeasure}
            onChange={(e) => handleFieldChange('unitMeasure', e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="L/ha">L/ha</option>
            <option value="kg/ha">kg/ha</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="app-applicator" className="block text-slate-400 mb-1">
          Nombre del Aplicador / Responsable *
        </label>
        <input
          id="app-applicator"
          type="text"
          required
          placeholder="Ej. Juan Pérez"
          aria-invalid={isResponsibleError}
          aria-describedby={isResponsibleError ? 'application-form-error' : undefined}
          value={formData.applicatorName}
          onChange={(e) => handleFieldChange('applicatorName', e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div>
        <label htmlFor="app-notes" className="block text-slate-400 mb-1">
          Notas u Observaciones
        </label>
        <textarea
          id="app-notes"
          rows={3}
          placeholder="Condiciones climáticas, hora de aplicación..."
          value={formData.notes}
          onChange={(e) => handleFieldChange('notes', e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
        <button
          type="button"
          disabled={submitting}
          onClick={onClose}
          className="btn-secondary"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary"
        >
          {submitting ? 'Guardando...' : editingItem ? 'Actualizar Aplicación' : 'Registrar'}
        </button>
      </div>
    </form>
  );
};

export default ApplicationFormModal;
