/**
 * Resultado tipado como unión discriminada para operaciones de mutación (crear, actualizar, eliminar, restaurar).
 * Impide estados contradictorios (éxito con error o fallo con datos).
 */
export type MutationResult<T = void> =
  | { success: true; data?: T; error?: never; isLocalFallback?: boolean }
  | { success: false; error: string; data?: never; isLocalFallback?: never };
