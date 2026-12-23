import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Trip, TripOffer } from '@biyahe/shared';
import { api } from '../data/api';
import { useAuth } from '../store/auth';
import { useTrip } from '../features/useTrip';
import { ActiveTripLink } from './ActiveTripLink';
import { Button, Notice } from './Controls';
import { MotionPanel } from './MotionPanel';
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
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.title}>Incoming request</Text>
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
            <Text numberOfLines={1} style={[styles.routeText, { color: colors.primary }]}>
              PICKUP · {offer.trip.pickup.label}
            </Text>
            <View style={ui.divider} />
            <Text numberOfLines={1} style={[styles.routeText, { color: colors.ink }]}>
              DROPOFF · {offer.trip.dropoff.label}
            </Text>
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
        <View style={ui.card}>
          <Text style={ui.heading}>Ready for the next ride</Text>
          <Text style={ui.body}>
            Keep the app open. Requests from nearby passengers will appear here.
          </Text>
        </View>
      )}
    </MotionPanel>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  meta: { fontSize: 13, fontWeight: '500', color: colors.muted },
  fare: { fontSize: 30, fontWeight: '800', color: colors.primary, letterSpacing: -0.6 },
  routeBox: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  routeText: { fontSize: 13, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 12 },
});
