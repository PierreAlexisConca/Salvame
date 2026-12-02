import { useState, useEffect, useCallback, useRef } from 'react';
import agrochemicalApi from '../api/agrochemicalApi';
import { getApiErrorMessage } from '../../../shared/api/getApiErrorMessage';
import type { MutationResult } from '../../../shared/types/mutation';
import type { Agrochemical, AgrochemicalPayload } from '../types';

export type { MutationResult };

export const useAgrochemicals = () => {
  const [agrochemicals, setAgrochemicals] = useState<Agrochemical[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeRequestId = useRef(0);

  const fetchAgrochemicals = useCallback(async () => {
    const requestId = ++activeRequestId.current;
    try {
      const data = await agrochemicalApi.getAll();
      if (requestId === activeRequestId.current) {
        setAgrochemicals(data || []);
      }
    } catch (err) {
      if (requestId === activeRequestId.current) {
        setError(getApiErrorMessage(err, 'Error al cargar agroquímicos'));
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
    await fetchAgrochemicals();
  }, [fetchAgrochemicals]);

  useEffect(() => {
    // Initial load is an intentional side effect; state updates happen after the HTTP response.
    // oxlint-disable-next-line react/set-state-in-effect
    void fetchAgrochemicals();
  }, [fetchAgrochemicals]);

  // Clear in-memory state on logout so stale data is not visible to the next session.
  useEffect(() => {
    const handleLogout = () => {
      setAgrochemicals([]);
      setError(null);
      setLoading(false);
    };
    window.addEventListener('avsa-logout', handleLogout);
    return () => window.removeEventListener('avsa-logout', handleLogout);
  }, []);

  const addAgrochemical = async (payload: AgrochemicalPayload): Promise<MutationResult<Agrochemical>> => {
    try {
      const created = await agrochemicalApi.create(payload);
      setAgrochemicals((prev) => [created, ...prev]);
      return { success: true, data: created };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al registrar agroquímico') };
    }
  };

  const updateAgrochemical = async (id: string, payload: AgrochemicalPayload): Promise<MutationResult<Agrochemical>> => {
    try {
      const updated = await agrochemicalApi.update(id, payload);
      setAgrochemicals((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al actualizar agroquímico') };
    }
  };

  const removeAgrochemical = async (id: string): Promise<MutationResult<void>> => {
    try {
      await agrochemicalApi.remove(id);
      setAgrochemicals((prev) => prev.map((item) => (item.id === id ? { ...item, active: false } : item)));
      return { success: true };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al desactivar agroquímico') };
    }
  };

  const restoreAgrochemical = async (id: string): Promise<MutationResult<void>> => {
    try {
      await agrochemicalApi.restore(id);
      setAgrochemicals((prev) => prev.map((item) => (item.id === id ? { ...item, active: true } : item)));
      return { success: true };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al restaurar agroquímico') };
    }
  };

  return {
    agrochemicals,
    loading,
    error,
    refetch,
    addAgrochemical,
    updateAgrochemical,
    removeAgrochemical,
    restoreAgrochemical,
  };
};

export default useAgrochemicals;
