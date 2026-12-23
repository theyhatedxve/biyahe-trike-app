import { StyleSheet, Text, View } from 'react-native';
import type { Trip } from '@biyahe/shared';
import { StatusBadge } from './Badges';
import { colors, monoFont, ui } from '../theme/tokens';

const formatTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleTimeString('en-PH', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Manila',
      })
    : '—';

export function TripSummary({ trip }: { trip: Trip }) {
  const fare = trip.finalFarePhp ?? trip.estimatedFarePhp;
  const isCompleted = trip.status === 'completed';

  return (
    <View style={styles.card}>
      <View style={styles.fareHeader}>
        <Text style={styles.fareLabel}>{isCompleted ? 'Total cash fare' : 'Estimated cash fare'}</Text>
        <Text style={[styles.fareAmount, ui.tabular]}>₱{fare}</Text>
        {trip.discountType !== 'none' && (
          <StatusBadge
            tone="warning"
            label={`${trip.discountType.toUpperCase()} 20% discount applied`}
          />
        )}
      </View>

      <View style={ui.divider} />

      <Row label="Route" value={`${trip.pickup.label} → ${trip.dropoff.label}`} />
      {trip.driverName ? <Row label="Driver" value={trip.driverName} /> : null}
      {trip.plateNumber ? <Row label="Plate number" value={trip.plateNumber} mono /> : null}
      {isCompleted && (
        <Row
          label="Takeoff · Arrival"
          value={`${formatTime(trip.takeoffAt)} · ${formatTime(trip.completedAt)}`}
        />
      )}
      <Row label="Distance" value={`${trip.distanceKm.toFixed(1)} km · ~${trip.durationMinutes} min`} />

      {trip.provisional && (
        <Text style={styles.provisional}>
          Preview tariff. Confirm local TODA rates before using Biyahe for real fares.
        </Text>
      )}
    </View>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text
        numberOfLines={1}
        style={[styles.rowValue, mono && { fontFamily: monoFont, fontSize: 12 }]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 14,
  },
  fareHeader: { alignItems: 'center', gap: 6 },
  fareLabel: { fontSize: 13, fontWeight: '500', color: colors.subtle },
  fareAmount: {
    fontSize: 44,
    fontWeight: '800',
    letterSpacing: -1.1,
    color: colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLabel: { fontSize: 13, fontWeight: '500', color: colors.subtle },
  rowValue: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.ink },
  provisional: { color: colors.warning, fontSize: 12, lineHeight: 17 },
});
