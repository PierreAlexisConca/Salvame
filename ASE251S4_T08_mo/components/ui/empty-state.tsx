import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, spacing } from '../../constants/theme';
export function EmptyState({ icon = 'file-tray-outline', title, subtitle }: { icon?: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string }) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={48} color={colors.textMuted} />
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', padding: spacing['4xl'], backgroundColor: colors.surface, borderRadius: borderRadius['2xl'], borderWidth: 1, borderColor: colors.borderLight, gap: spacing.sm },
  title: { fontSize: fontSize.base, fontWeight: '600', color: colors.textSecondary, textAlign: 'center' },
  subtitle: { fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'center' },
});
export default EmptyState;
