import {
  asNumber,
  asOptionalNumber,
  asOptionalString,
  isRecord,
} from '../../../shared/utils/runtimeValidators.ts';
import type {
  ActiveIngredient,
  AgrochemicalCategory,
  ApplicationEfficiency,
  ClientCountry,
  ClientKpi,
  DosageByType,
  FieldApplication,
  FieldHistory,
  InventoryRotation,
  ManufacturerRanking,
  MostUsedAgrochemical,
  OrderByClient,
  ProductCategorySummary,
  ProductOrigin,
  RestockAlert,
  SenasaExpiry,
  StockMovement,
  TopClientPotential,
  TopStockProduct,
  WithholdingPeriodByCategory,
} from '../types';

export type RawRecord = Record<string, unknown>;
export type ItemNormalizer<T> = (item: RawRecord, index: number) => T;

const pickFirst = (record: RawRecord, ...keys: string[]): unknown => {
  for (const key of keys) {
    const val = record[key];
    if (val !== undefined && val !== null) return val;
  }
  return undefined;
};

const pickString = (record: RawRecord, fallback: string, ...keys: string[]): string =>
  asOptionalString(pickFirst(record, ...keys)) ?? fallback;

const pickOptionalString = (record: RawRecord, ...keys: string[]): string | undefined =>
  asOptionalString(pickFirst(record, ...keys));

const pickNumber = (record: RawRecord, fallback: number, ...keys: string[]): number =>
  asNumber(pickFirst(record, ...keys), fallback);

const pickOptionalNumber = (record: RawRecord, ...keys: string[]): number | undefined =>
  asOptionalNumber(pickFirst(record, ...keys));

const pickStringArray = (record: RawRecord, ...keys: string[]): string[] => {
  const val = pickFirst(record, ...keys);
  if (!Array.isArray(val)) return [];
  return val
    .map((entry) => (typeof entry === 'string' ? entry.trim() : String(entry ?? '').trim()))
    .filter(Boolean);
};

export interface ExtractedEnvelope {
  status: string;
  timestamp: string;
  count: number;
  items: RawRecord[];
}

export const extractEnvelopePayload = (rawData: unknown): ExtractedEnvelope => {
  const now = new Date().toISOString();

  if (Array.isArray(rawData)) {
    const items = rawData.filter(isRecord);
    return { status: 'success', timestamp: now, count: items.length, items };
  }

  if (!isRecord(rawData)) {
    throw new Error('El servicio analítico devolvió una respuesta con formato inválido.');
  }

  const envelopeStatus = asOptionalString(rawData['status']) ?? 'success';
  const envelopeTimestamp = asOptionalString(rawData['timestamp']) ?? now;
  const rawPayload = pickFirst(rawData, 'data', 'records', 'items', 'results');

  let items: RawRecord[] = [];
  if (Array.isArray(rawPayload)) {
    items = rawPayload.filter(isRecord);
  } else if (isRecord(rawPayload)) {
    items = [rawPayload];
  } else if (rawPayload === undefined && !('data' in rawData) && !('records' in rawData)) {
    const keys = Object.keys(rawData).filter((k) => k !== 'status' && k !== 'timestamp' && k !== 'count');
    if (keys.length > 0 && !('detail' in rawData)) {
      items = [rawData];
    }
  }

  const count = asOptionalNumber(rawData['count']) ?? items.length;
  return {
    status: envelopeStatus,
    timestamp: envelopeTimestamp,
    count,
    items,
  };
};

export const normalizeManufacturerRanking: ItemNormalizer<ManufacturerRanking> = (item) => ({
  fabricante: pickString(item, 'Sin fabricante', 'fabricante', 'manufacturer'),
  totalProductos: pickNumber(item, 0, 'totalProductos', 'total_products', 'totalProductsCount'),
  categoriasManejadas: pickStringArray(item, 'categoriasManejadas', 'managed_categories', 'managedCategories'),
  carenciaPromedioDias: pickNumber(item, 0, 'carenciaPromedioDias', 'average_waiting_days', 'averageWithholdingDays'),
  dosisMaximaPromedio: pickNumber(item, 0, 'dosisMaximaPromedio', 'average_maximum_dose', 'averageMaxDosage'),
});

export const normalizeAgrochemicalCategory: ItemNormalizer<AgrochemicalCategory> = (item) => ({
  categoria: pickString(item, 'Sin categoría', 'categoria', 'category', 'categoryName'),
  totalProductos: pickNumber(item, 0, 'totalProductos', 'total_products', 'totalProductsCount'),
  dosisPromedioHa: pickNumber(item, 0, 'dosisPromedioHa', 'average_dose_per_hectare', 'averageDosagePerHectare'),
  carenciaPromedioDias: pickNumber(item, 0, 'carenciaPromedioDias', 'average_waiting_days', 'averageWithholdingDays'),
});

export const normalizeSenasaExpiry: ItemNormalizer<SenasaExpiry> = (item) => ({
  nombreComercial: pickString(item, 'Sin nombre', 'nombreComercial', 'commercialName', 'commercial_name'),
  fabricante: pickOptionalString(item, 'fabricante', 'manufacturer'),
  categoria: pickOptionalString(item, 'categoria', 'category'),
  registroSenasa: pickOptionalString(item, 'registroSenasa', 'senasaRegistration', 'senasa_registration'),
  fechaVencimiento: pickOptionalString(item, 'fechaVencimiento', 'expirationDate', 'expiration_date'),
  diasParaVencer: pickNumber(item, 0, 'diasParaVencer', 'daysToExpire', 'days_to_expiration', 'daysToExpiry'),
  estadoAlerta: pickOptionalString(item, 'estadoAlerta', 'alertStatus', 'alert_status'),
});

export const normalizeActiveIngredient: ItemNormalizer<ActiveIngredient> = (item) => ({
  ingredienteActivo: pickString(
    item,
    'Sin ingrediente',
    'ingredienteActivo',
    'activeIngredient',
    'active_ingredient',
    'activeIngredientName',
  ),
  totalFormulaciones: pickNumber(item, 0, 'totalFormulaciones', 'total_formulations', 'totalFormulations'),
  totalCategorias: pickNumber(item, 0, 'totalCategorias', 'total_categories', 'totalCategories'),
  totalFabricantes: pickNumber(item, 0, 'totalFabricantes', 'total_manufacturers', 'totalManufacturers'),
  carenciaPromedioDias: pickNumber(item, 0, 'carenciaPromedioDias', 'average_waiting_days', 'averageWithholdingDays'),
});

export const normalizeWithholdingPeriod: ItemNormalizer<WithholdingPeriodByCategory> = (item) => {
  const minDays = pickNumber(item, 0, 'carenciaMinima', 'minimum_waiting_period', 'minimumWithholdingDays');
  const maxDays = pickNumber(item, 0, 'carenciaMaxima', 'maximum_waiting_period', 'maximumWithholdingDays');
  return {
    categoria: pickString(item, 'Sin categoría', 'categoria', 'category', 'categoryName'),
    carenciaMinima: minDays,
    carenciaMaxima: maxDays,
    carenciaPromedio: pickNumber(item, 0, 'carenciaPromedio', 'average_waiting_period', 'averageWithholdingDays'),
    totalProductos: pickNumber(item, 0, 'totalProductos', 'total_products', 'totalProductsCount'),
    rangoCarencia:
      pickOptionalString(item, 'rangoCarencia', 'waiting_period_range', 'withholdingRange', 'range') ??
      `${minDays} - ${maxDays} días`,
  };
};

export const normalizeDosageByType: ItemNormalizer<DosageByType> = (item) => ({
  categoria: pickString(item, 'Sin categoría', 'categoria', 'category', 'categoryName'),
  dosisMinima: pickNumber(item, 0, 'dosisMinima', 'minimum_dose', 'minimumDosage'),
  dosisMaxima: pickNumber(item, 0, 'dosisMaxima', 'maximum_dose', 'maximumDosage'),
  dosisPromedio: pickNumber(item, 0, 'dosisPromedio', 'average_dose', 'averageDosage'),
  totalProductos: pickNumber(item, 0, 'totalProductos', 'total_products', 'totalProductsCount'),
  unidadMedida: pickString(item, '', 'unidadMedida', 'unit_of_measure', 'unitOfMeasure'),
});

export const normalizeFieldApplication: ItemNormalizer<FieldApplication> = (item, index) => ({
  applicationNumber: pickString(item, `APP-${index + 1}`, 'applicationNumber', 'application_number'),
  fieldName: pickString(item, 'Sin campo', 'fieldName', 'field_name'),
  areaHectares: pickNumber(item, 0, 'areaHectares', 'area_hectares'),
  applicationDate: pickString(item, '', 'applicationDate', 'application_date'),
  responsible: pickString(item, '—', 'responsible'),
  status: pickString(item, '—', 'status'),
  totalProducts: pickNumber(item, 0, 'totalProducts', 'total_products'),
  totalCost: pickNumber(item, 0, 'totalCost', 'total_cost'),
  temperatureCelsius: pickOptionalNumber(item, 'temperatureCelsius', 'temperature_celsius') ?? null,
  humidityPercentage: pickOptionalNumber(item, 'humidityPercentage', 'humidity_percentage') ?? null,
});

export const normalizeMostUsedAgrochemical: ItemNormalizer<MostUsedAgrochemical> = (item, index) => ({
  agrochemicalId: pickString(item, `agro-${index}`, 'agrochemicalId', 'agrochemical_id'),
  agrochemicalName: pickString(item, 'Agroquímico', 'agrochemicalName', 'agrochemical_name'),
  category: pickString(item, 'Sin categoría', 'category', 'categoria'),
  frecuenciaUso: pickNumber(item, 0, 'frecuenciaUso', 'usage_frequency', 'usageFrequency'),
  dosisPromedio: pickNumber(item, 0, 'dosisPromedio', 'average_dose', 'averageDosage'),
  hectareasTotales: pickNumber(item, 0, 'hectareasTotales', 'total_hectares', 'totalHectares'),
  costoTotal: pickNumber(item, 0, 'costoTotal', 'total_cost', 'totalCostAmount'),
  unitMeasure: pickString(item, '', 'unitMeasure', 'unit_measure'),
});

export const normalizeApplicationEfficiency: ItemNormalizer<ApplicationEfficiency> = (item) => ({
  category: pickString(item, 'Sin categoría', 'category', 'categoria'),
  numeroAplicaciones: pickNumber(item, 0, 'numeroAplicaciones', 'application_count', 'totalApplications'),
  dosisPromedio: pickNumber(item, 0, 'dosisPromedio', 'average_dose', 'averageDosage'),
  desviacionDosis: pickOptionalNumber(item, 'desviacionDosis', 'dose_deviation', 'dosageDeviation') ?? null,
  costoPromedioHa: pickNumber(item, 0, 'costoPromedioHa', 'average_cost_per_hectare', 'averageCostPerHectare'),
  hectareasTotales: pickNumber(item, 0, 'hectareasTotales', 'total_hectares', 'totalHectaresAmount'),
  costoTotal: pickNumber(item, 0, 'costoTotal', 'total_cost'),
});

export const normalizeFieldHistory: ItemNormalizer<FieldHistory> = (item) => ({
  fieldName: pickString(item, 'Sin campo', 'fieldName', 'field_name'),
  totalAplicaciones: pickNumber(item, 0, 'totalAplicaciones', 'total_applications', 'totalApplicationsCount'),
  hectareasTratadas: pickNumber(item, 0, 'hectareasTratadas', 'treated_hectares', 'treatedHectares'),
  costoTotal: pickNumber(item, 0, 'costoTotal', 'total_cost', 'totalCostAmount'),
  primeraAplicacion: pickString(item, '', 'primeraAplicacion', 'first_application', 'firstApplicationDate'),
  ultimaAplicacion: pickString(item, '', 'ultimaAplicacion', 'last_application', 'lastApplicationDate'),
  categoriasDiferentes: pickNumber(item, 0, 'categoriasDiferentes', 'distinct_categories', 'distinctCategoriesCount'),
});

export const normalizeProductCategorySummary: ItemNormalizer<ProductCategorySummary> = (item) => ({
  categoria: pickString(item, 'Sin categoría', 'categoria', 'category', 'categoryName'),
  totalProductos: pickNumber(item, 0, 'totalProductos', 'total_products', 'totalProductsCount'),
  stockTotal: pickNumber(item, 0, 'stockTotal', 'total_stock', 'totalInventoryStock'),
  valorTotalInventario: pickNumber(item, 0, 'valorTotalInventario', 'total_inventory_value', 'totalInventoryValue'),
  precioPromedio: pickNumber(item, 0, 'precioPromedio', 'average_price', 'averageUnitPrice'),
  productosStockBajo: pickNumber(item, 0, 'productosStockBajo', 'low_stock_products', 'lowStockProductsCount'),
});

export const normalizeRestockAlert: ItemNormalizer<RestockAlert> = (item, index) => ({
  id: pickOptionalString(item, 'id', '_id') ?? `alert-${index}`,
  codigo: pickOptionalString(item, 'codigo', 'code'),
  nombre: pickOptionalString(item, 'nombre', 'name') ?? 'Producto sin nombre',
  categoria: pickOptionalString(item, 'categoria', 'category'),
  precioUnitario: pickNumber(item, 0, 'precioUnitario', 'unit_price', 'unitPrice'),
  stockActual: pickNumber(item, 0, 'stockActual', 'current_stock', 'currentStock'),
  stockMinimo: pickNumber(item, 0, 'stockMinimo', 'minimum_stock', 'minimumStock'),
  deficitStock: pickNumber(item, 0, 'deficitStock', 'stock_deficit'),
  costoReabastecimientoEstimado: pickNumber(item, 0, 'costoReabastecimientoEstimado', 'estimated_restock_cost'),
  nivelRiesgo: pickOptionalString(item, 'nivelRiesgo', 'risk_level'),
});

export const normalizeTopStockProduct: ItemNormalizer<TopStockProduct> = (item, index) => ({
  id: pickOptionalString(item, 'id', '_id') ?? `top-stock-${index}`,
  codigo: pickOptionalString(item, 'codigo', 'code'),
  nombre: pickOptionalString(item, 'nombre', 'name') ?? 'Producto sin nombre',
  categoria: pickOptionalString(item, 'categoria', 'category'),
  origen: pickOptionalString(item, 'origen', 'origin'),
  stockActual: pickNumber(item, 0, 'stockActual', 'current_stock', 'currentStock'),
  stockMinimo: pickNumber(item, 0, 'stockMinimo', 'minimum_stock', 'minimumStock'),
  precioUnitario: pickNumber(item, 0, 'precioUnitario', 'unit_price', 'unitPrice'),
  valorStock: pickNumber(item, 0, 'valorStock', 'stock_value'),
  participacion: pickNumber(item, 0, 'participacion', 'participation'),
  ranking: pickNumber(item, index + 1, 'ranking'),
});

export const normalizeProductOrigin: ItemNormalizer<ProductOrigin> = (item) => ({
  origen: pickString(item, 'Sin origen', 'origen', 'origin', 'originName'),
  totalProductos: pickNumber(item, 0, 'totalProductos', 'total_products', 'totalProductsCount'),
  stockTotal: pickNumber(item, 0, 'stockTotal', 'total_stock', 'totalStockAmount'),
  valorTotalStock: pickNumber(item, 0, 'valorTotalStock', 'total_stock_value', 'totalStockValue'),
  precioPromedio: pickNumber(item, 0, 'precioPromedio', 'average_price', 'averageUnitPrice'),
  participacion: pickNumber(item, 0, 'participacion', 'participation', 'marketSharePercentage'),
});

export const normalizeInventoryRotation: ItemNormalizer<InventoryRotation> = (item, index) => ({
  id: pickOptionalString(item, 'id', '_id') ?? `rot-${index}`,
  codigo: pickOptionalString(item, 'codigo', 'code'),
  nombre: pickOptionalString(item, 'nombre', 'name') ?? 'Producto sin nombre',
  categoria: pickOptionalString(item, 'categoria', 'category'),
  stockActual: pickNumber(item, 0, 'stockActual', 'current_stock', 'currentStock'),
  entradas90Dias: pickNumber(item, 0, 'entradas90Dias', 'entries_last_90_days'),
  salidas90Dias: pickNumber(item, 0, 'salidas90Dias', 'exits_last_90_days'),
  valorSalidas90Dias: pickNumber(item, 0, 'valorSalidas90Dias', 'exits_value_last_90_days'),
  rotacion: pickNumber(item, 0, 'rotacion', 'turnover'),
  clasificacionRotacion: pickOptionalString(item, 'clasificacionRotacion', 'turnover_classification'),
  movimientos90Dias: pickNumber(item, 0, 'movimientos90Dias', 'movements_last_90_days'),
  ultimoMovimiento: pickOptionalString(item, 'ultimoMovimiento', 'last_movement'),
});

export const normalizeStockMovement: ItemNormalizer<StockMovement> = (item, index) => ({
  productId: pickOptionalString(item, 'productId', 'product_id', 'id') ?? `mov-${index}`,
  codigo: pickOptionalString(item, 'codigo', 'code'),
  producto: pickOptionalString(item, 'producto', 'product', 'productName', 'nombre') ?? 'Producto sin nombre',
  categoria: pickOptionalString(item, 'categoria', 'category'),
  entradas: pickNumber(item, 0, 'entradas', 'entries', 'inflows'),
  salidas: pickNumber(item, 0, 'salidas', 'exits', 'outflows'),
  valorEntradas: pickNumber(item, 0, 'valorEntradas', 'entries_value'),
  valorSalidas: pickNumber(item, 0, 'valorSalidas', 'exits_value'),
  valorNeto: pickNumber(item, 0, 'valorNeto', 'net_value'),
  totalMovimientos: pickNumber(item, 0, 'totalMovimientos', 'total_movements'),
  ultimoMovimiento: pickOptionalString(item, 'ultimoMovimiento', 'last_movement'),
  estadoBalance: pickOptionalString(item, 'estadoBalance', 'balance_status'),
});

export const normalizeClientKpi: ItemNormalizer<ClientKpi> = (item) => ({
  totalClientes: pickNumber(item, 0, 'totalClientes', 'totalCustomers', 'total_customers', 'totalClientsCount'),
  clientesActivos: pickNumber(item, 0, 'clientesActivos', 'active_customers', 'activeClientsCount'),
  clientesInactivos: pickNumber(item, 0, 'clientesInactivos', 'inactive_customers', 'inactiveClientsCount'),
  totalPaises: pickNumber(item, 0, 'totalPaises', 'total_countries', 'totalCountriesCount'),
  totalTiposCliente: pickNumber(item, 0, 'totalTiposCliente', 'total_customer_types', 'totalClientTypesCount'),
  tasaActividad: pickNumber(item, 0, 'tasaActividad', 'activity_rate', 'activityRatePercentage'),
});

export const normalizeClientCountry: ItemNormalizer<ClientCountry> = (item) => ({
  pais: pickString(item, 'Sin país', 'pais', 'country', 'countryName'),
  totalClientes: pickNumber(item, 0, 'totalClientes', 'totalCustomers', 'total_customers', 'totalClientsCount'),
});

export const normalizeOrderByClient: ItemNormalizer<OrderByClient> = (item, index) => ({
  customerId: pickString(item, `client-${index}`, 'customerId', 'customer_id', 'id'),
  codigo: pickOptionalString(item, 'codigo', 'code'),
  cliente: pickOptionalString(item, 'cliente', 'customer', 'businessName') ?? 'Cliente sin nombre',
  pais: pickOptionalString(item, 'pais', 'country'),
  ciudad: pickOptionalString(item, 'ciudad', 'city'),
  totalPedidos: pickNumber(item, 0, 'totalPedidos', 'total_orders'),
  montoTotal: pickNumber(item, 0, 'montoTotal', 'total_amount'),
  ticketPromedio: pickNumber(item, 0, 'ticketPromedio', 'average_ticket'),
  pedidosEntregados: pickNumber(item, 0, 'pedidosEntregados', 'delivered_orders'),
  pedidosCancelados: pickNumber(item, 0, 'pedidosCancelados', 'cancelled_orders'),
  tasaCumplimiento: pickNumber(item, 0, 'tasaCumplimiento', 'fulfillment_rate'),
  primerPedido: pickOptionalString(item, 'primerPedido', 'first_order'),
  ultimoPedido: pickOptionalString(item, 'ultimoPedido', 'last_order'),
});

export const normalizeTopClientPotential: ItemNormalizer<TopClientPotential> = (item, index) => ({
  customerId: pickString(item, `top-client-${index}`, 'customerId', 'customer_id', 'id'),
  codigo: pickOptionalString(item, 'codigo', 'code'),
  cliente: pickOptionalString(item, 'cliente', 'customer', 'businessName') ?? 'Cliente sin nombre',
  pais: pickOptionalString(item, 'pais', 'country'),
  ciudad: pickOptionalString(item, 'ciudad', 'city'),
  tipoCliente: pickOptionalString(item, 'tipoCliente', 'customerType', 'customer_type'),
  totalPedidos: pickNumber(item, 0, 'totalPedidos', 'total_orders'),
  montoTotalComprado: pickNumber(item, 0, 'montoTotalComprado', 'total_amount_purchased'),
  ticketPromedio: pickNumber(item, 0, 'ticketPromedio', 'average_ticket'),
  pedidosEntregados: pickNumber(item, 0, 'pedidosEntregados', 'delivered_orders'),
  ultimoPedido: pickOptionalString(item, 'ultimoPedido', 'last_order'),
  diasDesdeUltimoPedido: pickNumber(item, 0, 'diasDesdeUltimoPedido', 'days_since_last_order'),
  segmentoPotencial: pickOptionalString(item, 'segmentoPotencial', 'potential_segment'),
  indicePotencial: pickNumber(item, 0, 'indicePotencial', 'potential_index'),
});
