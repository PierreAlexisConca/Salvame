/**
 * Servicio de exportación de reportes a Excel (.xlsx).
 * Soporta Productos, Agroquímicos, Pedidos y Clientes.
 */

import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Product, Agrochemical, Order, Customer } from '../../types';
import { ReportEntityType, ExportResult } from '../../types/reports.types';
import {
  calculateProductStatistics,
} from './product-statistics.service';
import {
  calculateAgrochemicalStatistics,
} from './agrochemical-statistics.service';
import {
  calculateOrderStatistics,
} from './order-statistics.service';
import {
  calculateCustomerStatistics,
} from './customer-statistics.service';

/** Resolves the cache directory across Expo FileSystem generations without `any`. */
function resolveCacheDirectory(): string {
  const module = FileSystem as typeof FileSystem & {
    Paths?: { cache?: { uri?: string } };
  };
  return module.Paths?.cache?.uri ?? FileSystem.cacheDirectory ?? '';
}

/**
 * Exporta un reporte Excel según el tipo de entidad.
 */
export async function exportToExcel(
  entityType: ReportEntityType,
  data: Product[] | Agrochemical[] | Order[] | Customer[],
  additionalData?: { orders?: Order[] }
): Promise<ExportResult> {
  try {
    if (!data || data.length === 0) {
      return {
        success: false,
        format: 'EXCEL',
        fileName: '',
        error: 'No hay datos disponibles para generar el reporte Excel.',
      };
    }

    const workbook = XLSX.utils.book_new();
    let fileName = '';

    switch (entityType) {
      case 'PRODUCTS':
        generateProductsExcel(workbook, data as Product[]);
        fileName = 'Reporte_Productos';
        break;
      case 'AGROCHEMICALS':
        generateAgrochemicalsExcel(workbook, data as Agrochemical[]);
        fileName = 'Reporte_Agroquimicos';
        break;
      case 'ORDERS':
        generateOrdersExcel(workbook, data as Order[]);
        fileName = 'Reporte_Pedidos';
        break;
      case 'CUSTOMERS':
        generateCustomersExcel(workbook, data as Customer[], additionalData?.orders);
        fileName = 'Reporte_Clientes';
        break;
      default:
        throw new Error('Tipo de entidad no soportado');
    }

    // Generar archivo Excel
    const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
    const filePath = `${resolveCacheDirectory()}/${fileName}_${Date.now()}.xlsx`;

    await FileSystem.writeAsStringAsync(filePath, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Compartir archivo
    await Sharing.shareAsync(filePath, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: `Compartir ${fileName}.xlsx`,
    });

    return {
      success: true,
      format: 'EXCEL',
      fileName: `${fileName}.xlsx`,
      filePath,
    };
  } catch (error: any) {
    return {
      success: false,
      format: 'EXCEL',
      fileName: '',
      error: error?.message || 'Error al generar el archivo Excel',
    };
  }
}

/**
 * Genera Excel para PRODUCTOS.
 */
function generateProductsExcel(workbook: XLSX.WorkBook, products: Product[]): void {
  const stats = calculateProductStatistics(products);
  const formattedDate = new Date().toLocaleString('es-PE');

  // Hoja 1: Resumen
  const summaryData = [
    ['REPORTE DE PRODUCTOS - SISTEMA AVSA'],
    ['Fecha de generación:', formattedDate],
    [''],
    ['RESUMEN EJECUTIVO'],
    ['Total de productos:', stats.totalProducts],
    ['Productos activos:', stats.activeProducts],
    ['Productos inactivos:', stats.inactiveProducts],
    ['Productos disponibles:', stats.productsAvailable],
    ['Productos con stock bajo:', stats.productsLowStock],
    ['Productos agotados:', stats.productsOutOfStock],
    ['Valor total del inventario (S/):', Number(stats.totalInventoryValue.toFixed(2))],
    ['Precio promedio (S/):', Number(stats.averagePrice.toFixed(2))],
  ];

  if (stats.highestPricedProduct) {
    summaryData.push([
      'Producto más caro:',
      stats.highestPricedProduct.name,
      `S/ ${stats.highestPricedProduct.price.toFixed(2)}`,
    ]);
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Resumen');

  // Hoja 2: Detalle de Productos
  const detailData = products.map((p) => ({
    'Código': p.code ?? '',
    'Producto': p.name ?? '',
    'Categoría': p.category ?? '',
    'Descripción': p.description ?? '',
    'Unidad de Medida': p.unitMeasure ?? '',
    'Precio Unitario': p.unitPrice ?? 0,
    'Stock Actual': p.currentStock ?? 0,
    'Stock Mínimo': p.minimumStock ?? 0,
    'Origen': p.origin ?? '',
    'Estado': p.active ? 'Activo' : 'Inactivo',
    'Fecha Creación': p.createdAt ?? '',
  }));

  const wsDetail = XLSX.utils.json_to_sheet(detailData);
  XLSX.utils.book_append_sheet(workbook, wsDetail, 'Detalle');

  // Hoja 3: Distribución por Categoría
  const categoryData = stats.byCategory.map((c) => ({
    'Categoría': c.category,
    'Cantidad': c.count,
    'Porcentaje (%)': c.percentage,
  }));

  const wsCategory = XLSX.utils.json_to_sheet(categoryData);
  XLSX.utils.book_append_sheet(workbook, wsCategory, 'Por Categoría');
}

/**
 * Genera Excel para AGROQUÍMICOS.
 */
function generateAgrochemicalsExcel(workbook: XLSX.WorkBook, agrochemicals: Agrochemical[]): void {
  const stats = calculateAgrochemicalStatistics(agrochemicals);
  const formattedDate = new Date().toLocaleString('es-PE');

  // Hoja 1: Resumen
  const summaryData = [
    ['REPORTE DE AGROQUÍMICOS - SISTEMA AVSA'],
    ['Fecha de generación:', formattedDate],
    [''],
    ['RESUMEN EJECUTIVO'],
    ['Total de agroquímicos:', stats.totalAgrochemicals],
    ['Agroquímicos activos:', stats.activeAgrochemicals],
    ['Agroquímicos inactivos:', stats.inactiveAgrochemicals],
    ['Por vencer (90 días):', stats.expiringSoon],
    ['Vencidos:', stats.expired],
    ['Dosis máxima promedio:', Number(stats.averageMaxDose.toFixed(2))],
    ['Periodo de espera promedio (días):', Math.round(stats.averageWaitingPeriod)],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Resumen');

  // Hoja 2: Detalle de Agroquímicos
  const detailData = agrochemicals.map((a) => ({
    'Nombre Comercial': a.commercialName ?? '',
    'Ingrediente Activo': a.activeIngredient ?? '',
    'Categoría': a.category ?? '',
    'Registro SENASA': a.senasaRegistrationNumber ?? '',
    'Fecha Vencimiento': a.registrationExpiry ?? '',
    'Dosis Máxima': a.maxDose ?? 0,
    'Periodo Espera (días)': a.waitingPeriodDays ?? 0,
    'Fabricante': a.manufacturer ?? '',
    'Estado': a.active ? 'Activo' : 'Inactivo',
    'Fecha Creación': a.createdAt ?? '',
  }));

  const wsDetail = XLSX.utils.json_to_sheet(detailData);
  XLSX.utils.book_append_sheet(workbook, wsDetail, 'Detalle');

  // Hoja 3: Distribución por Categoría
  const categoryData = stats.byCategory.map((c) => ({
    'Categoría': c.category,
    'Cantidad': c.count,
    'Porcentaje (%)': c.percentage,
  }));

  const wsCategory = XLSX.utils.json_to_sheet(categoryData);
  XLSX.utils.book_append_sheet(workbook, wsCategory, 'Por Categoría');
}

/**
 * Genera Excel para PEDIDOS.
 */
function generateOrdersExcel(workbook: XLSX.WorkBook, orders: Order[]): void {
  const stats = calculateOrderStatistics(orders);
  const formattedDate = new Date().toLocaleString('es-PE');

  // Hoja 1: Resumen
  const summaryData = [
    ['REPORTE DE PEDIDOS - SISTEMA AVSA'],
    ['Fecha de generación:', formattedDate],
    [''],
    ['RESUMEN EJECUTIVO'],
    ['Total de pedidos:', stats.totalOrders],
    ['Pendientes:', stats.ordersByStatus.pending],
    ['Confirmados:', stats.ordersByStatus.confirmed],
    ['En proceso:', stats.ordersByStatus.inProcess],
    ['Entregados:', stats.ordersByStatus.delivered],
    ['Cancelados:', stats.ordersByStatus.cancelled],
    ['Ingresos totales (S/):', Number(stats.totalRevenue.toFixed(2))],
    ['Valor promedio del pedido (S/):', Number(stats.averageOrderValue.toFixed(2))],
    ['Impuestos recaudados (S/):', Number(stats.totalTaxCollected.toFixed(2))],
    ['Productos vendidos:', stats.productsSold],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Resumen');

  // Hoja 2: Detalle de Pedidos
  const detailData = orders.map((o) => ({
    'N° Pedido': o.orderNumber ?? '',
    'Cliente': o.customerBusinessName ?? '',
    'Fecha Pedido': o.orderDate ?? '',
    'Fecha Entrega Estimada': o.estimatedDeliveryDate ?? '',
    'Estado': o.status ?? '',
    'Subtotal (S/)': o.subtotal ?? 0,
    'IGV (S/)': o.taxAmount ?? 0,
    'Total (S/)': o.total ?? 0,
    'Observaciones': o.remarks ?? '',
    'Fecha Creación': o.createdAt ?? '',
  }));

  const wsDetail = XLSX.utils.json_to_sheet(detailData);
  XLSX.utils.book_append_sheet(workbook, wsDetail, 'Detalle');

  // Hoja 3: Top Clientes
  if (stats.topCustomers.length > 0) {
    const topCustomersData = stats.topCustomers.map((c) => ({
      'Cliente': c.customerName,
      'Cantidad Pedidos': c.orderCount,
      'Total Gastado (S/)': Number(c.totalSpent.toFixed(2)),
    }));

    const wsTopCustomers = XLSX.utils.json_to_sheet(topCustomersData);
    XLSX.utils.book_append_sheet(workbook, wsTopCustomers, 'Top Clientes');
  }
}

/**
 * Genera Excel para CLIENTES.
 */
function generateCustomersExcel(
  workbook: XLSX.WorkBook,
  customers: Customer[],
  orders?: Order[]
): void {
  const stats = calculateCustomerStatistics(customers, orders);
  const formattedDate = new Date().toLocaleString('es-PE');

  // Hoja 1: Resumen
  const summaryData = [
    ['REPORTE DE CLIENTES - SISTEMA AVSA'],
    ['Fecha de generación:', formattedDate],
    [''],
    ['RESUMEN EJECUTIVO'],
    ['Total de clientes:', stats.totalCustomers],
    ['Clientes activos:', stats.activeCustomers],
    ['Clientes inactivos:', stats.inactiveCustomers],
    ['Clientes con pedidos:', stats.withOrders],
    ['Clientes sin pedidos:', stats.withoutOrders],
    ['Promedio de pedidos por cliente:', Number(stats.averageOrdersPerCustomer.toFixed(2))],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, wsSummary, 'Resumen');

  // Hoja 2: Detalle de Clientes
  const detailData = customers.map((c) => ({
    'Código': c.code ?? '',
    'Razón Social': c.businessName ?? '',
    'RUC': c.ruc ?? '',
    'Tipo Documento': c.documentType ?? '',
    'N° Documento': c.documentNumber ?? '',
    'País': c.country ?? '',
    'Ciudad': c.city ?? '',
    'Dirección': c.address ?? '',
    'Teléfono': c.phone ?? '',
    'Email': c.email ?? '',
    'Contacto Principal': c.primaryContact ?? '',
    'Tipo Cliente': c.customerType ?? '',
    'Estado': c.state === 'A' ? 'Activo' : 'Inactivo',
    'Fecha Creación': c.createdAt ?? '',
  }));

  const wsDetail = XLSX.utils.json_to_sheet(detailData);
  XLSX.utils.book_append_sheet(workbook, wsDetail, 'Detalle');

  // Hoja 3: Distribución por País
  const countryData = stats.byCountry.map((c) => ({
    'País': c.category,
    'Cantidad': c.count,
    'Porcentaje (%)': c.percentage,
  }));

  const wsCountry = XLSX.utils.json_to_sheet(countryData);
  XLSX.utils.book_append_sheet(workbook, wsCountry, 'Por País');
}
