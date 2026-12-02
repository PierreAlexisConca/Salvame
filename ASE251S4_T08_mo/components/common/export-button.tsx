/**
 * Botones simples de exportar
 * Descarga archivos reales: PDF, Excel, CSV
 * Funciona en web y en móvil
 */

import React from 'react';
import { TouchableOpacity, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { colors } from '../../constants/colors';
import { borderRadius } from '../../constants/theme';

interface ExportButtonProps {
  format: 'PDF' | 'EXCEL' | 'CSV';
  entityName: string;
  data: any[];
  disabled?: boolean;
}

export function ExportButton({
  format,
  entityName,
  data,
  disabled = false,
}: ExportButtonProps) {
  const handleExport = async () => {
    if (!data || data.length === 0) {
      Alert.alert('Sin datos', 'No hay registros disponibles para exportar.');
      return;
    }

    try {
      if (format === 'PDF') {
        await exportPDF(entityName, data);
      } else if (format === 'EXCEL') {
        await exportExcel(entityName, data);
      } else if (format === 'CSV') {
        await exportCSV(entityName, data);
      }
    } catch (error: any) {
      console.error(`Error exportando a ${format}:`, error);
      Alert.alert('Error', error?.message || `No se pudo exportar a ${format}`);
    }
  };

  const getIcon = () => {
    switch (format) {
      case 'PDF':
        return 'document-outline';
      case 'EXCEL':
        return 'document-text-outline';
      case 'CSV':
        return 'code-slash-outline';
      default:
        return 'download-outline';
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={handleExport}
      disabled={disabled}
      accessibilityLabel={`Exportar a ${format}`}
    >
      <Ionicons
        name={getIcon()}
        size={18}
        color={colors.white}
      />
    </TouchableOpacity>
  );
}

async function getDownloadsDirectory(): Promise<string> {
  try {
    // @ts-ignore - SDK 58 compatibility
    const dir = FileSystem.documentDirectory;
    if (dir) return dir;
  } catch {
    // fallback
  }
  try {
    // @ts-ignore - SDK 58 compatibility
    const dir = FileSystem.cacheDirectory;
    if (dir) return dir;
  } catch {
    // fallback
  }
  return '';
}

async function exportPDF(entityName: string, data: any[]) {
  try {
    const doc = new jsPDF();
    const headers = Object.keys(data[0]);
    const timestamp = new Date().toLocaleString('es-PE');

    // Título
    doc.setFontSize(16);
    doc.text(`Reporte de ${entityName}`, 14, 22);

    // Metadatos
    doc.setFontSize(10);
    doc.text(`Fecha: ${timestamp}`, 14, 32);
    doc.text(`Total de registros: ${data.length}`, 14, 39);

    // Tabla manual sin autoTable
    let yPosition = 50;
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;
    const colWidth = (doc.internal.pageSize.getWidth() - 2 * margin) / Math.min(headers.length, 5);

    // Headers
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    headers.slice(0, 5).forEach((header, i) => {
      const text = header.substring(0, 20);
      doc.text(text, margin + i * colWidth, yPosition);
    });

    // Datos
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    data.forEach((row) => {
      yPosition += 6;
      if (yPosition > pageHeight - 20) {
        doc.addPage();
        yPosition = 20;
      }
      headers.slice(0, 5).forEach((header, i) => {
        const val = row[header];
        const text = val !== null && val !== undefined ? String(val).substring(0, 15) : '-';
        doc.text(text, margin + i * colWidth, yPosition);
      });
    });

    const fileName = `${entityName}_${new Date().getTime()}.pdf`;
    const pdfBlob = doc.output('blob');
    
    // En web, descargar directamente
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      Alert.alert('✅ PDF Descargado', `Archivo: ${fileName}`);
    } else {
      // En móvil, guardar en filesystem
      const fileUri = `${await getDownloadsDirectory()}${fileName}`;
      const pdfData = doc.output('dataurlstring').split(',')[1];
      if (pdfData) {
        await FileSystem.writeAsStringAsync(fileUri, pdfData, {
          encoding: FileSystem.EncodingType.Base64,
        });
      }
      Alert.alert('✅ PDF Descargado', `Archivo: ${fileName}\n\nGuardado en descargas`);
    }
  } catch (error: any) {
    throw new Error(error?.message || 'No se pudo generar PDF');
  }
}

async function exportExcel(entityName: string, data: any[]) {
  try {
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

    const fileName = `${entityName}_${new Date().getTime()}.xlsx`;

    // En web, descargar directamente
    if (Platform.OS === 'web') {
      XLSX.writeFile(wb, fileName);
      Alert.alert('✅ Excel Descargado', `Archivo: ${fileName}`);
    } else {
      // En móvil, guardar en filesystem
      const wbout = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
      const fileUri = `${await getDownloadsDirectory()}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, wbout, {
        encoding: FileSystem.EncodingType.Base64,
      });
      Alert.alert('✅ Excel Descargado', `Archivo: ${fileName}\n\nGuardado en descargas`);
    }
  } catch (error: any) {
    throw new Error(error?.message || 'No se pudo generar Excel');
  }
}

async function exportCSV(entityName: string, data: any[]) {
  try {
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
      Object.values(item)
        .map(v =>
          typeof v === 'string' && v.includes(',') ? `"${v}"` : v
        )
        .join(',')
    ).join('\n');
    const csv = `${headers}\n${rows}`;

    const fileName = `${entityName}_${new Date().getTime()}.csv`;

    // En web, descargar directamente
    if (Platform.OS === 'web') {
      const csvBlob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(csvBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      Alert.alert('✅ CSV Descargado', `Archivo: ${fileName}`);
    } else {
      // En móvil, guardar en filesystem
      const fileUri = `${await getDownloadsDirectory()}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, csv, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      Alert.alert(
        '✅ CSV Descargado',
        `Archivo: ${fileName}\n\nGuardado en descargas`
      );
    }
  } catch (error: any) {
    throw new Error(error?.message || 'No se pudo generar CSV');
  }
}

const styles = {
  button: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginLeft: 8,
  },
  buttonDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.5,
  },
};
