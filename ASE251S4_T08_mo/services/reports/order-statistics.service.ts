/**
 * Servicio de estadísticas para PEDIDOS.
 * Calcula KPIs, distribuciones y métricas para reportes.
 */

import { Order } from '../../types';
import { OrderStatistics, MonthlyActivity } from '../../types/reports.types';

/**
 * Calcula todas las estadísticas de pedidos.
 */
export function calculateOrderStatistics(orders: Order[]): OrderStatistics {
  const totalOrders = orders.length;

  // Status count
  const ordersByStatus = {
    pending: orders.filter((o) => o.status === 'PENDING').length,
    confirmed: orders.filter((o) => o.status === 'CONFIRMED').length,
    inProcess: orders.filter((o) => o.status === 'IN_PROCESS').length,
    delivered: orders.filter((o) => o.status === 'DELIVERED').length,
    cancelled: orders.filter((o) => o.status === 'CANCELLED').length,
  };

  // Total revenue (excludes cancelled)
  const activeOrders = orders.filter((o) => o.status !== 'CANCELLED');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.total ?? 0), 0);

  // Average order value
  const averageOrderValue = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;

  // Total tax collected
  const totalTaxCollected = activeOrders.reduce((sum, o) => sum + (o.taxAmount ?? 0), 0);

  // Highest value order
  const sortedByTotal = [...orders]
    .filter((o) => (o.total ?? 0) > 0)
    .sort((a, b) => (b.total ?? 0) - (a.total ?? 0));

  const highestOrderValue =
    sortedByTotal.length > 0
      ? {
          id: sortedByTotal[0].id,
          orderNumber: sortedByTotal[0].orderNumber ?? 'Sin número',
          total: sortedByTotal[0].total ?? 0,
          customer: sortedByTotal[0].customerBusinessName ?? 'Sin cliente',
        }
      : null;

  // Top customers
  const customerMap: Record<
    string,
    { customerId: string; customerName: string; orderCount: number; totalSpent: number }
  > = {};

  orders
    .filter((o) => o.status !== 'CANCELLED' && o.customerId)
    .forEach((order) => {
      const customerId = order.customerId!;
      const customerName = order.customerBusinessName ?? 'Sin nombre';

      if (!customerMap[customerId]) {
        customerMap[customerId] = {
          customerId,
          customerName,
          orderCount: 0,
          totalSpent: 0,
        };
      }

      customerMap[customerId].orderCount++;
      customerMap[customerId].totalSpent += order.total ?? 0;
    });

  const topCustomers = Object.values(customerMap)
    .sort((a, b) => b.totalSpent - a.totalSpent)
    .slice(0, 5); // Top 5 clients

  // Monthly activity
  const byMonth = calculateMonthlyActivity(orders, (o) => o.orderDate);

  // Total de productos vendidos
  const productsSold = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, order) => {
      const orderQuantity = order.details.reduce((detailSum, detail) => {
        return detailSum + (detail.quantity ?? 0);
      }, 0);
      return sum + orderQuantity;
    }, 0);

  // Promedio de productos por pedido
  const ordersWithProducts = orders.filter((o) => o.details.length > 0);
  const averageProductsPerOrder =
    ordersWithProducts.length > 0
      ? ordersWithProducts.reduce((sum, o) => sum + o.details.length, 0) / ordersWithProducts.length
      : 0;

  return {
    totalOrders,
    ordersByStatus,
    totalRevenue,
    averageOrderValue,
    totalTaxCollected,
    highestOrderValue,
    topCustomers,
    byMonth,
    productsSold,
    averageProductsPerOrder,
  };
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
