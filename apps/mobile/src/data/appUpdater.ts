import { AppState, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type * as FS from 'expo-file-system/legacy';
import type * as IL from 'expo-intent-launcher';
import {
  CURRENT_VERSION,
  RELEASES_PAGE,
  compareVersions,
  fetchLatestGithubRelease,
  type ReleaseInfo,
} from './githubRelease';

export { CURRENT_VERSION, compareVersions, type ReleaseInfo };

const STORAGE_KEY = 'biyahe.update.download.v1';

const FileSystem =
  Platform.OS !== 'web' && requireOptionalNativeModule('ExponentFileSystem')
    ? (require('expo-file-system/legacy') as typeof FS)
    : null;

const IntentLauncher =
  Platform.OS === 'android' && requireOptionalNativeModule('ExpoIntentLauncher')
    ? (require('expo-intent-launcher') as typeof IL)
    : null;

export type SavedDownload = {
  version: string;
  url: string;
  fileUri: string;
  htmlUrl: string;
  resumeData?: string;
  bytesWritten: number;
  totalBytes: number;
  completed: boolean;
};

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'available'
  | 'downloading'
  | 'paused'
  | 'ready'
  | 'error';

export type UpdateSnapshot = {
  status: UpdateStatus;
  release: ReleaseInfo | null;
  saved: SavedDownload | null;
  bytesWritten: number;
  totalBytes: number;
  error: string | null;
};

type Listener = (snap: UpdateSnapshot) => void;

const listeners = new Set<Listener>();
let activeTask: FS.DownloadResumable | null = null;
let lastSaveAt = 0;
let appStateSub: { remove: () => void } | null = null;
let state: UpdateSnapshot = {
  status: 'idle',
  release: null,
  saved: null,
  bytesWritten: 0,
  totalBytes: 0,
  error: null,
};

const emit = (patch: Partial<UpdateSnapshot>) => {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
};

async function persist(saved: SavedDownload | null) {
  try {
    if (saved) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    else await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export async function initUpdater(): Promise<UpdateSnapshot> {
  if (!appStateSub && Platform.OS !== 'web') {
    appStateSub = AppState.addEventListener('change', (next) => {
      if (next === 'background' && state.status === 'downloading' && activeTask && state.saved) {
        const savable = activeTask.savable();
        void persist({ ...state.saved, resumeData: savable.resumeData });
      } else if (next === 'active' && state.status === 'downloading' && !activeTask && state.saved) {
        void resumeUpdateDownload();
      }
    });
  }
  if (state.status !== 'idle') return state;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return state;
    const saved = JSON.parse(raw) as SavedDownload;
    if (compareVersions(saved.version, CURRENT_VERSION) <= 0) {
      await persist(null);
      return state;
    }
    const info = FileSystem ? await FileSystem.getInfoAsync(saved.fileUri) : null;
    if (saved.completed && info?.exists) {
      emit({
        status: 'ready',
        saved,
        bytesWritten: saved.totalBytes,
        totalBytes: saved.totalBytes,
      });
    } else if (saved.url) {
      emit({
        status: 'paused',
        saved,
        bytesWritten: saved.bytesWritten,
        totalBytes: saved.totalBytes,
      });
    }
  } catch {}
  return state;
}

export function subscribeUpdater(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export async function checkForUpdates(): Promise<void> {
  emit({ status: 'checking', error: null });
  try {
    const release = await fetchLatestGithubRelease();
    if (!release || compareVersions(release.version, CURRENT_VERSION) <= 0) {
      emit({ status: 'up_to_date', release, error: null });
    } else {
      emit({ status: 'available', release, error: null });
    }
  } catch (err) {
    emit({
      status: 'error',
      error: err instanceof Error ? err.message : 'Unable to check for updates.',
    });
  }
}

async function runDownload(saved: SavedDownload, resume: boolean): Promise<void> {
  if (!FileSystem) {
    await Linking.openURL(saved.url || saved.htmlUrl);
    return;
  }
  emit({
    status: 'downloading',
    saved,
    bytesWritten: saved.bytesWritten,
    totalBytes: saved.totalBytes,
    error: null,
  });
  await persist(saved);

  const task = FileSystem.createDownloadResumable(
    saved.url,
    saved.fileUri,
    {},
    (progress) => {
      const bytesWritten = progress.totalBytesWritten;
      const totalBytes = progress.totalBytesExpectedToWrite || saved.totalBytes;
      const updated: SavedDownload = { ...saved, bytesWritten, totalBytes };
      emit({ bytesWritten, totalBytes, saved: updated });
      const now = Date.now();
      if (now - lastSaveAt > 1500) {
        lastSaveAt = now;
        const savable = task.savable();
        void persist({ ...updated, resumeData: savable.resumeData });
      }
    },
    resume ? saved.resumeData : undefined,
  );
  activeTask = task;

  try {
    const result = resume && saved.resumeData ? await task.resumeAsync() : await task.downloadAsync();
    activeTask = null;
    if (!result?.uri) return;
    const done: SavedDownload = {
      ...saved,
      fileUri: result.uri,
      completed: true,
      bytesWritten: state.totalBytes || saved.totalBytes,
      totalBytes: state.totalBytes || saved.totalBytes,
      resumeData: undefined,
    };
    await persist(done);
    emit({ status: 'ready', saved: done, error: null });
    await installDownloadedApk(done.fileUri, done.htmlUrl);
  } catch (err) {
    activeTask = null;
    if (state.status === 'paused') return;
    const savable = task.savable();
    const paused: SavedDownload = {
      ...saved,
      bytesWritten: state.bytesWritten,
      totalBytes: state.totalBytes,
      resumeData: savable.resumeData,
      completed: false,
    };
    await persist(paused);
    emit({
      status: 'paused',
      saved: paused,
      error: err instanceof Error ? err.message : 'Download interrupted. Tap Resume to continue.',
    });
  }
}

export async function startUpdateDownload(): Promise<void> {
  const release = state.release;
  if (!release) return;
  if (!release.downloadUrl) {
    await Linking.openURL(release.htmlUrl);
    return;
  }
  const baseDir = FileSystem?.documentDirectory || FileSystem?.cacheDirectory || '';
  const fileUri = `${baseDir}biyahe-v${release.version}.apk`;
  await runDownload(
    {
      version: release.version,
      url: release.downloadUrl,
      fileUri,
      htmlUrl: release.htmlUrl,
      bytesWritten: 0,
      totalBytes: release.fileSize,
      completed: false,
    },
    false,
  );
}

export async function pauseUpdateDownload(): Promise<void> {
  if (!activeTask || !state.saved) return;
  emit({ status: 'paused', error: null });
  try {
    const savable = await activeTask.pauseAsync();
    const paused: SavedDownload = {
      ...state.saved,
      bytesWritten: state.bytesWritten,
      totalBytes: state.totalBytes,
      resumeData: savable.resumeData,
      completed: false,
    };
    activeTask = null;
    await persist(paused);
    emit({ status: 'paused', saved: paused });
  } catch {
    activeTask = null;
  }
}

export async function resumeUpdateDownload(): Promise<void> {
  if (!state.saved) return;
  await runDownload(state.saved, Boolean(state.saved.resumeData));
}

export async function cancelUpdateDownload(): Promise<void> {
  if (activeTask) {
    try {
      await activeTask.pauseAsync();
    } catch {}
    activeTask = null;
  }
  if (FileSystem && state.saved?.fileUri) {
    try {
      await FileSystem.deleteAsync(state.saved.fileUri, { idempotent: true });
    } catch {}
  }
  await persist(null);
  emit({ status: 'idle', saved: null, bytesWritten: 0, totalBytes: 0, error: null });
}

export async function installDownloadedApk(fileUri: string, fallbackUrl = RELEASES_PAGE): Promise<void> {
  if (FileSystem && IntentLauncher && Platform.OS === 'android') {
    const contentUri = await FileSystem.getContentUriAsync(fileUri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      flags: 1,
      type: 'application/vnd.android.package-archive',
    });
    return;
  }
  await Linking.openURL(fallbackUrl);
}
