/**
 * Servicio de exportación de reportes a PDF.
 * Soporta Productos, Agroquímicos, Pedidos y Clientes.
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { colors } from '../../constants/colors';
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

/**
 * Exporta un reporte PDF según el tipo de entidad.
 */
export async function exportToPDF(
  entityType: ReportEntityType,
  data: Product[] | Agrochemical[] | Order[] | Customer[],
  additionalData?: { orders?: Order[] }
): Promise<ExportResult> {
  try {
    if (!data || data.length === 0) {
      return {
        success: false,
        format: 'PDF',
        fileName: '',
        error: 'No hay datos disponibles para generar el reporte PDF.',
      };
    }

    let html = '';
    let fileName = '';

    switch (entityType) {
      case 'PRODUCTS':
        html = generateProductsPDF(data as Product[]);
        fileName = 'Reporte_Productos';
        break;
      case 'AGROCHEMICALS':
        html = generateAgrochemicalsPDF(data as Agrochemical[]);
        fileName = 'Reporte_Agroquimicos';
        break;
      case 'ORDERS':
        html = generateOrdersPDF(data as Order[]);
        fileName = 'Reporte_Pedidos';
        break;
      case 'CUSTOMERS':
        html = generateCustomersPDF(data as Customer[], additionalData?.orders);
        fileName = 'Reporte_Clientes';
        break;
      default:
        throw new Error('Tipo de entidad no soportado');
    }

    const { uri } = await Print.printToFileAsync({ html });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Compartir ${fileName}.pdf`,
      });
    }

    return {
      success: true,
      format: 'PDF',
      fileName: `${fileName}.pdf`,
      filePath: uri,
    };
  } catch (error: any) {
    return {
      success: false,
      format: 'PDF',
      fileName: '',
      error: error?.message || 'Error al generar el PDF',
    };
  }
}

/**
 * Estilos CSS centralizados para la exportación de reportes PDF.
 * Sustituye colores literales por tokens compartidos de constants/colors.
 */
function getPdfStyles(accentColor: string): string {
  return `
    body { font-family: Arial, sans-serif; padding: 20px; }
    h1 { color: ${colors.slateTextHeading}; font-size: 24px; margin-bottom: 10px; }
    h2 { color: ${colors.slateTextSecondary}; font-size: 18px; margin-top: 20px; }
    .header { border-bottom: 3px solid ${accentColor}; padding-bottom: 10px; margin-bottom: 20px; }
    .date { color: ${colors.slateTextMuted}; font-size: 12px; margin-bottom: 20px; }
    .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 30px; }
    .stat-box { background: ${colors.slateBgAlt}; padding: 12px; border-radius: 8px; border-left: 4px solid ${accentColor}; }
    .stat-value { font-size: 28px; font-weight: bold; color: ${colors.slateTextDark}; }
    .stat-label { font-size: 12px; color: ${colors.slateTextMuted}; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: ${colors.slateTextHeading}; color: white; padding: 10px; text-align: left; font-size: 12px; }
    td { padding: 8px; border-bottom: 1px solid ${colors.slateBorderLight}; font-size: 11px; }
    tr:nth-child(even) { background: ${colors.slateBgLight}; }
  `;
}

/**
 * Genera HTML para reporte de PRODUCTOS.
 */
function generateProductsPDF(products: Product[]): string {
  const stats = calculateProductStatistics(products);
  const formattedDate = new Date().toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rowsHTML = products
    .slice(0, 100) // Limitar a 100 para no sobrecargar el PDF
    .map(
      (p) => `
      <tr>
        <td>${p.code ?? ''}</td>
        <td>${p.name ?? ''}</td>
        <td>${p.category ?? ''}</td>
        <td>S/ ${(p.unitPrice ?? 0).toFixed(2)}</td>
        <td>${p.currentStock ?? 0}</td>
        <td>${p.active ? 'Activo' : 'Inactivo'}</td>
      </tr>
    `
    )
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          ${getPdfStyles(colors.bluePrimary)}
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Sistema AVSA - Reporte de Productos</h1>
          <p class="date">Generado el: ${formattedDate}</p>
        </div>
        
        <h2>Resumen Ejecutivo</h2>
        <div class="stats">
          <div class="stat-box">
            <div class="stat-value">${stats.totalProducts}</div>
            <div class="stat-label">Total Productos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.productsAvailable}</div>
            <div class="stat-label">Disponibles</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.productsLowStock}</div>
            <div class="stat-label">Stock Bajo</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.productsOutOfStock}</div>
            <div class="stat-label">Agotados</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">S/ ${stats.totalInventoryValue.toFixed(2)}</div>
            <div class="stat-label">Valor Total Inventario</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">S/ ${stats.averagePrice.toFixed(2)}</div>
            <div class="stat-label">Precio Promedio</div>
          </div>
        </div>

        <h2>Detalle de Productos (Primeros 100)</h2>
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * Genera HTML para reporte de AGROQUÍMICOS.
 */
function generateAgrochemicalsPDF(agrochemicals: Agrochemical[]): string {
  const stats = calculateAgrochemicalStatistics(agrochemicals);
  const formattedDate = new Date().toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rowsHTML = agrochemicals
    .slice(0, 100)
    .map(
      (a) => `
      <tr>
        <td>${a.commercialName ?? ''}</td>
        <td>${a.activeIngredient ?? ''}</td>
        <td>${a.category ?? ''}</td>
        <td>${a.manufacturer ?? ''}</td>
        <td>${(a.maxDose ?? 0).toFixed(2)}</td>
        <td>${a.active ? 'Activo' : 'Inactivo'}</td>
      </tr>
    `
    )
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          ${getPdfStyles(colors.greenSuccess)}
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Sistema AVSA - Reporte de Agroquímicos</h1>
          <p class="date">Generado el: ${formattedDate}</p>
        </div>
        
        <h2>Resumen Ejecutivo</h2>
        <div class="stats">
          <div class="stat-box">
            <div class="stat-value">${stats.totalAgrochemicals}</div>
            <div class="stat-label">Total Agroquímicos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.activeAgrochemicals}</div>
            <div class="stat-label">Activos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.expiringSoon}</div>
            <div class="stat-label">Por Vencer (90 días)</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.expired}</div>
            <div class="stat-label">Vencidos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.averageMaxDose.toFixed(2)}</div>
            <div class="stat-label">Dosis Prom.</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${Math.round(stats.averageWaitingPeriod)}</div>
            <div class="stat-label">Días Espera Prom.</div>
          </div>
        </div>

        <h2>Detalle de Agroquímicos (Primeros 100)</h2>
        <table>
          <thead>
            <tr>
              <th>Nombre Comercial</th>
              <th>Ingrediente Activo</th>
              <th>Categoría</th>
              <th>Fabricante</th>
              <th>Dosis Máx.</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * Genera HTML para reporte de PEDIDOS.
 */
function generateOrdersPDF(orders: Order[]): string {
  const stats = calculateOrderStatistics(orders);
  const formattedDate = new Date().toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rowsHTML = orders
    .slice(0, 100)
    .map(
      (o) => `
      <tr>
        <td>${o.orderNumber ?? ''}</td>
        <td>${o.customerBusinessName ?? ''}</td>
        <td>${o.orderDate ?? ''}</td>
        <td>${o.status ?? ''}</td>
        <td>S/ ${(o.total ?? 0).toFixed(2)}</td>
      </tr>
    `
    )
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          ${getPdfStyles(colors.amberWarning)}
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Sistema AVSA - Reporte de Pedidos</h1>
          <p class="date">Generado el: ${formattedDate}</p>
        </div>
        
        <h2>Resumen Ejecutivo</h2>
        <div class="stats">
          <div class="stat-box">
            <div class="stat-value">${stats.totalOrders}</div>
            <div class="stat-label">Total Pedidos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">S/ ${stats.totalRevenue.toFixed(2)}</div>
            <div class="stat-label">Ingresos Totales</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">S/ ${stats.averageOrderValue.toFixed(2)}</div>
            <div class="stat-label">Valor Promedio</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.ordersByStatus.delivered}</div>
            <div class="stat-label">Entregados</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.ordersByStatus.pending}</div>
            <div class="stat-label">Pendientes</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.productsSold}</div>
            <div class="stat-label">Productos Vendidos</div>
          </div>
        </div>

        <h2>Detalle de Pedidos (Primeros 100)</h2>
        <table>
          <thead>
            <tr>
              <th>N° Pedido</th>
              <th>Cliente</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * Genera HTML para reporte de CLIENTES.
 */
function generateCustomersPDF(customers: Customer[], orders?: Order[]): string {
  const stats = calculateCustomerStatistics(customers, orders);
  const formattedDate = new Date().toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rowsHTML = customers
    .slice(0, 100)
    .map(
      (c) => `
      <tr>
        <td>${c.code ?? ''}</td>
        <td>${c.businessName ?? ''}</td>
        <td>${c.documentNumber ?? ''}</td>
        <td>${c.city ?? ''}, ${c.country ?? ''}</td>
        <td>${c.state === 'A' ? 'Activo' : 'Inactivo'}</td>
      </tr>
    `
    )
    .join('');

  return `
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          ${getPdfStyles(colors.purpleAccent)}
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Sistema AVSA - Reporte de Clientes</h1>
          <p class="date">Generado el: ${formattedDate}</p>
        </div>
        
        <h2>Resumen Ejecutivo</h2>
        <div class="stats">
          <div class="stat-box">
            <div class="stat-value">${stats.totalCustomers}</div>
            <div class="stat-label">Total Clientes</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.activeCustomers}</div>
            <div class="stat-label">Activos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.inactiveCustomers}</div>
            <div class="stat-label">Inactivos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.withOrders}</div>
            <div class="stat-label">Con Pedidos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.withoutOrders}</div>
            <div class="stat-label">Sin Pedidos</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">${stats.averageOrdersPerCustomer.toFixed(1)}</div>
            <div class="stat-label">Pedidos Promedio</div>
          </div>
        </div>

        <h2>Detalle de Clientes (Primeros 100)</h2>
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Razón Social</th>
              <th>Documento</th>
              <th>Ubicación</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </body>
    </html>
  `;
}
