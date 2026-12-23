import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { AvatarChoice } from '../data/profileAvatar';
import { colors } from '../theme/tokens';

const hasImagePicker =
  Platform.OS === 'web' || requireOptionalNativeModule('ExponentImagePicker') != null;

export function AvatarPreview({
  initials,
  choice,
  size = 64,
}: {
  initials: string;
  choice: AvatarChoice;
  size?: number;
}) {
  if (choice.uri) {
    return (
      <Image
        source={{ uri: choice.uri }}
        accessibilityLabel="Profile photo"
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceMuted,
        }}
      />
    );
  }
  return (
    <View
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.34) }]}>{initials}</Text>
    </View>
  );
}

export function ProfileAvatarPicker({
  value,
  onChange,
}: {
  initials: string;
  value: AvatarChoice;
  onChange: (next: AvatarChoice) => void;
}) {
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);

  async function pickImage() {
    if (!hasImagePicker) {
      setError('Photo upload requires Expo Go or a rebuilt dev build (npm run android).');
      return;
    }
    setPicking(true);
    setError('');
    try {
      const ImagePicker = require('expo-image-picker') as typeof import('expo-image-picker');
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow photo library access to set a profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const uri = asset.base64
        ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
        : asset.uri;
      onChange({ uri });
    } catch {
      setError('Could not open photo library on this build.');
    } finally {
      setPicking(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          disabled={picking}
          onPress={() => void pickImage()}
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="camera-outline" size={18} color={colors.primary} />
          <Text style={styles.primaryText}>
            {value.uri ? 'Change profile photo' : 'Choose profile photo'}
          </Text>
        </Pressable>

        {value.uri ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove profile photo"
            onPress={() => onChange({ uri: null })}
            style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.8 }]}
          >
            <Text style={styles.removeText}>Remove</Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { fontWeight: '700', color: colors.surface },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.pale,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  primaryText: { fontSize: 14, fontWeight: '700', color: colors.dark },
  removeBtn: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { fontSize: 13, fontWeight: '600', color: colors.danger },
  errorText: { fontSize: 12, color: colors.danger, fontWeight: '500' },
});
