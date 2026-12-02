/**
 * Hook para gestionar imágenes de agroquímicos en almacenamiento local.
 * Todas las lecturas y escrituras pasan por el wrapper `utils/storage`.
 */
import { useCallback, useEffect, useState } from 'react';
import { imagePickerService } from '../services';
import { storage } from '../utils/storage';

const STORAGE_KEY_PREFIX = '@agrochemical_image:';

interface UseAgrochemicalImageResult {
  imageUri: string | null;
  loading: boolean;
  error: string | null;
  takePhoto: () => Promise<void>;
  pickFromGallery: () => Promise<void>;
  removeImage: () => Promise<void>;
  showImageSourceDialog: () => void;
}

/** Hook para gestionar la imagen de un agroquímico específico. */
export function useAgrochemicalImage(agrochemicalId: string): UseAgrochemicalImageResult {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const storageKey = `${STORAGE_KEY_PREFIX}${agrochemicalId}`;

  useEffect(() => {
    let isCurrent = true;

    const loadImage = async () => {
      try {
        setLoading(true);
        setError(null);
        const uri = await storage.get(storageKey);
        if (!isCurrent) return;
        setImageUri(uri);
      } catch (err) {
        if (!isCurrent) return;
        console.error('Error al cargar imagen:', err);
        setError('No se pudo cargar la imagen');
      } finally {
        if (isCurrent) setLoading(false);
      }
    };

    void loadImage();
    return () => {
      isCurrent = false;
    };
  }, [storageKey]);

  const saveImage = useCallback(
    async (uri: string) => {
      try {
        await storage.set(storageKey, uri);
        setImageUri(uri);
        setError(null);
      } catch (err) {
        console.error('Error al guardar imagen:', err);
        setError('No se pudo guardar la imagen');
      }
    },
    [storageKey]
  );

  const takePhoto = useCallback(async () => {
    setError(null);
    const result = await imagePickerService.takePhoto();
    if (result.success && result.uri) {
      await saveImage(result.uri);
    } else if (result.error) {
      setError(result.error);
    }
  }, [saveImage]);

  const pickFromGallery = useCallback(async () => {
    setError(null);
    const result = await imagePickerService.pickFromGallery();
    if (result.success && result.uri) {
      await saveImage(result.uri);
    } else if (result.error) {
      setError(result.error);
    }
  }, [saveImage]);

  const removeImage = useCallback(async () => {
    try {
      await storage.remove(storageKey);
      setImageUri(null);
      setError(null);
    } catch (err) {
      console.error('Error al eliminar imagen:', err);
      setError('No se pudo eliminar la imagen');
    }
  }, [storageKey]);

  const showImageSourceDialog = useCallback(() => {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      void pickFromGallery();
    } else {
      imagePickerService.showImageSourceDialog(takePhoto, pickFromGallery);
    }
  }, [takePhoto, pickFromGallery]);

  return {
    imageUri,
    loading,
    error,
    takePhoto,
    pickFromGallery,
    removeImage,
    showImageSourceDialog,
  };
}

/** Limpia todas las imágenes de agroquímicos almacenadas en el dispositivo. */
export async function clearAllAgrochemicalImages(): Promise<void> {
  try {
    const keys = await storage.getAllKeys();
    const imageKeys = keys.filter((key) => key.startsWith(STORAGE_KEY_PREFIX));
    await storage.multiRemove(imageKeys);
  } catch (error) {
    console.error('Error al limpiar imágenes:', error);
  }
}
