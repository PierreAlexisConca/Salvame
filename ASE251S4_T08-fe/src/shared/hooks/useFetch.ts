import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { ApiErrorResponse } from '../types/api';

interface AxiosLikeError {
  response?: { data?: ApiErrorResponse };
  message?: string;
  name?: string;
}

export const useFetch = <T,>(
  fetchFunction: (signal?: AbortSignal) => Promise<T>,
  dependencies: unknown[] = [],
) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Request counter to safely disregard stale / out-of-order responses
  const activeRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const refetch = useCallback(async () => {
    // Abort previous active request if ongoing
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const currentRequestId = ++activeRequestIdRef.current;

    setLoading(true);
    setError(null);

    try {
      const result = await fetchFunction(abortController.signal);
      // Only commit if this request is still the latest one
      if (currentRequestId === activeRequestIdRef.current) {
        setData(result);
      }
    } catch (err) {
      const apiError = err as AxiosLikeError;
      if (apiError.name === 'CanceledError' || apiError.name === 'AbortError') {
        return;
      }
      if (currentRequestId === activeRequestIdRef.current) {
        // Clear stale data so consumers never see data + error simultaneously
        setData(null);
        setError(apiError.response?.data?.message || apiError.message || 'Error al obtener datos');
      }
    } finally {
      if (currentRequestId === activeRequestIdRef.current) {
        setLoading(false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchFunction, ...dependencies]);

  useEffect(() => {
    void refetch();
    return () => {
      // Cleanup on unmount or dependency change
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [refetch]);

  return {
    data,
    loading,
    error,
    refetch,
    setData: setData as Dispatch<SetStateAction<T | null>>,
  };
};

export default useFetch;
