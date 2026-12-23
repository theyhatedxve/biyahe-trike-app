import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export type AvatarChoice = { uri: string | null };
export const DEFAULT_AVATAR: AvatarChoice = { uri: null };

const keyFor = (userId: string) => `biyahe_avatar_photo_${userId}`;

export async function loadProfileAvatar(userId: string): Promise<AvatarChoice> {
  try {
    const raw =
      Platform.OS === 'web'
        ? window.localStorage.getItem(keyFor(userId))
        : await AsyncStorage.getItem(keyFor(userId));
    if (!raw) return DEFAULT_AVATAR;
    const parsed = JSON.parse(raw) as Partial<AvatarChoice>;
    return { uri: typeof parsed.uri === 'string' ? parsed.uri : null };
  } catch {
    return DEFAULT_AVATAR;
  }
}

export async function saveProfileAvatar(userId: string, choice: AvatarChoice): Promise<void> {
  const value = JSON.stringify(choice);
  if (Platform.OS === 'web') {
    window.localStorage.setItem(keyFor(userId), value);
    return;
  }
  await AsyncStorage.setItem(keyFor(userId), value);
}
