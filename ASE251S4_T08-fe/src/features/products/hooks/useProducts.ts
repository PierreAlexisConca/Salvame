import { useState, useEffect, useCallback, useRef } from 'react';
import productApi from '../api/productApi';
import { getApiErrorMessage } from '../../../shared/api/getApiErrorMessage';
import type { MutationResult } from '../../../shared/types/mutation';
import type { Product, ProductPayload } from '../types';

export type { MutationResult };

export const useProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeRequestId = useRef(0);

  const fetchProducts = useCallback(async () => {
    const requestId = ++activeRequestId.current;
    try {
      const data = await productApi.getAll();
      if (requestId === activeRequestId.current) {
        setProducts(data);
      }
    } catch (err) {
      if (requestId === activeRequestId.current) {
        setError(getApiErrorMessage(err, 'Error al obtener productos'));
      }
    } finally {
      if (requestId === activeRequestId.current) {
        setLoading(false);
      }
    }
  }, []);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    await fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    // Initial load is an intentional side effect; state updates happen after the HTTP response.
    // oxlint-disable-next-line react/set-state-in-effect
    void fetchProducts();
  }, [fetchProducts]);

  // Clear in-memory state on logout so stale data is not visible to the next session.
  useEffect(() => {
    const handleLogout = () => {
      setProducts([]);
      setError(null);
      setLoading(false);
    };
    window.addEventListener('avsa-logout', handleLogout);
    return () => window.removeEventListener('avsa-logout', handleLogout);
  }, []);

  const addProduct = async (payload: ProductPayload): Promise<MutationResult<Product>> => {
    try {
      const created = await productApi.create(payload);
      setProducts((prev) => [created, ...prev]);
      return { success: true, data: created };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al crear producto') };
    }
  };

  const updateProduct = async (id: string, payload: ProductPayload): Promise<MutationResult<Product>> => {
    try {
      const updated = await productApi.update(id, payload);
      setProducts((prev) => prev.map((p) => (p.id === id ? updated : p)));
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al actualizar producto') };
    }
  };

  const removeProduct = async (id: string): Promise<MutationResult<void>> => {
    try {
      await productApi.remove(id);
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, active: false } : p)));
      return { success: true };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al desactivar producto') };
    }
  };

  const restoreProduct = async (id: string): Promise<MutationResult<void>> => {
    try {
      await productApi.restore(id);
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, active: true } : p)));
      return { success: true };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al restaurar producto') };
    }
  };

  return {
    products,
    loading,
    error,
    refetch,
    addProduct,
    updateProduct,
    removeProduct,
    restoreProduct,
  };
};

export default useProducts;
