import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { imagePickerService } from '../../services/image-picker.service';
import { notificationService } from '../../services/notification.service';

describe('Permission denial handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('ImagePickerService', () => {
    it('does not take a photo when camera permission is denied', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      await expect(imagePickerService.takePhoto()).resolves.toEqual({
        success: false,
        error: 'Permiso de cámara denegado',
      });
      expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalledWith(
        'Permiso requerido',
        expect.any(String),
        expect.any(Array)
      );
    });

    it('does not open the gallery when media library permission is denied', async () => {
      (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'denied',
      });

      await expect(imagePickerService.pickFromGallery()).resolves.toEqual({
        success: false,
        error: 'Permiso de galería denegado',
      });
      expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
      expect(Alert.alert).toHaveBeenCalled();
    });

    it('returns a camera permission error when launching the camera fails', async () => {
      (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({
        status: 'granted',
      });
      (ImagePicker.launchCameraAsync as jest.Mock).mockRejectedValue(new Error('camera broken'));

      await expect(imagePickerService.takePhoto()).resolves.toEqual({
        success: false,
        error: 'camera broken',
      });
    });
  });

  describe('NotificationService', () => {
    it('returns false when notifications are denied on both requests', async () => {
      (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
      (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });

      await expect(notificationService.requestPermissions()).resolves.toBe(false);
      expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    });

    it('does not schedule an expiry alert without permission', async () => {
      (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
      (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });

      await expect(
        notificationService.scheduleExpiryAlert('agro-1', 'Producto', '2030-01-01')
      ).resolves.toEqual({ success: false, error: 'Permiso de notificaciones denegado' });
      expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('creates the Android channel only after permission is granted', async () => {
      (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });

      await expect(notificationService.requestPermissions()).resolves.toBe(true);
      expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
        'agrochemical-alerts',
        expect.objectContaining({ name: 'Alertas de Agroquímicos' })
      );
    });
  });
});
