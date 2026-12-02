import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight } from '../../constants/theme';

export type BadgeTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'muted';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  /** Punto de color a la izquierda; útil para estados sin semántica de color fuerte. */
  dot?: boolean;
}

const TONES: Record<BadgeTone, { bg: string; border: string; fg: string; dot: string }> = {
  success: { bg: colors.successBg, border: colors.successBorder, fg: colors.success, dot: colors.success },
  danger: { bg: colors.errorBg, border: colors.errorBorder, fg: colors.error, dot: colors.error },
  warning: { bg: colors.warningBg, border: colors.warningBorder, fg: colors.warning, dot: colors.warning },
  info: { bg: colors.infoBg, border: colors.infoBorder, fg: colors.info, dot: colors.info },
  neutral: { bg: colors.surfaceRaised, border: colors.border, fg: colors.textSecondary, dot: colors.textSecondary },
  muted: { bg: colors.surfaceAlt, border: colors.borderLight, fg: colors.textMuted, dot: colors.textMuted },
};

/** Badge genérico por tono. */
export function Badge({ label, tone = 'neutral', dot = false }: BadgeProps) {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg, borderColor: t.border }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: t.dot }]} /> : null}
      <Text style={[styles.text, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Estado activo/inactivo de los maestros de MongoDB (agroquímicos y
 * productos). El backend nunca devuelve `active: null`, así que cualquier valor
 * distinto de `true` se muestra como inactivo.
 */
export function StatusBadge({
  active,
  activeLabel = 'Activo',
  inactiveLabel = 'Inactivo',
}: {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
}) {
  return (
    <Badge label={active ? activeLabel : inactiveLabel} tone={active ? 'success' : 'muted'} dot />
  );
}

/**
 * Estado de un cliente. El campo real es `state` ('A' | 'I'); `active` llega
 * siempre `null` desde el backend y por eso no se usa como fuente de verdad.
 */
export function CustomerStateBadge({ state }: { state: string | null }) {
  return state === 'A' ? <Badge label="Activo" tone="success" dot /> : <Badge label="Inactivo" tone="muted" dot />;
}

const ORDER_TONES: Record<string, BadgeTone> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  IN_PROCESS: 'info',
  DELIVERED: 'success',
  CANCELLED: 'danger',
};

const APPLICATION_TONES: Record<string, BadgeTone> = {
  SCHEDULED: 'warning',
  IN_PROCESS: 'info',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

export function OrderStatusBadge({ status, labels }: { status: string | null; labels: Record<string, string> }) {
  const key = status ?? '';
  return <Badge label={labels[key] ?? key ?? '—'} tone={ORDER_TONES[key] ?? 'neutral'} dot />;
}

export function ApplicationStatusBadge({
  status,
  labels,
}: {
  status: string | null;
  labels: Record<string, string>;
}) {
  const key = status ?? '';
  return <Badge label={labels[key] ?? key ?? '—'} tone={APPLICATION_TONES[key] ?? 'neutral'} dot />;
}

const CATEGORY_COLORS: Record<string, string> = {
  INSECTICIDE: colors.categoryInsecticide,
  FUNGICIDE: colors.categoryFungicide,
  HERBICIDE: colors.categoryHerbicide,
  FERTILIZER: colors.categoryFertilizer,
  BIOSTIMULANT: colors.categoryBiostimulant,
  OTHER: colors.categoryOther,
};

/** Badge de categoría con el color de la paleta compartida con el frontend web. */
export function CategoryBadge({ category, labels }: { category: string; labels: readonly { value: string; label: string }[] }) {
  const color = CATEGORY_COLORS[category] ?? colors.categoryOther;
  const label = labels.find((c) => c.value === category)?.label ?? category;
  return (
    <View style={[styles.badge, { backgroundColor: `${color}1a`, borderColor: `${color}55` }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: fontSize.xs, fontWeight: fontWeight.semibold, letterSpacing: 0.3 },
});

export default StatusBadge;