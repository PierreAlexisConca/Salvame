/**
 * Componente con botones de exportación PDF, Excel y CSV.
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { colors } from '../../constants/colors';
import { ExportFormat } from '../../types/reports.types';

interface Props {
  onExport: (format: ExportFormat) => void;
  isExporting: boolean;
  exportingFormat: ExportFormat | null;
}

export const ExportButtons: React.FC<Props> = ({
  onExport,
  isExporting,
  exportingFormat,
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Exportar reporte:</Text>
      <View style={styles.buttonRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Exportar a PDF"
          accessibilityState={{ disabled: isExporting, busy: isExporting && exportingFormat === 'PDF' }}
          style={[styles.btn, styles.btnPDF, isExporting && styles.btnDisabled]}
          onPress={() => onExport('PDF')}
          disabled={isExporting}
          activeOpacity={0.7}
        >
          {isExporting && exportingFormat === 'PDF' ? (
            <ActivityIndicator color={colors.white} size="small" />
          ) : (
            <>
              <Text style={styles.btnIcon}>📄</Text>
              <Text style={styles.btnText}>PDF</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Exportar a Excel"
          accessibilityState={{ disabled: isExporting, busy: isExporting && exportingFormat === 'EXCEL' }}
          style={[styles.btn, styles.btnExcel, isExporting && styles.btnDisabled]}
          onPress={() => onExport('EXCEL')}
          disabled={isExporting}
          activeOpacity={0.7}
        >
          {isExporting && exportingFormat === 'EXCEL' ? (
            <ActivityIndicator color={colors.white} size="small" />
          ) : (
            <>
              <Text style={styles.btnIcon}>📊</Text>
              <Text style={styles.btnText}>Excel</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Exportar a CSV"
          accessibilityState={{ disabled: isExporting, busy: isExporting && exportingFormat === 'CSV' }}
          style={[styles.btn, styles.btnCSV, isExporting && styles.btnDisabled]}
          onPress={() => onExport('CSV')}
          disabled={isExporting}
          activeOpacity={0.7}
        >
          {isExporting && exportingFormat === 'CSV' ? (
            <ActivityIndicator color={colors.white} size="small" />
          ) : (
            <>
              <Text style={styles.btnIcon}>📝</Text>
              <Text style={styles.btnText}>CSV</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.slateTextSecondary,
    marginBottom: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  btnPDF: {
    backgroundColor: colors.redDanger,
  },
  btnExcel: {
    backgroundColor: colors.greenSuccess,
  },
  btnCSV: {
    backgroundColor: colors.bluePrimary,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnIcon: {
    fontSize: 18,
    marginRight: 6,
  },
  btnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
});
