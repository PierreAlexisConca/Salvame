import type { AnalyticsFilters, AnalyticsParams } from '../types';

export interface FilterSelection {
  period?: boolean;
  category?: boolean;
  status?: boolean;
  field?: boolean;
}

/** Converts form filters into valid query params for each analytics endpoint. */
export const buildParams = (
  filters: AnalyticsFilters,
  selection: FilterSelection = {},
): AnalyticsParams => {
  const queryParams: AnalyticsParams = {};

  if (selection.period) {
    const yearValue = filters.year !== '' ? filters.year : filters.anio;
    const monthValue = filters.month !== '' ? filters.month : filters.mes;
    const fromDateValue = filters.fromDate || filters.fechaDesde;
    const toDateValue = filters.toDate || filters.fechaHasta;

    if (yearValue !== '') queryParams.year = yearValue;
    if (monthValue !== '') queryParams.month = monthValue;
    if (fromDateValue) queryParams.startDate = fromDateValue;
    if (toDateValue) queryParams.endDate = toDateValue;
  }
  if (selection.category) {
    const categoryValue = (filters.category || filters.categoria).trim();
    if (categoryValue) queryParams.category = categoryValue;
  }
  if (selection.status) {
    const statusValue = (filters.status || filters.estado).trim();
    if (statusValue) queryParams.status = statusValue;
  }
  if (selection.field) {
    const fieldValue = (filters.fieldName || filters.campoNombre).trim();
    if (fieldValue) queryParams.campoNombre = fieldValue;
  }

  return queryParams;
};

/** Local filter validation mirroring backend validation to prevent invalid requests. */
export const validateFilters = (filters: AnalyticsFilters): string | null => {
  const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

  const yearValue = filters.year !== '' ? filters.year : filters.anio;
  const monthValue = filters.month !== '' ? filters.month : filters.mes;
  const fromDateValue = filters.fromDate || filters.fechaDesde;
  const toDateValue = filters.toDate || filters.fechaHasta;

  if (monthValue !== '' && yearValue === '') {
    return 'El mes requiere seleccionar también un año.';
  }
  if (fromDateValue && !isoDatePattern.test(fromDateValue)) {
    return 'startDate debe tener formato YYYY-MM-DD.';
  }
  if (toDateValue && !isoDatePattern.test(toDateValue)) {
    return 'endDate debe tener formato YYYY-MM-DD.';
  }
  if (fromDateValue && toDateValue && fromDateValue > toDateValue) {
    return 'La fecha inicial no puede ser mayor que la fecha final.';
  }
  if (yearValue !== '' && (!Number.isInteger(yearValue) || yearValue < 1900 || yearValue > 2100)) {
    return 'El año debe ser un entero entre 1900 y 2100.';
  }
  if (monthValue !== '' && (!Number.isInteger(monthValue) || monthValue < 1 || monthValue > 12)) {
    return 'El mes debe ser un entero entre 1 y 12.';
  }
  return null;
};
