import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export type AvatarIconId = 'initials' | 'person' | 'navigate' | 'shield' | 'compass' | 'ribbon';
export type AvatarChoice = { icon: AvatarIconId; color: string };

export const AVATAR_COLORS = ['#0E7C66', '#095B4B', '#0F172A', '#B45309'] as const;
export const DEFAULT_AVATAR: AvatarChoice = { icon: 'initials', color: '#0E7C66' };

const keyFor = (userId: string) => `biyahe_avatar_${userId}`;

export async function loadProfileAvatar(userId: string): Promise<AvatarChoice> {
  try {
    const raw =
      Platform.OS === 'web'
        ? window.localStorage.getItem(keyFor(userId))
        : await AsyncStorage.getItem(keyFor(userId));
    if (!raw) return DEFAULT_AVATAR;
    const parsed = JSON.parse(raw) as Partial<AvatarChoice>;
    return {
      icon: parsed.icon || DEFAULT_AVATAR.icon,
      color: parsed.color || DEFAULT_AVATAR.color,
    };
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
