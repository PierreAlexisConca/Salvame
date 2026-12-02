import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';

interface Props {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  onAdd?: () => void;
  addLabel?: string;
  loading?: boolean;
  rightActions?: React.ReactNode; // Nuevo: permite agregar acciones personalizadas
}

export function AppHeader({
  title,
  subtitle,
  onRefresh,
  onAdd,
  addLabel = 'Nuevo',
  loading = false,
  rightActions,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.actions}>
        {rightActions}
        {onRefresh && (
          <TouchableOpacity
            onPress={onRefresh}
            style={styles.iconBtn}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Refrescar datos"
          >
            <Ionicons name={loading ? 'sync' : 'refresh'} size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
        {onAdd && (
          <TouchableOpacity
            onPress={onAdd}
            style={styles.addBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={addLabel}
          >
            <Ionicons name="add" size={16} color={colors.white} />
            <Text style={styles.addLabel}>{addLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  titleBlock: { flex: 1 },
  title: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, color: colors.textPrimary },
  subtitle: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBtn: { width: 36, height: 36, borderRadius: borderRadius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryDark, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: borderRadius.lg },
  addLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.white },
});
export default AppHeader;
