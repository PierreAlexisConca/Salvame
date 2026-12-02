/**
 * Servicio de estadísticas para CLIENTES.
 * Calcula KPIs, distribuciones y métricas para reportes.
 */

import { Customer, Order } from '../../types';
import { CustomerStatistics, CategoryDistribution, MonthlyActivity } from '../../types/reports.types';

/**
 * Calcula todas las estadísticas de clientes.
 * @param customers - Lista de clientes
 * @param orders - Lista de pedidos (opcional, para calcular estadísticas de compras)
 */
export function calculateCustomerStatistics(
  customers: Customer[],
  orders?: Order[]
): CustomerStatistics {
  const totalCustomers = customers.length;

  // Filtros básicos por estado (state: 'A' activo, 'I' inactivo)
  const activeCustomers = customers.filter((c) => c.state === 'A').length;
  const inactiveCustomers = customers.filter((c) => c.state === 'I').length;

  // Distribución por tipo de cliente
  const byCustomerType = calculateCategoryDistribution(
    customers,
    (c) => c.customerType ?? 'Sin tipo'
  );

  // Distribución por país
  const byCountry = calculateCategoryDistribution(
    customers,
    (c) => c.country ?? 'Sin país'
  );

  // Distribución por ciudad
  const byCity = calculateCategoryDistribution(
    customers,
    (c) => c.city ?? 'Sin ciudad'
  );

  // Distribución por tipo de documento
  const byDocumentType = calculateCategoryDistribution(
    customers,
    (c) => c.documentType ?? 'Sin tipo'
  );

  // Clientes con pedidos vs sin pedidos
  let withOrders = 0;
  let withoutOrders = 0;
  let averageOrdersPerCustomer = 0;

  if (orders && orders.length > 0) {
    const customerOrderCount: Record<string, number> = {};

    // Contar pedidos por cliente
    orders.forEach((order) => {
      if (order.customerId && order.status !== 'CANCELLED') {
        customerOrderCount[order.customerId] = (customerOrderCount[order.customerId] || 0) + 1;
      }
    });

    // Determinar clientes con/sin pedidos
    customers.forEach((customer) => {
      if (customerOrderCount[customer.id]) {
        withOrders++;
      } else {
        withoutOrders++;
      }
    });

    // Promedio de pedidos por cliente
    const totalOrdersCount = Object.values(customerOrderCount).reduce((sum, count) => sum + count, 0);
    averageOrdersPerCustomer = withOrders > 0 ? totalOrdersCount / withOrders : 0;
  } else {
    withoutOrders = totalCustomers;
  }

  // Actividad por mes (fecha de registro)
  const byMonth = calculateMonthlyActivity(customers, (c) => c.createdAt);

  return {
    totalCustomers,
    activeCustomers,
    inactiveCustomers,
    byCustomerType,
    byCountry,
    byCity,
    byDocumentType,
    withOrders,
    withoutOrders,
    averageOrdersPerCustomer,
    byMonth,
  };
}

/**
 * Calcula la distribución por categoría genérica.
 */
function calculateCategoryDistribution<T>(
  items: T[],
  keyExtractor: (item: T) => string
): CategoryDistribution[] {
  const total = items.length;
  if (total === 0) return [];

  const countMap: Record<string, number> = {};

  items.forEach((item) => {
    const key = keyExtractor(item);
    countMap[key] = (countMap[key] || 0) + 1;
  });

  return Object.entries(countMap)
    .map(([category, count]) => ({
      category,
      count,
      percentage: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Calcula actividad mensual.
 */
function calculateMonthlyActivity<T>(
  items: T[],
  dateExtractor: (item: T) => string | null
): MonthlyActivity[] {
  const countMap: Record<string, number> = {};

  items.forEach((item) => {
    const dateStr = dateExtractor(item);
    if (!dateStr) return;

    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return;

      const monthKey = date.toLocaleDateString('es-PE', {
        year: 'numeric',
        month: 'short',
      });

      countMap[monthKey] = (countMap[monthKey] || 0) + 1;
    } catch {
      // Ignorar fechas inválidas
    }
  });

  return Object.entries(countMap)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => {
      const dateA = new Date(a.month);
      const dateB = new Date(b.month);
      return dateB.getTime() - dateA.getTime();
    });
}
