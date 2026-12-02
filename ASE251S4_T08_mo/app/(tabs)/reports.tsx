/**
 * Pantalla de Reportes - Módulo completo con 4 entidades
 * Soporta: Productos, Agroquímicos, Pedidos y Clientes
 * Exportación: PDF, Excel, CSV
 * Importación: Excel, CSV
 */

import React, { useState, useMemo } from 'react';
import { StyleSheet, ScrollView, View, Alert, Text, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ReportEntityType, EntityStatistics, ExportFormat } from '../../types/reports.types';
import { useReportsData } from '../../hooks/use-reports-data';
import {
  ReportGeneralCard,
  ReportDetailedList,
  EntitySelector,
  ImportExportMenu,
} from '../../components/reports';
import {
  calculateProductStatistics,
  calculateAgrochemicalStatistics,
  calculateOrderStatistics,
  calculateCustomerStatistics,
  exportToPDF,
  exportToExcel,
  exportToCSV,
  importFromExcel,
  importFromCSV,
} from '../../services/reports';
import { colors } from '../../constants/colors';
import { spacing } from '../../constants/theme';


export default function ReportsScreen() {
  // Estado de entidad seleccionada
  const [selectedEntity, setSelectedEntity] = useState<ReportEntityType>('PRODUCTS');

  // Estado de datos y carga encapsulado en hook reutilizable
  const { products, agrochemicals, orders, customers, loading } = useReportsData();

  // Estado de exportación
  const [isExporting, setIsExporting] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);

  /**
   * Calcula estadísticas según la entidad seleccionada.
   */
  const statistics: EntityStatistics | null = useMemo(() => {
    if (loading) return null;

    switch (selectedEntity) {
      case 'PRODUCTS':
        return calculateProductStatistics(products);
      case 'AGROCHEMICALS':
        return calculateAgrochemicalStatistics(agrochemicals);
      case 'ORDERS':
        return calculateOrderStatistics(orders);
      case 'CUSTOMERS':
        return calculateCustomerStatistics(customers, orders);
      default:
        return null;
    }
  }, [selectedEntity, products, agrochemicals, orders, customers, loading]);

  /**
   * Obtiene los datos de la entidad seleccionada.
   */
  const currentData = useMemo(() => {
    switch (selectedEntity) {
      case 'PRODUCTS':
        return products;
      case 'AGROCHEMICALS':
        return agrochemicals;
      case 'ORDERS':
        return orders;
      case 'CUSTOMERS':
        return customers;
      default:
        return [];
    }
  }, [selectedEntity, products, agrochemicals, orders, customers]);

  /**
   * Maneja la exportación según el formato seleccionado.
   */
  const handleExport = async (format: ExportFormat) => {
    if (currentData.length === 0) {
      Alert.alert('Sin datos', 'No hay registros disponibles para exportar.');
      return;
    }

    setIsExporting(true);
    setExportingFormat(format);

    try {
      let result;

      switch (format) {
        case 'PDF':
          result = await exportToPDF(selectedEntity, currentData, { orders });
          break;
        case 'EXCEL':
          result = await exportToExcel(selectedEntity, currentData, { orders });
          break;
        case 'CSV':
          result = await exportToCSV(selectedEntity, currentData);
          break;
      }

      if (!result.success) {
        Alert.alert('Error al exportar', result.error || 'No se pudo generar el archivo.');
      }
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Error al exportar el reporte.');
    } finally {
      setIsExporting(false);
      setExportingFormat(null);
    }
  };

  /**
   * Maneja la importación según el formato seleccionado.
   */
  const handleImport = async (format: 'EXCEL' | 'CSV') => {
    try {
      let result;

      if (format === 'EXCEL') {
        result = await importFromExcel(selectedEntity);
      } else {
        result = await importFromCSV(selectedEntity);
      }

      if (result.success && result.data) {
        // Aquí podrías procesar los datos importados
        // Por ejemplo, enviarlos al backend o agregarlos a la lista local
        Alert.alert(
          '📥 Datos importados',
          `Se importaron ${result.totalRows} registros. Los datos están listos para ser procesados.`,
          [
            {
              text: 'Ver datos',
              onPress: () => console.log('Datos importados:', result.data),
            },
            { text: 'OK' },
          ]
        );
      } else if (result.error) {
        Alert.alert('Error al importar', result.error);
      }
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Error al importar el archivo.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
        {/* Título */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>📊 Módulo de Reportes</Text>
              <Text style={styles.subtitle}>
                Selecciona una entidad para ver estadísticas y exportar datos
              </Text>
            </View>
            <ImportExportMenu
              onExport={handleExport}
              onImport={handleImport}
              isExporting={isExporting}
              exportingFormat={exportingFormat}
              disabled={loading}
            />
          </View>
        </View>

        {/* Selector de entidad */}
        <EntitySelector
          selectedEntity={selectedEntity}
          onSelectEntity={setSelectedEntity}
        />

        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Cargando datos...</Text>
          </View>
        ) : (
          <>
            {/* Reporte general con KPIs */}
            <ReportGeneralCard entityType={selectedEntity} statistics={statistics} />

            {/* Reporte detallado con tabla */}
            <ReportDetailedList entityType={selectedEntity} data={currentData} />

            {/* Información adicional */}
            <View style={styles.infoBox}>
              <Text style={styles.infoIcon}>ℹ️</Text>
              <Text style={styles.infoText}>
                Los reportes utilizan datos en tiempo real del sistema. Las estadísticas
                se calculan automáticamente al cambiar de entidad.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing['3xl'],
  },
  header: {
    marginBottom: spacing.lg,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.textMuted,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.blueLight,
    borderWidth: 1,
    borderColor: colors.blueBorder,
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    gap: 12,
  },
  infoIcon: {
    fontSize: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: colors.blueDark,
    lineHeight: 18,
  },
});