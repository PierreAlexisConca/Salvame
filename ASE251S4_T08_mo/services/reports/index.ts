/**
 * Índice de servicios de reportes.
 * Exporta todos los servicios de estadísticas y exportación.
 */

// Servicios de estadísticas
export * from './product-statistics.service';
export * from './agrochemical-statistics.service';
export * from './order-statistics.service';
export * from './customer-statistics.service';

// Servicios de exportación
export * from './pdf-export.service';
export * from './excel-export.service';
export * from './csv-export.service';

// Servicios de importación (solo funciones, no tipos para evitar conflictos)
export { importFromExcel } from './excel-import.service';
export { importFromCSV } from './csv-import.service';
