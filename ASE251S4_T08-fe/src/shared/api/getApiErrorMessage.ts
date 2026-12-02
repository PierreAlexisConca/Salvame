import { isAxiosError } from 'axios';
import type { ApiErrorResponse } from '../types/api';

const isInternalErrorDetail = (msg: string): boolean =>
  msg.includes('Exception') ||
  msg.includes('java.') ||
  msg.includes('org.spring') ||
  msg.includes('org.hibernate') ||
  msg.includes('com.mongodb') ||
  msg.includes('Internal Server Error') ||
  msg.includes('Stack trace:');

const extractErrorDetail = (data: unknown): string | undefined => {
  if (typeof data === 'string' && data.trim() !== '') {
    return data.trim();
  }
  if (!data || typeof data !== 'object') return undefined;

  const typed = data as ApiErrorResponse;
  if (typeof typed.message === 'string' && typed.message.trim() !== '') {
    return typed.message.trim();
  }
  if (typeof typed.error === 'string' && typed.error.trim() !== '') {
    return typed.error.trim();
  }
  if (typeof typed.detail === 'string' && typed.detail.trim() !== '') {
    return typed.detail.trim();
  }
  if (Array.isArray(typed.detail) && typed.detail.length > 0) {
    const messages = typed.detail
      .map((entry) => (typeof entry?.msg === 'string' ? entry.msg.trim() : ''))
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join('; ');
    }
  }
  return undefined;
};

/**
 * Filtra mensajes de error para no exponer detalles internos, trazas o excepciones no sanitizadas.
 * Conserva en la UI únicamente mensajes públicos y legibles de validación o un mensaje seguro de respaldo.
 */
export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<ApiErrorResponse>(error)) {
    const msg = extractErrorDetail(error.response?.data);
    if (msg && !isInternalErrorDetail(msg)) {
      return msg;
    }

    // Para errores 404, 403, 401 sin mensaje limpio, usar el fallback seguro
    return fallback;
  }

  if (error instanceof Error) {
    const msg = error.message;
    if (
      msg &&
      !msg.includes('Exception') &&
      !msg.includes('java.') &&
      !msg.includes('at ') &&
      !msg.includes('Network Error')
    ) {
      return msg;
    }
  }

  return fallback;
};

export default getApiErrorMessage;
