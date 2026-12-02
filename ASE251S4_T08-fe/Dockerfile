# Dockerfile Global para Frontend React + TypeScript + Vite
# Etapa 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar archivos de dependencias
COPY package*.json ./

# Instalar dependencias
RUN npm ci --silent

# Copiar código fuente
COPY . .

# Build de producción
RUN npm run build

# Etapa 2: Producción con Nginx
FROM nginx:1.25-alpine

# Plantilla Nginx: el entrypoint sustituye los upstreams y genera default.conf
RUN mkdir -p /etc/nginx/templates && rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Copiar archivos compilados
COPY --from=builder /app/dist /usr/share/nginx/html

# Guardar plantilla fuera de html para evitar conflicto con subPath en Kubernetes
RUN cp /usr/share/nginx/html/config.js /config.js.template

# Exponer puerto
EXPOSE 80

# Install envsubst and curl for runtime injection & healthcheck
RUN apk add --no-cache gettext curl

# Copy entrypoint script
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD curl -f http://localhost/ || exit 1

# Use entrypoint to perform substitution then start nginx
ENTRYPOINT ["/entrypoint.sh"]

# Comando de inicio (fallback)
CMD ["nginx", "-g", "daemon off;"]
