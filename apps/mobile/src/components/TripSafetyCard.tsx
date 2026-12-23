import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import type { Trip, SharedTrip } from '@biyahe/shared';
import { Button, Notice } from './Controls';
import { PlateBadge } from './Badges';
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
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.driverName}>{trip.driverName || 'Finding your driver'}</Text>
          <Text style={styles.verified}>Calbayog TODA · Verified</Text>
        </View>
        {trip.plateNumber ? <PlateBadge plate={trip.plateNumber} /> : null}
      </View>

      <View style={styles.metrics}>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>Exact takeoff</Text>
          <Text style={[styles.metricValue, ui.tabular]}>{takeoffTime(trip.takeoffAt)}</Text>
        </View>
        {'estimatedFarePhp' in trip ? (
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Cash fare</Text>
            <Text style={[styles.metricValue, ui.tabular]}>
              ₱{trip.finalFarePhp ?? trip.estimatedFarePhp}
            </Text>
          </View>
        ) : null}
      </View>

      {'pickup' in trip && 'dropoff' in trip ? (
        <Text style={styles.route} numberOfLines={1}>
          {trip.pickup.label} → {trip.dropoff.label}
        </Text>
      ) : null}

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
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 14,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  driverName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  verified: { fontSize: 13, fontWeight: '600', color: colors.success },
  metrics: { flexDirection: 'row', gap: 12 },
  metricBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  metricLabel: { fontSize: 12, fontWeight: '500', color: colors.subtle },
  metricValue: { fontSize: 18, fontWeight: '700', color: colors.ink },
  route: { fontSize: 13, fontWeight: '500', color: colors.muted },
});
