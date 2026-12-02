import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton, AppInput } from '../components/common';
import { ErrorBanner } from '../components/ui';
import { useAuth } from '../hooks/use-auth';
import { colors } from '../constants/colors';
import { borderRadius, fontSize, fontWeight, spacing } from '../constants/theme';
import { hapticError } from '../utils/haptics';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = useCallback(async () => {
    if (loading) return;
    const errors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      errors.username = 'El usuario es obligatorio.';
    }
    if (!password) {
      errors.password = 'La contraseña es obligatoria.';
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      hapticError();
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const result = await signIn({ username, password });
      if (!result.success) {
        hapticError();
        const errMessage = result.error ?? 'No se pudo iniciar sesión.';
        setError(errMessage);
        setFieldErrors({ password: errMessage });
      }
      // Si tiene éxito, `isAuthenticated` cambia y `Stack.Protected` en
      // app/_layout.tsx reemplaza el login por las pestañas: no hace falta
      // navegar a mano y así no se ve un parpadeo de la pantalla de login.
    } finally {
      setLoading(false);
    }
  }, [signIn, username, password, loading]);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.logo}>
              <Ionicons name="leaf" size={30} color={colors.primary} />
            </View>
            <Text style={styles.brand}>AVSA</Text>
            <Text style={styles.tagline}>Sistema de Gestión Agroquímica</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Iniciar sesión</Text>

            {error ? <ErrorBanner message={error} /> : null}

            <AppInput
              label="Usuario"
              value={username}
              onChangeText={(v) => {
                setUsername(v);
                if (fieldErrors.username) setFieldErrors((e) => ({ ...e, username: undefined }));
              }}
              error={fieldErrors.username}
              placeholder="admin"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              editable={!loading}
            />

            <View>
              <AppInput
                label="Contraseña"
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (fieldErrors.password) setFieldErrors((e) => ({ ...e, password: undefined }));
                }}
                error={fieldErrors.password}
                placeholder="••••••••"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                secureTextEntry={!showPassword}
                returnKeyType="go"
                onSubmitEditing={submit}
                editable={!loading}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                disabled={loading}
                accessibilityState={{ disabled: loading }}
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eye}
                hitSlop={8}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            <AppButton
              label="Entrar"
              onPress={submit}
              loading={loading}
              disabled={loading}
              fullWidth
              style={styles.submit}
            />
          </View>

          <View style={styles.notice}>
            <Ionicons name="information-circle-outline" size={16} color={colors.info} />
            <Text style={styles.noticeText}>
              Las credenciales se validan en el servicio de autenticación configurado fuera de la
              aplicación. No se guardan contraseñas en el dispositivo.
            </Text>
          </View>


        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.xl, paddingBottom: spacing['4xl'], gap: spacing.lg },
  hero: { alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.sm },
  logo: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  brand: { fontSize: fontSize['3xl'], fontWeight: fontWeight.bold, color: colors.textPrimary },
  tagline: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.xl,
  },
  cardTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  eye: { position: 'absolute', right: spacing.md, bottom: spacing.md + 5 },
  submit: { marginTop: spacing.sm },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.infoBg,
    borderWidth: 1,
    borderColor: colors.infoBorder,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  noticeText: { flex: 1, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 17 },
});