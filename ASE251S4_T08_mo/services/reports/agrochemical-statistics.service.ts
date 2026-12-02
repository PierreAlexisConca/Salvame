/**
 * Servicio de estadísticas para AGROQUÍMICOS.
 * Calcula KPIs, distribuciones y métricas para reportes.
 */

import { Agrochemical } from '../../types';
import { AgrochemicalStatistics, CategoryDistribution, MonthlyActivity } from '../../types/reports.types';

/**
 * Calcula todas las estadísticas de agroquímicos.
 */
export function calculateAgrochemicalStatistics(
  agrochemicals: Agrochemical[]
): AgrochemicalStatistics {
  const totalAgrochemicals = agrochemicals.length;

  // Filtros básicos
  const activeAgrochemicals = agrochemicals.filter((a) => a.active === true).length;
  const inactiveAgrochemicals = agrochemicals.filter((a) => a.active === false).length;

  // Distribución por categoría
  const byCategory = calculateCategoryDistribution(
    agrochemicals,
    (a) => a.category ?? 'Sin categoría'
  );

  // Distribución por fabricante
  const byManufacturer = calculateCategoryDistribution(
    agrochemicals,
    (a) => a.manufacturer ?? 'Sin fabricante'
  );

  // Análisis de vencimientos
  const today = new Date();
  const in90Days = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000);

  let expiringSoon = 0;
  let expired = 0;

  agrochemicals.forEach((agro) => {
    if (!agro.registrationExpiry) return;

    try {
      const expiryDate = new Date(agro.registrationExpiry);
      if (isNaN(expiryDate.getTime())) return;

      if (expiryDate < today) {
        expired++;
      } else if (expiryDate <= in90Days) {
        expiringSoon++;
      }
    } catch {
      // Ignorar fechas inválidas
    }
  });

  // Dosis promedio
  const agrochemicalsWithDose = agrochemicals.filter((a) => (a.maxDose ?? 0) > 0);
  const averageMaxDose =
    agrochemicalsWithDose.length > 0
      ? agrochemicalsWithDose.reduce((sum, a) => sum + (a.maxDose ?? 0), 0) /
        agrochemicalsWithDose.length
      : 0;

  // Periodo de espera promedio
  const agrochemicalsWithWaiting = agrochemicals.filter((a) => (a.waitingPeriodDays ?? 0) > 0);
  const averageWaitingPeriod =
    agrochemicalsWithWaiting.length > 0
      ? agrochemicalsWithWaiting.reduce((sum, a) => sum + (a.waitingPeriodDays ?? 0), 0) /
        agrochemicalsWithWaiting.length
      : 0;

  // Producto con mayor dosis
  const sortedByDose = [...agrochemicals]
    .filter((a) => (a.maxDose ?? 0) > 0)
    .sort((a, b) => (b.maxDose ?? 0) - (a.maxDose ?? 0));

  const highestDoseProduct =
    sortedByDose.length > 0
      ? {
          id: sortedByDose[0].id,
          name: sortedByDose[0].commercialName ?? 'Sin nombre',
          dose: sortedByDose[0].maxDose ?? 0,
        }
      : null;

  // Producto con mayor periodo de espera
  const sortedByWaiting = [...agrochemicals]
    .filter((a) => (a.waitingPeriodDays ?? 0) > 0)
    .sort((a, b) => (b.waitingPeriodDays ?? 0) - (a.waitingPeriodDays ?? 0));

  const longestWaitingPeriod =
    sortedByWaiting.length > 0
      ? {
          id: sortedByWaiting[0].id,
          name: sortedByWaiting[0].commercialName ?? 'Sin nombre',
          days: sortedByWaiting[0].waitingPeriodDays ?? 0,
        }
      : null;

  // Actividad por mes
  const byMonth = calculateMonthlyActivity(agrochemicals, (a) => a.createdAt);

  return {
    totalAgrochemicals,
    activeAgrochemicals,
    inactiveAgrochemicals,
    byCategory,
    byManufacturer,
    expiringSoon,
    expired,
    averageMaxDose,
    averageWaitingPeriod,
    highestDoseProduct,
    longestWaitingPeriod,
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
