import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Session } from '@biyahe/shared';

// Browser preview keeps tokens only in memory; native builds use the OS keystore.
let browserSession: Session | null = null;
export async function loadSession(): Promise<Session | null> {
  if (Platform.OS === 'web') return browserSession;
  const raw = await SecureStore.getItemAsync('biyahe.session');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    await SecureStore.deleteItemAsync('biyahe.session');
    return null;
  }
}
export async function saveSession(session: Session | null) {
  if (Platform.OS === 'web') {
    browserSession = session;
    return;
  }
  if (session) await SecureStore.setItemAsync('biyahe.session', JSON.stringify(session));
  else await SecureStore.deleteItemAsync('biyahe.session');
}
