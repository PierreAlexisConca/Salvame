/**
 * Centralized formatting utilities for numbers, currencies, percentages, and dates.
 * Re-exports local date helpers to maintain a unified date/formatting API without obsolete duplicates.
 */



const numberFormatter = new Intl.NumberFormat('es-PE', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const decimalFormatter = new Intl.NumberFormat('es-PE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats numeric values to a general format with thousand separators
 */
export const formatNumber = (value?: number | null): string =>
  value === undefined || value === null || Number.isNaN(value)
    ? '—'
    : numberFormatter.format(value);

/**
 * Formats numeric values as currency (S/ 0.00)
 */
export const formatCurrency = (amount?: number | null): string => {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return 'S/ 0.00';
  return `S/ ${decimalFormatter.format(amount)}`;
};

/**
 * Formats values to percentage (0.00%)
 */
export const formatPercent = (value?: number | null): string =>
  value === undefined || value === null || Number.isNaN(value)
    ? '—'
    : `${decimalFormatter.format(value)}%`;

/**
 * Formats ISO date string, dd/MM/yyyy string, or Date to DD/MM/YYYY
 */
export const formatDate = (dateString?: string | Date | null): string => {
  if (!dateString) return '—';
  try {
    if (typeof dateString === 'string') {
      const trimmed = dateString.trim();
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
      const isoOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
      if (isoOnlyMatch) {
        const [, year, month, day] = isoOnlyMatch;
        return `${day}/${month}/${year}`;
      }
    }
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

/**
 * Formats date and time (DD/MM/YYYY HH:mm)
 */
export const formatDateTime = (dateString?: string | Date | null): string => {
  if (!dateString) return '—';
  try {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
};
