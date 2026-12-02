import { useState, useRef, type FormEvent } from 'react';
import { validateClient } from '../../../shared/utils/validators';
import { buildClientPayload } from '../utils/clientFilters';
import type { MutationResult } from '../../../shared/types/mutation';
import type { Client, ClientFormData, ClientPayload } from '../types';

interface UseClientFormParams {
  addClient: (payload: ClientPayload) => Promise<MutationResult<Client>>;
  updateClient: (id: string, payload: ClientPayload) => Promise<MutationResult<Client>>;
  onSuccess: (message: string) => void;
  onCancelNotification?: () => void;
  refetch: () => Promise<void>;
}

const INITIAL_FORM: ClientFormData = {
  businessName: '',
  documentNumber: '',
  email: '',
  phone: '',
  address: '',
  primaryContact: '',
};

export const useClientForm = ({
  addClient,
  updateClient,
  onSuccess,
  onCancelNotification,
  refetch,
}: UseClientFormParams) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState<ClientFormData>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>('');
  const [submitting, setSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const handleOpenCreateModal = () => {
    setEditingClient(null);
    setFormData(INITIAL_FORM);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (client: Client) => {
    setEditingClient(client);
    setFormData({
      businessName: client.businessName || client.fullName || client.firstName || '',
      documentNumber: client.documentNumber || client.ruc || '',
      email: client.email || '',
      phone: client.phone || '',
      address: client.address || '',
      primaryContact: client.primaryContact || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleCancelModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    onCancelNotification?.();
  };

  const handleFieldChange = <K extends keyof ClientFormData>(field: K, value: ClientFormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmittingRef.current || submitting) return;

    setFormError('');

    const validationError = validateClient(formData);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const payload = buildClientPayload(formData);

    isSubmittingRef.current = true;
    setSubmitting(true);
    try {
      if (editingClient?.id) {
        const result = await updateClient(editingClient.id, payload);
        if (result.success) {
          onSuccess(`Cliente "${formData.businessName}" actualizado correctamente`);
          setIsModalOpen(false);
          void refetch();
        } else {
          setFormError(result.error ?? 'No se pudo actualizar el cliente');
        }
      } else {
        const result = await addClient(payload);
        if (result.success) {
          onSuccess(`Cliente "${formData.businessName}" registrado con éxito`);
          setIsModalOpen(false);
          void refetch();
        } else {
          setFormError(result.error ?? 'No se pudo crear el cliente');
        }
      }
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  return {
    isModalOpen,
    setIsModalOpen,
    editingClient,
    formData,
    setFormData,
    formError,
    submitting,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleCancelModal,
    handleFieldChange,
    handleSubmit,
  };
};

export default useClientForm;
