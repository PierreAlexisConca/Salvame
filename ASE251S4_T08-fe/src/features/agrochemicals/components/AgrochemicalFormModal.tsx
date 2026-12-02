import { useState, useEffect, type FormEvent } from 'react';
import Modal from '../../../shared/components/Modal';
import { validateAgrochemical, parseSafeDecimal } from '../../../shared/utils/validators';
import { getLocalDateString } from '../../../shared/utils/dateUtils';
import { AGROCHEMICAL_CATEGORIES } from '../../../shared/types/domain';
import type { Agrochemical, AgrochemicalFormData, AgrochemicalPayload } from '../types';

interface AgrochemicalFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem: Agrochemical | null;
  onSuccess: (message: string) => void;
  addAgrochemical: (payload: AgrochemicalPayload) => Promise<{ success: boolean; data?: Agrochemical; error?: string }>;
  updateAgrochemical: (id: string, payload: AgrochemicalPayload) => Promise<{ success: boolean; data?: Agrochemical; error?: string }>;
}

const INITIAL_FORM: AgrochemicalFormData = {
  commercialName: '',
  activeIngredient: '',
  category: 'INSECTICIDE',
  senasaRegistrationNumber: '',
  registrationExpiry: '',
  maxDose: '',
  waitingPeriodDays: '7',
  manufacturer: '',
};

export const AgrochemicalFormModal = ({
  isOpen,
  onClose,
  editingItem,
  onSuccess,
  addAgrochemical,
  updateAgrochemical,
}: AgrochemicalFormModalProps) => {
  const [formData, setFormData] = useState<AgrochemicalFormData>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingItem) {
        // oxlint-disable-next-line react/set-state-in-effect
        setFormData({
          commercialName: editingItem.commercialName || '',
          activeIngredient: editingItem.activeIngredient || '',
          category: editingItem.category || 'INSECTICIDE',
          senasaRegistrationNumber: editingItem.senasaRegistrationNumber || '',
          registrationExpiry: editingItem.registrationExpiry
            ? editingItem.registrationExpiry.split('T')[0]
            : '',
          maxDose: editingItem.maxDose !== undefined ? String(editingItem.maxDose) : '',
          waitingPeriodDays:
            editingItem.waitingPeriodDays !== undefined
              ? String(editingItem.waitingPeriodDays)
              : '',
          manufacturer: editingItem.manufacturer || '',
        });
      } else {
        // oxlint-disable-next-line react/set-state-in-effect
        setFormData({
          ...INITIAL_FORM,
          registrationExpiry: getLocalDateString(),
        });
      }
      // oxlint-disable-next-line react/set-state-in-effect
      setFormError('');
    }
  }, [isOpen, editingItem]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setFormError('');

    const validationError = validateAgrochemical(formData);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const payload: AgrochemicalPayload = {
      ...formData,
      maxDose: formData.maxDose ? parseSafeDecimal(formData.maxDose, 2) : 0,
      waitingPeriodDays: formData.waitingPeriodDays
        ? Number.parseInt(formData.waitingPeriodDays, 10)
        : 0,
    };

    setSubmitting(true);
    try {
      if (editingItem?.id) {
        const result = await updateAgrochemical(editingItem.id, payload);
        if (result.success) {
          onSuccess(`Agroquímico "${formData.commercialName}" actualizado exitosamente`);
          onClose();
        } else {
          setFormError(result.error ?? 'No se pudo actualizar el agroquímico');
        }
      } else {
        const result = await addAgrochemical(payload);
        if (result.success) {
          onSuccess(`Agroquímico "${formData.commercialName}" registrado exitosamente`);
          onClose();
        } else {
          setFormError(result.error ?? 'No se pudo registrar el agroquímico');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isNameError = !!formError && (formError.includes('nombre') || formError.includes('comercial'));
  const isIngredientError = !!formError && (formError.includes('ingrediente') || formError.includes('activo'));
  const isCategoryError = !!formError && formError.includes('categoría');
  const isDoseError = !!formError && (formError.includes('dosis') || formError.includes('decimal'));
  const isWaitingError = !!formError && (formError.includes('carencia') || formError.includes('entero'));

  return (
    <Modal
      isOpen={isOpen}
      submitting={submitting}
      onClose={() => !submitting && onClose()}
      title={editingItem ? 'Editar Agroquímico' : 'Registrar Nuevo Agroquímico'}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
        {formError && (
          <div
            id="agro-form-error"
            role="alert"
            aria-live="assertive"
            className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/50 text-rose-300"
          >
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="agro-commercial-name" className="block text-slate-400 mb-1">
              Nombre Comercial *
            </label>
            <input
              id="agro-commercial-name"
              type="text"
              required
              placeholder="Ej. Cupro-Z"
              aria-invalid={isNameError}
              aria-describedby={isNameError ? 'agro-form-error' : undefined}
              value={formData.commercialName}
              onChange={(e) => setFormData({ ...formData, commercialName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="agro-active-ingredient" className="block text-slate-400 mb-1">
              Ingrediente Activo *
            </label>
            <input
              id="agro-active-ingredient"
              type="text"
              required
              placeholder="Ej. Oxicloruro de Cobre"
              aria-invalid={isIngredientError}
              aria-describedby={isIngredientError ? 'agro-form-error' : undefined}
              value={formData.activeIngredient}
              onChange={(e) => setFormData({ ...formData, activeIngredient: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="agro-category" className="block text-slate-400 mb-1">
              Categoría *
            </label>
            <select
              id="agro-category"
              required
              aria-invalid={isCategoryError}
              aria-describedby={isCategoryError ? 'agro-form-error' : undefined}
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              {AGROCHEMICAL_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="agro-senasa" className="block text-slate-400 mb-1">
              Registro SENASA
            </label>
            <input
              id="agro-senasa"
              type="text"
              placeholder="Ej. P-1234-SENASA"
              value={formData.senasaRegistrationNumber}
              onChange={(e) =>
                setFormData({ ...formData, senasaRegistrationNumber: e.target.value })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="agro-expiry" className="block text-slate-400 mb-1">
              Vencimiento Registro
            </label>
            <input
              id="agro-expiry"
              type="date"
              value={formData.registrationExpiry}
              onChange={(e) =>
                setFormData({ ...formData, registrationExpiry: e.target.value })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="agro-max-dose" className="block text-slate-400 mb-1">
              Dosis Máx. (L/ha o Kg/ha)
            </label>
            <input
              id="agro-max-dose"
              type="number"
              min="0"
              step="0.01"
              placeholder="Ej. 2.5"
              aria-invalid={isDoseError}
              aria-describedby={isDoseError ? 'agro-form-error' : undefined}
              value={formData.maxDose}
              onChange={(e) => setFormData({ ...formData, maxDose: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label htmlFor="agro-waiting-days" className="block text-slate-400 mb-1">
              Días Carencia (LMR)
            </label>
            <input
              id="agro-waiting-days"
              type="number"
              min="0"
              step="1"
              placeholder="Ej. 14"
              aria-invalid={isWaitingError}
              aria-describedby={isWaitingError ? 'agro-form-error' : undefined}
              value={formData.waitingPeriodDays}
              onChange={(e) =>
                setFormData({ ...formData, waitingPeriodDays: e.target.value })
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="agro-manufacturer" className="block text-slate-400 mb-1">
            Fabricante o Titular
          </label>
          <input
            id="agro-manufacturer"
            type="text"
            placeholder="Ej. Bayer CropScience, Syngenta"
            value={formData.manufacturer}
            onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-950 transition-all duration-200 disabled:opacity-50"
          >
            {submitting
              ? 'Guardando...'
              : editingItem
              ? 'Guardar Cambios'
              : 'Registrar Agroquímico'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AgrochemicalFormModal;
