import React from 'react';
import { Modal, Pressable, Text, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';
import { AppButton } from './app-button';
import { hapticError, hapticLight } from '../../utils/haptics';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` para borrados y cancelaciones irreversibles. */
  tone?: 'default' | 'danger';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

/**
 * Confirmación para acciones destructivas o irreversibles (desactivar un
 * maestro, cancelar un pedido, cerrar sesión).
 *
 * Es un modal propio en lugar de `Alert.alert` porque los alerts nativos no
 * permiten estilizar el mensaje ni bloquear la acción mientras corre la
 * petición, y este diálogo sí expone estado `loading`.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'default',
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  const handleConfirm = async () => {
    if (tone === 'danger') hapticError();
    else hapticLight();
    await onConfirm();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar diálogo de confirmación"
        style={styles.backdrop}
        onPress={loading ? undefined : onCancel}
      >
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={[styles.iconWrap, tone === 'danger' ? styles.iconDanger : styles.iconDefault]}>
            <Ionicons
              name={tone === 'danger' ? 'alert' : 'help-circle'}
              size={26}
              color={tone === 'danger' ? colors.error : colors.info}
            />
          </View>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.actions}>
            <AppButton
              label={cancelLabel}
              onPress={onCancel}
              variant="secondary"
              disabled={loading}
              style={styles.action}
            />
            <AppButton
              label={confirmLabel}
              onPress={handleConfirm}
              variant={tone === 'danger' ? 'danger' : 'primary'}
              loading={loading}
              style={styles.action}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default ConfirmDialog;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  iconDefault: { backgroundColor: colors.infoBg, borderWidth: 1, borderColor: colors.infoBorder },
  iconDanger: { backgroundColor: colors.errorBg, borderWidth: 1, borderColor: colors.errorBorder },
  title: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  message: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  actions: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  action: { flex: 1 },
});
