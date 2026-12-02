/**
 * Centralized date utility functions for local date parsing and formatting (YYYY-MM-DD).
 */

export const getLocalDateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseLocalDateString = (dateStr?: string): string => {
  if (!dateStr) return getLocalDateString();
  const trimmed = dateStr.trim();
  const ddMmYyyyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (ddMmYyyyMatch) {
    const [, day, month, year] = ddMmYyyyMatch;
    return `${year}-${month}-${day}`;
  }
  if (trimmed.includes('T')) {
    const [datePart] = trimmed.split('T');
    return datePart;
  }
  return trimmed;
};

/**
 * Converts an ISO date string (YYYY-MM-DD) into dd/MM/yyyy required by Spring Jackson @JsonFormat.
 */
export const formatIsoDateToDdMmYyyy = (dateStr?: string): string => {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (!isoMatch) return trimmed;
  const [, year, month, day] = isoMatch;
  return `${day}/${month}/${year}`;
};


