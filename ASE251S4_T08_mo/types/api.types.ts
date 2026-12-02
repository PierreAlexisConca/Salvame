/**
 * Tipos de transporte y resultados de API.
 */

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/** Filtro de estado reutilizable en los listados con soft delete. */
export type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
