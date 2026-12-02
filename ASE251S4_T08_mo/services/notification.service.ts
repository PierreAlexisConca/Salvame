/**
 * Servicio para notificaciones locales.
 * Usado principalmente para alertas de vencimiento de registros SENASA.
 */
import { Platform } from 'react-native';
import { colors } from '../constants/colors';

// Solo importar expo-notifications si NO es web
let Notifications: any = null;
if (Platform.OS !== 'web') {
  // Loaded lazily because expo-notifications is unavailable on web.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
  
  // Configuración global del comportamiento de notificaciones
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export interface NotificationScheduleResult {
  success: boolean;
  notificationId?: string;
  error?: string;
}

export interface NotificationNavigationData {
  type?: string;
  agrochemicalId?: string;
  applicationId?: string;
}

export class NotificationService {
  /**
   * Solicita permisos de notificaciones.
   * En iOS son obligatorios, en Android API 33+ también.
   */
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'web') {
      console.warn('Notifications not supported on web');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Permiso de notificaciones denegado');
      return false;
    }

    // Configurar canal de notificaciones en Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('agrochemical-alerts', {
        name: 'Alertas de Agroquímicos',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: colors.orangeAlert,
        sound: 'default',
        description: 'Notificaciones sobre vencimientos de registros SENASA y periodos de carencia',
      });
    }

    return true;
  }

  /**
   * Programa una notificación para alertar sobre vencimiento próximo de registro SENASA.
   * Se programa 30 días antes del vencimiento.
   */
  async scheduleExpiryAlert(
    agrochemicalId: string,
    commercialName: string,
    expiryDate: string,
    daysBeforeAlert: number = 30
  ): Promise<NotificationScheduleResult> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return { success: false, error: 'Permiso de notificaciones denegado' };
      }

      // Calcular fecha de notificación (X días antes del vencimiento)
      const expiryTime = new Date(expiryDate + 'T00:00:00').getTime();
      const alertTime = expiryTime - daysBeforeAlert * 24 * 60 * 60 * 1000;
      const now = Date.now();

      if (alertTime <= now) {
        return {
          success: false,
          error: 'La fecha de alerta ya pasó',
        };
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⚠️ Registro SENASA próximo a vencer',
          body: `El agroquímico "${commercialName}" vence en ${daysBeforeAlert} días. Verifica su renovación.`,
          data: {
            type: 'EXPIRY_WARNING',
            agrochemicalId,
            expiryDate,
          },
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: {
          date: new Date(alertTime),
          channelId: Platform.OS === 'android' ? 'agrochemical-alerts' : undefined,
        },
      });

      return { success: true, notificationId };
    } catch (error) {
      console.error('Error al programar notificación:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al programar notificación',
      };
    }
  }

  /**
   * Programa una notificación inmediata cuando un registro ya venció.
   */
  async notifyExpired(
    agrochemicalId: string,
    commercialName: string
  ): Promise<NotificationScheduleResult> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return { success: false, error: 'Permiso de notificaciones denegado' };
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🚨 Registro SENASA vencido',
          body: `El agroquímico "${commercialName}" tiene su registro vencido. No debe ser utilizado hasta su renovación.`,
          data: {
            type: 'EXPIRED',
            agrochemicalId,
          },
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: null, // Notificación inmediata
      });

      return { success: true, notificationId };
    } catch (error) {
      console.error('Error al enviar notificación:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al enviar notificación',
      };
    }
  }

  /**
   * Programa recordatorio de periodo de carencia después de una aplicación.
   */
  async scheduleWaitingPeriodReminder(
    applicationId: string,
    agrochemicalName: string,
    applicationDate: string,
    waitingPeriodDays: number
  ): Promise<NotificationScheduleResult> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return { success: false, error: 'Permiso de notificaciones denegado' };
      }

      if (waitingPeriodDays <= 0) {
        return { success: false, error: 'Periodo de carencia inválido' };
      }

      // Calcular fecha de fin del periodo de carencia
      const applicationTime = new Date(applicationDate + 'T00:00:00').getTime();
      const harvestReadyTime = applicationTime + waitingPeriodDays * 24 * 60 * 60 * 1000;
      const now = Date.now();

      if (harvestReadyTime <= now) {
        return { success: false, error: 'El periodo de carencia ya finalizó' };
      }

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '✅ Periodo de carencia completado',
          body: `El periodo de ${waitingPeriodDays} días del agroquímico "${agrochemicalName}" ha finalizado. La cosecha ya es segura.`,
          data: {
            type: 'WAITING_PERIOD_COMPLETE',
            applicationId,
            agrochemicalName,
          },
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.DEFAULT,
        },
        trigger: {
          date: new Date(harvestReadyTime),
          channelId: Platform.OS === 'android' ? 'agrochemical-alerts' : undefined,
        },
      });

      return { success: true, notificationId };
    } catch (error) {
      console.error('Error al programar recordatorio:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al programar recordatorio',
      };
    }
  }

  /**
   * Cancela una notificación programada por su ID.
   */
  async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.error('Error al cancelar notificación:', error);
    }
  }

  /**
   * Cancela todas las notificaciones programadas.
   */
  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error al cancelar notificaciones:', error);
    }
  }

  /**
   * Obtiene todas las notificaciones programadas.
   */
  async getScheduledNotifications(): Promise<unknown[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error al obtener notificaciones:', error);
      return [];
    }
  }

  /**
   * Limpia el badge de notificaciones (contador en el ícono de la app).
   */
  async clearBadge(): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch (error) {
      console.error('Error al limpiar badge:', error);
    }
  }

  /** Registers a tap handler and returns a disposer that removes the subscription. */
  addResponseListener(onResponse: (data: NotificationNavigationData) => void): () => void {
    if (Platform.OS === 'web' || !Notifications) return () => {};
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response: { notification?: { request?: { content?: { data?: unknown } } } }) => {
        const data = response.notification?.request?.content?.data ?? {};
        onResponse(data as NotificationNavigationData);
      }
    );
    return () => subscription.remove();
  }
}

export const notificationService = new NotificationService();
export default notificationService;
