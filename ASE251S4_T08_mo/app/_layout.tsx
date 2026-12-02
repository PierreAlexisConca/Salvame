import React, { useCallback, useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { AuthProvider, useAuthStore } from '../store/auth.store';
import { notificationService } from '../services';
import type { NotificationNavigationData } from '../services';
import { colors } from '../constants/colors';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Guarda de rutas basada en `Stack.Protected`, sin redirects que parpadeen
 * durante la restauración de sesión.
 */
function RootNavigator() {
  const router = useRouter();
  const { isAuthenticated, isRestoring } = useAuthStore();

  useEffect(() => {
    if (isRestoring) return;
    const hideSplash = async () => {
      try {
        await SplashScreen.hideAsync();
      } catch (error) {
        console.warn('No se pudo ocultar el splash:', error);
        // Intento de respaldo para cerrar el splash también en caso de error.
        try {
          await SplashScreen.hideAsync();
        } catch {
          // Sin acción adicional: se evita propagar el error del splash.
        }
      }
    };
    void hideSplash();
  }, [isRestoring]);

  const handleNotificationResponse = useCallback(
    (data: NotificationNavigationData) => {
      if (data.agrochemicalId) {
        router.push(
          `/(tabs)/agrochemicals?agrochemicalId=${encodeURIComponent(data.agrochemicalId)}`
        );
        return;
      }
      if (data.applicationId) {
        router.push(
          `/(tabs)/applications?applicationId=${encodeURIComponent(data.applicationId)}`
        );
      }
    },
    [router]
  );

  useEffect(() => {
    if (isRestoring || !isAuthenticated) return () => {};
    return notificationService.addResponseListener(handleNotificationResponse);
  }, [handleNotificationResponse, isAuthenticated, isRestoring]);

  if (isRestoring) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
