/**
 * Servicio de exportación de reportes a CSV.
 * Soporta Productos, Agroquímicos, Pedidos y Clientes.
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Product, Agrochemical, Order, Customer } from '../../types';
import { ReportEntityType, ExportResult } from '../../types/reports.types';

/** Resolves the cache directory across Expo FileSystem generations without `any`. */
function resolveCacheDirectory(): string {
  const module = FileSystem as typeof FileSystem & {
    Paths?: { cache?: { uri?: string } };
  };
  return module.Paths?.cache?.uri ?? FileSystem.cacheDirectory ?? '';
}

/**
 * Escapa caracteres especiales en celdas CSV.
 */
function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Exporta un reporte CSV según el tipo de entidad.
 */
export async function exportToCSV(
  entityType: ReportEntityType,
  data: Product[] | Agrochemical[] | Order[] | Customer[]
): Promise<ExportResult> {
  try {
    if (!data || data.length === 0) {
      return {
        success: false,
        format: 'CSV',
        fileName: '',
        error: 'No hay datos disponibles para generar el reporte CSV.',
      };
    }

    let csvContent = '';
    let fileName = '';

    switch (entityType) {
      case 'PRODUCTS':
        csvContent = generateProductsCSV(data as Product[]);
        fileName = 'Reporte_Productos';
        break;
      case 'AGROCHEMICALS':
        csvContent = generateAgrochemicalsCSV(data as Agrochemical[]);
        fileName = 'Reporte_Agroquimicos';
        break;
      case 'ORDERS':
        csvContent = generateOrdersCSV(data as Order[]);
        fileName = 'Reporte_Pedidos';
        break;
      case 'CUSTOMERS':
        csvContent = generateCustomersCSV(data as Customer[]);
        fileName = 'Reporte_Clientes';
        break;
      default:
        throw new Error('Tipo de entidad no soportado');
    }

    // Agregar BOM UTF-8 para compatibilidad con Excel
    const contentWithBOM = '\uFEFF' + csvContent;
    const filePath = `${resolveCacheDirectory()}/${fileName}_${Date.now()}.csv`;

    await FileSystem.writeAsStringAsync(filePath, contentWithBOM, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    // Compartir archivo
    await Sharing.shareAsync(filePath, {
      mimeType: 'text/csv',
      dialogTitle: `Compartir ${fileName}.csv`,
    });

    return {
      success: true,
      format: 'CSV',
      fileName: `${fileName}.csv`,
      filePath,
    };
  } catch (error: any) {
    return {
      success: false,
      format: 'CSV',
      fileName: '',
      error: error?.message || 'Error al generar el archivo CSV',
    };
  }
}

/**
 * Genera CSV para PRODUCTOS.
 */
function generateProductsCSV(products: Product[]): string {
  const headers = [
    'Código',
    'Producto',
    'Categoría',
    'Descripción',
    'Unidad de Medida',
    'Precio Unitario',
    'Stock Actual',
    'Stock Mínimo',
    'Origen',
    'Estado',
    'Fecha Creación',
  ];

  const rows = products.map((p) => [
    escapeCsvCell(p.code),
    escapeCsvCell(p.name),
    escapeCsvCell(p.category),
    escapeCsvCell(p.description),
    escapeCsvCell(p.unitMeasure),
    escapeCsvCell((p.unitPrice ?? 0).toFixed(2)),
    escapeCsvCell(p.currentStock ?? 0),
    escapeCsvCell(p.minimumStock ?? 0),
    escapeCsvCell(p.origin),
    escapeCsvCell(p.active ? 'Activo' : 'Inactivo'),
    escapeCsvCell(p.createdAt),
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

/**
 * Genera CSV para AGROQUÍMICOS.
 */
function generateAgrochemicalsCSV(agrochemicals: Agrochemical[]): string {
  const headers = [
    'Nombre Comercial',
    'Ingrediente Activo',
    'Categoría',
    'Registro SENASA',
    'Fecha Vencimiento',
    'Dosis Máxima',
    'Periodo Espera (días)',
    'Fabricante',
    'Estado',
    'Fecha Creación',
  ];

  const rows = agrochemicals.map((a) => [
    escapeCsvCell(a.commercialName),
    escapeCsvCell(a.activeIngredient),
    escapeCsvCell(a.category),
    escapeCsvCell(a.senasaRegistrationNumber),
    escapeCsvCell(a.registrationExpiry),
    escapeCsvCell((a.maxDose ?? 0).toFixed(2)),
    escapeCsvCell(a.waitingPeriodDays ?? 0),
    escapeCsvCell(a.manufacturer),
    escapeCsvCell(a.active ? 'Activo' : 'Inactivo'),
    escapeCsvCell(a.createdAt),
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

/**
 * Genera CSV para PEDIDOS.
 */
function generateOrdersCSV(orders: Order[]): string {
  const headers = [
    'N° Pedido',
    'Cliente',
    'Fecha Pedido',
    'Fecha Entrega Estimada',
    'Estado',
    'Subtotal',
    'IGV',
    'Total',
    'Observaciones',
    'Fecha Creación',
  ];

  const rows = orders.map((o) => [
    escapeCsvCell(o.orderNumber),
    escapeCsvCell(o.customerBusinessName),
    escapeCsvCell(o.orderDate),
    escapeCsvCell(o.estimatedDeliveryDate),
    escapeCsvCell(o.status),
    escapeCsvCell((o.subtotal ?? 0).toFixed(2)),
    escapeCsvCell((o.taxAmount ?? 0).toFixed(2)),
    escapeCsvCell((o.total ?? 0).toFixed(2)),
    escapeCsvCell(o.remarks),
    escapeCsvCell(o.createdAt),
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}

/**
 * Genera CSV para CLIENTES.
 */
function generateCustomersCSV(customers: Customer[]): string {
  const headers = [
    'Código',
    'Razón Social',
    'RUC',
    'Tipo Documento',
    'N° Documento',
    'País',
    'Ciudad',
    'Dirección',
    'Teléfono',
    'Email',
    'Contacto Principal',
    'Tipo Cliente',
    'Estado',
    'Fecha Creación',
  ];

  const rows = customers.map((c) => [
    escapeCsvCell(c.code),
    escapeCsvCell(c.businessName),
    escapeCsvCell(c.ruc),
    escapeCsvCell(c.documentType),
    escapeCsvCell(c.documentNumber),
    escapeCsvCell(c.country),
    escapeCsvCell(c.city),
    escapeCsvCell(c.address),
    escapeCsvCell(c.phone),
    escapeCsvCell(c.email),
    escapeCsvCell(c.primaryContact),
    escapeCsvCell(c.customerType),
    escapeCsvCell(c.state === 'A' ? 'Activo' : 'Inactivo'),
    escapeCsvCell(c.createdAt),
  ]);

  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}
