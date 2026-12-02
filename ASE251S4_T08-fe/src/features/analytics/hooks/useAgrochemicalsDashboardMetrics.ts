import { useMemo } from 'react';
import type { AgrochemicalCategory, DosageByType, FieldApplication, FieldHistory } from '../types';

interface MetricsInput {
  categoriesData: AgrochemicalCategory[];
  applicationsData: FieldApplication[];
  historyData: FieldHistory[];
  dosageData: DosageByType[];
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/**
 * Derives the four dashboard summary metrics from raw API data.
 * Keeps aggregation logic out of the page component.
 */
export const useAgrochemicalsDashboardMetrics = ({
  categoriesData,
  applicationsData,
  historyData,
  dosageData,
}: MetricsInput) => {
  const totalProducts = useMemo(
    () => sum(categoriesData.map((row) => row.totalProductos)),
    [categoriesData],
  );

  const totalApplicationsCost = useMemo(
    () => sum(applicationsData.map((row) => row.totalCost)),
    [applicationsData],
  );

  const uniqueFields = useMemo(
    () =>
      new Set(
        historyData.map((row) => row.fieldName).filter((name): name is string => Boolean(name)),
      ).size,
    [historyData],
  );

  const averageDosage = useMemo(
    () =>
      dosageData.length
        ? sum(dosageData.map((row) => row.dosisPromedio)) / dosageData.length
        : 0,
    [dosageData],
  );

  return { totalProducts, totalApplicationsCost, uniqueFields, averageDosage };
};
