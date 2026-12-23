import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Trip, TripOffer } from '@biyahe/shared';
import { api } from '../data/api';
import { useAuth } from '../store/auth';
import { useTrip } from '../features/useTrip';
import { ActiveTripLink } from './ActiveTripLink';
import { Button, Notice } from './Controls';
import { MotionPanel } from './MotionPanel';
import { AvatarPreview } from './ProfileAvatarPicker';
import { colors, ui } from '../theme/tokens';

export function DriverRequests({ online }: { online: boolean }) {
  const userId = useAuth((state) => state.session?.user.id);
  const current = useTrip();
  const client = useQueryClient();

  const incoming = useQuery({
    queryKey: ['incoming', userId],
    queryFn: () => api<TripOffer | null>('/trips/incoming'),
    enabled: online && !current.trip,
    refetchInterval: online && !current.trip ? 4000 : false,
    refetchIntervalInBackground: false,
    retry: false,
  });

  const response = useMutation({
    mutationFn: (action: 'accept' | 'skip') =>
      api<Trip | null>(`/trips/${incoming.data!.trip.id}/${action}`, 'PATCH'),
    onSuccess: async (trip) => {
      client.setQueryData(['incoming', userId], null);
      if (trip) {
        await client.cancelQueries({ queryKey: ['trip', userId] });
        client.setQueryData(['trip', userId, 'active'], trip);
        router.push({ pathname: '/trip/[id]', params: { id: trip.id } });
      }
      await client.invalidateQueries({ queryKey: ['incoming'] });
    },
    onError: () => {
      void incoming.refetch();
    },
  });

  if (current.trip) return <ActiveTripLink />;
  if (!online) return null;
  const offer = incoming.data;

  return (
    <MotionPanel>
      <Notice message={incoming.error?.message || response.error?.message} />
      {offer ? (
        <View style={styles.card}>
          <View style={styles.header}>
            <AvatarPreview
              size={46}
              initials={(offer.trip.passengerName || 'P').slice(0, 1).toUpperCase()}
              choice={{ uri: offer.trip.passengerAvatarUrl ?? null }}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.title}>{offer.trip.passengerName.split(' ')[0]}</Text>
              <Text style={styles.meta}>
                {offer.trip.distanceKm.toFixed(1)} km ·{' '}
                {offer.trip.discountType === 'none'
                  ? 'Regular fare'
                  : `${offer.trip.discountType.toUpperCase()} discount`}
              </Text>
            </View>
            <Text style={[styles.fare, ui.tabular]}>₱{offer.trip.estimatedFarePhp}</Text>
          </View>

          <View style={styles.routeBox}>
            <View style={styles.routeRow}>
              <View style={[styles.dot, { backgroundColor: colors.primary }]} />
              <Text numberOfLines={1} style={[styles.routeText, { color: colors.primary }]}>
                PICKUP · {offer.trip.pickup.label}
              </Text>
            </View>
            <View style={ui.divider} />
            <View style={styles.routeRow}>
              <View style={[styles.dot, { backgroundColor: colors.amber }]} />
              <Text numberOfLines={1} style={[styles.routeText, { color: colors.ink }]}>
                DROPOFF · {offer.trip.dropoff.label}
              </Text>
            </View>
          </View>

          <Text style={ui.caption}>
            Cash payment · Passenger: {offer.trip.passengerName.split(' ')[0]}
          </Text>

          <View style={styles.actions}>
            <View style={{ flex: 1 }}>
              <Button
                title="Skip"
                secondary
                disabled={response.isPending}
                onPress={() => response.mutate('skip')}
              />
            </View>
            <View style={{ flex: 2 }}>
              <Button
                title="Accept Ride"
                loading={response.isPending}
                onPress={() => response.mutate('accept')}
              />
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.idleBox}>
          <Ionicons name="radio-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.idleTitle}>Auto-dispatch active</Text>
            <Text style={ui.caption}>
              Nearby passenger bookings are sent to you automatically based on your live location.
            </Text>
          </View>
        </View>
      )}
    </MotionPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.primary,
    padding: 18,
    gap: 14,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  meta: { fontSize: 13, fontWeight: '500', color: colors.muted },
  fare: { fontSize: 32, fontWeight: '800', color: colors.primary, letterSpacing: -0.7 },
  routeBox: {
    backgroundColor: colors.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  routeText: { flex: 1, fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 12 },
  idleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
  },
  idleTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
