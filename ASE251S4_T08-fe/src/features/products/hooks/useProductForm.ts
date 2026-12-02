import { useState, useRef, type FormEvent } from 'react';
import { validateProduct, parseSafeDecimal } from '../../../shared/utils/validators';
import type { MutationResult } from '../../../shared/types/mutation';
import type { Product, ProductFormData, ProductPayload } from '../types';

const INITIAL_FORM: ProductFormData = {
  code: '',
  name: '',
  description: '',
  category: '',
  unitPrice: '',
  currentStock: '',
  minimumStock: '0',
  unitMeasure: 'KG',
  origin: 'Nacional',
};

interface UseProductFormParams {
  editingItem: Product | null;
  addProduct: (payload: ProductPayload) => Promise<MutationResult<Product>>;
  updateProduct: (id: string, payload: ProductPayload) => Promise<MutationResult<Product>>;
  onSuccess: (message: string) => void;
  onClose: () => void;
}

/**
 * Form state, validation and submission logic for the product modal.
 * Separates form concerns from the page-level presentation.
 */
export const useProductForm = ({
  editingItem,
  addProduct,
  updateProduct,
  onSuccess,
  onClose,
}: UseProductFormParams) => {
  const [formData, setFormData] = useState<ProductFormData>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>('');
  const [submitting, setSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const resetForm = () => {
    setFormData(INITIAL_FORM);
    setFormError('');
  };

  const initializeForEdit = (item: Product) => {
    setFormData({
      code: item.code ?? '',
      name: item.name ?? '',
      description: item.description ?? '',
      category: item.category ?? '',
      unitPrice: item.unitPrice !== undefined ? String(item.unitPrice) : '',
      currentStock: item.currentStock !== undefined ? String(item.currentStock) : '0',
      minimumStock: String(item.minimumStock ?? 0),
      unitMeasure: item.unitMeasure ?? 'KG',
      origin: item.origin ?? 'Nacional',
    });
    setFormError('');
  };

  const handleFieldChange = <K extends keyof ProductFormData>(
    field: K,
    value: ProductFormData[K],
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmittingRef.current || submitting) return;
    setFormError('');

    const validationError = validateProduct(formData);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const finalCode = formData.code.trim() || `PROD-${Math.floor(100 + Math.random() * 900)}`;

    const payload: ProductPayload = {
      ...formData,
      code: finalCode,
      origin: formData.origin.trim() || 'Nacional',
      unitPrice: parseSafeDecimal(formData.unitPrice || '0', 2),
      currentStock: Number.parseInt(formData.currentStock || '0', 10),
      minimumStock: Number.parseInt(formData.minimumStock || '0', 10),
      active: true,
    };

    isSubmittingRef.current = true;
    setSubmitting(true);
    try {
      if (editingItem?.id) {
        const result = await updateProduct(editingItem.id, payload);
        if (result.success) {
          onSuccess(`Producto "${formData.name}" actualizado con éxito`);
          onClose();
        } else {
          setFormError(result.error ?? 'Error al actualizar producto');
        }
      } else {
        const result = await addProduct(payload);
        if (result.success) {
          onSuccess(`Producto "${formData.name}" registrado con éxito`);
          onClose();
        } else {
          setFormError(result.error ?? 'Error al registrar producto');
        }
      }
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  return {
    formData,
    formError,
    submitting,
    resetForm,
    initializeForEdit,
    handleFieldChange,
    handleSubmit,
    setFormData,
  };
};

export default useProductForm;
