import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Notice } from './Controls';
import {
  CURRENT_VERSION,
  cancelUpdateDownload,
  checkForUpdates,
  initUpdater,
  installDownloadedApk,
  pauseUpdateDownload,
  resumeUpdateDownload,
  startUpdateDownload,
  subscribeUpdater,
  type UpdateSnapshot,
} from '../data/appUpdater';
import { colors, ui } from '../theme/tokens';

const formatMb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export function AppUpdateSection() {
  const [snap, setSnap] = useState<UpdateSnapshot>({
    status: 'idle',
    release: null,
    saved: null,
    bytesWritten: 0,
    totalBytes: 0,
    error: null,
  });

  useEffect(() => {
    void initUpdater();
    return subscribeUpdater(setSnap);
  }, []);

  const pct =
    snap.totalBytes > 0
      ? Math.min(100, Math.round((snap.bytesWritten / snap.totalBytes) * 100))
      : 0;
  const targetVersion = snap.saved?.version || snap.release?.version;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <Ionicons
            name={snap.status === 'ready' ? 'checkmark-circle-outline' : 'cloud-download-outline'}
            size={20}
            color={colors.primary}
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.title}>App Updates</Text>
          <Text style={ui.caption}>Installed: v{CURRENT_VERSION}</Text>
        </View>
        {targetVersion && snap.status !== 'up_to_date' ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>v{targetVersion}</Text>
          </View>
        ) : null}
      </View>

      {snap.status === 'up_to_date' && (
        <Text style={styles.upToDate}>You’re on the latest Biyahe release.</Text>
      )}

      {snap.status === 'available' && snap.release && (
        <View style={{ gap: 6 }}>
          <Text style={styles.body}>
            Biyahe v{snap.release.version} is available from GitHub Releases.
          </Text>
          {snap.release.notes ? <Text style={ui.caption}>{snap.release.notes}</Text> : null}
        </View>
      )}

      {(snap.status === 'downloading' || snap.status === 'paused') && (
        <View style={{ gap: 8 }}>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>
              {snap.status === 'downloading' ? 'Downloading update…' : 'Download paused'}
            </Text>
            <Text style={[styles.progressMeta, ui.tabular]}>
              {snap.totalBytes > 0
                ? `${formatMb(snap.bytesWritten)} / ${formatMb(snap.totalBytes)} · ${pct}%`
                : formatMb(snap.bytesWritten)}
            </Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${pct}%` }]} />
          </View>
          <Text style={ui.caption}>
            {snap.status === 'downloading'
              ? 'Continues in the background if you minimize the app.'
              : 'Saved progress ready. Tap Resume download to continue.'}
          </Text>
        </View>
      )}

      {snap.status === 'ready' && snap.saved && (
        <Text style={styles.upToDate}>
          Biyahe v{snap.saved.version} downloaded and ready to install.
        </Text>
      )}

      <Notice message={snap.error ?? undefined} />

      {(snap.status === 'idle' || snap.status === 'up_to_date' || snap.status === 'error') && (
        <Button
          title="Check for updates"
          secondary
          onPress={() => void checkForUpdates()}
        />
      )}

      {snap.status === 'checking' && (
        <Button title="Checking GitHub Releases…" secondary loading onPress={() => {}} />
      )}

      {snap.status === 'available' && (
        <Button
          title={snap.release?.downloadUrl ? 'Download latest APK' : 'Open GitHub Release'}
          onPress={() => void startUpdateDownload()}
        />
      )}

      {snap.status === 'downloading' && (
        <Button title="Pause download" secondary onPress={() => void pauseUpdateDownload()} />
      )}

      {snap.status === 'paused' && (
        <View style={ui.row}>
          <View style={{ flex: 1 }}>
            <Button title="Resume download" onPress={() => void resumeUpdateDownload()} />
          </View>
          <View style={{ flex: 0.65 }}>
            <Button title="Cancel" secondary onPress={() => void cancelUpdateDownload()} />
          </View>
        </View>
      )}

      {snap.status === 'ready' && snap.saved && (
        <View style={ui.row}>
          <View style={{ flex: 1 }}>
            <Button
              title="Install update"
              onPress={() => void installDownloadedApk(snap.saved!.fileUri, snap.saved!.htmlUrl)}
            />
          </View>
          <View style={{ flex: 0.65 }}>
            <Button title="Dismiss" secondary onPress={() => void cancelUpdateDownload()} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink },
  badge: {
    backgroundColor: colors.pale,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  body: { fontSize: 14, color: colors.ink, lineHeight: 20 },
  upToDate: { fontSize: 13, fontWeight: '600', color: colors.primary },
  progressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  progressLabel: { fontSize: 13, fontWeight: '700', color: colors.ink },
  progressMeta: { fontSize: 12, fontWeight: '600', color: colors.muted },
  track: {
    height: 7,
    borderRadius: 999,
    backgroundColor: colors.pale,
    overflow: 'hidden',
  },
  fill: {
    height: 7,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
});
