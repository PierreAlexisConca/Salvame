// Archivo reemplazado en runtime por el entrypoint de Docker/Nginx.
// En desarrollo permite que el frontend use VITE_API_URL o el proxy de Vite.
// Runtime API base URL injected by entrypoint. Dejar vacío ("") = same-origin,
// de modo que Nginx (o el proxy de Vite) resuelve /api, /v1/api y /api/v1/analytics.
window.API_URL = "${API_URL}";
window.ANALYTICS_URL = "${ANALYTICS_URL}";
