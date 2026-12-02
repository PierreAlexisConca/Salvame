import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';
interface Tab { value: string; label: string; }
interface Props { tabs: Tab[]; selected: string; onSelect: (v: string) => void; }
export function FilterTabs({ tabs, selected, onSelect }: Props) {
  return (
    <View style={styles.container}>
      {tabs.map(tab => (
        <TouchableOpacity
          key={tab.value}
          onPress={() => onSelect(tab.value)}
          style={[styles.tab, selected === tab.value && styles.tabActive]}
          activeOpacity={0.8}
          accessibilityRole="tab"
          accessibilityState={{ selected: selected === tab.value }}
          accessibilityLabel={tab.label}
        >
          <Text style={[styles.label, selected === tab.value && styles.labelActive]}>{tab.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: 3, gap: 2 },
  tab: { flex: 1, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm, borderRadius: borderRadius.md, alignItems: 'center' },
  tabActive: { backgroundColor: colors.primary },
  label: { fontSize: fontSize.xs, fontWeight: fontWeight.medium, color: colors.textSecondary },
  labelActive: { color: colors.white, fontWeight: fontWeight.semibold },
});
export default FilterTabs;
