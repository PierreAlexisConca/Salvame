import React, { useId, useMemo, useState } from 'react';
import { Pressable, Text, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal } from '../ui/bottom-sheet-modal';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';

export interface SelectOption {
  value: string;
  label: string;
  /** Texto secundario bajo la etiqueta. */
  hint?: string;
  disabled?: boolean;
}

interface Props {
  label?: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  /** Impide abrir la lista (por ejemplo, pedidos ya entregados). */
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Select sin dependencias externas.
 *
 * React Native no trae un picker entre plataformas, y las librerías de terceros
 * (`@react-native-picker/picker`)ímponen un look nativo distinto en iOS y
 * Android. Este selector reutiliza `BottomSheetModal` para que el formulario
 * tenga la misma interacción en toda la app.
 */
export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Selecciona una opción',
  error,
  hint,
  required = false,
  disabled = false,
  containerStyle,
}: Props) {
  const [open, setOpen] = useState(false);
  const generatedId = useId();
  const labelId = `select-label-${generatedId}`;
  const messageId = `select-msg-${generatedId}`;
  const message = error ?? hint;

  const selected = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value],
  );

  const labelStyle = [
    styles.label,
    selected ? styles.valueSelected : styles.valuePlaceholder,
    disabled && styles.valueDisabled,
  ];

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text nativeID={labelId} style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: open }}
        accessibilityLabel={label ?? placeholder}
        accessibilityLabelledBy={label ? labelId : undefined}
        accessibilityHint={message ?? undefined}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          error && styles.triggerError,
          pressed && !disabled && styles.triggerPressed,
        ]}
      >
        <View style={styles.triggerRow}>
          <View style={styles.triggerText}>
            <Text style={labelStyle} numberOfLines={1}>
              {selected ? selected.label : placeholder}
            </Text>
            {selected?.hint ? (
              <Text style={styles.selectedHint} numberOfLines={1}>
                {selected.hint}
              </Text>
            ) : null}
          </View>
          <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
        </View>
      </Pressable>

      {message ? (
        <Text
          nativeID={messageId}
          accessibilityRole={error ? 'alert' : 'text'}
          style={error ? styles.errorText : styles.hintText}
        >
          {message}
        </Text>
      ) : null}

      <BottomSheetModal visible={open} title={label ?? placeholder} onClose={() => setOpen(false)}>
        <View style={styles.list}>
          {options.length === 0 ? (
            <Text style={styles.emptyText}>No hay opciones disponibles.</Text>
          ) : (
            options.map((option) => {
              const isSelected = option.value === value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected: isSelected, disabled: option.disabled }}
                  disabled={option.disabled}
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    isSelected && styles.optionSelected,
                    pressed && !option.disabled && styles.optionPressed,
                    option.disabled && styles.optionDisabled,
                  ]}
                >
                  <View style={styles.optionText}>
                    <Text
                      style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}
                      numberOfLines={1}
                    >
                      {option.label}
                    </Text>
                    {option.hint ? (
                      <Text style={styles.optionHint} numberOfLines={1}>
                        {option.hint}
                      </Text>
                    ) : null}
                  </View>
                  {isSelected ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
                </Pressable>
              );
            })
          )}
        </View>
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { fontSize: fontSize.xs, color: colors.textSecondary, marginBottom: 6, fontWeight: fontWeight.medium },
  required: { color: colors.primary },
  trigger: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    minHeight: 46,
    justifyContent: 'center',
  },
  triggerError: { borderColor: colors.error },
  triggerPressed: { opacity: 0.75 },
  triggerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  triggerText: { flex: 1 },
  valueSelected: { fontSize: fontSize.sm, color: colors.textPrimary },
  valuePlaceholder: { fontSize: fontSize.sm, color: colors.textMuted },
  valueDisabled: { color: colors.textMuted },
  selectedHint: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 1 },
  errorText: { fontSize: fontSize.xs, color: colors.error, marginTop: 5 },
  hintText: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 5 },
  list: { gap: spacing.xs },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionSelected: { backgroundColor: colors.surfaceRaised, borderColor: colors.primaryDark },
  optionPressed: { opacity: 0.7 },
  optionDisabled: { opacity: 0.4 },
  optionText: { flex: 1 },
  optionLabel: { fontSize: fontSize.sm, color: colors.textPrimary },
  optionLabelSelected: { color: colors.primary, fontWeight: fontWeight.semibold },
  optionHint: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  emptyText: { fontSize: fontSize.sm, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.lg },
});

export default SelectField;