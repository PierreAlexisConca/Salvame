/**
 * Contratos neutrales y modelos de entidad compartidos de la aplicación (AVSA).
 * Centralizados en shared para evitar dependencias circulares o acoplamiento entre features.
 */
import type { OrderStatus, AgrochemicalCategoryType } from './domain';

// Re-export domain types so other shared modules can import them from this central file
export type { OrderStatus, AgrochemicalCategoryType };

// ── CLIENTES ──
export interface Client {
  id?: string;
  businessName?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  address?: string;
  documentNumber?: string;
  ruc?: string;
  primaryContact?: string;
  state?: string;
  active?: boolean;
}

export interface ClientFormData {
  businessName: string;
  documentNumber: string;
  email: string;
  phone: string;
  address: string;
  primaryContact: string;
}

export interface ClientPayload extends ClientFormData {
  firstName: string;
  fullName: string;
  ruc: string;
  state: string;
  active: boolean;
}

// ── PRODUCTOS ──
export interface Product {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  category?: string;
  unitPrice?: number;
  currentStock?: number;
  minimumStock?: number;
  unitMeasure?: string;
  origin?: string;
  active?: boolean;
}

export interface ProductFormData {
  code: string;
  name: string;
  description: string;
  category: string;
  unitPrice: string;
  currentStock: string;
  minimumStock: string;
  unitMeasure: string;
  origin: string;
}

export type ProductPayload = Omit<
  ProductFormData,
  'unitPrice' | 'currentStock' | 'minimumStock'
> & {
  unitPrice: number;
  currentStock: number;
  minimumStock: number;
  active: boolean;
};

// ── AGROQUÍMICOS ──
export type AgrochemicalCategory = AgrochemicalCategoryType;

export interface Agrochemical {
  id?: string;
  commercialName: string;
  activeIngredient: string;
  category?: AgrochemicalCategory | string;
  senasaRegistrationNumber?: string;
  registrationExpiry?: string;
  maxDose?: number;
  waitingPeriodDays?: number;
  manufacturer?: string;
  active?: boolean;
}

export interface AgrochemicalFormData {
  commercialName: string;
  activeIngredient: string;
  category: string;
  senasaRegistrationNumber: string;
  registrationExpiry: string;
  maxDose: string;
  waitingPeriodDays: string;
  manufacturer: string;
}

export type AgrochemicalPayload = Omit<Agrochemical, 'id'>;

// ── APLICACIONES ──
export interface ApplicationDetail {
  id?: string;
  agrochemicalId: string;
  agrochemicalName?: string;
  category?: string;
  appliedDose: number;
  unitMeasure: string;
  treatedAreaHectares: number;
  unitCost?: number;
  totalCost?: number;
  remark?: string;
}

export interface Application {
  id?: string;
  applicationNumber?: string;
  applicationDate?: string;
  fieldSector?: string;
  cropType?: string;
  appliedAreaHectares?: number;
  applicatorName?: string;
  agrochemicalId?: string;
  agrochemicalName?: string;
  dosePerHectare?: number;
  unitMeasure?: string;
  status?: string;
  totalCost?: number;
  notes?: string;
  details?: ApplicationDetail[];
}

export interface ApplicationFormData {
  applicationDate: string;
  fieldSector: string;
  cropType: string;
  appliedAreaHectares: string;
  applicatorName: string;
  agrochemicalId: string;
  dosePerHectare: string;
  unitMeasure: string;
  notes: string;
}

export interface ApplicationDetailPayload {
  agrochemicalId: string;
  appliedDose: number;
  unitMeasure: string;
  treatedAreaHectares: number;
  remark?: string;
}

/**
 * Contrato alineado con backend (AgrochemicalApplicationRequest):
 * - applicationDate en formato dd/MM/yyyy
 * - fieldName, areaHectares, responsible, remarks
 * - details: al menos 1 ítem con agrochemicalId, appliedDose, unitMeasure, treatedAreaHectares
 */
export interface ApplicationPayload {
  fieldName: string;
  areaHectares: number;
  applicationDate: string;
  responsible: string;
  temperatureCelsius?: number;
  humidityPercentage?: number;
  windConditions?: string;
  remarks?: string;
  details: ApplicationDetailPayload[];
}

// ── PEDIDOS ──
export interface OrderDetail {
  productId: string;
  productCode: string;
  productName: string;
  unitMeasure: string;
  unitPrice: number;
  availableStock: number;
  quantity: number;
}

export interface OrderHeader {
  clientId: string;
  clientName: string;
  orderDate: string;
  status: OrderStatus;
  observations: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  clientId: string;
  clientName: string;
  orderDate: string;
  status: OrderStatus;
  observations: string;
  details: OrderDetail[];
  total: number;
  createdAt: string;
}

/**
 * Contrato de creación alineado con backend (CustomerOrderRequest):
 * - customerId: ObjectId Mongo del cliente
 * - orderDate / estimatedDeliveryDate / remarks: opcionales
 * - details[].productId, details[].quantity, details[].remark
 *
 * Nota: orderDate/status se mantienen en UI/local fallback; el backend asigna fecha/estado al crear.
 * orderDate se prefiere sobre estimatedDeliveryDate para localStorage; ambos se aceptan.
 */
export interface OrderPayload {
  customerId: string;
  orderDate?: string;
  estimatedDeliveryDate?: string;
  remarks?: string;
  details: Array<{
    productId: string;
    quantity: number;
    remark?: string;
  }>;
}

export interface OrderFormErrors {
  clientId?: string;
  orderDate?: string;
  details?: string;
  detailErrors: Record<string, string>;
}

export interface OrderFormState {
  header: OrderHeader;
  details: OrderDetail[];
}
