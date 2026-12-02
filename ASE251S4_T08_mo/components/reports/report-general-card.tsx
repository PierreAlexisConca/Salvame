/**
 * Componente que muestra el reporte general con KPIs principales.
 * Soporta las 4 entidades: Productos, Agroquímicos, Pedidos y Clientes.
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import {
  EntityStatistics,
  ProductStatistics,
  AgrochemicalStatistics,
  OrderStatistics,
  CustomerStatistics,
  ReportEntityType,
} from '../../types/reports.types';

/** Type guards remove the need for unsafe `as any` casts on the union. */
function isProductStatistics(stats: EntityStatistics): stats is ProductStatistics {
  return 'totalProducts' in stats;
}
function isAgrochemicalStatistics(stats: EntityStatistics): stats is AgrochemicalStatistics {
  return 'totalAgrochemicals' in stats;
}
function isOrderStatistics(stats: EntityStatistics): stats is OrderStatistics {
  return 'totalOrders' in stats;
}
function isCustomerStatistics(stats: EntityStatistics): stats is CustomerStatistics {
  return 'totalCustomers' in stats;
}

interface Props {
  entityType: ReportEntityType;
  statistics: EntityStatistics | null;
}

export const ReportGeneralCard: React.FC<Props> = ({ entityType, statistics }) => {
  const formattedDate = useMemo(() => {
    return new Date().toLocaleString('es-PE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }, []);

  if (!statistics) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>No hay datos disponibles</Text>
      </View>
    );
  }

  const renderKPIs = () => {
    if (entityType === 'PRODUCTS' && isProductStatistics(statistics)) {
      return renderProductKPIs(statistics);
    }
    if (entityType === 'AGROCHEMICALS' && isAgrochemicalStatistics(statistics)) {
      return renderAgrochemicalKPIs(statistics);
    }
    if (entityType === 'ORDERS' && isOrderStatistics(statistics)) {
      return renderOrderKPIs(statistics);
    }
    if (entityType === 'CUSTOMERS' && isCustomerStatistics(statistics)) {
      return renderCustomerKPIs(statistics);
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reporte General</Text>
      <Text style={styles.date}>Fecha de consulta: {formattedDate}</Text>
      <View style={styles.grid}>{renderKPIs()}</View>
    </View>
  );
};

// ============================================================================
// Renderizado de KPIs por entidad
// ============================================================================

function renderProductKPIs(stats: ProductStatistics) {
  return (
    <>
      <KPIBox
        value={stats.totalProducts}
        label="Total Productos"
        color={colors.bluePrimary}
      />
      <KPIBox
        value={stats.productsAvailable}
        label="Disponibles"
        color={colors.greenSuccess}
      />
      <KPIBox
        value={stats.productsLowStock}
        label="Stock Bajo"
        color={colors.amberWarning}
      />
      <KPIBox
        value={stats.productsOutOfStock}
        label="Agotados"
        color={colors.redDanger}
      />
      <KPIBox
        value={`S/ ${stats.totalInventoryValue.toFixed(2)}`}
        label="Valor Total Inventario"
        color={colors.purpleAccent}
      />
      <KPIBox
        value={`S/ ${stats.averagePrice.toFixed(2)}`}
        label="Precio Promedio"
        color={colors.tealAccent}
      />
    </>
  );
}

function renderAgrochemicalKPIs(stats: AgrochemicalStatistics) {
  return (
    <>
      <KPIBox
        value={stats.totalAgrochemicals}
        label="Total Agroquímicos"
        color={colors.greenSuccess}
      />
      <KPIBox
        value={stats.activeAgrochemicals}
        label="Activos"
        color={colors.tealAccent}
      />
      <KPIBox
        value={stats.expiringSoon}
        label="Por Vencer (90 días)"
        color={colors.amberWarning}
      />
      <KPIBox
        value={stats.expired}
        label="Vencidos"
        color={colors.redDanger}
      />
      <KPIBox
        value={stats.averageMaxDose.toFixed(2)}
        label="Dosis Promedio"
        color={colors.bluePrimary}
      />
      <KPIBox
        value={Math.round(stats.averageWaitingPeriod)}
        label="Días Espera Prom."
        color={colors.purpleAccent}
      />
    </>
  );
}

function renderOrderKPIs(stats: OrderStatistics) {
  return (
    <>
      <KPIBox
        value={stats.totalOrders}
        label="Total Pedidos"
        color={colors.amberWarning}
      />
      <KPIBox
        value={`S/ ${stats.totalRevenue.toFixed(2)}`}
        label="Ingresos Totales"
        color={colors.greenSuccess}
      />
      <KPIBox
        value={`S/ ${stats.averageOrderValue.toFixed(2)}`}
        label="Valor Promedio"
        color={colors.bluePrimary}
      />
      <KPIBox
        value={stats.ordersByStatus.delivered}
        label="Entregados"
        color={colors.tealAccent}
      />
      <KPIBox
        value={stats.ordersByStatus.pending}
        label="Pendientes"
        color={colors.amberWarning}
      />
      <KPIBox
        value={stats.productsSold}
        label="Productos Vendidos"
        color={colors.purpleAccent}
      />
    </>
  );
}

function renderCustomerKPIs(stats: CustomerStatistics) {
  return (
    <>
      <KPIBox
        value={stats.totalCustomers}
        label="Total Clientes"
        color={colors.purpleAccent}
      />
      <KPIBox
        value={stats.activeCustomers}
        label="Activos"
        color={colors.greenSuccess}
      />
      <KPIBox
        value={stats.inactiveCustomers}
        label="Inactivos"
        color={colors.slateTextMuted}
      />
      <KPIBox
        value={stats.withOrders}
        label="Con Pedidos"
        color={colors.bluePrimary}
      />
      <KPIBox
        value={stats.withoutOrders}
        label="Sin Pedidos"
        color={colors.amberWarning}
      />
      <KPIBox
        value={stats.averageOrdersPerCustomer.toFixed(1)}
        label="Pedidos Promedio"
        color={colors.tealAccent}
      />
    </>
  );
}

// ============================================================================
// Componente KPIBox reutilizable
// ============================================================================

interface KPIBoxProps {
  value: string | number;
  label: string;
  color: string;
}

const KPIBox: React.FC<KPIBoxProps> = ({ value, label, color }) => (
  <View style={[styles.kpiBox, { borderLeftColor: color }]}>
    <Text style={styles.kpiValue}>{value}</Text>
    <Text style={styles.kpiLabel}>{label}</Text>
  </View>
);

// ============================================================================
// Estilos
// ============================================================================

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.slateTextDark,
  },
  date: {
    fontSize: 12,
    color: colors.slateTextMuted,
    marginBottom: 12,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  kpiBox: {
    width: '48%',
    backgroundColor: colors.slateBgLight,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.slateTextHeading,
  },
  kpiLabel: {
    fontSize: 12,
    color: colors.slateTextSecondary,
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.slateTextMuted,
    paddingVertical: 20,
  },
});
