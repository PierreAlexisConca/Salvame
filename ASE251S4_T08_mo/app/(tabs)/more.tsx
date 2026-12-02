import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/common';
import { ConfirmDialog } from '../../components/common/confirm-dialog';
import { Badge } from '../../components/ui';
import { useAuth } from '../../hooks/use-auth';
import { ROLE_LABELS } from '../../services/auth.service';
import { API_BASE_URL } from '../../constants/config';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';

const MODULES = [
  {
    href: '/orders' as const,
    icon: 'cart-outline' as const,
    label: 'Pedidos',
    description: 'Crear pedidos, avanzar su estado y cancelar con devolución de stock.',
  },
  {
    href: '/stock' as const,
    icon: 'swap-vertical-outline' as const,
    label: 'Movimientos de stock',
    description: 'Entradas y salidas de inventario; actualizan el stock del producto.',
  },
  {
    href: '/reports' as const,
    icon: 'bar-chart-outline' as const,
    label: 'Reportes',
    description: 'Estadísticas generales, exportación a PDF, Excel y CSV, e importación.',
  },
];

export default function MoreScreen() {
  const { user, signOut } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const runSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
    setConfirm(false);
    // No hace falta navegar: `Stack.Protected` en app/_layout.tsx cambia a login.
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.body}>
        <AppHeader title="Más" subtitle="Módulos y sesión" />

        <View style={styles.scroll}>
          <Text style={styles.sectionLabel}>Módulos</Text>
          {MODULES.map((module) => (
            <Pressable
              key={module.href}
              accessibilityRole="button"
              accessibilityLabel={module.label}
              onPress={() => router.push(module.href)}
              style={({ pressed }) => [styles.moduleRow, pressed && styles.pressed]}
            >
              <View style={styles.moduleIcon}>
                <Ionicons name={module.icon} size={19} color={colors.primary} />
              </View>
              <View style={styles.moduleText}>
                <Text style={styles.moduleLabel}>{module.label}</Text>
                <Text style={styles.moduleDescription}>{module.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}

          <Text style={styles.sectionLabel}>Sesión</Text>
          <View style={styles.sessionCard}>
            <View style={styles.sessionTop}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={20} color={colors.primary} />
              </View>
              <View style={styles.sessionText}>
                <Text style={styles.sessionName} numberOfLines={1}>
                  {user?.name ?? 'Invitado'}
                </Text>
                <Text style={styles.sessionRole}>
                  {user ? ROLE_LABELS[user.role] : ''} · {user?.email ?? ''}
                </Text>
              </View>
              {user ? <Badge label={user.role} tone="info" /> : null}
            </View>

            <View style={styles.notice}>
              <Ionicons name="shield-outline" size={16} color={colors.warning} />
              <Text style={styles.noticeText}>
                Sesión local de demostración. El backend no valida credenciales, así que cerrar
                sesión solo borra los datos guardados en este dispositivo.
              </Text>
            </View>

            <View style={styles.apiRow}>
              <Text style={styles.apiLabel}>Backend</Text>
              <Text style={styles.apiValue} numberOfLines={1}>
                {API_BASE_URL}
              </Text>
            </View>

            <View style={styles.signOut}>
              <ConfirmDialog
                visible={confirm}
                title="Cerrar sesión"
                message="Se borrará la sesión guardada en este dispositivo. Tendrás que volver a elegir un perfil de demostración."
                confirmLabel="Cerrar sesión"
                tone="danger"
                loading={signingOut}
                onConfirm={runSignOut}
                onCancel={() => setConfirm(false)}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
                onPress={() => setConfirm(true)}
                style={({ pressed }) => [styles.signOutBtn, pressed && styles.pressed]}
              >
                <Ionicons name="log-out-outline" size={18} color={colors.error} />
                <Text style={styles.signOutText}>Cerrar sesión</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, padding: spacing.lg },
  scroll: { marginTop: spacing.sm },
  sectionLabel: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  pressed: { opacity: 0.7 },
  moduleIcon: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleText: { flex: 1 },
  moduleLabel: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.textPrimary },
  moduleDescription: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2, lineHeight: 15 },
  sessionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
  },
  sessionTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionText: { flex: 1 },
  sessionName: { fontSize: fontSize.base, fontWeight: fontWeight.semibold, color: colors.textPrimary },
  sessionRole: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 1 },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  noticeText: { flex: 1, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 16 },
  apiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  apiLabel: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  apiValue: { flex: 1, fontSize: fontSize.xs, color: colors.textSecondary },
  signOut: { marginTop: spacing.md },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorBg,
  },
  signOutText: { fontSize: fontSize.sm, fontWeight: fontWeight.semibold, color: colors.error },
});