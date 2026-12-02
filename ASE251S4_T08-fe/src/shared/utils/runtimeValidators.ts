/**
 * Validadores en tiempo de ejecución (Runtime Validators)
 * Valida la estructura y tipos de cada payload recibido del backend antes de tratarlo como contrato tipado.
 * Rechaza formatos inesperados lanzando errores para que los hooks muestren el estado de error en la UI.
 */
import type {
  Application,
  ApplicationDetail,
  Client,
  Agrochemical,
  Product,
  Order,
  OrderDetail,
  OrderStatus,
} from '../types/models';
import type {
  ProductCatalogItem,
  AgrochemicalCatalogItem,
  ClientCatalogItem,
} from '../services/catalogService';
import { CLIENT_STATES, ORDER_STATUSES } from '../types/domain.ts';

export const isOrderStatus = (val: unknown): val is OrderStatus =>
  typeof val === 'string' && (ORDER_STATUSES as readonly string[]).includes(val);

export const asOrderStatus = (val: unknown, fallback: OrderStatus = 'PENDING'): OrderStatus =>
  isOrderStatus(val) ? val : fallback;

export const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null && !Array.isArray(val);

export const asString = (val: unknown, fallback?: string): string => {
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  return fallback ?? '';
};

export const asOptionalString = (val: unknown): string | undefined => {
  if (typeof val === 'string' && val.trim() !== '') return val;
  if (typeof val === 'number') return String(val);
  return undefined;
};

export const asNumber = (val: unknown, fallback = 0): number => {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string') {
    const parsed = Number.parseFloat(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
};

export const asOptionalNumber = (val: unknown): number | undefined => {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number.parseFloat(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return undefined;
};

export const asBoolean = (val: unknown, fallback = true): boolean => {
  if (typeof val === 'boolean') return val;
  if (
    val === 'true' ||
    val === 1 ||
    val === '1' ||
    val === CLIENT_STATES.ACTIVE ||
    val === CLIENT_STATES.LEGACY_ACTIVE
  )
    return true;
  if (
    val === 'false' ||
    val === 0 ||
    val === '0' ||
    val === CLIENT_STATES.INACTIVE ||
    val === CLIENT_STATES.LEGACY_INACTIVE
  )
    return false;
  return fallback;
};

/**
 * Validador en ejecución para Aplicaciones de Agroquímicos (alineado con AgrochemicalApplicationResponse)
 */
export const validateApplicationPayload = (raw: unknown): Application => {
  if (!isRecord(raw)) {
    throw new Error('Estructura de aplicación fitosanitaria inválida recibida del servidor');
  }

  const rawDetails = Array.isArray(raw['details']) ? raw['details'].filter(isRecord) : [];
  const details: ApplicationDetail[] = rawDetails.map((d) => ({
    id: asOptionalString(d['id']),
    agrochemicalId: asString(d['agrochemicalId'] ?? d['idAgroquimico']),
    agrochemicalName: asOptionalString(d['agrochemicalName'] ?? d['nombreAgroquimico']),
    category: asOptionalString(d['category'] ?? d['categoria']),
    appliedDose: asNumber(d['appliedDose'] ?? d['dosis']),
    unitMeasure: asString(d['unitMeasure'] ?? d['unidadMedida'], 'L/ha'),
    treatedAreaHectares: asNumber(d['treatedAreaHectares'] ?? d['areaTratada']),
    unitCost: asOptionalNumber(d['unitCost']),
    totalCost: asOptionalNumber(d['totalCost']),
    remark: asOptionalString(d['remark'] ?? d['observacion']),
  }));
  const firstDetail = details[0];

  return {
    id: asOptionalString(raw['id'] ?? raw['_id']),
    applicationNumber: asOptionalString(raw['applicationNumber'] ?? raw['numeroAplicacion']),
    applicationDate: asOptionalString(raw['applicationDate'] ?? raw['fechaAplicacion']),
    fieldSector: asOptionalString(
      raw['fieldSector'] ?? raw['fieldName'] ?? raw['campoNombre'] ?? raw['sector'],
    ),
    cropType: asOptionalString(raw['cropType'] ?? raw['cultivo']),
    appliedAreaHectares: asOptionalNumber(
      raw['appliedAreaHectares'] ?? raw['areaHectares'] ?? raw['area'],
    ),
    applicatorName: asOptionalString(
      raw['applicatorName'] ?? raw['responsible'] ?? raw['responsable'],
    ),
    agrochemicalId:
      asOptionalString(raw['agrochemicalId'] ?? raw['idAgroquimico']) ??
      asOptionalString(firstDetail?.agrochemicalId),
    agrochemicalName:
      asOptionalString(raw['agrochemicalName']) ?? firstDetail?.agrochemicalName,
    dosePerHectare:
      asOptionalNumber(raw['dosePerHectare'] ?? raw['dosis']) ?? firstDetail?.appliedDose,
    unitMeasure:
      asOptionalString(raw['unitMeasure']) ?? firstDetail?.unitMeasure ?? 'L/ha',
    status: asOptionalString(raw['status'] ?? raw['estado']),
    totalCost: asOptionalNumber(raw['totalCost'] ?? raw['costoTotal']),
    notes: asOptionalString(raw['notes'] ?? raw['remarks'] ?? raw['observaciones']),
    details,
  };
};

export const validateApplicationList = (raw: unknown): Application[] => {
  if (!Array.isArray(raw)) {
    throw new Error('Formato de respuesta inesperado: se esperaba un arreglo de aplicaciones');
  }
  return raw.map(validateApplicationPayload);
};

/**
 * Validador en ejecución para Clientes
 */
export const validateClientPayload = (raw: unknown): Client => {
  if (!isRecord(raw)) {
    throw new Error('Estructura de cliente inválida recibida del servidor');
  }

  const businessName = asOptionalString(raw['businessName'] ?? raw['razonSocial'] ?? raw['nombre']);
  const docNum = asOptionalString(raw['documentNumber'] ?? raw['ruc'] ?? raw['dni'] ?? raw['numeroDocumento']);

  const rawState = asString(raw['state'] ?? raw['estado'] ?? CLIENT_STATES.ACTIVE).toUpperCase();
  const state =
    rawState === CLIENT_STATES.INACTIVE || rawState === CLIENT_STATES.LEGACY_INACTIVE
      ? CLIENT_STATES.INACTIVE
      : CLIENT_STATES.ACTIVE;

  return {
    id: asOptionalString(raw['id'] ?? raw['_id']),
    businessName: businessName || 'Cliente sin nombre',
    fullName: asOptionalString(raw['fullName'] ?? raw['nombreCompleto']),
    firstName: asOptionalString(raw['firstName'] ?? raw['nombres']),
    lastName: asOptionalString(raw['lastName'] ?? raw['apellidos']),
    email: asOptionalString(raw['email'] ?? raw['correo']),
    phone: asOptionalString(raw['phone'] ?? raw['telefono'] ?? raw['celular']),
    address: asOptionalString(raw['address'] ?? raw['direccion']),
    documentNumber: docNum,
    ruc: docNum,
    primaryContact: asOptionalString(raw['primaryContact'] ?? raw['contactoPrincipal']),
    state,
    active: asBoolean(raw['active'] ?? raw['estado'], state === CLIENT_STATES.ACTIVE),
  };
};

export const validateClientList = (raw: unknown): Client[] => {
  if (!Array.isArray(raw)) {
    throw new Error('Formato de respuesta inesperado: se esperaba un arreglo de clientes');
  }
  return raw.map(validateClientPayload);
};

/**
 * Validador en ejecución para Agroquímicos
 */
export const validateAgrochemicalPayload = (raw: unknown): Agrochemical => {
  if (!isRecord(raw)) {
    throw new Error('Estructura de agroquímico inválida recibida del servidor');
  }

  return {
    id: asOptionalString(raw['id'] ?? raw['_id']),
    commercialName: asString(raw['commercialName'] ?? raw['nombreComercial'] ?? raw['nombre'], 'Sin nombre comercial'),
    activeIngredient: asString(raw['activeIngredient'] ?? raw['ingredienteActivo'], 'No especificado'),
    category: asOptionalString(raw['category'] ?? raw['categoria']) ?? 'OTHER',
    senasaRegistrationNumber: asOptionalString(raw['senasaRegistrationNumber'] ?? raw['registroSenasa']),
    registrationExpiry: asOptionalString(raw['registrationExpiry'] ?? raw['fechaVencimientoRegistro']),
    maxDose: asOptionalNumber(raw['maxDose'] ?? raw['dosisMaxima']),
    waitingPeriodDays: asOptionalNumber(raw['waitingPeriodDays'] ?? raw['periodoCarenciaDias'] ?? raw['carenciaDias']),
    manufacturer: asOptionalString(raw['manufacturer'] ?? raw['fabricante']),
    active: asBoolean(raw['active'] ?? raw['estado'], true),
  };
};

export const validateAgrochemicalList = (raw: unknown): Agrochemical[] => {
  if (!Array.isArray(raw)) {
    throw new Error('Formato de respuesta inesperado: se esperaba un arreglo de agroquímicos');
  }
  return raw.map(validateAgrochemicalPayload);
};

/**
 * Validador en ejecución para Productos
 */
export const validateProductPayload = (raw: unknown): Product => {
  if (!isRecord(raw)) {
    throw new Error('Estructura de producto inválida recibida del servidor');
  }

  return {
    id: asOptionalString(raw['id'] ?? raw['_id']),
    code: asOptionalString(raw['code'] ?? raw['codigo']),
    name: asOptionalString(raw['name'] ?? raw['nombre']),
    description: asOptionalString(raw['description'] ?? raw['descripcion']),
    category: asOptionalString(raw['category'] ?? raw['categoria']),
    unitPrice: asOptionalNumber(raw['unitPrice'] ?? raw['price'] ?? raw['precio']),
    currentStock: asOptionalNumber(raw['currentStock'] ?? raw['stock']),
    minimumStock: asOptionalNumber(raw['minimumStock'] ?? raw['stockMinimo']),
    unitMeasure: asOptionalString(raw['unitMeasure'] ?? raw['unit'] ?? raw['unidad']),
    origin: asOptionalString(raw['origin'] ?? raw['origen']),
    active: asBoolean(raw['active'] ?? raw['estado'], true),
  };
};

export const validateProductList = (raw: unknown): Product[] => {
  if (!Array.isArray(raw)) {
    throw new Error('Formato de respuesta inesperado: se esperaba un arreglo de productos');
  }
  return raw.map(validateProductPayload);
};

/**
 * Validador en ejecución para Pedidos
 */
export const validateOrderPayload = (raw: unknown): Order => {
  if (!isRecord(raw)) {
    throw new Error('Estructura de pedido inválida recibida del servidor');
  }

  const rawDetails = Array.isArray(raw['details'])
    ? raw['details']
    : Array.isArray(raw['detalles'])
    ? raw['detalles']
    : [];

  const details: OrderDetail[] = rawDetails.filter(isRecord).map((d) => ({
    productId: asString(d['productId'] ?? d['idProducto']),
    productCode: asString(d['productCode'] ?? d['codigoProducto']),
    productName: asString(d['productName'] ?? d['nombreProducto'] ?? d['productId'] ?? 'Producto'),
    unitMeasure: asString(
      d['unitMeasure'] ?? d['unidadMedida'] ?? d['productUnitMeasure'] ?? 'KG',
    ),
    unitPrice: asNumber(d['unitPrice'] ?? d['precioUnitario']),
    availableStock: asNumber(d['availableStock'] ?? d['stockDisponible']),
    quantity: asNumber(d['quantity'] ?? d['cantidad']),
  }));

  const idValue = raw['id'] ?? raw['_id'];
  return {
    id: asString(idValue ?? ''),
    orderNumber: asString(raw['orderNumber'] ?? raw['numeroPedido'] ?? ''),
    clientId: asString(raw['clientId'] ?? raw['customerId'] ?? raw['idCliente'] ?? ''),
    clientName: asString(
      raw['clientName'] ?? raw['customerBusinessName'] ?? raw['nombreCliente'] ?? '',
    ),
    orderDate: asString(raw['orderDate'] ?? raw['fechaPedido'] ?? ''),
    status: asOrderStatus(raw['status'] ?? raw['estado']),
    observations: asString(raw['observations'] ?? raw['remarks'] ?? raw['observaciones'] ?? ''),
    details,
    total: asNumber(raw['total'] ?? raw['montoTotal']),
    createdAt: asString(raw['createdAt'] ?? raw['fechaCreacion'] ?? new Date().toISOString()),
  };
};

export const validateOrderList = (raw: unknown): Order[] => {
  if (!Array.isArray(raw)) {
    throw new Error('Formato de respuesta inesperado: se esperaba un arreglo de pedidos');
  }
  return raw.map(validateOrderPayload);
};

/**
 * Validador para Catálogos Compartidos
 */
export const validateCatalogProduct = (raw: unknown): ProductCatalogItem => {
  if (!isRecord(raw)) throw new Error('Estructura de catálogo de producto inválida');
  return {
    id: asOptionalString(raw['id'] ?? raw['_id']),
    code: asOptionalString(raw['code'] ?? raw['codigo']),
    name: asOptionalString(raw['name'] ?? raw['nombre']),
    category: asOptionalString(raw['category'] ?? raw['categoria']),
    unitPrice: asOptionalNumber(raw['unitPrice'] ?? raw['precio']),
    currentStock: asOptionalNumber(raw['currentStock'] ?? raw['stock']),
    unitMeasure: asOptionalString(raw['unitMeasure'] ?? raw['unidad'] ?? 'KG'),
  };
};

export const validateCatalogAgrochemical = (raw: unknown): AgrochemicalCatalogItem => {
  if (!isRecord(raw)) throw new Error('Estructura de catálogo de agroquímico inválida');
  return {
    id: asOptionalString(raw['id'] ?? raw['_id']),
    commercialName: asString(raw['commercialName'] ?? raw['nombreComercial'], 'Sin nombre'),
    activeIngredient: asString(raw['activeIngredient'] ?? raw['ingredienteActivo'], 'Sin ingrediente activo'),
    category: asOptionalString(raw['category'] ?? raw['categoria']),
    maxDose: asOptionalNumber(raw['maxDose'] ?? raw['dosisMaxima']),
    active: asBoolean(raw['active'] ?? raw['estado'], true),
  };
};

export const validateCatalogClient = (raw: unknown): ClientCatalogItem => {
  if (!isRecord(raw)) throw new Error('Estructura de catálogo de cliente inválida');
  const rawState = asString(raw['state'] ?? raw['estado'] ?? CLIENT_STATES.ACTIVE).toUpperCase();
  const state =
    rawState === CLIENT_STATES.INACTIVE || rawState === CLIENT_STATES.LEGACY_INACTIVE
      ? CLIENT_STATES.INACTIVE
      : CLIENT_STATES.ACTIVE;

  return {
    id: asOptionalString(raw['id'] ?? raw['_id']),
    businessName: asOptionalString(raw['businessName'] ?? raw['razonSocial'] ?? raw['nombre']),
    fullName: asOptionalString(raw['fullName'] ?? raw['nombreCompleto']),
    firstName: asOptionalString(raw['firstName'] ?? raw['nombres']),
    lastName: asOptionalString(raw['lastName'] ?? raw['apellidos']),
    documentNumber: asOptionalString(raw['documentNumber'] ?? raw['ruc'] ?? raw['dni']),
    active: asBoolean(raw['active'] ?? raw['estado'], state === CLIENT_STATES.ACTIVE),
    state,
  };
};
