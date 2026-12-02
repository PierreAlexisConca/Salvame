/**
 * Menú desplegable para Importar/Exportar
 * Ubicado en la esquina superior izquierda
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import { colors } from '../../constants/colors';
import { ExportFormat } from '../../types/reports.types';

interface ImportExportMenuProps {
  onExport: (format: ExportFormat) => void;
  onImport: (format: 'EXCEL' | 'CSV') => void;
  isExporting: boolean;
  exportingFormat: ExportFormat | null;
  disabled?: boolean;
}

export default function ImportExportMenu({
  onExport,
  onImport,
  isExporting,
  exportingFormat,
  disabled = false,
}: ImportExportMenuProps) {
  const [menuVisible, setMenuVisible] = useState(false);

  const handleExport = (format: ExportFormat) => {
    setMenuVisible(false);
    onExport(format);
  };

  const handleImport = (format: 'EXCEL' | 'CSV') => {
    setMenuVisible(false);
    onImport(format);
  };

  return (
    <View style={styles.container}>
      {/* Botón principal */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Menú de importar y exportar"
        accessibilityState={{ disabled: disabled || isExporting }}
        style={[styles.mainButton, disabled && styles.mainButtonDisabled]}
        onPress={() => setMenuVisible(true)}
        disabled={disabled || isExporting}
        activeOpacity={0.7}
      >
        <Text style={styles.icon}>⚡</Text>
        <Text style={styles.mainButtonText}>
          {isExporting ? 'Procesando...' : 'Acciones'}
        </Text>
      </TouchableOpacity>

      {/* Modal con opciones */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setMenuVisible(false)}>
          <View style={styles.menuContainer}>
            {/* Sección Exportar */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📤 Exportar</Text>
              
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Exportar a PDF"
                style={styles.menuItem}
                onPress={() => handleExport('PDF')}
                disabled={isExporting && exportingFormat === 'PDF'}
              >
                <Text style={styles.menuIcon}>📄</Text>
                <Text style={styles.menuText}>
                  {isExporting && exportingFormat === 'PDF'
                    ? 'Generando PDF...'
                    : 'Exportar a PDF'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Exportar a Excel"
                style={styles.menuItem}
                onPress={() => handleExport('EXCEL')}
                disabled={isExporting && exportingFormat === 'EXCEL'}
              >
                <Text style={styles.menuIcon}>📊</Text>
                <Text style={styles.menuText}>
                  {isExporting && exportingFormat === 'EXCEL'
                    ? 'Generando Excel...'
                    : 'Exportar a Excel'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Exportar a CSV"
                style={styles.menuItem}
                onPress={() => handleExport('CSV')}
                disabled={isExporting && exportingFormat === 'CSV'}
              >
                <Text style={styles.menuIcon}>📝</Text>
                <Text style={styles.menuText}>
                  {isExporting && exportingFormat === 'CSV'
                    ? 'Generando CSV...'
                    : 'Exportar a CSV'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Divisor */}
            <View style={styles.divider} />

            {/* Sección Importar */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📥 Importar</Text>
              
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Importar desde Excel"
                style={styles.menuItem}
                onPress={() => handleImport('EXCEL')}
              >
                <Text style={styles.menuIcon}>📊</Text>
                <Text style={styles.menuText}>Importar desde Excel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Importar desde CSV"
                style={styles.menuItem}
                onPress={() => handleImport('CSV')}
              >
                <Text style={styles.menuIcon}>📝</Text>
                <Text style={styles.menuText}>Importar desde CSV</Text>
              </TouchableOpacity>
            </View>

            {/* Botón cancelar */}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  mainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  mainButtonDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.6,
  },
  icon: {
    fontSize: 18,
  },
  mainButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlayLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  menuContainer: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    width: '100%',
    maxWidth: 320,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 8,
    paddingLeft: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 12,
    backgroundColor: colors.slateBgSubtle,
    marginBottom: 6,
  },
  menuIcon: {
    fontSize: 20,
  },
  menuText: {
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  cancelButton: {
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: colors.slateBgMuted,
  },
  cancelText: {
    fontSize: 15,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
