import React, { useId } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants/theme';

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
}

/**
 * Campo de texto con etiqueta, error y pista. Se apoya en `AppInput` el
 * `TextInput` de React Native: el alto mínimo de 44pt mantiene el área táctil
 * por encima del mínimo recomendado por las guías de Material.
 */
export function AppInput({
  label,
  error,
  hint,
  required = false,
  containerStyle,
  style,
  multiline,
  ...props
}: Props) {
  const generatedId = useId();
  const labelId = `${generatedId}-label`;
  const messageId = `${generatedId}-message`;
  const message = error ?? hint;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text nativeID={labelId} style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <TextInput
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          error ? styles.inputError : null,
          props.editable === false && styles.inputDisabled,
          style,
        ]}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        multiline={multiline}
        // Evita que el cursor quede invisible si el placeholder está vacío.
        cursorColor={colors.primary}
        nativeID={generatedId}
        accessibilityLabelledBy={label ? labelId : undefined}
        accessibilityLabel={label ?? props.accessibilityLabel}
        accessibilityHint={message ?? undefined}
        accessibilityState={{
          disabled: props.editable === false,
          ...props.accessibilityState,
        }}
        aria-invalid={!!error}
        aria-errormessage={error ? messageId : undefined}
        aria-required={required}
        {...props}
      />
      {message ? (
        <Text
          nativeID={messageId}
          style={error ? styles.errorText : styles.hintText}
          accessibilityRole={error ? 'alert' : 'text'}
          accessibilityLiveRegion={error ? 'polite' : undefined}
          aria-live={error ? 'polite' : undefined}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { fontSize: fontSize.xs, color: colors.textSecondary, marginBottom: 6, fontWeight: fontWeight.medium },
  required: { color: colors.primary },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
    minHeight: 46,
  },
  inputMultiline: { minHeight: 88, textAlignVertical: 'top', paddingTop: spacing.md },
  inputError: { borderColor: colors.error },
  inputDisabled: { opacity: 0.6 },
  errorText: { fontSize: fontSize.xs, color: colors.error, marginTop: 5 },
  hintText: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 5 },
});

export default AppInput;