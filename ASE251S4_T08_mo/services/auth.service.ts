import api from './api.service';
import { storage } from '../utils/storage';
import { ENDPOINTS, STORAGE_KEYS } from '../constants/config';
import type { SessionUser, UserRole } from '../types';

const BASE = ENDPOINTS.AUTH;

/**
 * Session lifetime. Override it outside the repository with
 * `EXPO_PUBLIC_SESSION_TTL_MS`; no credential material is stored in the app.
 */
const DEFAULT_SESSION_TTL_MS = 12 * 60 * 60 * 1000;

interface StoredSession {
  user: SessionUser;
  savedAt: string;
}

export interface SignInResult {
  success: boolean;
  error?: string;
}

type AuthResponse = Partial<SessionUser> & { user?: Partial<SessionUser> };

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  GERENTE: 'Gerente',
  OPERADOR: 'Operador',
  SUPERVISOR: 'Supervisor',
  TECHNICIAN: 'Técnico',
  LOGISTICS: 'Logística',
  CERTIFICACIONES: 'Certificaciones',
};

function ttlMs(): number {
  const configured = Number(process.env.EXPO_PUBLIC_SESSION_TTL_MS);
  return Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_SESSION_TTL_MS;
}

const VALID_ROLES: readonly UserRole[] = [
  'ADMIN',
  'GERENTE',
  'OPERADOR',
  'SUPERVISOR',
  'TECHNICIAN',
  'LOGISTICS',
  'CERTIFICACIONES',
];

function readUser(payload: AuthResponse | null): SessionUser | null {
  const candidate = payload?.user ?? payload;
  if (!candidate || typeof candidate.id !== 'string' || typeof candidate.name !== 'string') {
    return null;
  }
  if (typeof candidate.email !== 'string' || typeof candidate.role !== 'string') {
    return null;
  }
  if (!VALID_ROLES.includes(candidate.role as UserRole)) {
    return null;
  }
  return {
    id: candidate.id,
    name: candidate.name,
    email: candidate.email,
    role: candidate.role as UserRole,
  };
}

/** Authenticates against an external endpoint. */
export class AuthService {
  /**
   * Delegates remote transport call to the configured service endpoint.
   */
  async authenticate(username: string, password: string): Promise<AuthResponse> {
    const endpoint = process.env.EXPO_PUBLIC_AUTH_ENDPOINT?.trim() || BASE;
    const { data } = await api.post<AuthResponse>(endpoint, {
      username,
      password,
    });
    return data;
  }

  async signIn(username: string, password: string): Promise<SignInResult> {
    const userTrim = username.trim();
    if (!userTrim || !password) {
      return { success: false, error: 'Ingresa tu usuario y contraseña.' };
    }

    const endpoint = process.env.EXPO_PUBLIC_AUTH_ENDPOINT?.trim();
    if (!endpoint) {
      return { success: false, error: 'La autenticación no está configurada en este entorno.' };
    }

    try {
      const data = await this.authenticate(userTrim, password);
      const user = readUser(data);
      if (!user) return { success: false, error: 'La respuesta de autenticación no es válida.' };

      const session: StoredSession = { user, savedAt: new Date().toISOString() };
      await storage.setObject<StoredSession>(STORAGE_KEYS.SESSION, session);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al autenticar con el servidor.',
      };
    }
  }

  /** Restores a session only while it is well-formed and has not expired. */
  async loadSession(): Promise<SessionUser | null> {
    const session = await storage.getObject<StoredSession>(STORAGE_KEYS.SESSION);
    const user = readUser(session?.user ?? null);
    const savedAt = Date.parse(session?.savedAt ?? '');
    const expired = !Number.isFinite(savedAt) || Date.now() - savedAt > ttlMs();

    if (!user || expired) {
      await this.signOut();
      return null;
    }
    return user;
  }

  async signOut(): Promise<void> {
    await storage.remove(STORAGE_KEYS.SESSION);
  }
}

export const authService = new AuthService();
export default authService;
