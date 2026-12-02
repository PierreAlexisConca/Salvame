import { useEffect, useState } from 'react';
import type { AnalyticsParams, AnalyticsResponse } from '../types';

export interface AnalyticsState<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  total: number;
  refetch: () => void;
}

export type AnalyticsFetcher<T> = (
  params: AnalyticsParams,
  signal?: AbortSignal,
) => Promise<AnalyticsResponse<T>>;

interface UseAnalyticsOptions {
  enabled?: boolean;
  debounceMs?: number;
}

/**
 * Ejecuta un indicador analítico real con cancelación y debounce.
 * Los estados de carga, error y datos se gestionan coherentemente para evitar
 * combinaciones simultáneas de carga, error y resultado.
 */
export function useAnalytics<T>(
  fetcher: AnalyticsFetcher<T>,
  params: AnalyticsParams,
  { enabled = true, debounceMs = 250 }: UseAnalyticsOptions = {},
): AnalyticsState<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    if (!enabled) return;

    // Mark loading immediately so the UI shows a spinner during the debounce wait,
    // preventing a "no data" flash while the timer is pending.
    setLoading(true);
    setError(null);

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetcher(JSON.parse(paramsKey) as AnalyticsParams, controller.signal)
        .then((response) => {
          if (controller.signal.aborted) return;
          setData(response.data);
          setTotal(response.count);
          setError(null);
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted) return;
          setData([]);
          setTotal(0);
          setError(
            reason instanceof Error
              ? reason.message
              : 'Error inesperado al consultar el indicador.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [paramsKey, enabled, debounceMs, attempt, fetcher]);

  const isExecuting = enabled && loading;
  const currentError = enabled && !loading ? error : null;
  const currentData = enabled && !loading && !error ? data : [];
  const currentTotal = enabled && !loading && !error ? total : 0;

  return {
    data: currentData,
    loading: isExecuting,
    error: currentError,
    total: currentTotal,
    refetch: () => setAttempt((value) => value + 1),
  };
}
