import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export type ShiftStatus = 'idle' | 'active' | 'paused';
export type DriverShift = {
  status: ShiftStatus;
  startedAt: string | null;
  pausedAt: string | null;
  finishedAt: string | null;
};

export const EMPTY_SHIFT: DriverShift = {
  status: 'idle',
  startedAt: null,
  pausedAt: null,
  finishedAt: null,
};

const keyFor = (userId: string) => `biyahe_driver_shift_${userId}`;

export async function loadDriverShift(userId: string): Promise<DriverShift> {
  try {
    const raw =
      Platform.OS === 'web'
        ? window.localStorage.getItem(keyFor(userId))
        : await AsyncStorage.getItem(keyFor(userId));
    if (!raw) return EMPTY_SHIFT;
    return { ...EMPTY_SHIFT, ...(JSON.parse(raw) as Partial<DriverShift>) };
  } catch {
    return EMPTY_SHIFT;
  }
}

export async function saveDriverShift(userId: string, shift: DriverShift): Promise<void> {
  const value = JSON.stringify(shift);
  if (Platform.OS === 'web') {
    window.localStorage.setItem(keyFor(userId), value);
    return;
  }
  await AsyncStorage.setItem(keyFor(userId), value);
}

export function formatShiftTime(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Manila',
  });
}
