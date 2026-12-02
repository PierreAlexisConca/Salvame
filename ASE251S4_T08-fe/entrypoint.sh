#!/bin/sh
set -e

CONFIG_PATH="/usr/share/nginx/html/config.js"
NGINX_TEMPLATE="/etc/nginx/templates/default.conf.template"
NGINX_CONFIG="/etc/nginx/conf.d/default.conf"

# Solo escribe config.js si existe y tiene permiso de escritura (en K8s con subPath es read-only)
if [ -f "$CONFIG_PATH" ] && [ -w "$CONFIG_PATH" ]; then
  API_URL_VAL="${API_URL:-}"
  ANALYTICS_URL_VAL="${ANALYTICS_URL:-}"

  API_URL="$API_URL_VAL" ANALYTICS_URL="$ANALYTICS_URL_VAL" \
    envsubst '${API_URL} ${ANALYTICS_URL}' < "$CONFIG_PATH" > /tmp/config.js.tmp
  cat /tmp/config.js.tmp > "$CONFIG_PATH"
  rm -f /tmp/config.js.tmp
fi

# Solo renderiza default.conf si existe plantilla y el destino no es de solo lectura
if [ -f "$NGINX_TEMPLATE" ] && { [ ! -e "$NGINX_CONFIG" ] || [ -w "$NGINX_CONFIG" ]; }; then
  JAVA_BACKEND="${JAVA_BACKEND:-avsa-backend-svc:8081}"
  ANALYTICS_BACKEND="${ANALYTICS_BACKEND:-avsa-analitico-svc:8000}"
  export JAVA_BACKEND ANALYTICS_BACKEND

  envsubst '${JAVA_BACKEND} ${ANALYTICS_BACKEND}' < "$NGINX_TEMPLATE" > "$NGINX_CONFIG"
fi

exec "$@"
