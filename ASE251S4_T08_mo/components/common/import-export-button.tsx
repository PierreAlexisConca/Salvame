/**
 * Botón compacto de Importar/Exportar para usar en headers
 * Soporta: PDF, Excel y CSV
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import * as XLSX from 'xlsx';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, spacing } from '../../constants/theme';

// Obtener directorio temporal de forma compatible con SDK 58
const getTempDirectory = () => {
  // En SDK 58, FileSystem.documentDirectory es una función, no propiedad
  try {
    // @ts-ignore - API puede variar en SDK 58
    return FileSystem.documentDirectory ?? '';
  } catch {
    return '';
  }
};

interface ImportExportButtonProps {
  entityName: string; // 'Clientes', 'Productos', etc.
  data: any[]; // Los datos a exportar
  onImport?: (data: any[]) => void; // Callback cuando se importan datos
  disabled?: boolean;
}

export function ImportExportButton({
  entityName,
  data,
  onImport,
  disabled = false,
}: ImportExportButtonProps) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Log para debug
  console.log(`ImportExportButton - ${entityName}:`, {
    dataLength: data?.length || 0,
    hasData: data && data.length > 0,
    firstItem: data?.[0],
  });

  // Validar que hay datos
  const validateData = (): boolean => {
    if (!data || data.length === 0) {
      Alert.alert('Sin datos', 'No hay registros disponibles para exportar.');
      return false;
    }
    return true;
  };

  // Exportar a PDF
  const handleExportPDF = async () => {
    setMenuVisible(false);
    
    if (!validateData()) return;

    setProcessing(true);

    try {
      console.log(`📄 Exportando ${data.length} registros a PDF...`);

      // Generar HTML para el PDF
      const headers = Object.keys(data[0]);
      const timestamp = new Date().toLocaleString('es-PE');

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: Arial, sans-serif;
              margin: 20px;
            }
            h1 {
              color: ${colors.reportAccent};
              border-bottom: 3px solid ${colors.reportAccent};
              padding-bottom: 10px;
            }
            .metadata {
              color: ${colors.reportMuted};
              margin-bottom: 20px;
              font-size: 12px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 20px;
            }
            th {
              background-color: ${colors.reportAccent};
              color: ${colors.white};
              padding: 10px;
              text-align: left;
              font-size: 11px;
            }
            td {
              border: 1px solid ${colors.reportBorder};
              padding: 8px;
              font-size: 10px;
            }
            tr:nth-child(even) {
              background-color: ${colors.reportRowAlt};
            }
            .footer {
              margin-top: 30px;
              text-align: center;
              color: ${colors.reportMuted};
              font-size: 10px;
            }
          </style>
        </head>
        <body>
          <h1>Reporte de ${entityName}</h1>
          <div class="metadata">
            <p><strong>Fecha de generación:</strong> ${timestamp}</p>
            <p><strong>Total de registros:</strong> ${data.length}</p>
          </div>
          
          <table>
            <thead>
              <tr>
                ${headers.map(h => `<th>${h}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${data.map(row => `
                <tr>
                  ${headers.map(h => `<td>${row[h] !== null && row[h] !== undefined ? String(row[h]) : '-'}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="footer">
            <p>Sistema de Gestión de Agroquímicos - AVSA</p>
          </div>
        </body>
        </html>
      `;

      // Generar PDF
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      console.log('✅ PDF generado en:', uri);

      // Compartir el archivo (descarga/guarda en vez de imprimir)
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Reporte de ${entityName}`,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('PDF Generado', `El archivo se guardó en: ${uri}`);
      }

      Alert.alert('✅ Exportado', `Reporte de ${entityName} exportado a PDF correctamente.`);
    } catch (error: any) {
      console.error('❌ Error al exportar PDF:', error);
      Alert.alert('Error', error?.message || 'No se pudo exportar a PDF');
    } finally {
      setProcessing(false);
    }
  };

  // Exportar a Excel
  const handleExportExcel = async () => {
    setMenuVisible(false);
    
    if (!validateData()) return;

    setProcessing(true);

    try {
      console.log(`📊 Exportando ${data.length} registros a Excel...`);

      // Limpiar los datos (remover campos internos)
      const cleanData = data.map(item => {
        const clean: any = {};
        Object.keys(item).forEach(key => {
          if (!key.startsWith('_') && key !== 'id') {
            clean[key] = item[key];
          }
        });
        return clean;
      });

      const ws = XLSX.utils.json_to_sheet(cleanData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, entityName);

      const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
      const fileName = `${entityName}_${new Date().getTime()}.xlsx`;
      const fileUri = `${getTempDirectory()}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, wbout, {
        encoding: FileSystem.EncodingType.Base64,
      });

      console.log('✅ Excel generado en:', fileUri);

      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: `Exportar ${entityName}`,
        UTI: 'com.microsoft.excel.xlsx',
      });

      Alert.alert('✅ Exportado', `${entityName} exportados a Excel correctamente.`);
    } catch (error: any) {
      console.error('❌ Error al exportar Excel:', error);
      Alert.alert('Error', error?.message || 'No se pudo exportar a Excel');
    } finally {
      setProcessing(false);
    }
  };

  // Exportar a CSV
  const handleExportCSV = async () => {
    setMenuVisible(false);
    
    if (!validateData()) return;

    setProcessing(true);

    try {
      console.log(`📝 Exportando ${data.length} registros a CSV...`);

      // Limpiar los datos
      const cleanData = data.map(item => {
        const clean: any = {};
        Object.keys(item).forEach(key => {
          if (!key.startsWith('_') && key !== 'id') {
            clean[key] = item[key];
          }
        });
        return clean;
      });

      const headers = Object.keys(cleanData[0] || {}).join(',');
      const rows = cleanData.map((item) => 
        Object.values(item).map(v => 
          typeof v === 'string' && v.includes(',') ? `"${v}"` : v
        ).join(',')
      ).join('\n');
      const csv = `${headers}\n${rows}`;

      const fileName = `${entityName}_${new Date().getTime()}.csv`;
      const fileUri = `${getTempDirectory()}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, csv, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      console.log('✅ CSV generado en:', fileUri);

      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: `Exportar ${entityName}`,
      });

      Alert.alert('✅ Exportado', `${entityName} exportados a CSV correctamente.`);
    } catch (error: any) {
      console.error('❌ Error al exportar CSV:', error);
      Alert.alert('Error', error?.message || 'No se pudo exportar a CSV');
    } finally {
      setProcessing(false);
    }
  };

  // Importar desde Excel
  const handleImportExcel = async () => {
    setMenuVisible(false);
    setProcessing(true);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setProcessing(false);
        return;
      }

      const file = result.assets[0];
      const base64 = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const workbook = XLSX.read(base64, { type: 'base64' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const importedData: any[] = XLSX.utils.sheet_to_json(worksheet);

      if (importedData.length === 0) {
        Alert.alert('Archivo vacío', 'El archivo no contiene datos.');
        setProcessing(false);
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
                console.log('Datos importados:', importedData);
                Alert.alert('✅ Listo', 'Datos importados exitosamente.');
              }
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'No se pudo importar el archivo');
    } finally {
      setProcessing(false);
    }
  };

  // Importar desde CSV
  const handleImportCSV = async () => {
    setMenuVisible(false);
    setProcessing(true);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/csv',
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setProcessing(false);
        return;
      }

      const file = result.assets[0];
      const content = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const lines = content.split('\n').filter((line) => line.trim().length > 0);
      if (lines.length < 2) {
        Alert.alert('Archivo vacío', 'El archivo no contiene datos.');
        setProcessing(false);
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().replace(/"/g, ''));
      const importedData = lines.slice(1).map((line) => {
        const values = line.split(',').map((v) => v.trim().replace(/"/g, ''));
        const obj: any = {};
        headers.forEach((header, index) => {
          obj[header] = values[index] || '';
        });
        return obj;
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
                console.log('Datos importados:', importedData);
                Alert.alert('✅ Listo', 'Datos importados exitosamente.');
              }
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'No se pudo importar el archivo');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.button, disabled && styles.buttonDisabled]}
        onPress={() => setMenuVisible(true)}
        disabled={disabled || processing}
        accessibilityRole="button"
        accessibilityLabel="Importar o exportar datos"
      >
        <Ionicons
          name={processing ? 'hourglass-outline' : 'download-outline'}
          size={18}
          color={colors.white}
        />
      </TouchableOpacity>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setMenuVisible(false)}>
          <View style={styles.menu}>
            <Text style={styles.menuTitle}>Importar / Exportar</Text>

            <Text style={styles.sectionTitle}>📤 Exportar</Text>
            
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Exportar a PDF"
              style={styles.menuItem}
              onPress={handleExportPDF}
            >
              <Ionicons name="document-outline" size={20} color={colors.error} />
              <Text style={styles.menuText}>Exportar a PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Exportar a Excel"
              style={styles.menuItem}
              onPress={handleExportExcel}
            >
              <Ionicons name="document-text-outline" size={20} color={colors.success} />
              <Text style={styles.menuText}>Exportar a Excel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Exportar a CSV"
              style={styles.menuItem}
              onPress={handleExportCSV}
            >
              <Ionicons name="code-slash-outline" size={20} color={colors.primary} />
              <Text style={styles.menuText}>Exportar a CSV</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>📥 Importar</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Importar desde Excel"
              style={styles.menuItem}
              onPress={handleImportExcel}
            >
              <Ionicons name="cloud-upload-outline" size={20} color={colors.success} />
              <Text style={styles.menuText}>Importar desde Excel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Importar desde CSV"
              style={styles.menuItem}
              onPress={handleImportCSV}
            >
              <Ionicons name="cloud-upload-outline" size={20} color={colors.success} />
              <Text style={styles.menuText}>Importar desde CSV</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Cancelar"
              style={styles.cancelButton}
              onPress={() => setMenuVisible(false)}
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.5,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  menu: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 340,
  },
  menuTitle: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceRaised,
    marginBottom: spacing.xs,
  },
  menuText: {
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  cancelButton: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  cancelText: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
