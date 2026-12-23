import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Discount } from '@biyahe/shared';
import RouteMap from '../components/RouteMap';
import { BottomTabBar } from '../components/BottomTabBar';
import { Button, Choice, Notice } from '../components/Controls';
import { DraggableMapSheet } from '../components/DraggableMapSheet';
import { LocationPicker } from '../components/LocationPicker';
import { FareBreakdown } from '../components/FareBreakdown';
import { RouteFields } from '../components/RouteFields';
import { ActiveTripLink } from '../components/ActiveTripLink';
import { BookTripButton } from '../components/BookTripButton';
import { MotionPanel } from '../components/MotionPanel';
import { usePassengerBooking } from '../features/usePassengerBooking';
import { colors, ui } from '../theme/tokens';

const discounts: { value: Discount; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'student', label: 'Student' },
  { value: 'pwd', label: 'PWD' },
  { value: 'senior', label: 'Senior' },
];

export default function PassengerPage() {
  const booking = usePassengerBooking();
  const {
    session,
    pickup,
    dropoff,
    discountType,
    picker,
    mapField,
    requested,
    locationError,
    locating,
    estimate,
    fare,
  } = booking;

  return (
    <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
      <DraggableMapSheet
        defaultMapHeight={285}
        peekLabel="Where are you going?"
        map={
          <View style={styles.mapFill}>
            <RouteMap
              pickup={pickup}
              dropoff={dropoff}
              geometry={fare?.geometry}
              onPick={(point) => mapField && booking.choose(mapField, point)}
            />
            <View pointerEvents="none" style={styles.mapPill}>
              <View style={styles.dot} />
              <Text numberOfLines={1} style={styles.pillText}>
                {pickup.label} · Calbayog
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Use current location as pickup"
              onPress={booking.currentLocation}
              disabled={locating}
              style={styles.locate}
            >
              <Ionicons name="locate-outline" size={22} color={colors.ink} />
            </Pressable>
            {mapField && (
              <View style={styles.mapHint}>
                <Text style={{ color: 'white', fontWeight: '600' }}>
                  Tap the map to set your {mapField}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => booking.setMapField(null)}
                  style={{ minHeight: 48, justifyContent: 'center' }}
                >
                  <Text style={{ color: 'white', fontWeight: '600' }}>Cancel</Text>
                </Pressable>
              </View>
            )}
          </View>
        }
      >
        <ActiveTripLink />
        <Text style={styles.sheetTitle}>Where are you going?</Text>

        <RouteFields
          pickup={pickup}
          dropoff={dropoff}
          onChoose={booking.setPicker}
          onSwap={booking.swap}
        />

        <View style={{ gap: 8 }}>
          <Text style={styles.sectionLabel}>Discount</Text>
          <Choice options={discounts} value={discountType} onChange={booking.setDiscount} />
          {discountType !== 'none' && (
            <Text style={ui.caption}>
              Bring your valid {discountType === 'pwd' ? 'PWD' : discountType} ID for the driver to
              verify.
            </Text>
          )}
        </View>

        <Notice message={locationError || (requested ? estimate.error?.message : undefined)} />

        {fare && (
          <MotionPanel>
            <FareBreakdown fare={fare} />
            <BookTripButton key={fare.quoteId} quoteId={fare.quoteId} />
          </MotionPanel>
        )}

        <Button
          secondary={!!fare}
          title={
            fare
              ? 'Refresh fare estimate'
              : session
                ? 'See fare estimate'
                : 'Sign in to see your fare'
          }
          loading={requested && estimate.isFetching}
          onPress={() => {
            if (!session) router.push('/(auth)/login');
            else if (requested) void estimate.refetch();
            else booking.setRequested(true);
          }}
        />
      </DraggableMapSheet>

      <BottomTabBar
        items={[
          { key: 'history', label: 'History', onPress: () => router.push('/history') },
          { key: 'ride', label: 'Ride', active: true, featured: true, onPress: () => {} },
          {
            key: 'profile',
            label: 'Profile',
            onPress: () => router.push(session ? '/profile' : '/(auth)/login'),
          },
        ]}
      />

      <LocationPicker
        field={picker}
        onSelect={(point) => picker && booking.choose(picker, point)}
        onClose={() => booking.setPicker(null)}
        onMap={() => {
          booking.setMapField(picker);
          booking.setPicker(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mapFill: { flex: 1 },
  mapPill: {
    position: 'absolute',
    top: 16,
    left: 20,
    maxWidth: '72%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#0F1729',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.primary },
  pillText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  locate: {
    position: 'absolute',
    right: 20,
    bottom: 32,
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  mapHint: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 66,
    backgroundColor: colors.dark,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheet: {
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
  sheetTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.ink,
  },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: colors.muted },
});
