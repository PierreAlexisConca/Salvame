import { useState, useEffect, useRef, useCallback } from 'react';
import applicationApi from '../api/applicationApi';
import { catalogService, type AgrochemicalCatalogItem } from '../../../shared/services/catalogService';
import { getApiErrorMessage } from '../../../shared/api/getApiErrorMessage';
import type { MutationResult } from '../../../shared/types/mutation';
import type { Application, ApplicationPayload } from '../types';

export type { MutationResult };

export const useApplications = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [agrochemicals, setAgrochemicals] = useState<AgrochemicalCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Evitar condiciones de carrera y sobrescritura de solicitudes desfasadas
  const activeRequestId = useRef(0);

  const fetchData = useCallback(async () => {
    const requestId = ++activeRequestId.current;

    try {
      const [appsRes, agroRes] = await Promise.allSettled([
        applicationApi.getAll(),
        catalogService.getAgrochemicals(),
      ]);

      // Si llegó una solicitud más nueva mientras esta resolvía, descartamos el resultado
      if (requestId !== activeRequestId.current) return;

      const errors: string[] = [];

      if (appsRes.status === 'fulfilled') {
        setApplications(appsRes.value || []);
      } else {
        errors.push(getApiErrorMessage(appsRes.reason, 'Error al cargar aplicaciones'));
      }

      if (agroRes.status === 'fulfilled') {
        setAgrochemicals(agroRes.value || []);
      } else {
        errors.push(getApiErrorMessage(agroRes.reason, 'Error al cargar catálogo de agroquímicos'));
      }

      if (errors.length > 0) {
        setError(errors.join('. '));
      }
    } catch (err) {
      if (requestId === activeRequestId.current) {
        setError(getApiErrorMessage(err, 'Error al cargar datos de aplicaciones'));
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
    await fetchData();
  }, [fetchData]);

  useEffect(() => {
    // Initial load is an intentional side effect; state updates happen after the HTTP responses.
    // oxlint-disable-next-line react/set-state-in-effect
    void fetchData();
  }, [fetchData]);

  // Clear in-memory state on logout so stale data is not visible to the next session.
  useEffect(() => {
    const handleLogout = () => {
      setApplications([]);
      setAgrochemicals([]);
      setError(null);
      setLoading(false);
    };
    window.addEventListener('avsa-logout', handleLogout);
    return () => window.removeEventListener('avsa-logout', handleLogout);
  }, []);

  const createApplication = async (
    payload: ApplicationPayload
  ): Promise<MutationResult<Application>> => {
    try {
      const created = await applicationApi.create(payload);
      setApplications((prev) => [created, ...prev]);
      return { success: true, data: created };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al registrar la aplicación') };
    }
  };

  const updateApplication = async (
    id: string,
    payload: ApplicationPayload
  ): Promise<MutationResult<Application>> => {
    try {
      const updated = await applicationApi.update(id, payload);
      setApplications((prev) => prev.map((app) => (app.id === id ? updated : app)));
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, error: getApiErrorMessage(err, 'Error al actualizar la aplicación') };
    }
  };

  return {
    applications,
    agrochemicals,
    loading,
    error,
    refetch,
    createApplication,
    updateApplication,
  };
};

export default useApplications;
