import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import type { Trip, SharedTrip } from '@biyahe/shared';
import { Button, Notice } from './Controls';
import { PlateBadge } from './Badges';
import { AvatarPreview } from './ProfileAvatarPicker';
import { colors, ui } from '../theme/tokens';

export const takeoffTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleTimeString('en-PH', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Manila',
      })
    : 'Waiting';

export function TripSafetyCard({
  trip,
  publicView = false,
}: {
  trip: Trip | SharedTrip;
  publicView?: boolean;
}) {
  const [error, setError] = useState('');
  const canShare = !publicView && 'shareToken' in trip && !!trip.driverName;

  async function shareTrip() {
    if (!('shareToken' in trip)) return;
    const base = process.env.EXPO_PUBLIC_SHARE_URL;
    if (!base) {
      setError(
        'Trip sharing needs a public app address. It will be available when hosting is configured.',
      );
      return;
    }
    try {
      const url = `${base.replace(/\/$/, '')}/share/${trip.shareToken}`;
      await Share.share({
        message: `My Biyahe trip · ${trip.driverName} · ${trip.plateNumber}\nTakeoff: ${takeoffTime(trip.takeoffAt)} (Philippine time)\n${url}`,
      });
    } catch {
      setError('The share sheet could not open. Please try again.');
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.driverRow}>
        <AvatarPreview
          size={44}
          initials={(trip.driverName || 'D').slice(0, 1).toUpperCase()}
          choice={{ uri: 'driverAvatarUrl' in trip ? trip.driverAvatarUrl ?? null : null }}
        />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.driverName}>{trip.driverName || 'Finding your driver'}</Text>
          <Text style={styles.verified}>Calbayog TODA · Verified</Text>
        </View>
        {trip.plateNumber ? <PlateBadge plate={trip.plateNumber} /> : null}
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          Takeoff: <Text style={[styles.metaStrong, ui.tabular]}>{takeoffTime(trip.takeoffAt)}</Text>
        </Text>
        {'estimatedFarePhp' in trip ? (
          <Text style={[styles.fareText, ui.tabular]}>
            ₱{trip.finalFarePhp ?? trip.estimatedFarePhp}
          </Text>
        ) : null}
      </View>

      {canShare && (
        <Button
          title="Share Trip Safety Card"
          variant="outlineDark"
          onPress={() => {
            void shareTrip();
          }}
        />
      )}
      <Notice message={error} warning />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 12,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  driverName: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3, color: colors.ink },
  verified: { fontSize: 12, fontWeight: '600', color: colors.success },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaText: { fontSize: 13, color: colors.muted },
  metaStrong: { fontWeight: '700', color: colors.ink },
  fareText: { fontSize: 22, fontWeight: '800', color: colors.primary },
});
