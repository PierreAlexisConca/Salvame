import { useState, useEffect, useMemo, useRef, type FormEvent } from 'react';
import {
  formatIsoDateToDdMmYyyy,
  getLocalDateString,
  parseLocalDateString,
} from '../../../shared/utils/dateUtils';
import { validateApplication, parseSafeDecimal } from '../../../shared/utils/validators';
import type { AgrochemicalCatalogItem } from '../../../shared/services/catalogService';
import type { Application, ApplicationFormData, ApplicationPayload } from '../types';
import type { MutationResult } from './useApplications';

interface UseApplicationFormParams {
  editingItem: Application | null;
  agrochemicals: AgrochemicalCatalogItem[];
  createApplication: (payload: ApplicationPayload) => Promise<MutationResult<Application>>;
  updateApplication: (id: string, payload: ApplicationPayload) => Promise<MutationResult<Application>>;
  onSuccess: (message: string) => void;
  onClose: () => void;
}

const inferUnitMeasure = (agrochemical?: AgrochemicalCatalogItem): string => {
  if (!agrochemical?.category) return 'L/ha';
  return agrochemical.category.toUpperCase() === 'FERTILIZER' ? 'kg/ha' : 'L/ha';
};

const createInitialFormData = (
  editingItem: Application | null,
  agrochemicals: AgrochemicalCatalogItem[],
): ApplicationFormData => {
  const activeAgrochemicals = agrochemicals.filter((a) => a.active !== false);
  const defaultAgro = activeAgrochemicals[0] ?? agrochemicals[0];

  if (!editingItem) {
    return {
      applicationDate: getLocalDateString(),
      fieldSector: '',
      cropType: '',
      appliedAreaHectares: '',
      applicatorName: '',
      agrochemicalId: defaultAgro?.id ?? '',
      dosePerHectare: '',
      unitMeasure: inferUnitMeasure(defaultAgro),
      notes: '',
    };
  }

  const matchedAgro = agrochemicals.find((a) => a.id === editingItem.agrochemicalId);
  return {
    applicationDate: parseLocalDateString(editingItem.applicationDate),
    fieldSector: editingItem.fieldSector ?? '',
    cropType: editingItem.cropType ?? '',
    appliedAreaHectares:
      editingItem.appliedAreaHectares !== undefined ? String(editingItem.appliedAreaHectares) : '',
    applicatorName: editingItem.applicatorName ?? '',
    agrochemicalId: editingItem.agrochemicalId ?? defaultAgro?.id ?? '',
    dosePerHectare:
      editingItem.dosePerHectare !== undefined ? String(editingItem.dosePerHectare) : '',
    unitMeasure: editingItem.unitMeasure ?? inferUnitMeasure(matchedAgro),
    notes: editingItem.notes ?? '',
  };
};

/** Form state, validation and submission logic for the application modal. */
export const useApplicationForm = ({
  editingItem,
  agrochemicals,
  createApplication,
  updateApplication,
  onSuccess,
  onClose,
}: UseApplicationFormParams) => {
  const activeAgrochemicals = useMemo(
    () => agrochemicals.filter((a) => a.active !== false),
    [agrochemicals],
  );

  const [formData, setFormData] = useState<ApplicationFormData>(() =>
    createInitialFormData(editingItem, activeAgrochemicals),
  );
  const [formError, setFormError] = useState<string | null>('');
  const [submitting, setSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const activeAgrochemicalsRef = useRef(activeAgrochemicals);

  useEffect(() => {
    activeAgrochemicalsRef.current = activeAgrochemicals;
  }, [activeAgrochemicals]);

  // Reinitialize when editingItem changes, and fill default agrochemical if catalog loads async
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setFormData(createInitialFormData(editingItem, activeAgrochemicalsRef.current));
    // oxlint-disable-next-line react/set-state-in-effect
    setFormError('');
  }, [editingItem]);

  useEffect(() => {
    if (!formData.agrochemicalId && activeAgrochemicals[0]?.id) {
      const defaultAgro = activeAgrochemicals[0];
      // oxlint-disable-next-line react/set-state-in-effect
      setFormData((prev) => ({
        ...prev,
        agrochemicalId: prev.agrochemicalId || defaultAgro.id || '',
        unitMeasure: prev.unitMeasure || inferUnitMeasure(defaultAgro),
      }));
    }
  }, [activeAgrochemicals, formData.agrochemicalId]);

  const selectedAgrochemical = useMemo(
    () => activeAgrochemicals.find((a) => a.id === formData.agrochemicalId),
    [activeAgrochemicals, formData.agrochemicalId],
  );

  const handleFieldChange = <K extends keyof ApplicationFormData>(
    field: K,
    value: ApplicationFormData[K],
  ) => {
    setFormData((prev) => {
      if (field === 'agrochemicalId') {
        const nextAgro = activeAgrochemicals.find((a) => a.id === value);
        return {
          ...prev,
          agrochemicalId: String(value),
          unitMeasure: inferUnitMeasure(nextAgro),
        };
      }
      return { ...prev, [field]: value };
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmittingRef.current || submitting) return;

    setFormError('');
    const validationError = validateApplication({
      ...formData,
      maxDose: selectedAgrochemical?.maxDose,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const areaHectares = parseSafeDecimal(formData.appliedAreaHectares, 4);
    const appliedDose = parseSafeDecimal(formData.dosePerHectare, 4);
    const cropLabel = formData.cropType.trim();
    const notesText = formData.notes.trim();
    const combinedRemarks = [
      cropLabel ? `Cultivo: ${cropLabel}` : '',
      notesText,
    ]
      .filter(Boolean)
      .join(' · ');

    const payload: ApplicationPayload = {
      fieldName: formData.fieldSector.trim(),
      areaHectares,
      applicationDate: formatIsoDateToDdMmYyyy(formData.applicationDate),
      responsible: formData.applicatorName.trim(),
      remarks: combinedRemarks || undefined,
      details: [
        {
          agrochemicalId: formData.agrochemicalId.trim(),
          appliedDose,
          unitMeasure: formData.unitMeasure.trim() || inferUnitMeasure(selectedAgrochemical),
          treatedAreaHectares: areaHectares,
          remark: combinedRemarks || undefined,
        },
      ],
    };

    isSubmittingRef.current = true;
    setSubmitting(true);
    try {
      const result = editingItem?.id
        ? await updateApplication(editingItem.id, payload)
        : await createApplication(payload);

      if (!result.success) {
        setFormError(result.error ?? 'Error al guardar la aplicación');
        return;
      }

      onSuccess(
        editingItem?.id
          ? 'Aplicación fitosanitaria actualizada con éxito'
          : 'Aplicación registrada exitosamente',
      );
      onClose();
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  return {
    formData,
    formError,
    submitting,
    activeAgrochemicals,
    selectedAgrochemical,
    handleFieldChange,
    handleSubmit,
  };
};

export default useApplicationForm;
