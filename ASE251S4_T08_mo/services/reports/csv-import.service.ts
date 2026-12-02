/**
 * Servicio de importación desde CSV
 * Permite subir archivos .csv y procesar sus datos
 */

import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Alert } from 'react-native';
import { ReportEntityType } from '../../types/reports.types';
import type {
  ProductInput,
  AgrochemicalInput,
  CustomerInput,
  OrderInput,
  AgroCategory,
  UnitMeasure,
} from '../../types';

export interface ImportResult<T = unknown> {
  success: boolean;
  data?: T[];
  error?: string;
  totalRows?: number;
}

/**
 * Importa datos desde un archivo CSV
 */
export async function importFromCSV(
  entityType: ReportEntityType
): Promise<ImportResult> {
  try {
    // Seleccionar archivo
    const result = await DocumentPicker.getDocumentAsync({
      type: 'text/csv',
      copyToCacheDirectory: true,
    });

    if (result.canceled) {
      return { success: false, error: 'Selección cancelada' };
    }

    const file = result.assets[0];

    // Leer contenido
    const content = await FileSystem.readAsStringAsync(file.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    // Parsear CSV
    const rawData = parseCSV(content);

    if (rawData.length === 0) {
      return { success: false, error: 'El archivo está vacío' };
    }

    // Validar y transformar según el tipo de entidad
    const processedData = processEntityData(entityType, rawData);

    if (!processedData.success) {
      return processedData;
    }

    Alert.alert(
      '✅ Importación exitosa',
      `Se importaron ${processedData.data?.length} registros correctamente.`,
      [{ text: 'OK' }]
    );

    return processedData;
  } catch (error: any) {
    console.error('Error al importar CSV:', error);
    return {
      success: false,
      error: error?.message || 'Error desconocido al importar',
    };
  }
}

/**
 * Parsea un string CSV a array de objetos
 */
function parseCSV(text: string): any[] {
  const lines = text.split('\n').filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    return [];
  }

  // Primera línea son los headers
  const headers = lines[0].split(',').map((h) => h.trim().replace(/"/g, ''));

  // Resto son datos
  const data = lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim().replace(/"/g, ''));
    const obj: any = {};

    headers.forEach((header, index) => {
      obj[header] = values[index] || '';
    });

    return obj;
  });

  return data;
}

/**
 * Procesa y valida los datos según el tipo de entidad
 */
function processEntityData(
  entityType: ReportEntityType,
  rawData: any[]
): ImportResult {
  try {
    switch (entityType) {
      case 'PRODUCTS':
        return processProducts(rawData);
      case 'AGROCHEMICALS':
        return processAgrochemicals(rawData);
      case 'ORDERS':
        return processOrders(rawData);
      case 'CUSTOMERS':
        return processCustomers(rawData);
      default:
        return { success: false, error: 'Tipo de entidad no soportado' };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Valida y procesa productos mapeándolos al contrato ProductInput
 */
function processProducts(data: Record<string, unknown>[]): ImportResult<ProductInput> {
  const validated: ProductInput[] = data.map((row, index) => {
    const code = String(row['Código'] ?? row.code ?? row.sku ?? '').trim();
    const name = String(row['Producto'] ?? row.name ?? '').trim();
    const priceRaw = row['Precio Unitario'] ?? row.unitPrice ?? row.price;
    const stockRaw = row['Stock Actual'] ?? row.currentStock ?? row.stock;

    if (!code) throw new Error(`Fila ${index + 2}: Campo 'Código' o 'code' es requerido`);
    if (!name) throw new Error(`Fila ${index + 2}: Campo 'Producto' o 'name' es requerido`);
    if (priceRaw === undefined || priceRaw === null || priceRaw === '') {
      throw new Error(`Fila ${index + 2}: Campo 'Precio Unitario' o 'unitPrice' es requerido`);
    }

    const unitPrice = typeof priceRaw === 'number' ? priceRaw : parseFloat(String(priceRaw));
    const currentStock = typeof stockRaw === 'number' ? stockRaw : parseInt(String(stockRaw ?? '0'), 10) || 0;
    const minStockRaw = row['Stock Mínimo'] ?? row.minimumStock;
    const minimumStock = typeof minStockRaw === 'number' ? minStockRaw : parseInt(String(minStockRaw ?? '0'), 10) || 0;

    return {
      code,
      name,
      category: String(row['Categoría'] ?? row.category ?? 'General').trim(),
      description: String(row['Descripción'] ?? row.description ?? '').trim(),
      unitMeasure: (String(row['Unidad de Medida'] ?? row.unitMeasure ?? 'Unidades').trim() || 'Unidades') as UnitMeasure,
      unitPrice: isNaN(unitPrice) ? 0 : unitPrice,
      currentStock: isNaN(currentStock) ? 0 : currentStock,
      minimumStock: isNaN(minimumStock) ? 0 : minimumStock,
      origin: String(row['Origen'] ?? row.origin ?? 'Nacional').trim(),
    };
  });

  return { success: true, data: validated, totalRows: validated.length };
}

/**
 * Valida y procesa agroquímicos mapeándolos al contrato AgrochemicalInput
 */
function processAgrochemicals(data: Record<string, unknown>[]): ImportResult<AgrochemicalInput> {
  const validated: AgrochemicalInput[] = data.map((row, index) => {
    const commercialName = String(
      row['Nombre Comercial'] ?? row['Nombre'] ?? row.commercialName ?? row.name ?? ''
    ).trim();
    const activeIngredient = String(row['Ingrediente Activo'] ?? row.activeIngredient ?? '').trim();
    if (!commercialName) throw new Error(`Fila ${index + 2}: Campo 'Nombre Comercial' o 'Nombre' es requerido`);

    return {
      commercialName,
      activeIngredient,
      category: (row['Categoría'] ?? row.category ?? 'OTHER') as AgroCategory,
      senasaRegistrationNumber: String(
        row['N° Registro SENASA'] ?? row['N° Registro'] ?? row.senasaRegistrationNumber ?? row.registrationNumber ?? ''
      ).trim(),
      registrationExpiry: String(row['Vencimiento Registro'] ?? row.registrationExpiry ?? '').trim() || null,
      maxDose: parseFloat(String(row['Dosis Máxima'] ?? row.maxDose ?? '0')) || 0,
      waitingPeriodDays: parseInt(String(row['Periodo Carencia (días)'] ?? row.waitingPeriodDays ?? '0'), 10) || 0,
      manufacturer: String(row['Fabricante'] ?? row.manufacturer ?? '').trim(),
    };
  });

  return { success: true, data: validated, totalRows: validated.length };
}

/**
 * Valida y procesa pedidos mapeándolos al contrato OrderInput
 */
function processOrders(data: Record<string, unknown>[]): ImportResult<OrderInput> {
  const validated: OrderInput[] = data.map((row, index) => {
    const customerId = String(row['Cliente ID'] ?? row.customerId ?? '').trim();
    const deliveryDate = String(row['Fecha Entrega'] ?? row.estimatedDeliveryDate ?? row.date ?? '').trim();
    if (!customerId) throw new Error(`Fila ${index + 2}: Campo 'Cliente ID' o 'customerId' es requerido`);

    return {
      customerId,
      estimatedDeliveryDate: deliveryDate || null,
      remarks: String(row['Observaciones'] ?? row.remarks ?? '').trim(),
      details: [],
    };
  });

  return { success: true, data: validated, totalRows: validated.length };
}

/**
 * Valida y procesa clientes mapeándolos al contrato CustomerInput
 */
function processCustomers(data: Record<string, unknown>[]): ImportResult<CustomerInput> {
  const validated: CustomerInput[] = data.map((row, index) => {
    const businessName = String(row['Razón Social'] ?? row.businessName ?? '').trim();
    const documentNumber = String(row['N° Documento'] ?? row.documentNumber ?? row.document ?? '').trim();
    const country = String(row['País'] ?? row.country ?? '').trim();

    if (!businessName) throw new Error(`Fila ${index + 2}: Campo 'Razón Social' es requerido`);
    if (!documentNumber) throw new Error(`Fila ${index + 2}: Campo 'N° Documento' es requerido`);
    if (!country) throw new Error(`Fila ${index + 2}: Campo 'País' es requerido`);

    return {
      code: String(row['Código'] ?? row.code ?? '').trim(),
      businessName,
      ruc: String(row['RUC'] ?? row.ruc ?? '').trim(),
      documentType: String(row['Tipo Documento'] ?? row.documentType ?? 'DNI').trim(),
      documentNumber,
      country,
      city: String(row['Ciudad'] ?? row.city ?? '').trim(),
      address: String(row['Dirección'] ?? row.address ?? '').trim(),
      phone: String(row['Teléfono'] ?? row.phone ?? '').trim(),
      email: String(row['Email'] ?? row.email ?? '').trim(),
      primaryContact: String(row['Contacto Principal'] ?? row.primaryContact ?? row.contactName ?? '').trim(),
      customerType: String(row['Tipo Cliente'] ?? row.customerType ?? 'DISTRIBUTOR').trim(),
    };
  });

  return { success: true, data: validated, totalRows: validated.length };
}
