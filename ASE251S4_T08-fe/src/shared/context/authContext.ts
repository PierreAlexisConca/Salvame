import { createContext, useContext } from 'react';

export interface AuthUser {
  name: string;
  role: string;
  email: string;
}

export const isAuthUser = (value: unknown): value is AuthUser => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    typeof candidate.email === 'string' &&
    candidate.email.trim().length > 0 &&
    typeof candidate.role === 'string' &&
    candidate.role.trim().length > 0
  );
};

export interface AuthContextValue {
  user: AuthUser | null;
  login: (userData: AuthUser, token?: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
