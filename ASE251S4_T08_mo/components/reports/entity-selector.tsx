/**
 * Componente selector de entidad para reportes.
 * Permite cambiar entre Productos, Agroquímicos, Pedidos y Clientes.
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { ReportEntityType, ReportEntityConfig } from '../../types/reports.types';

interface Props {
  selectedEntity: ReportEntityType;
  onSelectEntity: (entity: ReportEntityType) => void;
}

const ENTITY_CONFIGS: ReportEntityConfig[] = [
  {
    type: 'PRODUCTS',
    title: 'Productos',
    icon: '📦',
    color: colors.bluePrimary,
  },
  {
    type: 'AGROCHEMICALS',
    title: 'Agroquímicos',
    icon: '🧪',
    color: colors.greenSuccess,
  },
  {
    type: 'ORDERS',
    title: 'Pedidos',
    icon: '🛒',
    color: colors.amberWarning,
  },
  {
    type: 'CUSTOMERS',
    title: 'Clientes',
    icon: '👥',
    color: colors.purpleAccent,
  },
];

export const EntitySelector: React.FC<Props> = ({ selectedEntity, onSelectEntity }) => {
  return (
    <View style={styles.container}>
      {ENTITY_CONFIGS.map((config) => {
        const isSelected = selectedEntity === config.type;
        return (
          <TouchableOpacity
            key={config.type}
            accessibilityRole="button"
            accessibilityLabel={`Reporte de ${config.title}`}
            accessibilityState={{ selected: isSelected }}
            style={[
              styles.card,
              isSelected && { backgroundColor: config.color, borderColor: config.color },
            ]}
            onPress={() => onSelectEntity(config.type)}
            activeOpacity={0.7}
          >
            <Text style={[styles.icon, isSelected && styles.iconSelected]}>
              {config.icon}
            </Text>
            <Text style={[styles.title, isSelected && styles.titleSelected]}>
              {config.title}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 10,
  },
  card: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.slateBorderLight,
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  icon: {
    fontSize: 32,
    marginBottom: 8,
  },
  iconSelected: {
    fontSize: 36,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.slateTextSecondary,
    textAlign: 'center',
  },
  titleSelected: {
    color: colors.white,
    fontWeight: '700',
  },
});
