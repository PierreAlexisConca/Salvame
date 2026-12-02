import { useState } from 'react';
import { useClients } from './useClients';
import { useClientForm } from './useClientForm';
import { filterClients } from '../utils/clientFilters';
import { STATUS_FILTERS, type StatusFilterType } from '../../../shared/types/domain';
import type { Client } from '../types';

export type ToastState = { type: 'success' | 'error' | 'info'; message: string } | null;

export interface ClientConfirmDialogState {
  isOpen: boolean;
  client: Client | null;
  action: 'delete' | 'restore';
}

export const useClientPageController = () => {
  const { clients, loading, error, refetch, addClient, updateClient, removeClient, restoreClient } =
    useClients();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState<StatusFilterType>(STATUS_FILTERS.ALL);
  const [toast, setToast] = useState<ToastState>(null);
  const [confirmDialog, setConfirmDialog] = useState<ClientConfirmDialogState>({
    isOpen: false,
    client: null,
    action: 'delete',
  });
  const [actionLoading, setActionLoading] = useState(false);

  const form = useClientForm({
    addClient,
    updateClient,
    onSuccess: (msg) => setToast({ type: 'success', message: msg }),
    onCancelNotification: () =>
      setToast({ type: 'info', message: 'Operación de cliente cancelada por el usuario' }),
    refetch,
  });

  const handleRequestDelete = (client: Client) => {
    setConfirmDialog({ isOpen: true, client, action: 'delete' });
  };

  const handleRequestRestore = (client: Client) => {
    setConfirmDialog({ isOpen: true, client, action: 'restore' });
  };

  const closeConfirmDialog = () => {
    setConfirmDialog({ isOpen: false, client: null, action: 'delete' });
  };

  const handleConfirmAction = async () => {
    const { client, action } = confirmDialog;
    if (!client?.id) return;

    setActionLoading(true);
    const clientName = client.businessName || client.fullName || client.firstName || 'Cliente';

    if (action === 'delete') {
      const result = await removeClient(client.id);
      setToast(
        result.success
          ? { type: 'success', message: `Cliente "${clientName}" desactivado` }
          : { type: 'error', message: result.error ?? 'Error al desactivar cliente' },
      );
    } else {
      const result = await restoreClient(client.id);
      setToast(
        result.success
          ? { type: 'success', message: `Cliente "${clientName}" restaurado exitosamente` }
          : { type: 'error', message: result.error ?? 'Error al restaurar cliente' },
      );
    }

    setActionLoading(false);
    closeConfirmDialog();
    void refetch();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterActive(STATUS_FILTERS.ALL);
  };

  const filteredClients = filterClients(clients, searchTerm, filterActive);
  const isFilterActive = searchTerm.trim() !== '' || filterActive !== STATUS_FILTERS.ALL;

  return {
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
  };
};

export default useClientPageController;
