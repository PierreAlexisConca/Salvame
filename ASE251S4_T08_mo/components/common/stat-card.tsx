import React from 'react';
import { Pressable, Text, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';
import type { BadgeTone } from '../ui/status-badge';

interface Props {
  label: string;
  value: string;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: BadgeTone;
  /** Píldora secundaria bajo el valor (contexto del número). */
  caption?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

const TONES: Record<BadgeTone, { fg: string; bg: string; border: string }> = {
  success: { fg: colors.success, bg: colors.successBg, border: colors.successBorder },
  danger: { fg: colors.error, bg: colors.errorBg, border: colors.errorBorder },
  warning: { fg: colors.warning, bg: colors.warningBg, border: colors.warningBorder },
  info: { fg: colors.info, bg: colors.infoBg, border: colors.infoBorder },
  neutral: { fg: colors.textSecondary, bg: colors.surfaceRaised, border: colors.border },
  muted: { fg: colors.textMuted, bg: colors.surfaceAlt, border: colors.borderLight },
};

/** Contenido de la tarjeta; se extrae para no duplicar el marcado. */
function StatCardBody({ label, value, icon, tone = 'neutral', caption }: Omit<Props, 'onPress' | 'style'>) {
  const t = TONES[tone];
  return (
    <>
      <View style={[styles.iconWrap, { backgroundColor: t.bg, borderColor: t.border }]}>
        {icon ? <Ionicons name={icon} size={18} color={t.fg} /> : null}
      </View>
      <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
      {caption ? (
        <Text style={[styles.caption, { color: t.fg }]} numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </>
  );
}

/**
 * Tarjeta métrica del dashboard. Cuando recibe `onPress` se comporta como
 * enlace corto hacia el módulo correspondiente.
 */
export function StatCard({ onPress, style, ...rest }: Props) {
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${rest.label}: ${rest.value}`}
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      >
        <StatCardBody {...rest} />
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, style]}>
      <StatCardBody {...rest} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: 2,
  },
  pressed: { opacity: 0.7 },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  value: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold, color: colors.textPrimary },
  label: { fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 15 },
  caption: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold, marginTop: 2 },
});

export default StatCard;