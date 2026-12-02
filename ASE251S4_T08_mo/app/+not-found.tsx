import { router, Stack } from 'expo-router';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { colors } from '../constants/colors';
import { fontSize, spacing } from '../constants/theme';
import { useAuth } from '../hooks/use-auth';

export default function NotFoundScreen() {
  const { isAuthenticated } = useAuth();

  const handleReturn = () => {
    if (isAuthenticated) {
      router.replace('/(tabs)');
    } else {
      router.replace('/login');
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'No encontrado' }} />
      <View style={styles.container}>
        <Text style={styles.title}>404</Text>
        <Text style={styles.sub}>Pantalla no encontrada.</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver al inicio o ingresar"
          onPress={handleReturn}
          style={styles.linkButton}
        >
          <Text style={styles.link}>Volver al Inicio</Text>
        </Pressable>
      </View>
    </>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, gap: spacing.md },
  title: { fontSize: fontSize['3xl'], color: colors.textPrimary, fontWeight: '800' },
  sub: { fontSize: fontSize.base, color: colors.textSecondary },
  linkButton: { marginTop: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  link: { fontSize: fontSize.sm, color: colors.primary },
});
