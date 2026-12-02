/**
 * Contratos de la API analítica (`/api/v1/analytics`). Solo datos reales del backend.
 * Incluye identificadores propios en inglés conforme a las directrices de convención
 * y propiedades en español para mantener compatibilidad con los contratos externos del backend.
 */

import {
  AGROCHEMICAL_CATEGORY_VALUES as AGROCHEMICAL_CATEGORIES,
  ORDER_STATUSES,
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from '../../shared/types/domain.ts';

export { AGROCHEMICAL_CATEGORIES, ORDER_STATUSES, APPLICATION_STATUSES };
export type { ApplicationStatus };

export interface AnalyticsResponse<T> {
  status: string;
  timestamp: string;
  count: number;
  data: T[];
}

export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

/**
 * Filtros de consulta para la API analítica.
 * Contiene identificadores canónicos en inglés y alias de compatibilidad con backend.
 */
export interface AnalyticsFilters {
  // Canonical English identifiers
  year: number | '';
  month: number | '';
  fromDate: string;
  toDate: string;
  category: string;
  status: string;
  fieldName: string;

  // External API query parameter contract compatibility
  anio: number | '';
  mes: number | '';
  fechaDesde: string;
  fechaHasta: string;
  categoria: string;
  estado: string;
  campoNombre: string;
}

export const EMPTY_ANALYTICS_FILTERS: AnalyticsFilters = {
  year: '',
  month: '',
  fromDate: '',
  toDate: '',
  category: '',
  status: '',
  fieldName: '',
  anio: '',
  mes: '',
  fechaDesde: '',
  fechaHasta: '',
  categoria: '',
  estado: '',
  campoNombre: '',
};

export interface ManufacturerRanking {
  manufacturer?: string;
  totalProductsCount?: number;
  averageWithholdingDays?: number;
  averageMaxDosage?: number;

  // Backend contract fields
  fabricante: string;
  totalProductos: number;
  categoriasManejadas: string[];
  carenciaPromedioDias: number;
  dosisMaximaPromedio: number;
}

export interface AgrochemicalCategory {
  categoryName?: string;
  totalProductsCount?: number;
  averageDosagePerHectare?: number;
  averageWithholdingDays?: number;

  // Backend contract fields
  categoria: string;
  totalProductos: number;
  dosisPromedioHa: number;
  carenciaPromedioDias: number;
}

export interface SenasaExpiry {
  commercialName?: string;
  manufacturer?: string;
  category?: string;
  senasaRegistration?: string;
  expirationDate?: string;
  daysToExpiry?: number;
  alertStatus?: string;

  // Backend contract fields
  nombreComercial?: string;
  fabricante?: string;
  categoria?: string;
  registroSenasa?: string;
  fechaVencimiento?: string;
  diasParaVencer?: number;
  estadoAlerta?: string;
}

export interface ActiveIngredient {
  activeIngredientName?: string;
  totalFormulations?: number;
  totalCategories?: number;
  totalManufacturers?: number;
  averageWithholdingDays?: number;

  // Backend contract fields
  ingredienteActivo: string;
  totalFormulaciones: number;
  totalCategorias: number;
  totalFabricantes: number;
  carenciaPromedioDias: number;
}

export interface WithholdingPeriodByCategory {
  categoryName?: string;
  minimumWithholdingDays?: number;
  maximumWithholdingDays?: number;
  averageWithholdingDays?: number;
  totalProductsCount?: number;
  withholdingRange?: string;

  // Backend contract fields
  categoria: string;
  carenciaMinima: number;
  carenciaMaxima: number;
  carenciaPromedio: number;
  totalProductos: number;
  rangoCarencia?: string;
  range?: string;
}

export type CaretakerByCategory = WithholdingPeriodByCategory;

export interface DosageByType {
  categoryName?: string;
  minimumDosage?: number;
  maximumDosage?: number;
  averageDosage?: number;
  totalProductsCount?: number;
  unitOfMeasure?: string;

  // Backend contract fields
  categoria: string;
  dosisMinima: number;
  dosisMaxima: number;
  dosisPromedio: number;
  totalProductos: number;
  unidadMedida: string;
}

export interface FieldApplication {
  applicationNumber: string;
  fieldName: string;
  areaHectares: number;
  applicationDate: string;
  responsible: string;
  status: string;
  totalProducts: number;
  totalCost: number;
  temperatureCelsius?: number | null;
  humidityPercentage?: number | null;
}

export interface MostUsedAgrochemical {
  agrochemicalId: string;
  agrochemicalName: string;
  category: string;
  usageFrequency?: number;
  averageDosage?: number;
  totalHectares?: number;
  totalCostAmount?: number;
  unitMeasure: string;

  // Backend contract fields
  frecuenciaUso: number;
  dosisPromedio: number;
  hectareasTotales: number;
  costoTotal: number;
}

export interface ApplicationEfficiency {
  category: string;
  totalApplications?: number;
  averageDosage?: number;
  dosageDeviation?: number | null;
  averageCostPerHectare?: number;
  totalHectaresAmount?: number;

  // Backend contract fields
  numeroAplicaciones: number;
  dosisPromedio: number;
  desviacionDosis?: number | null;
  costoPromedioHa: number;
  hectareasTotales: number;
  costoTotal: number;
}

export interface FieldHistory {
  fieldName: string;
  totalApplicationsCount?: number;
  treatedHectares?: number;
  totalCostAmount?: number;
  firstApplicationDate?: string;
  lastApplicationDate?: string;
  distinctCategoriesCount?: number;

  // Backend contract fields
  totalAplicaciones: number;
  hectareasTratadas: number;
  costoTotal: number;
  primeraAplicacion: string;
  ultimaAplicacion: string;
  categoriasDiferentes: number;
}

export interface ProductCategorySummary {
  categoryName?: string;
  totalProductsCount?: number;
  totalInventoryStock?: number;
  totalInventoryValue?: number;
  averageUnitPrice?: number;
  lowStockProductsCount?: number;

  // Backend contract fields
  categoria: string;
  totalProductos: number;
  stockTotal: number;
  valorTotalInventario: number;
  precioPromedio: number;
  productosStockBajo: number;
}

export interface RestockAlert {
  id?: string;
  codigo?: string;
  nombre?: string;
  categoria?: string;
  precioUnitario?: number;
  stockActual?: number;
  stockMinimo?: number;
  deficitStock?: number;
  costoReabastecimientoEstimado?: number;
  nivelRiesgo?: string;
}

export interface TopStockProduct {
  id?: string;
  codigo?: string;
  nombre?: string;
  categoria?: string;
  origen?: string;
  stockActual?: number;
  stockMinimo?: number;
  precioUnitario?: number;
  valorStock?: number;
  participacion?: number;
  ranking?: number;
}

export interface ProductOrigin {
  originName?: string;
  totalProductsCount?: number;
  totalStockAmount?: number;
  totalStockValue?: number;
  averageUnitPrice?: number;
  marketSharePercentage?: number;

  // Backend contract fields
  origen: string;
  totalProductos: number;
  stockTotal: number;
  valorTotalStock: number;
  precioPromedio: number;
  participacion: number;
}

export interface InventoryRotation {
  id?: string;
  codigo?: string;
  nombre?: string;
  categoria?: string;
  stockActual?: number;
  entradas90Dias?: number;
  salidas90Dias?: number;
  valorSalidas90Dias?: number;
  rotacion?: number;
  clasificacionRotacion?: string;
  movimientos90Dias?: number;
  ultimoMovimiento?: string;
}

export interface StockMovement {
  productId?: string;
  code?: string;
  productName?: string;
  category?: string;
  inflows?: number;
  outflows?: number;

  // Backend contract fields
  codigo?: string;
  producto?: string;
  categoria?: string;
  entradas?: number;
  salidas?: number;
  valorEntradas?: number;
  valorSalidas?: number;
  valorNeto?: number;
  totalMovimientos?: number;
  ultimoMovimiento?: string;
  estadoBalance?: string;
}

export interface ClientKpi {
  totalClientsCount?: number;
  activeClientsCount?: number;
  inactiveClientsCount?: number;
  totalCountriesCount?: number;
  totalClientTypesCount?: number;
  activityRatePercentage?: number;

  // Backend contract fields
  totalClientes: number;
  clientesActivos: number;
  clientesInactivos: number;
  totalPaises: number;
  totalTiposCliente: number;
  tasaActividad: number;
}

export interface ClientCountry {
  countryName?: string;
  totalClientsCount?: number;

  // Backend contract fields
  pais: string;
  totalClientes: number;
}

export interface TopClientPotential {
  customerId?: string;
  codigo?: string;
  cliente?: string;
  pais?: string;
  ciudad?: string;
  tipoCliente?: string;
  totalPedidos?: number;
  montoTotalComprado?: number;
  ticketPromedio?: number;
  pedidosEntregados?: number;
  ultimoPedido?: string;
  diasDesdeUltimoPedido?: number;
  segmentoPotencial?: string;
  indicePotencial?: number;
}

export interface OrderByClient {
  customerId: string;
  codigo?: string;
  cliente?: string;
  pais?: string;
  ciudad?: string;
  totalPedidos: number;
  montoTotal: number;
  ticketPromedio: number;
  pedidosEntregados?: number;
  pedidosCancelados?: number;
  tasaCumplimiento: number;
  primerPedido?: string;
  ultimoPedido?: string;
}
