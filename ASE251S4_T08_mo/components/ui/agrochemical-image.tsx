/**
 * Componente para mostrar y gestionar la imagen de un agroquímico.
 * Permite capturar desde cámara, seleccionar de galería y eliminar.
 */
import { Image, Pressable, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { borderRadius, fontSize, spacing } from '../../constants/theme';
import { useAgrochemicalImage } from '../../hooks/use-agrochemical-image';

interface AgrochemicalImageProps {
  agrochemicalId: string;
  commercialName?: string;
  /** Modo: 'view' solo muestra, 'edit' permite cambiar/eliminar */
  mode?: 'view' | 'edit';
  /** Tamaño del contenedor */
  size?: 'small' | 'medium' | 'large';
}

const SIZE_CONFIG = {
  small: { container: 80, icon: 32 },
  medium: { container: 120, icon: 48 },
  large: { container: 200, icon: 64 },
};

export function AgrochemicalImage({
  agrochemicalId,
  commercialName,
  mode = 'edit',
  size = 'medium',
}: AgrochemicalImageProps) {
  const { imageUri, loading, error, showImageSourceDialog, removeImage } =
    useAgrochemicalImage(agrochemicalId);

  const sizeConfig = SIZE_CONFIG[size];

  if (loading) {
    return (
      <View style={[styles.container, { width: sizeConfig.container, height: sizeConfig.container }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <Pressable
        style={[styles.container, { width: sizeConfig.container, height: sizeConfig.container }]}
        onPress={mode === 'edit' ? showImageSourceDialog : undefined}
        disabled={mode === 'view'}
        accessibilityRole="button"
        accessibilityLabel="Seleccionar foto de agroquímico"
        accessibilityState={{ disabled: mode === 'view' }}
      >
        {imageUri ? (
          <>
            <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
            {mode === 'edit' && (
              <View style={styles.editOverlay}>
                <Ionicons name="camera" size={20} color={colors.white} />
              </View>
            )}
          </>
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="flask-outline" size={sizeConfig.icon} color={colors.textMuted} />
            {mode === 'edit' && (
              <Text style={styles.placeholderText}>
                {size === 'large' ? 'Tocar para agregar foto' : 'Agregar'}
              </Text>
            )}
          </View>
        )}
      </Pressable>

      {imageUri && mode === 'edit' && (
        <Pressable
          style={styles.removeButton}
          onPress={removeImage}
          accessibilityRole="button"
          accessibilityLabel="Eliminar foto de agroquímico"
        >
          <Ionicons name="trash-outline" size={18} color={colors.error} />
        </Pressable>
      )}

      {error && <Text style={styles.errorText}>{error}</Text>}

      {imageUri && commercialName && size === 'large' && (
        <Text style={styles.caption}>Foto de {commercialName}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.borderLight,
    borderStyle: 'dashed',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  editOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.overlayMedium,
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  placeholderText: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: colors.white,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.error,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  errorText: {
    fontSize: fontSize.xs,
    color: colors.error,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  caption: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
});
