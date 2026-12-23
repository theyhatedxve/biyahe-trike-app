import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import type { Trip, Earnings } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { BottomTabBar } from '../components/BottomTabBar';
import { Button, Field, Notice } from '../components/Controls';
import { LoadingState } from '../components/LoadingState';
import { api } from '../data/api';
import { useAuth } from '../store/auth';
import { colors, ui } from '../theme/tokens';

export default function HistoryPage() {
  const user = useAuth((state) => state.session?.user);
  const [offset, setOffset] = useState(0);
  const [date, setDate] = useState(
    new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }),
  );
  const history = useQuery({
    queryKey: ['history', user?.id, offset],
    queryFn: () => api<Trip[]>(`/trips/history?limit=20&offset=${offset}`),
    enabled: !!user,
  });
  const earnings = useQuery({
    queryKey: ['earnings', user?.id, date],
    queryFn: () => api<Earnings>(`/trips/earnings?date=${date}`),
    enabled: user?.role === 'driver' && /^\d{4}-\d{2}-\d{2}$/.test(date),
    retry: false,
  });
  if (!user) return <Redirect href="/(auth)/login" />;

  const isDriver = user.role === 'driver';
  const footer = (
    <BottomTabBar
      items={[
        { key: 'history', label: 'History', active: true, onPress: () => {} },
        {
          key: isDriver ? 'drive' : 'ride',
          label: isDriver ? 'Drive' : 'Ride',
          featured: true,
          onPress: () => router.replace('/'),
        },
        { key: 'profile', label: 'Profile', onPress: () => router.replace('/profile') },
      ]}
    />
  );

  return (
    <Screen back title="YOUR JOURNEYS" footer={footer}>
      <View style={{ gap: 4 }}>
        <Text style={ui.title}>{isDriver ? 'Daily Earnings' : 'Trip History'}</Text>
        <Text style={ui.body}>
          {isDriver
            ? 'Cash collected and completed rides.'
            : 'Your recent rides around Calbayog City.'}
        </Text>
      </View>

      {isDriver && (
        <View style={styles.earningsCard}>
          <View style={styles.earningsTop}>
            <View style={{ gap: 4 }}>
              <Text style={styles.earningsLabel}>Cash collected</Text>
              <Text style={[styles.earningsAmount, ui.tabular]}>
                ₱{earnings.data?.cashPhp ?? '0'}
              </Text>
            </View>
            <View style={styles.tripCountPill}>
              <Text style={styles.tripCountText}>
                {earnings.data?.tripCount ?? 0} trips
              </Text>
            </View>
          </View>
          <Text style={styles.earningsSub}>0% platform cut · Philippine time</Text>
          <Field
            label="Filter date (YYYY-MM-DD)"
            value={date}
            onChangeText={setDate}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
          />
          <Notice
            message={
              earnings.error?.message ||
              (!/^\d{4}-\d{2}-\d{2}$/.test(date) ? 'Enter a date such as 2026-12-23.' : undefined)
            }
          />
        </View>
      )}

      <Notice message={history.error?.message} />
      {history.isPending && <LoadingState label="Loading ride history" />}
      {history.data?.length === 0 && (
        <View style={styles.emptyCard}>
          <Ionicons name="receipt-outline" size={26} color={colors.subtle} />
          <Text style={ui.heading}>No rides yet</Text>
          <Text style={ui.caption}>Completed and cancelled rides will appear here.</Text>
        </View>
      )}

      {history.data && history.data.length > 0 && (
        <View style={styles.list}>
          {history.data.map((trip, idx) => {
            const cancelled = trip.status === 'cancelled';
            const completed = trip.status === 'completed';
            const dateLabel = new Date(trip.requestedAt).toLocaleDateString('en-PH', {
              timeZone: 'Asia/Manila',
              month: 'short',
              day: 'numeric',
            });
            return (
              <View key={trip.id}>
                {idx > 0 && <View style={ui.divider} />}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}
                  style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text numberOfLines={1} style={styles.routeTitle}>
                      {trip.pickup.label} → {trip.dropoff.label}
                    </Text>
                    <Text numberOfLines={1} style={styles.rowMeta}>
                      {dateLabel} · {trip.plateNumber || 'Unassigned'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 3 }}>
                    <Text style={[styles.rowFare, ui.tabular]}>
                      ₱{trip.finalFarePhp ?? trip.estimatedFarePhp}
                    </Text>
                    <Text
                      style={[
                        styles.rowStatus,
                        {
                          color: cancelled
                            ? colors.danger
                            : completed
                              ? colors.success
                              : colors.warning,
                        },
                      ]}
                    >
                      {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.borderStrong} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      <View style={ui.row}>
        <View style={{ flex: 1 }}>
          <Button
            title="Previous"
            secondary
            disabled={offset === 0 || history.isFetching}
            onPress={() => setOffset(Math.max(0, offset - 20))}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            title="Next"
            secondary
            disabled={!history.data || history.data.length < 20 || history.isFetching}
            onPress={() => setOffset(offset + 20)}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  earningsCard: {
    backgroundColor: colors.pale,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  earningsTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  earningsLabel: { fontSize: 13, fontWeight: '600', color: colors.dark },
  earningsAmount: { fontSize: 42, fontWeight: '800', letterSpacing: -1, color: colors.ink },
  tripCountPill: {
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tripCountText: { fontSize: 12, fontWeight: '700', color: colors.dark },
  earningsSub: { fontSize: 12, fontWeight: '600', color: colors.primary },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  list: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: 10,
    minHeight: 72,
  },
  routeTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  rowMeta: { fontSize: 12, color: colors.subtle },
  rowFare: { fontSize: 16, fontWeight: '700', color: colors.ink },
  rowStatus: { fontSize: 11, fontWeight: '600' },
});
