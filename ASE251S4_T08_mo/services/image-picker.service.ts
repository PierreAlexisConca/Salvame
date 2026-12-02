/**
 * Servicio para captura de imágenes desde cámara o galería.
 * Utilizado principalmente para documentar agroquímicos (etiquetas, envases).
 */
import { Alert, Platform } from 'react-native';

// Solo importar expo-image-picker si NO es web
let ImagePicker: any = null;
if (Platform.OS !== 'web') {
  // Loaded lazily because expo-image-picker is unavailable on web.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ImagePicker = require('expo-image-picker');
}

export interface ImageResult {
  success: boolean;
  uri?: string;
  error?: string;
}

export class ImagePickerService {
  /**
   * Solicita permisos de cámara si no están otorgados.
   * En iOS los permisos son obligatorios, en Android API 33+ también.
   */
  async requestCameraPermission(): Promise<boolean> {
    if (Platform.OS === 'web' || !ImagePicker) {
      return false;
    }
    
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert(
        'Permiso requerido',
        'Se necesita acceso a la cámara para tomar fotos de los productos.',
        [{ text: 'OK' }]
      );
      return false;
    }
    
    return true;
  }

  /**
   * Solicita permisos de galería si no están otorgados.
   * En iOS y Android API 33+ los permisos son obligatorios.
   */
  async requestMediaLibraryPermission(): Promise<boolean> {
    if (Platform.OS === 'web' || !ImagePicker) {
      return false;
    }
    
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert(
        'Permiso requerido',
        'Se necesita acceso a la galería para seleccionar imágenes.',
        [{ text: 'OK' }]
      );
      return false;
    }
    
    return true;
  }

  /**
   * Abre la cámara para tomar una foto.
   * Configuración optimizada para fotos de etiquetas/documentos.
   */
  async takePhoto(): Promise<ImageResult> {
    if (Platform.OS === 'web') {
      // En web, usamos input file con capture
      return this.pickFromGallery(); // Redirigir a galería en web
    }

    try {
      const hasPermission = await this.requestCameraPermission();
      if (!hasPermission) {
        return { success: false, error: 'Permiso de cámara denegado' };
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8, // Compresión moderada para balance tamaño/calidad
        exif: false, // No incluir metadatos EXIF por privacidad
      });

      if (result.canceled) {
        return { success: false, error: 'Captura cancelada' };
      }

      return {
        success: true,
        uri: result.assets[0].uri,
      };
    } catch (error) {
      console.error('Error al tomar foto:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al acceder a la cámara',
      };
    }
  }

  /**
   * Abre la galería para seleccionar una imagen existente.
   */
  async pickFromGallery(): Promise<ImageResult> {
    if (Platform.OS === 'web') {
      // En web, usar input file HTML
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        
        input.onchange = (e: any) => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (event: any) => {
              resolve({
                success: true,
                uri: event.target.result,
              });
            };
            reader.onerror = () => {
              resolve({
                success: false,
                error: 'Error al leer la imagen',
              });
            };
            reader.readAsDataURL(file);
          } else {
            resolve({
              success: false,
              error: 'No se seleccionó ninguna imagen',
            });
          }
        };
        
        input.click();
      });
    }

    try {
      const hasPermission = await this.requestMediaLibraryPermission();
      if (!hasPermission) {
        return { success: false, error: 'Permiso de galería denegado' };
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        exif: false,
      });

      if (result.canceled) {
        return { success: false, error: 'Selección cancelada' };
      }

      return {
        success: true,
        uri: result.assets[0].uri,
      };
    } catch (error) {
      console.error('Error al seleccionar imagen:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error al acceder a la galería',
      };
    }
  }

  /**
   * Muestra un diálogo para elegir entre cámara o galería.
   */
  showImageSourceDialog(
    onCamera: () => void,
    onGallery: () => void
  ): void {
    Alert.alert(
      'Seleccionar imagen',
      'Elige cómo quieres agregar la imagen del agroquímico',
      [
        {
          text: 'Tomar foto',
          onPress: onCamera,
        },
        {
          text: 'Elegir de galería',
          onPress: onGallery,
        },
        {
          text: 'Cancelar',
          style: 'cancel',
        },
      ],
      { cancelable: true }
    );
  }
}

export const imagePickerService = new ImagePickerService();
export default imagePickerService;
