import { useLocalSearchParams, router, Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { isActiveTrip } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { StatusBadge } from '../components/Badges';
import { Button, Notice } from '../components/Controls';
import { TripSafetyCard } from '../components/TripSafetyCard';
import { TripSummary } from '../components/TripSummary';
import { TripActions } from '../components/TripActions';
import { LoadingState } from '../components/LoadingState';
import { MotionPanel } from '../components/MotionPanel';
import RouteMap from '../components/RouteMap';
import { useTrip } from '../features/useTrip';
import { useAuth } from '../store/auth';
import { colors, ui } from '../theme/tokens';

const statusLabels = {
  requested: 'Finding your trike…',
  matched: 'Driver on the way',
  in_progress: 'On trip',
  completed: 'You’ve arrived',
  cancelled: 'Ride cancelled',
};

export default function TripPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useAuth((state) => state.session);
  const state = useTrip(id);
  if (!session) return <Redirect href="/(auth)/login" />;
  const trip = state.trip;

  return (
    <Screen back title="YOUR BIYAHE">
      {!trip ? (
        <>
          {state.isPending && state.fetchStatus !== 'paused' ? (
            <LoadingState />
          ) : (
            <Notice
              message={
                state.error?.message || 'No saved trip is available. Reconnect to load your ride.'
              }
            />
          )}
          <Button
            title="Try again"
            secondary
            loading={state.isFetching}
            onPress={() => {
              void state.refetch();
            }}
          />
        </>
      ) : (
        <MotionPanel>
          <View style={styles.statusRow}>
            <StatusBadge
              dot
              tone={
                trip.status === 'cancelled'
                  ? 'danger'
                  : trip.status === 'completed'
                    ? 'success'
                    : 'dark'
              }
              label={statusLabels[trip.status]}
            />
            {state.showingSaved && <StatusBadge tone="warning" label="Saved offline" />}
          </View>

          {trip.status === 'completed' ? (
            <View style={styles.receiptHero}>
              <View style={styles.checkCircle}>
                <Ionicons name="checkmark" size={32} color={colors.success} />
              </View>
              <Text style={ui.title}>You’ve arrived</Text>
              <Text style={ui.body}>Pay exact cash directly to your driver.</Text>
            </View>
          ) : trip.status === 'requested' ? (
            <View style={styles.searchingCard}>
              <Text style={styles.searchingTitle}>Finding your trike…</Text>
              <Text style={ui.body}>
                Matching with the nearest online, TODA-verified driver. Search expands after 45s.
              </Text>
              <View style={styles.progressTrack}>
                <View style={styles.progressFill} />
              </View>
            </View>
          ) : null}

          <Notice
            warning
            message={
              state.showingSaved
                ? `No signal — showing saved trip info${state.savedAt ? ` from ${new Date(state.savedAt).toLocaleTimeString()}` : ''}.`
                : undefined
            }
          />
          <Notice warning message={state.cacheError} />
          {trip.status === 'cancelled' && (
            <Notice
              message={trip.cancelReason || 'This trip was cancelled before takeoff.'}
              warning
            />
          )}

          {trip.driverName && trip.status !== 'completed' && <TripSafetyCard trip={trip} />}

          {trip.status !== 'completed' && (
            <View style={{ gap: 8 }}>
              <View style={styles.mapWrap}>
                <RouteMap
                  pickup={trip.pickup}
                  dropoff={trip.dropoff}
                  geometry={trip.geometry}
                  driverPath={trip.driverPath}
                  onPick={() => {}}
                />
              </View>
              {trip.driverPath && trip.driverPath.length >= 2 && (
                <View style={styles.legend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.swatch, { backgroundColor: colors.primary }]} />
                    <Text style={ui.caption}>Planned route</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.swatch, { backgroundColor: colors.amber }]} />
                    <Text style={ui.caption}>Driver path ({trip.driverPath.length} pts)</Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {session.user.role === 'driver' && (
            <Text style={ui.heading}>Passenger: {trip.passengerName.split(' ')[0]}</Text>
          )}

          <TripSummary trip={trip} />

          <TripActions
            key={trip.status}
            trip={trip}
            offline={state.showingSaved || state.fetchStatus === 'paused'}
          />

          {!isActiveTrip(trip) && (
            <Button title="Done" onPress={() => router.replace('/')} />
          )}

          <Button
            title="Refresh trip status"
            secondary
            loading={state.isFetching}
            onPress={() => {
              void state.refetch();
            }}
          />
        </MotionPanel>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  receiptHero: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchingCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 10,
  },
  searchingTitle: { fontSize: 22, fontWeight: '800', color: colors.ink },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.pale,
    overflow: 'hidden',
  },
  progressFill: {
    width: '55%',
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  mapWrap: { height: 220, borderRadius: 18, overflow: 'hidden' },
  legend: { flexDirection: 'row', gap: 16, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 14, height: 4, borderRadius: 2 },
});
