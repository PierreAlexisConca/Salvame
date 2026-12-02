/**
 * Utilidades de validación para formularios del Frontend (AVSA)
 */

export const REGEX_EMAIL = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const REGEX_PHONE_PE = /^9\d{8}$/;
export const REGEX_DNI = /^\d{8}$/;
export const REGEX_RUC = /^(10|20)\d{9}$/;

// Regex estricto para validar cadenas numéricas completas (evita truncar entradas como "1.2abc")
export const REGEX_STRICT_INTEGER = /^\d+$/;
export const REGEX_STRICT_DECIMAL = /^\d+(\.\d+)?$/;
export const REGEX_STRICT_CURRENCY = /^\d+(\.\d{1,2})?$/;
export const REGEX_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Convierte un valor numérico o cadena numérica a decimal seguro con precisión fija,
 * evitando artefactos de representación de coma flotante binaria (IEEE 754).
 */
export const parseSafeDecimal = (value: string | number | undefined, decimals = 2): number => {
  if (value === undefined || value === null || value === '') return 0;
  const num = typeof value === 'number' ? value : Number.parseFloat(String(value));
  if (Number.isNaN(num)) return 0;
  const factor = 10 ** decimals;
  return Math.round((num + Number.EPSILON) * factor) / factor;
};

export interface OrderValidatorData {
  clientId?: string;
  orderDate?: string;
  details?: Array<{ productId?: string; quantity?: number; unitPrice?: number }>;
}

export interface ProductValidatorData {
  name?: string;
  category?: string;
  code?: string;
  unitPrice: string | number;
  currentStock: string | number;
  minimumStock: string | number;
  origin?: string;
}

export interface ClientValidatorData {
  businessName?: string;
  documentNumber?: string;
  phone?: string;
  email?: string;
}

export interface AgrochemicalValidatorData {
  commercialName?: string;
  activeIngredient?: string;
  maxDose?: string | number;
  waitingPeriodDays?: string | number;
}

export interface ApplicationValidatorData {
  applicationDate?: string;
  agrochemicalId?: string;
  fieldSector?: string;
  cropType?: string;
  applicatorName?: string;
  appliedAreaHectares: string | number;
  dosePerHectare: string | number;
  unitMeasure?: string;
  maxDose?: number;
}

export const validateProduct = (data: ProductValidatorData): string | null => {
  if (!data.name || !data.name.trim()) {
    return 'El nombre del producto es obligatorio';
  }
  if (data.name.trim().length < 3) {
    return 'El nombre del producto debe tener al menos 3 caracteres';
  }

  if (!data.category || !data.category.trim()) {
    return 'La categoría es obligatoria';
  }

  if (data.code && data.code.trim().length < 3) {
    return 'El código ingresado debe tener al menos 3 caracteres';
  }

  const priceStr = String(data.unitPrice ?? '').trim();
  if (!priceStr) {
    return 'El precio unitario es obligatorio';
  }
  if (!REGEX_STRICT_CURRENCY.test(priceStr)) {
    return 'El precio unitario debe ser un número decimal válido (ej. 45.50) con hasta 2 decimales';
  }
  const price = Number.parseFloat(priceStr);
  if (price <= 0) {
    return 'El precio unitario debe ser mayor a S/ 0.00';
  }

  const stockStr = String(data.currentStock ?? '').trim();
  if (stockStr !== '') {
    if (!REGEX_STRICT_INTEGER.test(stockStr)) {
      return 'El stock actual debe ser un número entero no negativo';
    }
  }

  const minStockStr = String(data.minimumStock ?? '').trim();
  if (minStockStr !== '') {
    if (!REGEX_STRICT_INTEGER.test(minStockStr)) {
      return 'El stock mínimo debe ser un número entero no negativo';
    }
  }

  if (!data.origin || !data.origin.trim()) {
    return 'El origen del producto es obligatorio (Nacional o Importado)';
  }

  return null;
};

export const validateClient = (data: ClientValidatorData): string | null => {
  if (!data.businessName || !data.businessName.trim()) {
    return 'La razón social o nombre completo es obligatorio';
  }
  if (data.businessName.trim().length < 3) {
    return 'La razón social o nombre debe tener al menos 3 caracteres';
  }

  const doc = (data.documentNumber || '').trim();
  if (doc) {
    if (!/^\d+$/.test(doc)) {
      return 'El documento debe contener únicamente números';
    }
    if (doc.length !== 8 && doc.length !== 11) {
      return 'El documento debe ser un DNI (8 dígitos) o RUC (11 dígitos)';
    }
    if (doc.length === 11 && !REGEX_RUC.test(doc)) {
      return 'El RUC debe comenzar con 10 o 20 y tener 11 dígitos';
    }
    if (doc.length === 8 && !REGEX_DNI.test(doc)) {
      return 'El DNI debe tener 8 dígitos numéricos válidos';
    }
  }

  const email = (data.email || '').trim();
  if (email && !REGEX_EMAIL.test(email)) {
    return 'El formato de correo electrónico ingresado no es válido';
  }

  const phone = (data.phone || '').trim();
  if (phone && !REGEX_PHONE_PE.test(phone)) {
    return 'El teléfono debe ser un celular de Perú válido (9 dígitos comenzando con 9)';
  }

  return null;
};

export const validateAgrochemical = (data: AgrochemicalValidatorData): string | null => {
  if (!data.commercialName || !data.commercialName.trim()) {
    return 'El nombre comercial del agroquímico es obligatorio';
  }
  if (!data.activeIngredient || !data.activeIngredient.trim()) {
    return 'El ingrediente activo es obligatorio';
  }

  const doseStr = String(data.maxDose ?? '').trim();
  if (doseStr !== '') {
    if (!REGEX_STRICT_DECIMAL.test(doseStr)) {
      return 'La dosis máxima debe ser un número decimal válido (ej. 2.5)';
    }
    if (Number.parseFloat(doseStr) < 0) {
      return 'La dosis máxima no puede ser negativa';
    }
  }

  const waitingStr = String(data.waitingPeriodDays ?? '').trim();
  if (waitingStr !== '') {
    if (!REGEX_STRICT_INTEGER.test(waitingStr)) {
      return 'Los días de carencia deben ser un número entero no negativo';
    }
  }

  return null;
};

const isValidIsoCalendarDate = (dateStr: string): boolean => {
  if (!REGEX_DATE.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
  );
};

export const validateApplication = (data: ApplicationValidatorData): string | null => {
  const dateStr = (data.applicationDate || '').trim();
  if (!dateStr) {
    return 'La fecha de aplicación es obligatoria';
  }
  if (!isValidIsoCalendarDate(dateStr)) {
    return 'La fecha de aplicación debe tener formato válido (AAAA-MM-DD)';
  }
  if (!data.agrochemicalId || !data.agrochemicalId.trim()) {
    return 'Debe seleccionar un agroquímico para la aplicación';
  }
  const fieldSection = (data.fieldSector || '').trim();
  if (!fieldSection) {
    return 'El sector o parcela del campo es obligatorio';
  }
  if (fieldSection.length < 2 || fieldSection.length > 100) {
    return 'El sector o parcela debe tener entre 2 y 100 caracteres';
  }

  const crop = (data.cropType || '').trim();
  if (!crop) {
    return 'El cultivo tratado es obligatorio';
  }
  if (crop.length < 2 || crop.length > 100) {
    return 'El cultivo tratado debe tener entre 2 y 100 caracteres';
  }

  const responsible = (data.applicatorName || '').trim();
  if (!responsible) {
    return 'El nombre del aplicador o responsable es obligatorio';
  }
  if (responsible.length < 2 || responsible.length > 100) {
    return 'El nombre del aplicador debe tener entre 2 y 100 caracteres';
  }

  const areaStr = String(data.appliedAreaHectares ?? '').trim();
  if (!areaStr) {
    return 'El área tratada es obligatoria';
  }
  if (!REGEX_STRICT_DECIMAL.test(areaStr)) {
    return 'El área tratada (ha) debe ser un número decimal válido';
  }
  const areaParts = areaStr.split('.');
  if (areaParts[1] && areaParts[1].length > 4) {
    return 'El área tratada no puede tener más de 4 decimales';
  }
  const areaVal = Number.parseFloat(areaStr);
  if (!Number.isFinite(areaVal) || areaVal <= 0) {
    return 'El área tratada debe ser mayor a 0 hectáreas';
  }

  const doseStr = String(data.dosePerHectare ?? '').trim();
  if (!doseStr) {
    return 'La dosis aplicada es obligatoria';
  }
  if (!REGEX_STRICT_DECIMAL.test(doseStr)) {
    return 'La dosis por hectárea debe ser un número decimal válido';
  }
  const doseParts = doseStr.split('.');
  if (doseParts[1] && doseParts[1].length > 4) {
    return 'La dosis por hectárea no puede tener más de 4 decimales';
  }
  const doseVal = Number.parseFloat(doseStr);
  if (!Number.isFinite(doseVal) || doseVal <= 0) {
    return 'La dosis por hectárea debe ser mayor a 0';
  }
  if (data.maxDose !== undefined && data.maxDose > 0 && doseVal > data.maxDose) {
    return `La dosis aplicada (${doseVal}) supera la dosis máxima recomendada (${data.maxDose})`;
  }

  return null;
};

export const validateOrder = (data: OrderValidatorData): string | null => {
  if (!data.clientId || !data.clientId.trim()) {
    return 'Debe seleccionar un cliente para el pedido';
  }

  const date = (data.orderDate || '').trim();
  if (!date) {
    return 'La fecha del pedido es obligatoria';
  }

  if (!REGEX_DATE.test(date) || Number.isNaN(Date.parse(date))) {
    return 'La fecha del pedido debe tener un formato de fecha válido (AAAA-MM-DD)';
  }

  if (!data.details || data.details.length === 0) {
    return 'Debe agregar al menos un producto al pedido';
  }

  for (const item of data.details) {
    if (!item.productId) {
      return 'Existe un detalle de producto sin identificar';
    }
    if (typeof item.quantity !== 'number' || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      return 'La cantidad de cada producto debe ser un entero positivo';
    }
    if (typeof item.unitPrice !== 'number' || item.unitPrice <= 0) {
      return 'El precio de cada producto debe ser mayor a 0';
    }
  }

  return null;
};
