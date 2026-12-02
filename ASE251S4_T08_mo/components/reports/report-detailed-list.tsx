/**
 * Componente que muestra el reporte detallado con tabla responsiva y filtros.
 * Soporta las 4 entidades: Productos, Agroquímicos, Pedidos y Clientes.
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { colors } from '../../constants/colors';
import { Product, Agrochemical, Order, Customer } from '../../types';
import { ReportEntityType } from '../../types/reports.types';

interface Props {
  entityType: ReportEntityType;
  data: Product[] | Agrochemical[] | Order[] | Customer[];
}

export const ReportDetailedList: React.FC<Props> = ({ entityType, data }) => {
  const [searchText, setSearchText] = useState('');
  const [filterCategory, setFilterCategory] = useState('Todos');

  // Obtener categorías únicas según el tipo de entidad
  const categories = useMemo(() => {
    let cats: string[] = ['Todos'];
    
    switch (entityType) {
      case 'PRODUCTS':
        cats.push(...new Set((data as Product[]).map((p) => p.category ?? 'Sin categoría')));
        break;
      case 'AGROCHEMICALS':
        cats.push(...new Set((data as Agrochemical[]).map((a) => a.category ?? 'Sin categoría')));
        break;
      case 'ORDERS':
        cats.push(...new Set((data as Order[]).map((o) => o.status ?? 'Sin estado')));
        break;
      case 'CUSTOMERS':
        cats.push(...new Set((data as Customer[]).map((c) => c.country ?? 'Sin país')));
        break;
    }
    
    return cats;
  }, [data, entityType]);

  // Filtrar datos
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchesSearch = matchesSearchCriteria(item, searchText, entityType);
      const matchesFilter = matchesFilterCriteria(item, filterCategory, entityType);
      return matchesSearch && matchesFilter;
    });
  }, [data, searchText, filterCategory, entityType]);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>
        Reporte Detallado ({filteredData.length} registros)
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Buscar..."
        value={searchText}
        onChangeText={setSearchText}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            accessibilityRole="button"
            accessibilityLabel={cat}
            accessibilityState={{ selected: filterCategory === cat }}
            style={[styles.chip, filterCategory === cat && styles.chipActive]}
            onPress={() => setFilterCategory(cat)}
          >
            <Text
              style={[styles.chipText, filterCategory === cat && styles.chipTextActive]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {filteredData.length === 0 ? (
        <Text style={styles.emptyText}>No se encontraron registros.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View style={{ minWidth: 500 }}>
            {renderTable(entityType, filteredData)}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

// ============================================================================
// Funciones de filtrado
// ============================================================================

function matchesSearchCriteria(
  item: any,
  searchText: string,
  entityType: ReportEntityType
): boolean {
  if (!searchText) return true;
  const search = searchText.toLowerCase();

  switch (entityType) {
    case 'PRODUCTS':
      return (
        item.code?.toLowerCase().includes(search) ||
        item.name?.toLowerCase().includes(search)
      );
    case 'AGROCHEMICALS':
      return (
        item.commercialName?.toLowerCase().includes(search) ||
        item.activeIngredient?.toLowerCase().includes(search)
      );
    case 'ORDERS':
      return (
        item.orderNumber?.toLowerCase().includes(search) ||
        item.customerBusinessName?.toLowerCase().includes(search)
      );
    case 'CUSTOMERS':
      return (
        item.code?.toLowerCase().includes(search) ||
        item.businessName?.toLowerCase().includes(search) ||
        item.documentNumber?.toLowerCase().includes(search)
      );
    default:
      return true;
  }
}

function matchesFilterCriteria(
  item: any,
  filterCategory: string,
  entityType: ReportEntityType
): boolean {
  if (filterCategory === 'Todos') return true;

  switch (entityType) {
    case 'PRODUCTS':
      return (item.category ?? 'Sin categoría') === filterCategory;
    case 'AGROCHEMICALS':
      return (item.category ?? 'Sin categoría') === filterCategory;
    case 'ORDERS':
      return (item.status ?? 'Sin estado') === filterCategory;
    case 'CUSTOMERS':
      return (item.country ?? 'Sin país') === filterCategory;
    default:
      return true;
  }
}

// ============================================================================
// Renderizado de tablas por entidad
// ============================================================================

function renderTable(entityType: ReportEntityType, data: any[]) {
  switch (entityType) {
    case 'PRODUCTS':
      return renderProductsTable(data);
    case 'AGROCHEMICALS':
      return renderAgrochemicalsTable(data);
    case 'ORDERS':
      return renderOrdersTable(data);
    case 'CUSTOMERS':
      return renderCustomersTable(data);
    default:
      return null;
  }
}

function renderProductsTable(products: Product[]) {
  return (
    <>
      <View style={styles.tableHeader}>
        <Text style={[styles.th, { flex: 1 }]}>Código</Text>
        <Text style={[styles.th, { flex: 2 }]}>Producto</Text>
        <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>Precio</Text>
        <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>Stock</Text>
      </View>

      {products.map((item, index) => (
        <View
          key={item.id}
          style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.codeText}>{item.code ?? ''}</Text>
          </View>
          <View style={{ flex: 2 }}>
            <Text style={styles.nameText}>{item.name ?? ''}</Text>
            <Text style={styles.catSubtext}>{item.category ?? ''}</Text>
          </View>
          <Text style={[styles.td, { flex: 1, textAlign: 'right' }]}>
            S/ {(item.unitPrice ?? 0).toFixed(2)}
          </Text>
          <Text style={[styles.td, { flex: 1, textAlign: 'right', fontWeight: '700' }]}>
            {item.currentStock ?? 0}
          </Text>
        </View>
      ))}
    </>
  );
}

function renderAgrochemicalsTable(agrochemicals: Agrochemical[]) {
  return (
    <>
      <View style={styles.tableHeader}>
        <Text style={[styles.th, { flex: 2 }]}>Nombre Comercial</Text>
        <Text style={[styles.th, { flex: 2 }]}>Ingrediente</Text>
        <Text style={[styles.th, { flex: 1 }]}>Categoría</Text>
      </View>

      {agrochemicals.map((item, index) => (
        <View
          key={item.id}
          style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
        >
          <View style={{ flex: 2 }}>
            <Text style={styles.nameText}>{item.commercialName ?? ''}</Text>
            <Text style={styles.catSubtext}>{item.manufacturer ?? ''}</Text>
          </View>
          <Text style={[styles.td, { flex: 2 }]}>
            {item.activeIngredient ?? ''}
          </Text>
          <Text style={[styles.td, { flex: 1 }]}>
            {item.category ?? ''}
          </Text>
        </View>
      ))}
    </>
  );
}

function renderOrdersTable(orders: Order[]) {
  return (
    <>
      <View style={styles.tableHeader}>
        <Text style={[styles.th, { flex: 1 }]}>N° Pedido</Text>
        <Text style={[styles.th, { flex: 2 }]}>Cliente</Text>
        <Text style={[styles.th, { flex: 1 }]}>Estado</Text>
        <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>Total</Text>
      </View>

      {orders.map((item, index) => (
        <View
          key={item.id}
          style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.codeText}>{item.orderNumber ?? ''}</Text>
          </View>
          <View style={{ flex: 2 }}>
            <Text style={styles.nameText}>{item.customerBusinessName ?? ''}</Text>
            <Text style={styles.catSubtext}>{item.orderDate ?? ''}</Text>
          </View>
          <Text style={[styles.td, { flex: 1 }]}>
            {item.status ?? ''}
          </Text>
          <Text style={[styles.td, { flex: 1, textAlign: 'right', fontWeight: '700' }]}>
            S/ {(item.total ?? 0).toFixed(2)}
          </Text>
        </View>
      ))}
    </>
  );
}

function renderCustomersTable(customers: Customer[]) {
  return (
    <>
      <View style={styles.tableHeader}>
        <Text style={[styles.th, { flex: 1 }]}>Código</Text>
        <Text style={[styles.th, { flex: 2 }]}>Razón Social</Text>
        <Text style={[styles.th, { flex: 1 }]}>Documento</Text>
        <Text style={[styles.th, { flex: 1 }]}>Estado</Text>
      </View>

      {customers.map((item, index) => (
        <View
          key={item.id}
          style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.codeText}>{item.code ?? ''}</Text>
          </View>
          <View style={{ flex: 2 }}>
            <Text style={styles.nameText}>{item.businessName ?? ''}</Text>
            <Text style={styles.catSubtext}>{item.city ?? ''}</Text>
          </View>
          <Text style={[styles.td, { flex: 1 }]}>
            {item.documentNumber ?? ''}
          </Text>
          <Text style={[styles.td, { flex: 1 }]}>
            {item.state === 'A' ? 'Activo' : 'Inactivo'}
          </Text>
        </View>
      ))}
    </>
  );
}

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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.slateTextDark,
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.slateBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
    fontSize: 14,
  },
  chipRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.slateBgAlt,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: colors.bluePrimary,
  },
  chipText: {
    fontSize: 12,
    color: colors.slateTextBody,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.white,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.slateTextHeading,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  th: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.slateBorderLight,
  },
  tableRowAlt: {
    backgroundColor: colors.slateBgLight,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.bluePrimary,
  },
  nameText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.slateTextDark,
  },
  catSubtext: {
    fontSize: 11,
    color: colors.slateTextMuted,
  },
  td: {
    fontSize: 13,
    color: colors.slateTextBody,
  },
  emptyText: {
    textAlign: 'center',
    color: colors.slateTextMuted,
    paddingVertical: 20,
  },
});
