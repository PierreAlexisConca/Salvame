/**
 * Auth API adapter.
 *
 * There are no credentials in the frontend: authentication is always delegated
 * to the backend. The login endpoint can be configured through
 * VITE_AUTH_LOGIN_ENDPOINT (defaults to /api/auth/login).
 */

import api from '../../../shared/api/axiosConfig';
import type { AuthUser } from '../../../app/providers/authContext';

const LOGIN_ENDPOINT = import.meta.env.VITE_AUTH_LOGIN_ENDPOINT || '/api/auth/login';

export interface AuthSession {
  user: AuthUser;
  token?: string;
}

type UnknownRecord = Record<string, unknown>;

const asRecord = (value: unknown): UnknownRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

/**
 * Normaliza y valida en tiempo de ejecución la respuesta del backend de autenticación.
 * Asegura que los campos obligatorios del contrato (token y datos de usuario) existan.
 */
const normalizeSession = (data: unknown, username: string): AuthSession => {
  if (!data) {
    throw new Error('Respuesta de autenticación vacía del servidor');
  }

  // Si el servidor devuelve directamente el token como string
  if (typeof data === 'string' && data.trim() !== '') {
    const name = username.trim();
    if (!name) {
      throw new Error('El nombre de usuario es obligatorio');
    }
    return {
      user: { name, role: 'USER', email: `${name}@avsa.local` },
      token: data.trim(),
    };
  }

  if (typeof data !== 'object') {
    throw new Error('El contrato de autenticación debe ser un objeto o cadena de token');
  }

  const payload = asRecord(data);
  const nested = asRecord(payload['data']);
  // Top-level fields take precedence over nested ones.
  const source: UnknownRecord = { ...nested, ...payload };
  const userSource = asRecord(source['user'] ?? source['usuario']);

  const token =
    asString(source['token']) ??
    asString(source['accessToken']) ??
    asString(source['jwt']) ??
    asString(userSource['token']);

  if (!token) {
    throw new Error('El contrato de autenticación carece del campo obligatorio de token');
  }

  const name =
    asString(userSource['name']) ??
    asString(userSource['nombre']) ??
    asString(source['name']) ??
    username.trim();

  if (!name) {
    throw new Error('El contrato de autenticación carece del nombre de usuario');
  }

  const role =
    asString(userSource['role']) ??
    asString(userSource['rol']) ??
    asString(source['role']) ??
    'USER';

  const email =
    asString(userSource['email']) ??
    asString(userSource['correo']) ??
    asString(source['email']) ??
    `${name}@avsa.local`;

  return { user: { name, role, email }, token };
};

export const authApi = {
  login: async (username: string, password: string): Promise<AuthSession> => {
    const response = await api.post<unknown>(LOGIN_ENDPOINT, {
      username: username.trim(),
      password,
    });

    return normalizeSession(response.data, username);
  },
};

export default authApi;
