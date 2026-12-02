import { useState, useEffect, type ReactNode } from 'react';
import { AuthContext, isAuthUser, type AuthUser } from '../../shared/context/authContext';

/**
 * Función pura para leer el usuario inicial de localStorage.
 * Valida el contenido como unknown y usa guardas de tipo estrictas antes de devolverlo.
 * Si no existe o es inválido, retorna null. No ejecuta efectos secundarios durante el render.
 */
const readStoredUser = (): AuthUser | null => {
  const savedUser = localStorage.getItem('avsa_user');
  if (!savedUser) return null;

  try {
    const parsed: unknown = JSON.parse(savedUser);
    if (isAuthUser(parsed)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);

  // Limpieza de datos inválidos en localStorage trasladada a un efecto fuera del render
  useEffect(() => {
    const raw = localStorage.getItem('avsa_user');
    if (raw && !user) {
      localStorage.removeItem('avsa_user');
      localStorage.removeItem('avsa_token');
    }
  }, [user]);

  const login = (userData: AuthUser, token?: string) => {
    if (!isAuthUser(userData)) {
      throw new Error('Estructura de usuario incompatible para iniciar sesión');
    }
    setUser(userData);
    localStorage.setItem('avsa_user', JSON.stringify(userData));
    if (token) {
      localStorage.setItem('avsa_token', token);
    } else {
      localStorage.removeItem('avsa_token');
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('avsa_user');
    localStorage.removeItem('avsa_token');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('avsa-logout'));
    }
  };

  // Sincronizar logout ante expiración de sesión (401/403)
  useEffect(() => {
    const handleAuthExpired = () => {
      logout();
    };

    window.addEventListener('avsa-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('avsa-auth-expired', handleAuthExpired);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
