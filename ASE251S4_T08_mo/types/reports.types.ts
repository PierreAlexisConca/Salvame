/**
 * Tipos TypeScript para el módulo de reportes.
 * Soporta 4 entidades: Productos, Agroquímicos, Pedidos y Clientes.
 */

// ---------------------------------------------------------------------------
// Tipos de entidades para reportes
// ---------------------------------------------------------------------------

export type ReportEntityType = 'PRODUCTS' | 'AGROCHEMICALS' | 'ORDERS' | 'CUSTOMERS';

export interface ReportEntityConfig {
  type: ReportEntityType;
  title: string;
  icon: string;
  color: string;
}

// ---------------------------------------------------------------------------
// Estadísticas por entidad
// ---------------------------------------------------------------------------

export interface CategoryDistribution {
  category: string;
  count: number;
  percentage: number;
}

export interface MonthlyActivity {
  month: string;
  count: number;
}

export interface StateDistribution {
  active: number;
  inactive: number;
  totalActive?: number;
  totalInactive?: number;
}

// ---------------------------------------------------------------------------
// Estadísticas de PRODUCTOS
// ---------------------------------------------------------------------------

export interface ProductStatistics {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  productsAvailable: number; // stock > minimumStock
  productsLowStock: number; // stock > 0 && stock <= minimumStock
  productsOutOfStock: number; // stock === 0
  totalInventoryValue: number; // sum(unitPrice * currentStock)
  averagePrice: number;
  highestPricedProduct: {
    id: string;
    name: string;
    price: number;
  } | null;
  lowestPricedProduct: {
    id: string;
    name: string;
    price: number;
  } | null;
  byCategory: CategoryDistribution[];
  byOrigin: CategoryDistribution[];
  byMonth: MonthlyActivity[];
}

// ---------------------------------------------------------------------------
// Estadísticas de AGROQUÍMICOS
// ---------------------------------------------------------------------------

export interface AgrochemicalStatistics {
  totalAgrochemicals: number;
  activeAgrochemicals: number;
  inactiveAgrochemicals: number;
  byCategory: CategoryDistribution[];
  byManufacturer: CategoryDistribution[];
  expiringSoon: number; // vencen en los próximos 90 días
  expired: number; // ya vencidos
  averageMaxDose: number;
  averageWaitingPeriod: number;
  highestDoseProduct: {
    id: string;
    name: string;
    dose: number;
  } | null;
  longestWaitingPeriod: {
    id: string;
    name: string;
    days: number;
  } | null;
  byMonth: MonthlyActivity[];
}

// ---------------------------------------------------------------------------
// Estadísticas de PEDIDOS
// ---------------------------------------------------------------------------

export interface OrderStatistics {
  totalOrders: number;
  ordersByStatus: {
    pending: number;
    confirmed: number;
    inProcess: number;
    delivered: number;
    cancelled: number;
  };
  totalRevenue: number; // sum(total) de pedidos no cancelados
  averageOrderValue: number;
  totalTaxCollected: number; // sum(taxAmount)
  highestOrderValue: {
    id: number;
    orderNumber: string;
    total: number;
    customer: string;
  } | null;
  topCustomers: {
    customerId: string;
    customerName: string;
    orderCount: number;
    totalSpent: number;
  }[];
  byMonth: MonthlyActivity[];
  productsSold: number; // sum(quantity) de todos los detalles
  averageProductsPerOrder: number;
}

// ---------------------------------------------------------------------------
// Estadísticas de CLIENTES
// ---------------------------------------------------------------------------

export interface CustomerStatistics {
  totalCustomers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  byCustomerType: CategoryDistribution[];
  byCountry: CategoryDistribution[];
  byCity: CategoryDistribution[];
  byDocumentType: CategoryDistribution[];
  withOrders: number; // clientes que tienen al menos 1 pedido
  withoutOrders: number;
  averageOrdersPerCustomer: number;
  byMonth: MonthlyActivity[];
}

// ---------------------------------------------------------------------------
// Tipo unificado de estadísticas
// ---------------------------------------------------------------------------

export type EntityStatistics =
  | ProductStatistics
  | AgrochemicalStatistics
  | OrderStatistics
  | CustomerStatistics;

// ---------------------------------------------------------------------------
// Configuración de exportación
// ---------------------------------------------------------------------------

export type ExportFormat = 'PDF' | 'EXCEL' | 'CSV';

export interface ExportConfig {
  format: ExportFormat;
  entityType: ReportEntityType;
  entityName: string;
  includeDetails: boolean;
  includeStatistics: boolean;
}

// ---------------------------------------------------------------------------
// Resultados de exportación
// ---------------------------------------------------------------------------

export interface ExportResult {
  success: boolean;
  format: ExportFormat;
  fileName: string;
  filePath?: string;
  error?: string;
}
