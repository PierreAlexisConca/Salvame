import { useState, useMemo } from 'react';
import { useAgrochemicals } from './useAgrochemicals';
import { filterAgrochemicals } from '../utils/filterAgrochemicals';
import { STATUS_FILTERS, type StatusFilterType } from '../../../shared/types/domain';
import type { Agrochemical } from '../types';

export type ToastState = { type: 'success' | 'error' | 'info'; message: string } | null;

export interface ConfirmDialogState {
  isOpen: boolean;
  item: Agrochemical | null;
  action: 'delete' | 'restore';
}

export const useAgrochemicalPageController = () => {
  const {
    agrochemicals,
    loading,
    error,
    refetch,
    addAgrochemical,
    updateAgrochemical,
    removeAgrochemical,
    restoreAgrochemical,
  } = useAgrochemicals();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterActive, setFilterActive] = useState<StatusFilterType>(STATUS_FILTERS.ALL);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Agrochemical | null>(null);

  // Confirm Dialog State
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    item: null,
    action: 'delete',
  });
  const [actionLoading, setActionLoading] = useState(false);

  // Toast
  const [toast, setToast] = useState<ToastState>(null);

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: Agrochemical) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleRequestDelete = (item: Agrochemical) => {
    setConfirmDialog({
      isOpen: true,
      item,
      action: 'delete',
    });
  };

  const handleRequestRestore = (item: Agrochemical) => {
    setConfirmDialog({
      isOpen: true,
      item,
      action: 'restore',
    });
  };

  const handleConfirmAction = async () => {
    const { item, action } = confirmDialog;
    if (!item?.id) return;

    setActionLoading(true);

    if (action === 'delete') {
      const result = await removeAgrochemical(item.id);
      if (result.success) {
        setToast({
          type: 'success',
          message: `Agroquímico "${item.commercialName}" desactivado`,
        });
      } else {
        setToast({
          type: 'error',
          message: result.error || 'No se pudo desactivar el agroquímico',
        });
      }
    } else {
      const result = await restoreAgrochemical(item.id);
      if (result.success) {
        setToast({
          type: 'success',
          message: `Agroquímico "${item.commercialName}" restaurado exitosamente`,
        });
      } else {
        setToast({
          type: 'error',
          message: result.error || 'No se pudo restaurar el agroquímico',
        });
      }
    }

    setActionLoading(false);
    setConfirmDialog({ isOpen: false, item: null, action: 'delete' });
    void refetch();
  };

  const handleCancelConfirm = () => {
    const actionText = confirmDialog.action === 'delete' ? 'desactivación' : 'restauración';
    setConfirmDialog({ isOpen: false, item: null, action: 'delete' });
    setToast({
      type: 'error',
      message: `Operación de ${actionText} cancelada.`,
    });
  };

  // Filtrado delegado a la utilidad pura
  const filteredAgrochemicals = useMemo(
    () => filterAgrochemicals(agrochemicals, searchTerm, filterCategory, filterActive),
    [agrochemicals, searchTerm, filterCategory, filterActive],
  );

  const isFilterActive =
    searchTerm.trim() !== '' ||
    filterCategory !== 'ALL' ||
    filterActive !== STATUS_FILTERS.ALL;

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterCategory('ALL');
    setFilterActive(STATUS_FILTERS.ALL);
  };

  return {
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
    setConfirmDialog,
    actionLoading,
    toast,
    setToast,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleRequestDelete,
    handleRequestRestore,
    handleConfirmAction,
    handleCancelConfirm,
  };
};

export default useAgrochemicalPageController;
