/**
 * Botón simple de importar sin modal
 */

import React from 'react';
import { TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import { colors } from '../../constants/colors';
import { borderRadius } from '../../constants/theme';

export type ImportedRecord = Record<string, unknown>;

interface ImportButtonProps<T = ImportedRecord> {
  entityName: string;
  onImport?: (data: T[]) => void;
  disabled?: boolean;
}

export function ImportButton<T = ImportedRecord>({
  entityName,
  onImport,
  disabled = false,
}: ImportButtonProps<T>) {
  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel', 'text/csv'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const file = result.assets[0];
      const isExcel = file.mimeType?.includes('sheet') || file.mimeType?.includes('excel');
      const isCSV = file.mimeType?.includes('csv') || file.name?.endsWith('.csv');

      if (isExcel) {
        await importFromExcel<T>(file, entityName, onImport);
      } else if (isCSV) {
        await importFromCSV<T>(file, entityName, onImport);
      } else {
        Alert.alert('Formato no soportado', 'Solo se aceptan archivos Excel (.xlsx) o CSV (.csv)');
      }
    } catch (error: unknown) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No se pudo importar el archivo');
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={handleImport}
      disabled={disabled}
      accessibilityLabel="Importar datos"
    >
      <Ionicons name="cloud-upload-outline" size={18} color={colors.white} />
    </TouchableOpacity>
  );
}

async function importFromExcel<T = ImportedRecord>(
  file: DocumentPicker.DocumentPickerAsset,
  entityName: string,
  onImport?: (data: T[]) => void
) {
  try {
    const base64 = await FileSystem.readAsStringAsync(file.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const workbook = XLSX.read(base64, { type: 'base64' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const importedData = XLSX.utils.sheet_to_json<T>(worksheet);

    if (importedData.length === 0) {
      Alert.alert('Archivo vacío', 'El archivo no contiene datos.');
      return;
    }

    Alert.alert(
      '📥 Datos importados',
      `Se encontraron ${importedData.length} registros.\n\n¿Deseas procesarlos?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Procesar',
          onPress: () => {
            if (onImport) {
              onImport(importedData);
            } else {
              Alert.alert('✅ Listo', `${importedData.length} registros importados exitosamente.`);
            }
          },
        },
      ]
    );
  } catch (error: unknown) {
    Alert.alert('Error al importar', error instanceof Error ? error.message : 'No se pudo leer el archivo Excel');
  }
}

async function importFromCSV<T = ImportedRecord>(
  file: DocumentPicker.DocumentPickerAsset,
  entityName: string,
  onImport?: (data: T[]) => void
) {
  try {
    const content = await FileSystem.readAsStringAsync(file.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const lines = content.split('\n').filter((line) => line.trim().length > 0);
    if (lines.length < 2) {
      Alert.alert('Archivo vacío', 'El archivo no contiene datos.');
      return;
    }

    const headers = lines[0].split(',').map((h) => h.trim().replace(/"/g, ''));
    const importedData: T[] = lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim().replace(/"/g, ''));
      const obj: Record<string, string> = {};
      headers.forEach((header, index) => {
        obj[header] = values[index] || '';
      });
      return obj as unknown as T;
    });

    Alert.alert(
      '📥 Datos importados',
      `Se encontraron ${importedData.length} registros.\n\n¿Deseas procesarlos?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Procesar',
          onPress: () => {
            if (onImport) {
              onImport(importedData);
            } else {
              Alert.alert('✅ Listo', `${importedData.length} registros importados exitosamente.`);
            }
          },
        },
      ]
    );
  } catch (error: unknown) {
    Alert.alert('Error al importar', error instanceof Error ? error.message : 'No se pudo leer el archivo CSV');
  }
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  buttonDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.5,
  },
});
