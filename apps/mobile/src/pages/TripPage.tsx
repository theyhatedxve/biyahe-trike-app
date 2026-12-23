import { useLocalSearchParams, router, Redirect } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { isActiveTrip } from '@biyahe/shared';
import { BackButton } from '../components/Screen';
import { ClockPill } from '../components/ClockPill';
import { DraggableMapSheet } from '../components/DraggableMapSheet';
import { PlateBadge, StatusBadge } from '../components/Badges';
import { Button, Notice } from '../components/Controls';
import { AvatarPreview } from '../components/ProfileAvatarPicker';
import { TripSafetyCard, takeoffTime } from '../components/TripSafetyCard';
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
  const isDriver = session.user.role === 'driver';

  if (!trip) {
    return (
      <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <BackButton />
          <ClockPill />
        </View>
        <View style={ui.content}>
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
            onPress={() => void state.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const active = isActiveTrip(trip);
  const fare = trip.finalFarePhp ?? trip.estimatedFarePhp;

  return (
    <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
      {active ? (
        <DraggableMapSheet
          defaultMapHeight={260}
          peekLabel="Show trip details"
          map={
            <View style={{ flex: 1 }}>
              <RouteMap
                pickup={trip.pickup}
                dropoff={trip.dropoff}
                geometry={trip.geometry}
                driverPath={trip.driverPath}
                onPick={() => {}}
              />
              <View style={styles.mapOverlayTop}>
                <BackButton />
                <View style={styles.overlayRight}>
                  <StatusBadge dot tone="dark" label={statusLabels[trip.status]} />
                  <ClockPill />
                </View>
              </View>
            </View>
          }
        >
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

          <View style={styles.heroRow}>
            <AvatarPreview
              size={48}
              initials={(
                (isDriver ? trip.passengerName : trip.driverName) || 'B'
              )
                .slice(0, 1)
                .toUpperCase()}
              choice={{
                uri: (isDriver ? trip.passengerAvatarUrl : trip.driverAvatarUrl) ?? null,
              }}
            />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.heroTitle}>
                {isDriver
                  ? `Passenger: ${trip.passengerName.split(' ')[0]}`
                  : trip.driverName || 'Matching driver…'}
              </Text>
              <Text style={ui.caption}>
                {trip.distanceKm.toFixed(1)} km · ~{trip.durationMinutes} min ·{' '}
                {trip.discountType === 'none'
                  ? 'Regular'
                  : `${trip.discountType.toUpperCase()} -20%`}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={[styles.heroFare, ui.tabular]}>₱{fare}</Text>
              {!isDriver && trip.plateNumber ? <PlateBadge plate={trip.plateNumber} /> : null}
            </View>
          </View>

          <View style={styles.routeCard}>
            <View style={styles.routeRow}>
              <View style={[styles.dot, { backgroundColor: colors.primary }]} />
              <Text numberOfLines={1} style={[styles.routeText, { color: colors.primary }]}>
                PICKUP · {trip.pickup.label}
              </Text>
            </View>
            <View style={ui.divider} />
            <View style={styles.routeRow}>
              <View style={[styles.dot, { backgroundColor: colors.amber }]} />
              <Text numberOfLines={1} style={[styles.routeText, { color: colors.ink }]}>
                DROPOFF · {trip.dropoff.label}
              </Text>
            </View>
            <View style={ui.divider} />
            <View style={styles.metaRow}>
              <Text style={ui.caption}>
                Takeoff:{' '}
                <Text style={[styles.metaStrong, ui.tabular]}>{takeoffTime(trip.takeoffAt)}</Text>
              </Text>
              <Text style={ui.caption}>Cash payment</Text>
            </View>
          </View>

          <Notice
            warning
            message={
              state.showingSaved
                ? `No signal — showing saved trip info${state.savedAt ? ` from ${new Date(state.savedAt).toLocaleTimeString()}` : ''}.`
                : undefined
            }
          />
          <Notice warning message={state.cacheError} />

          {trip.status === 'requested' && (
            <View style={styles.progressTrack}>
              <View style={styles.progressFill} />
            </View>
          )}

          <TripActions
            key={trip.status}
            trip={trip}
            offline={state.showingSaved || state.fetchStatus === 'paused'}
          />

          {!isDriver && trip.driverName && <TripSafetyCard trip={trip} />}

          <Button
            title="Refresh status"
            secondary
            loading={state.isFetching}
            onPress={() => void state.refetch()}
          />
        </DraggableMapSheet>
      ) : (
        <>
          <View style={styles.topBar}>
            <BackButton />
            <ClockPill />
          </View>
          <ScrollView contentContainerStyle={ui.content}>
            <MotionPanel>
              {trip.status === 'completed' ? (
                <View style={styles.receiptHero}>
                  <View style={styles.checkCircle}>
                    <Ionicons name="checkmark" size={32} color={colors.success} />
                  </View>
                  <Text style={ui.title}>You’ve arrived</Text>
                  <Text style={ui.body}>Pay exact cash directly to your driver.</Text>
                </View>
              ) : (
                <Notice
                  message={trip.cancelReason || 'This trip was cancelled before takeoff.'}
                  warning
                />
              )}
              <TripSummary trip={trip} />
              <Button title="Done" onPress={() => router.replace('/')} />
            </MotionPanel>
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  map: { height: 260, backgroundColor: '#E6F0EC' },
  mapOverlayTop: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overlayRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sheet: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 20,
    gap: 16,
    marginTop: -22,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: '#0F1729',
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -6 },
  },
  handle: {
    height: 4,
    width: 40,
    backgroundColor: colors.borderStrong,
    borderRadius: 2,
    alignSelf: 'center',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heroTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4, color: colors.ink },
  heroFare: { fontSize: 32, fontWeight: '800', letterSpacing: -0.7, color: colors.primary },
  routeCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  routeText: { flex: 1, fontSize: 13, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaStrong: { fontWeight: '700', color: colors.ink },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: colors.pale, overflow: 'hidden' },
  progressFill: { width: '55%', height: 6, borderRadius: 999, backgroundColor: colors.primary },
  legend: { flexDirection: 'row', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 14, height: 4, borderRadius: 2 },
  receiptHero: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.successBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
