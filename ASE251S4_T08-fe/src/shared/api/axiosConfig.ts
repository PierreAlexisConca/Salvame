import axios, { type AxiosInstance } from 'axios';

const normalizeConfiguredUrl = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('${')) return undefined;
  return trimmed.replace(/\/+$/, '');
};

export const resolveRuntimeBaseUrl = (
  runtimeValue: unknown,
  envValue: unknown,
  fallback: string,
): string => {
  return (
    normalizeConfiguredUrl(runtimeValue) ??
    normalizeConfiguredUrl(envValue) ??
    fallback
  );
};

const runtimeWindow = typeof window !== 'undefined' ? window : undefined;

/**
 * En desarrollo el frontend se sirve con el proxy de Vite (ver vite.config.js),
 * por lo que la base correcta es same-origin (''). En producción Nginx también
 * proxya todas las rutas, así que solo se usa una URL absoluta cuando el
 * operador define explícitamente API_URL / VITE_API_URL.
 */
const DEV_FALLBACK = import.meta.env?.DEV ? '' : 'http://localhost:8081';

const API_BASE_URL = resolveRuntimeBaseUrl(
  runtimeWindow?.API_URL,
  import.meta.env?.VITE_API_URL,
  DEV_FALLBACK,
);
const ANALYTICS_BASE_URL = resolveRuntimeBaseUrl(
  runtimeWindow?.ANALYTICS_URL,
  import.meta.env?.VITE_ANALYTICS_URL,
  API_BASE_URL,
);

/**
 * Aplica los interceptores estándar de seguridad, token y manejo de sesión (401/403) a cualquier instancia Axios.
 */
export const configureAxiosInterceptors = (client: AxiosInstance): AxiosInstance => {
  client.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('avsa_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error),
  );

  client.interceptors.response.use(
    (response) => {
      const method = response.config.method?.toLowerCase();
      const isVoidOperation = response.status === 204 || method === 'patch' || method === 'delete';

      // Operaciones con retorno Mono<Void> (como PATCH para desactivar/restaurar clientes)
      // retornan cuerpo vacío legítimo; distinguirlo de consultas o escrituras que esperan datos.
      if (response.data === undefined || response.data === null || response.data === '') {
        if (isVoidOperation) {
          return response;
        }
        return Promise.reject(new Error('Respuesta del servidor vacía o formato inesperado'));
      }
      return response;
    },
    (error) => {
      const status = error.response?.status;

      // Manejar errores de autorización (401) y permisos denegados (403) de forma diferenciada
      if (status === 401) {
        // Sesión vencida o token revocado: limpiar credenciales y redirigir a login
        localStorage.removeItem('avsa_user');
        localStorage.removeItem('avsa_token');

        // Notificar al estado global (AuthContext) para sincronizar Navbar y ProtectedRoute
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('avsa-auth-expired'));

          // Redirigir si no está ya en la pantalla de autenticación
          if (!window.location.pathname.startsWith('/login')) {
            const currentPath = encodeURIComponent(window.location.pathname);
            window.location.href = `/login?redirect=${currentPath}&expired=true`;
          }
        }
      } else if (status === 403) {
        // Acceso denegado: el usuario está autenticado pero carece de permisos.
        // NO borrar la sesión ni redirigir en bucle a la ruta bloqueada.
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('avsa-access-denied', {
              detail: {
                message: 'Acceso denegado: no dispone de permisos suficientes para este recurso.',
                path: window.location.pathname,
              },
            })
          );
        }
      }

      // Evitar registrar la respuesta cruda para no exponer detalles internos en consola
      return Promise.reject(error);
    },
  );

  return client;
};

/**
 * Fábrica centralizada para crear clientes Axios con la configuración e interceptores compartidos
 */
export const createConfiguredClient = (baseURL: string, timeout = 15000): AxiosInstance => {
  const instance = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
    },
    timeout,
  });
  return configureAxiosInterceptors(instance);
};

const api = createConfiguredClient(API_BASE_URL, 15000);

export { API_BASE_URL, ANALYTICS_BASE_URL };
export default api;
