/**
 * Hook para gestionar notificaciones de vencimiento de agroquímicos.
 * Programa alertas automáticas basadas en fechas de registro SENASA.
 */
import { useCallback } from 'react';
import { notificationService } from '../services';
import { storage } from '../utils/storage';
import type { Agrochemical } from '../types';

const STORAGE_KEY_PREFIX = '@agrochemical_notification:';

interface NotificationState {
  notificationId: string;
  agrochemicalId: string;
  expiryDate: string;
  scheduledAt: string;
}

interface UseAgrochemicalNotificationsResult {
  scheduleExpiryNotification: (agrochemical: Agrochemical) => Promise<boolean>;
  cancelExpiryNotification: (agrochemicalId: string) => Promise<void>;
  hasScheduledNotification: (agrochemicalId: string) => Promise<boolean>;
  scheduleAllActiveNotifications: (agrochemicals: Agrochemical[]) => Promise<void>;
  requestPermissions: () => Promise<boolean>;
}

/** Hook para gestionar notificaciones de vencimiento de agroquímicos. */
export function useAgrochemicalNotifications(): UseAgrochemicalNotificationsResult {
  const getStorageKey = useCallback((agrochemicalId: string) => {
    return `${STORAGE_KEY_PREFIX}${agrochemicalId}`;
  }, []);

  const saveNotificationState = useCallback(
    async (agrochemicalId: string, notificationId: string, expiryDate: string) => {
      try {
        const state: NotificationState = {
          notificationId,
          agrochemicalId,
          expiryDate,
          scheduledAt: new Date().toISOString(),
        };
        await storage.setObject<NotificationState>(getStorageKey(agrochemicalId), state);
      } catch (error) {
        console.error('Error al guardar estado de notificación:', error);
      }
    },
    [getStorageKey]
  );

  const getNotificationState = useCallback(
    async (agrochemicalId: string): Promise<NotificationState | null> => {
      try {
        return await storage.getObject<NotificationState>(getStorageKey(agrochemicalId));
      } catch (error) {
        console.error('Error al obtener estado de notificación:', error);
        return null;
      }
    },
    [getStorageKey]
  );

  const removeNotificationState = useCallback(
    async (agrochemicalId: string) => {
      try {
        await storage.remove(getStorageKey(agrochemicalId));
      } catch (error) {
        console.error('Error al eliminar estado de notificación:', error);
      }
    },
    [getStorageKey]
  );

  const scheduleExpiryNotification = useCallback(
    async (agrochemical: Agrochemical): Promise<boolean> => {
      if (!agrochemical.registrationExpiry || !agrochemical.commercialName) return false;

      const existingState = await getNotificationState(agrochemical.id);
      if (existingState?.expiryDate === agrochemical.registrationExpiry) return true;

      if (existingState) {
        await notificationService.cancelNotification(existingState.notificationId);
      }

      const expiryTime = new Date(`${agrochemical.registrationExpiry}T00:00:00`).getTime();
      const daysUntilExpiry = Math.ceil((expiryTime - Date.now()) / 86_400_000);

      if (daysUntilExpiry < 0) {
        const result = await notificationService.notifyExpired(
          agrochemical.id,
          agrochemical.commercialName
        );
        if (!result.success || !result.notificationId) return false;
        await saveNotificationState(
          agrochemical.id,
          result.notificationId,
          agrochemical.registrationExpiry
        );
        return true;
      }

      const daysBeforeAlert = daysUntilExpiry < 30 ? 0 : 30;
      const result = await notificationService.scheduleExpiryAlert(
        agrochemical.id,
        agrochemical.commercialName,
        agrochemical.registrationExpiry,
        daysBeforeAlert
      );
      if (!result.success || !result.notificationId) return false;
      await saveNotificationState(
        agrochemical.id,
        result.notificationId,
        agrochemical.registrationExpiry
      );
      return true;
    },
    [getNotificationState, saveNotificationState]
  );

  const cancelExpiryNotification = useCallback(
    async (agrochemicalId: string) => {
      const state = await getNotificationState(agrochemicalId);
      if (state) {
        await notificationService.cancelNotification(state.notificationId);
        await removeNotificationState(agrochemicalId);
      }
    },
    [getNotificationState, removeNotificationState]
  );

  const hasScheduledNotification = useCallback(
    async (agrochemicalId: string): Promise<boolean> => {
      return (await getNotificationState(agrochemicalId)) !== null;
    },
    [getNotificationState]
  );

  const scheduleAllActiveNotifications = useCallback(
    async (agrochemicals: Agrochemical[]) => {
      const activeWithExpiry = agrochemicals.filter(
        (item) => item.active === true && item.registrationExpiry && item.commercialName
      );
      let scheduled = 0;
      for (const agrochemical of activeWithExpiry) {
        if (await scheduleExpiryNotification(agrochemical)) scheduled += 1;
      }
      console.log(`Notificaciones programadas: ${scheduled} de ${activeWithExpiry.length}`);
    },
    [scheduleExpiryNotification]
  );

  const requestPermissions = useCallback(async (): Promise<boolean> => {
    return notificationService.requestPermissions();
  }, []);

  return {
    scheduleExpiryNotification,
    cancelExpiryNotification,
    hasScheduledNotification,
    scheduleAllActiveNotifications,
    requestPermissions,
  };
}

/** Cancela todas las notificaciones y elimina sus estados guardados. */
export async function clearAllAgrochemicalNotifications(): Promise<void> {
  try {
    await notificationService.cancelAllNotifications();
    const keys = await storage.getAllKeys();
    const notificationKeys = keys.filter((key) => key.startsWith(STORAGE_KEY_PREFIX));
    await storage.multiRemove(notificationKeys);
  } catch (error) {
    console.error('Error al limpiar notificaciones:', error);
  }
}
