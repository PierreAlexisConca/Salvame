import { useState, useEffect, useCallback, useRef } from 'react';
import clientApi from '../api/clientApi';
import { getApiErrorMessage } from '../../../shared/api/getApiErrorMessage';
import type { MutationResult } from '../../../shared/types/mutation';
import type { Client, ClientPayload } from '../types';

export type { MutationResult };

export const useClients = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeRequestId = useRef(0);

  const fetchClients = useCallback(async () => {
    const requestId = ++activeRequestId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await clientApi.getAll();
      if (requestId === activeRequestId.current) {
        setClients(data || []);
        setError(null);
      }
    } catch (err) {
      if (requestId === activeRequestId.current) {
        setClients([]);
        setError(getApiErrorMessage(err, 'Error al cargar clientes'));
      }
    } finally {
      if (requestId === activeRequestId.current) {
        setLoading(false);
      }
    }
  }, []);

  const refetch = useCallback(async () => {
    await fetchClients();
  }, [fetchClients]);

  useEffect(() => {
    // Initial load is an intentional side effect; state updates happen after the HTTP response.
    // oxlint-disable-next-line react/set-state-in-effect
    void fetchClients();
  }, [fetchClients]);

  // Clear in-memory state on logout so stale data is not visible to the next session.
  useEffect(() => {
    const handleLogout = () => {
      setClients([]);
      setError(null);
      setLoading(false);
    };
    window.addEventListener('avsa-logout', handleLogout);
    return () => window.removeEventListener('avsa-logout', handleLogout);
  }, []);

  const addClient = async (payload: ClientPayload): Promise<MutationResult<Client>> => {
    try {
      const newClient = await clientApi.create(payload);
      setClients((prev) => [newClient, ...prev]);
      setError(null);
      return { success: true, data: newClient };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al crear cliente') };
    }
  };

  const updateClient = async (id: string, payload: ClientPayload): Promise<MutationResult<Client>> => {
    try {
      const updated = await clientApi.update(id, payload);
      setClients((prev) => prev.map((c) => (c.id === id ? updated : c)));
      setError(null);
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al actualizar cliente') };
    }
  };

  const removeClient = async (id: string): Promise<MutationResult<void>> => {
    try {
      await clientApi.remove(id);
      setClients((prev) => prev.map((client) => (client.id === id ? { ...client, active: false } : client)));
      setError(null);
      return { success: true };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al desactivar cliente') };
    }
  };

  const restoreClient = async (id: string): Promise<MutationResult<void>> => {
    try {
      await clientApi.restore(id);
      setClients((prev) => prev.map((client) => (client.id === id ? { ...client, active: true } : client)));
      setError(null);
      return { success: true };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al restaurar cliente') };
    }
  };

  return {
    clients: error ? [] : clients,
    loading,
    error: loading ? null : error,
    refetch,
    addClient,
    updateClient,
    removeClient,
    restoreClient,
  };
};

export default useClients;
