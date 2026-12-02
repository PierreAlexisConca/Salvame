import { useState } from 'react';
import { useProducts } from './useProducts';
import { useProductForm } from './useProductForm';
import { filterProducts } from '../utils/productUtils';
import { STATUS_FILTERS, type StatusFilterType } from '../../../shared/types/domain';
import type { Product } from '../types';

export type ToastState = { type: 'success' | 'error' | 'info'; message: string } | null;

export interface ConfirmDialogState {
  isOpen: boolean;
  item: Product | null;
  action: 'delete' | 'restore';
}

export const useProductPageController = () => {
  const {
    products,
    loading,
    error,
    refetch,
    addProduct,
    updateProduct,
    removeProduct,
    restoreProduct,
  } = useProducts();

  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState<StatusFilterType>(STATUS_FILTERS.ALL);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Product | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false,
    item: null,
    action: 'delete',
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const handleFormSuccess = (message: string) => {
    setToast({ type: 'success', message });
    void refetch();
  };

  const formController = useProductForm({
    editingItem,
    addProduct,
    updateProduct,
    onSuccess: handleFormSuccess,
    onClose: () => setIsModalOpen(false),
  });

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    formController.resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: Product) => {
    setEditingItem(item);
    formController.initializeForEdit(item);
    setIsModalOpen(true);
  };

  const handleRequestDelete = (item: Product) => {
    setConfirmDialog({ isOpen: true, item, action: 'delete' });
  };

  const handleRequestRestore = (item: Product) => {
    setConfirmDialog({ isOpen: true, item, action: 'restore' });
  };

  const handleConfirmAction = async () => {
    const { item, action } = confirmDialog;
    if (!item?.id) return;

    setActionLoading(true);
    const productName = item.name ?? 'Producto';

    if (action === 'delete') {
      const result = await removeProduct(item.id);
      setToast(
        result.success
          ? { type: 'success', message: `Producto "${productName}" desactivado` }
          : { type: 'error', message: result.error ?? 'Error al desactivar producto' }
      );
    } else {
      const result = await restoreProduct(item.id);
      setToast(
        result.success
          ? { type: 'success', message: `Producto "${productName}" restaurado exitosamente` }
          : { type: 'error', message: result.error ?? 'Error al restaurar producto' }
      );
    }

    setActionLoading(false);
    setConfirmDialog({ isOpen: false, item: null, action: 'delete' });
    void refetch();
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterState(STATUS_FILTERS.ALL);
  };

  const handleCancelModal = () => {
    if (formController.submitting) return;
    setIsModalOpen(false);
    setToast({ type: 'info', message: 'Operación de producto cancelada por el usuario' });
  };

  const filteredProducts = filterProducts(products, searchTerm, filterState);
  const isFilterActive = searchTerm.trim() !== '' || filterState !== STATUS_FILTERS.ALL;

  return {
    products,
    loading,
    error,
    refetch,
    searchTerm,
    setSearchTerm,
    filterState,
    setFilterState,
    filteredProducts,
    isFilterActive,
    isModalOpen,
    setIsModalOpen,
    editingItem,
    confirmDialog,
    setConfirmDialog,
    actionLoading,
    toast,
    setToast,
    formController,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleRequestDelete,
    handleRequestRestore,
    handleConfirmAction,
    handleResetFilters,
    handleCancelModal,
  };
};

export default useProductPageController;
