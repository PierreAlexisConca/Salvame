/**
 * Servicio de estadísticas para PRODUCTOS.
 * Calcula KPIs, distribuciones y métricas para reportes.
 */

import { Product } from '../../types';
import { ProductStatistics, CategoryDistribution, MonthlyActivity } from '../../types/reports.types';

/**
 * Calcula todas las estadísticas de productos.
 */
export function calculateProductStatistics(products: Product[]): ProductStatistics {
  const totalProducts = products.length;

  // Filtros básicos
  const activeProducts = products.filter((p) => p.active === true).length;
  const inactiveProducts = products.filter((p) => p.active === false).length;

  // Análisis de stock
  const productsAvailable = products.filter(
    (p) => (p.currentStock ?? 0) > (p.minimumStock ?? 0)
  ).length;

  const productsLowStock = products.filter(
    (p) =>
      (p.currentStock ?? 0) > 0 &&
      (p.currentStock ?? 0) <= (p.minimumStock ?? 0)
  ).length;

  const productsOutOfStock = products.filter((p) => (p.currentStock ?? 0) === 0).length;

  // Valor total del inventario
  const totalInventoryValue = products.reduce(
    (sum, p) => sum + (p.unitPrice ?? 0) * (p.currentStock ?? 0),
    0
  );

  // Precio promedio
  const productsWithPrice = products.filter((p) => (p.unitPrice ?? 0) > 0);
  const averagePrice =
    productsWithPrice.length > 0
      ? productsWithPrice.reduce((sum, p) => sum + (p.unitPrice ?? 0), 0) / productsWithPrice.length
      : 0;

  // Producto más caro
  const sortedByPriceDesc = [...products]
    .filter((p) => (p.unitPrice ?? 0) > 0)
    .sort((a, b) => (b.unitPrice ?? 0) - (a.unitPrice ?? 0));

  const highestPricedProduct =
    sortedByPriceDesc.length > 0
      ? {
          id: sortedByPriceDesc[0].id,
          name: sortedByPriceDesc[0].name ?? 'Sin nombre',
          price: sortedByPriceDesc[0].unitPrice ?? 0,
        }
      : null;

  // Producto más barato
  const sortedByPriceAsc = [...sortedByPriceDesc].reverse();
  const lowestPricedProduct =
    sortedByPriceAsc.length > 0
      ? {
          id: sortedByPriceAsc[0].id,
          name: sortedByPriceAsc[0].name ?? 'Sin nombre',
          price: sortedByPriceAsc[0].unitPrice ?? 0,
        }
      : null;

  // Distribución por categoría
  const byCategory = calculateCategoryDistribution(
    products,
    (p) => p.category ?? 'Sin categoría'
  );

  // Distribución por origen
  const byOrigin = calculateCategoryDistribution(
    products,
    (p) => p.origin ?? 'Sin origen'
  );

  // Actividad por mes
  const byMonth = calculateMonthlyActivity(products, (p) => p.createdAt);

  return {
    totalProducts,
    activeProducts,
    inactiveProducts,
    productsAvailable,
    productsLowStock,
    productsOutOfStock,
    totalInventoryValue,
    averagePrice,
    highestPricedProduct,
    lowestPricedProduct,
    byCategory,
    byOrigin,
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
      // Ordenar por fecha (más reciente primero)
      const dateA = new Date(a.month);
      const dateB = new Date(b.month);
      return dateB.getTime() - dateA.getTime();
    });
}
