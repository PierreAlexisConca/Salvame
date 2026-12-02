# ASE251S4_T08-fe - Frontend AVSA

Aplicación React + Vite para la gestión de agroquímicos, aplicaciones de campo, productos y clientes del proyecto AVSA.

## Stack

- React 19 + React Router 7.
- TypeScript con verificación estricta.
- Vite 8.
- Tailwind CSS 4.
- Axios para el consumo de APIs con interceptores de autorización.
- Lucide React para iconografía.
- Oxlint para análisis estático.

## Requisitos Previos

- **Node.js:** v20.x o superior (se recomienda una versión LTS activa).
- **npm:** v10.x o superior (incluido con Node.js 20).

Verificar las versiones instaladas con:

```bash
node --version
npm --version
```

## Arquitectura Feature-Based

```text
src/
  app/
    App.tsx
    providers/AuthProvider.tsx
  features/
    agrochemicals/
      api/ components/ hooks/ pages/ types.ts
    applications/
      api/ components/ hooks/ pages/ types.ts
    clients/
      api/ components/ hooks/ pages/ types.ts
    products/
      api/productApi.ts
      hooks/useProducts.ts
      pages/ProductPage.tsx
      types.ts
    home/
      pages/
    auth/
      pages/LoginPage.tsx
  shared/
    api/ components/ hooks/ types/ utils/
```

Cada funcionalidad agrupa su API, tipos, hooks, componentes y páginas. Los elementos reutilizables viven en `shared`.

## Módulos

| Módulo | Ruta | Descripción |
|---|---|---|
| Inicio | `/` | Panel de acceso a los módulos. |
| Iniciar Sesión | `/login` | Autenticación de operadores y administradores. |
| Agroquímicos | `/agrochemicals` | CRUD con validación SENASA, carencia y categoría. (Protegida) |
| Aplicaciones | `/applications` | Registro y control de aplicaciones fitosanitarias. (Protegida) |
| Productos | `/products` | Inventario con stock, precio y unidad de medida. (Protegida) |
| Clientes | `/clients` | CRUD de clientes con DNI/RUC y contacto. (Protegida) |
| Pedidos | `/orders` | Pedidos con cabecera y detalle. (Protegida) |
| Dashboard Agroquímicos | `/dashboard/agrochemicals` | 10 indicadores analíticos con filtros dinámicos. (Protegida) |
| Dashboard General | `/dashboard` | KPIs consolidados de todas las secciones. (Protegida) |

## Dashboards analíticos (S04)

La feature `src/features/analytics/` consume **únicamente** respuestas HTTP reales del backend
analítico (`ASE251S4_T08_ba`). No existen datos ficticios ni constantes de gráfico: tarjetas,
barras y tablas se derivan del campo `data` de cada respuesta.

- `api/analyticsApi.ts`: cliente Axios dedicado, con `AbortSignal`, interceptor de token y
  la misma base URL centralizada del backend (`window.API_URL` / `VITE_API_URL`, vía `axiosConfig.ts`).
- `hooks/useAnalytics.ts`: ejecuta cada indicador con debounce de 250 ms, cancelación y `refetch`.
- `components/`: `AnalyticsFilters`, `AnalyticsPanel` (loading/error/empty), `MetricCard`,
  `BarChart` (SVG/CSS, sin dependencias externas) y `DataTable`.
- `pages/AgrochemicalsDashboardPage.tsx`: ranking de fabricantes, distribución por categoría,
  vencimiento SENASA, ingredientes activos, carencia, dosificación, aplicaciones por período,
  agroquímicos más utilizados, eficiencia e historial por campo.
- `pages/GeneralDashboardPage.tsx`: KPIs de clientes, productos, inventario, movimientos,
  pedidos y aplicaciones.

Los filtros de año, mes, rango de fechas, categoría, estado y campo se envían solo a los
endpoints que los aceptan (`utils/params.ts`) y se validan localmente antes de solicitar
(`utils/params.ts → validateFilters`), espejando las reglas del backend.

## Instalación y Ejecución Local

```bash
npm install
npm run dev
```

Abrir en navegador: `http://localhost:5173`.

## Scripts

```bash
npm run dev        # Servidor de desarrollo
npm run typecheck  # Verificación TypeScript
npm run lint       # Oxlint
npm run build      # Typecheck + build de producción
npm run preview    # Vista previa del build
```

## Configuración de la API

El frontend resuelve la URL del backend en este orden:

1. `window.API_URL`, inyectado en runtime por `config.js`.
2. `VITE_API_URL`, inyectado en build time.
3. Mismo origen (`""`), resuelto por el proxy de Vite en desarrollo o por Nginx en Docker/K8s.

En desarrollo local el proxy de Vite reenvía `/api`, `/v1/api` y `/api/v1/analytics`
a `http://localhost:8081` y `http://localhost:8000` respectivamente, por lo que no hace
falta configurar `VITE_API_URL`:

```env
# Dejar vacío para usar el proxy de Vite (recomendado en desarrollo).
VITE_API_URL=
# Opcional: ruta de autenticación del backend (por defecto /api/auth/login)
VITE_AUTH_LOGIN_ENDPOINT=/api/auth/login
```

Las credenciales no se almacenan en el frontend: `authApi.login` envía usuario y contraseña al backend.
Los adaptadores de API (por ejemplo `src/features/products/api/productApi.ts`) son el único lugar donde se
traducen los campos/endpoints en español del backend al contrato en inglés usado por hooks y componentes.

## Docker y Kubernetes

- **Dockerfile:** `Dockerfile` (ubicado en la raíz del proyecto).
- **Servidor web:** Nginx 1.25 Alpine con fallback SPA configurado en `nginx.conf` (`try_files $uri $uri/ /index.html;`) para evitar errores 404 al recargar rutas internas.
- **Imagen oficial:** `alexandraquispe/avsa-frontend:1.0`.
- **Manifiestos de despliegue:** Ubicados localmente bajo la carpeta `eva-despliegue/`:
  - `eva-despliegue/01-frontend-deployment.yml` (Deployment con inyección de variables).
  - `eva-despliegue/02-frontend-service.yml` (Service NodePort 30080).
- El Service expone el frontend por el puerto NodePort `30080`.

Comando para correr el contenedor (mismo origen: Nginx resuelve `/api`, `/v1/api` y `/api/v1/analytics`):

```bash
docker run -d -p 80:80 \
  -e API_URL=/ \
  -e ANALYTICS_URL=/ \
  -e JAVA_BACKEND=host.docker.internal:8081 \
  -e ANALYTICS_BACKEND=host.docker.internal:8000 \
  alexandraquispe/avsa-frontend:1.0
```

`nginx.conf` es una plantilla: `entrypoint.sh` sustituye `${JAVA_BACKEND}` y `${ANALYTICS_BACKEND}`
(host:puerto, sin esquema) al arrancar. En Kubernetes el archivo se monta desde el ConfigMap
`avsa-nginx-proxy` (`eva-despliegue/03-nginx-configmap.yml`) con los nombres de servicio del clúster.

Para levantar todo el stack local (frontend + Spring + FastAPI + SQL Server + MongoDB + Kafka):

```bash
docker compose up --build
```

## Configuración de Autenticación y Credenciales Válidas

Para reproducir los flujos protegidos del sistema sin asumir credenciales no documentadas:

1. **Origen y provisión de credenciales:**
   - La autenticación está delegada al microservicio backend Spring WebFlux (`ASE251S4_T08-be`).
   - El controlador `AuthRest` valida contra una lista fija en código (no hay `AUTH_DEFAULT_USER`/`AUTH_DEFAULT_PASSWORD`). Credenciales válidas por defecto:
     - **Usuario:** `admin` — **Contraseña:** `admin123` — **Rol:** `ADMIN`
     - **Usuario:** `alexandra` — **Contraseña:** `avsa2026` — **Rol:** `OPERADOR`
     - **Usuario:** `avsa` — **Contraseña:** `avsa2026` — **Rol:** `OPERADOR`
   - Para ambientes productivos, reemplazar la autenticación hardcodeada por un proveedor real (BD/IdP) y no exponer estas credenciales.

2. **Personalización del endpoint de autenticación:**
   - Por defecto, el frontend consulta `/api/auth/login`. Si el backend expone una ruta alternativa, se puede sobrescribir en `.env` mediante:
     ```env
     VITE_AUTH_LOGIN_ENDPOINT=/api/auth/login
     ```

## Protocolo de Pruebas Reproducibles (Flujos de Usuario y Casos Negativos)

### 1. Flujo Positivo Principal (Creación y listado de Cliente)
- **Paso 1:** Ingresar a `/login` con las credenciales de prueba provistas por el backend: usuario `admin` y contraseña `admin123` (configuradas según la sección anterior). Redirige automáticamente a `/`.
- **Paso 2:** Navegar a la pestaña **Clientes** (`/clients`).
- **Paso 3:** Pulsar el botón **Nuevo Cliente**.
- **Paso 4:** Ingresar los siguientes datos válidos:
  - Razón Social: `Agrícola San Juan S.A.C.`
  - RUC: `20123456789`
  - Teléfono: `987654321`
  - Correo: `contacto@sanjuan.pe`
- **Paso 5:** Pulsar **Crear Cliente**.
- **Resultado esperado:** El botón se bloquea (`Guardando...`), el modal se cierra, aparece una alerta Toast verde *"Cliente 'Agrícola San Juan S.A.C.' registrado con éxito"* y el cliente aparece en la cuadrícula.

### 2. Caso de Prueba Negativo (Validación estricta de formulario y prevención de envíos erróneos)
- **Paso 1:** En la vista `/clients`, abrir el modal **Nuevo Cliente**.
- **Paso 2:** Ingresar RUC inválido con letras o caracteres incompletos: `2012345678` (incompleto) o `2012345678A` (con letras) o nombre menor a 3 caracteres (`AB`).
- **Paso 3:** Pulsar el botón de envío.
- **Resultado esperado:** 
  - La función `validateClient` intercepta el formulario antes de cualquier envío.
  - No se realiza ninguna solicitud HTTP de red (0 llamadas POST en DevTools / Red).
  - Aparece el mensaje accesible con rol `alert`: *"El documento debe ser un DNI (8 dígitos) o RUC (11 dígitos)"* (o *"El documento debe contener únicamente números"* según el caso).
  - El modal permanece abierto permitiendo al usuario corregir los datos.
- **Evidencia automatizada:** Verificado mediante prueba de interfaz ejecutada con `npm test` en `src/features/clients/__tests__/clientNegativeUi.test.ts`.

### 3. Caso Negativo de Expiración de Sesión (Manejo 401/403)
- **Paso 1:** Simular token revocado en `localStorage.setItem('avsa_token', 'token-invalido')`.
- **Paso 2:** Intentar realizar una mutación o recarga que responda 401.
- **Resultado esperado:** El interceptor de Axios captura el 401, elimina `avsa_user` y `avsa_token` de `localStorage` y redirige inmediatamente a `/login?redirect=...&expired=true` sin ciclos infinitos.

## Nota sobre Conventional Commits

El commit raíz del repositorio contiene un mensaje extenso que no cumple estrictamente el formato
Conventional Commits (`<tipo>(<alcance>): <descripción corta>`). Todos los commits posteriores
siguen el formato estándar. No se reescribe el historial para preservar la trazabilidad de
evaluación del proyecto.

## Estado de Verificación

| Verificación | Resultado |
|---|---|
| `npm run typecheck` | Correcto (0 errores TypeScript) |
| `npm test` | Correcto (17 pruebas automatizadas unitarias y de interfaz pasando con `node --test`) |
| `npm run lint` | Correcto (Oxlint sobre `src`) |
| `npm run build` | Correcto (build optimizado para producción) |
| Accesibilidad WCAG 2.1 | Correcto (aria-label en botones de acción, htmlFor/id asociados, focus trap en modales) |
| Fallback SPA en Nginx | Configurado en `nginx.conf` (`try_files $uri $uri/ /index.html;`) |
| Smoke test de rutas | `/`, `/login`, `/agrochemicals`, `/applications`, `/products`, `/clients`, `/orders`, `/dashboard`, `/dashboard/agrochemicals` respondiendo 200 |
