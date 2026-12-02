# AVSA — App móvil (ASE251S4_T08_mo)

Aplicación móvil del sistema de gestión agroquímica **AVSA**. Consume la API del
backend Spring WebFlux (`ASE251S4_T08-be`) y cubre sus siete módulos.

## Stack

- Expo SDK 57 · React Native 0.86 · New Architecture
- Expo Router 57 (enrutado por archivos)
- TypeScript 6
- Axios para HTTP, AsyncStorage para sesión local, `expo-haptics` para feedback

## Requisitos

- Node 20+
- Un dispositivo o emulador con Expo Go, o un development build (la app usa
  `expo-haptics`, que es código nativo y no viene incluido en Expo Go)

## Configuración

La URL del backend se lee de la variable `EXPO_PUBLIC_API_URL` en `.env`:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.84:8081
```

Elige la URL según dónde corras el backend:

| Entorno | Valor |
| --- | --- |
| Emulador Android | `http://10.0.2.2:8081` (alias del host) |
| iOS Simulator | `http://localhost:8081` |
| Dispositivo real | IP LAN del equipo, p. ej. `http://192.168.1.84:8081` |

El backend no tiene context-path, así que las rutas empiezan en la raíz
(`/v1/api/...`, salvo productos que usa `/api/productos`).

## Comandos

```bash
npx expo start              # servidor de desarrollo
npx expo start --android    # abrir en emulador Android
npx expo start --ios        # abrir en simulador iOS
npx expo lint               # ESLint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnóstico de dependencias y config
npx expo install --fix      # ajustar versiones incompatibles
```

### Evidencia de compatibilidad Expo

Ejecutado el 2026-11-22 sobre `develop`, con Node v24.14.0 y npm 11.11.1:

```text
$ npx expo install --check
env: load .env
env: export API_PREFIX DATABASE_NAME MONGODB_URI PORT SQLSERVER_DATABASE \
SQLSERVER_DRIVER SQLSERVER_ENABLED SQLSERVER_HOST SQLSERVER_MOVEMENTS_TABLE \
SQLSERVER_ORDERS_TABLE SQLSERVER_PASSWORD SQLSERVER_PORT SQLSERVER_TIMEOUT \
SQLSERVER_USER
Dependencies are up to date
```

```text
$ npx expo-doctor
Running 21 checks on your project...
21/21 checks passed. No issues detected!
```

Las versiones se resolverán según el mapa oficial del SDK 57 (`app.json`
declara `sdkVersion: "57.0.0"`). En este SDK, `expo-image-picker` y
`expo-notifications` usan las líneas `57.x` (`~57.0.21` y `~57.0.25`); las
versiones `58.x` pertenecen al SDK 58 y harían fallar `expo install --check`.
`react-native-reanimated@4.5.1` y `react-native-worklets@0.10.1` se fijan sin
`~` porque el mapa del SDK exige esas revisiones exactas. La imagen de splash
se configura mediante el plugin `expo-splash-screen` en `app.json`
(`./assets/splash-icon.png`); el campo legacy `expo.splash` no forma parte del
esquema validado por `expo-doctor` en este SDK.

## Distribución: ejecución local

Esta aplicación es un cliente móvil Expo/React Native y se ejecuta localmente
con `npx expo start` (Expo Go o development build). No se despliega en Kubernetes:
los manifiestos K8s del proyecto corresponden a los backends y al frontend web.
Para una distribución instalable se usaría EAS Build, fuera del alcance actual.

## Pantalla de login: autenticación externa

La app no contiene credenciales. `services/auth.service.ts` envía las credenciales
al endpoint configurado en `EXPO_PUBLIC_AUTH_ENDPOINT`, que debe apuntar a un
servicio de identidad externo al repositorio. `EXPO_PUBLIC_SESSION_TTL_MS`
controla la vigencia de la sesión guardada (12 horas por defecto).

```dotenv
EXPO_PUBLIC_API_URL=http://10.0.2.2:8081
EXPO_PUBLIC_AUTH_ENDPOINT=https://identity.example.com/v1/authenticate
EXPO_PUBLIC_SESSION_TTL_MS=43200000
```

El archivo `.env` está ignorado por Git; solo se versiona `.env.example`. Si el
endpoint no está configurado, el login devuelve un error explícito. Al expirar la
sesión se elimina del almacenamiento y `Stack.Protected` redirige a `/login` sin
ciclos de redirección.

## Módulos

Siete módulos, seis pestañas visibles más una pantalla **Más** que enlaza a
Pedidos, Movimientos de stock y Reportes (la barra de pestañas de Expo Router no
tiene scroll horizontal y los siete módulos no caben en pantalla).

| Módulo | Ruta | Endpoint |
| --- | --- | --- |
| Dashboard | `/` | varios + agregaciones |
| Agroquímicos | `/agrochemicals` | `/v1/api/agrochemicals` |
| Aplicaciones | `/applications` | `/v1/api/agrochemical-applications` |
| Clientes | `/clients` | `/v1/api/customer` |
| Productos | `/products` | `/api/productos` |
| Pedidos | `/orders` | `/v1/api/customer-orders` |
| Movimientos de stock | `/stock` | `/v1/api/stock-movements` |
| Reportes | `/reports` | `/v1/api/aggregations` |
| Más | `/more` | — |

## Detalles del contrato con el backend

Estas son las particularidades del backend que la app respeta; están documentadas
en el código donde aplican.

### IDs y persistencia

Los maestros viven en MongoDB y usan `id: string` (ObjectId). Los recursos
transaccionales viven en R2DBC y usan `id: number` (`Long`):

- string: agroquímicos, clientes, productos, y las referencias `productId` /
  `customerId` dentro de aplicaciones y pedidos.
- number: aplicaciones, pedidos, movimientos de stock.

### Clientes: el estado es `state`, no `active`

El campo real de estado es `state` (`'A'` activo, `'I'` inactivo). El campo
`active` existe en el modelo pero **el backend nunca lo escribe**, así que siempre
llega `null`. Usarlo como fuente de verdad marcaría a todos los clientes como
inactivos. Ver `isCustomerActive` en `services/customer.service.ts`.

Las rutas de borrado y restauración están invertidas respecto a agroquímicos y
productos: clientes usa `PATCH /delete/{id}` y `PATCH /restore/{id}`.

El RUC es opcional para clientes del exterior y solo se exige cuando
`documentType` es `RUC`; si se ingresa, se validan sus 11 dígitos.

### Productos: editar sobrescribe el inventario

`ProductoServiceImpl.editar()` copia **todos** los campos desde el body y pone
`currentStock` y `minimumStock` en 0 cuando llegan nulos. Por eso el formulario de
edición de productos incluye ambos valores: omitirlos borraría el inventario.

`validar()` exige `code`, `name`, `category`, `unitMeasure`, `unitPrice` y
`origin`. La unidad es texto libre: el seed usa `Litros` y `Kilogramos`, y el
formulario conserva cualquier valor existente que no esté en el catálogo.

### Agroquímicos: `category` y `maxDose` son obligatorios

El backend los desreferencia sin comprobación al construir una aplicación
(`agro.getCategory().toString()` y `appliedDose.multiply(agro.getMaxDose())`), así
que un agroquímico sin ellos provoca un `NullPointerException` del lado del
servidor cuando se usa en una aplicación. Ambos campos son obligatorios en el
formulario.

### Aplicaciones y pedidos requieren detalles anidados

Ambos rechazan el guardado si `details` llega vacío, y los servicios calculan
precios y totales desde los datos del servidor.

Aplicaciones: `appliedDose` debe estar en `(0, maxDose]` del agroquímico y
`treatedAreaHectares` debe ser positivo. Sólo se ofrecen agroquímicos activos.

Pedidos: el cliente debe estar activo, cada producto debe existir y estar activo,
la cantidad no puede superar el stock disponible. Crear el pedido **descuenta**
stock; editar devuelve el de las líneas anteriores y descuenta el nuevo;
cancelar devuelve el stock al inventario.

Los precios, el subtotal y el IGV los calcula el backend, así que
`OrderInput` y `ApplicationInput` no los incluyen.

### Movimientos de stock

El tipo de movimiento (`IN` / `OUT`) lo fija el endpoint `/in` o `/out`, no el
payload. Registrar un movimiento actualiza `products.currentStock` en MongoDB,
por eso la pantalla refresca también la lista de productos.

### Agregaciones

`/v1/api/aggregations` devuelve `Flux<Map<String, Object>>`: la forma exacta la
define el pipeline de MongoDB, no un DTO. `services/aggregation.service.ts`
normaliza los campos de forma defensiva para que un campo ausente o con otro tipo
no rompa la pantalla de reportes.

### Errores

El backend no usa `@ControllerAdvice`. Los errores llegan como el cuerpo estándar
de Spring WebFlux (`{"status":..,"error":..,"message":..}`), como
`{"error": "..."}` en los `PATCH` de agroquímicos que capturan su propia
excepción, o como texto plano. `toApiError` recorre esas variantes y devuelve un
mensaje presentable, sin que las pantallas conozcan axios.

También se detectan respuestas **HTTP 200 con error embebido**: los `PATCH`
delete/restore de agroquímicos capturan la excepción y la devuelven en el cuerpo
con código 200.

Dos endpoints devuelven listas vacías en lugar de error cuando no encuentran
nada (`AgrochemicalApplicationService.listAll` termina en
`onErrorResume(e -> Flux.empty())`), y los `findById` de aplicaciones y pedidos
responden 200 con cuerpo vacío ante un id inexistente; el servicio lo rechaza
explícitamente para no devolver un `undefined` silencioso.

### Fechas

`LocalDate` llega como `"yyyy-MM-dd"` sin zona. `new Date("2026-10-01")` lo
interpreta como medianoche UTC y en husos negativos el día local retrocede una
unidad. `utils/format.ts` parte la fecha por cadena para las fechas de solo día.

## Estructura

```
app/                    pantallas y layouts (Expo Router)
  _layout.tsx           Stack raíz con Stack.Protected como guard de sesión
  login.tsx             login local de demostración
  (tabs)/               las seis pestañas y sus layouts
components/common/      AppInput, AppButton, AppHeader, SelectField,
                        ConfirmDialog, StatCard, ScreenContainer
components/ui/          Badge, EmptyState, ErrorBanner, FilterTabs,
                        SkeletonCard, BottomSheetModal
constants/              colors, theme, config (endpoints y catálogos)
hooks/                  useResource / useCrudResource / useSoftDelete,
                        useAuth, useDashboard
services/               un archivo por módulo + api.service y auth.service
store/auth.store.tsx    contexto de sesión
types/index.ts          contratos exactos del backend
utils/                  format, haptics, storage
```

## Vista Transaccional: PEDIDOS (Órdenes de Cliente)

La pantalla de **Pedidos** (`app/(tabs)/orders.tsx`) implementa una vista transaccional completa con cabecera y detalle, validaciones de negocio, bloqueos de carga y manejo de errores.

### Flujo completo de creación de un pedido

1. **Seleccionar cliente** (cabecera)
   - Buscar cliente por nombre, email o RUC con debounce 500ms
   - Validar que el cliente está activo (`state === 'A'`)
   - Mostrar cliente seleccionado con ícono de confirmación

2. **Agregar productos al detalle**
   - Seleccionar producto activo (solo muestra disponibles)
   - Ingresar cantidad (validada contra stock disponible)
   - Agregar nota opcional
   - Agregar múltiples líneas (con botón "Agregar")
   - Eliminar líneas (se genera error si quedas sin detalles)

3. **Validaciones en tiempo real**
   - ✅ Cliente seleccionado y activo (obligatorio)
   - ✅ Mínimo 1 producto en detalles (obligatorio)
   - ✅ Cantidad > 0 y ≤ stock disponible (por línea)
   - ✅ Fecha de entrega en formato AAAA-MM-DD y no en el pasado (opcional)
   - ✅ Todos los productos vigentes en el sistema

4. **Cálculos en tiempo real**
   - Subtotal = Σ (cantidad × precio de producto)
   - Se actualiza al cambiar cantidades
   - No duplica estado (useMemo)

5. **Indicadores de carga**
   - Botón "Crear pedido" → "Creando pedido..." mientras se envía
   - Botón deshabilitado durante el envío (previene duplicados)
   - Spinner visual en el botón
   - Inputs deshabilitados durante el guardado

6. **Manejo de éxito y error**
   - ✅ Éxito: cierra modal, actualiza lista, muestra notificación táctil
   - ❌ Error: conserva todos los datos, muestra mensaje contextual
   - ❌ El usuario puede corregir y reintentar sin perder la información

### Validaciones de negocio implementadas

```typescript
// Cliente
- No nulo y debe estar activo (state === 'A')

// Detalles (por línea)
- Producto seleccionado
- Producto debe estar activo
- Cantidad debe ser entero > 0
- Cantidad ≤ stock disponible (con mensaje: "Solo hay X unidades")

// Cabecera
- Fecha en formato AAAA-MM-DD
- Fecha no anterior a hoy
- Mínimo 1 detalle
```

### IDs estables en detalles

Cada detalle editável tiene un `_localId` único que se genera al crear/abrir.
Esto evita que al eliminar una línea, React reordene las claves y pierda estado en formularios anidados.

```typescript
interface OrderDetailInput {
  _localId?: string;  // ID local único para renderizado estable
  productId: string;
  quantity: number;
  remark: string;
}
```

### Persistencia

Los pedidos se guardan en el **backend** a través de `POST /v1/api/customer-orders` y `PUT /v1/api/customer-orders/{id}`. El backend calcula precios, IGV y total; la app solo envía cantidad, producto y cliente.

## Estructura

```
app/                    pantallas y layouts (Expo Router)
  _layout.tsx           Stack raíz con Stack.Protected como guard de sesión
  login.tsx             login local de demostración
  (tabs)/               las seis pestañas y sus layouts
components/common/      AppInput, AppButton, AppHeader, SelectField,
                        ConfirmDialog, StatCard, ScreenContainer
components/ui/          Badge, EmptyState, ErrorBanner, FilterTabs,
                        SkeletonCard, BottomSheetModal
constants/              colors, theme, config (endpoints y catálogos)
hooks/                  useResource / useCrudResource / useSoftDelete,
                        useAuth, useDashboard
services/               un archivo por módulo + api.service y auth.service
store/auth.store.tsx    contexto de sesión
types/index.ts          contratos exactos del backend
utils/                  format, haptics, storage
```

## Decisiones de implementación

**Guard de sesión con `Stack.Protected`.** Durante la restauración de la sesión el
usuario está "deslogueado" unos milisegundos. Un `router.replace` basado en ese
estado lo expulsaría al login antes de que `loadSession` termine. `Stack.Protected`
no monta la ruta hasta que el guard resuelve, así que no hay parpadeo ni carrera,
y las pantallas privadas no se montan (ni disparan peticiones) sin sesión.

**Recarga en vez de parche optimista.** Tras cada mutación los hooks vuelven a
pedir la lista completa al servidor. El backend calcula `active`, `state`,
`createdAt` y otros campos en cada escritura; parchear el estado local los
desincronizaría.

**`Promise.allSettled` en el dashboard.** Si falla un endpoint, el dashboard sigue
mostrando el resto en lugar de quedarse en blanco.
