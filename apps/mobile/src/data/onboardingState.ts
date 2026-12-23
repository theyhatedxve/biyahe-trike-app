import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'biyahe.onboarding.seen.v1';

export async function loadOnboardingSeen(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(KEY)) === '1';
  } catch {
    return false;
  }
}

export async function markOnboardingSeen(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, '1');
  } catch {
    // Ignore storage failures so navigation never blocks
  }
}
