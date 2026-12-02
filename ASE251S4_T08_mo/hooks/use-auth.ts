import { useAuthStore } from '../store/auth.store';

/** Alias de compatibilidad; la implementación canónica es `useAuthStore`. */
export function useAuth() {
  return useAuthStore();
}

export default useAuth;