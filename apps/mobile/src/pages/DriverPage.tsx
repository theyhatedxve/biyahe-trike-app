import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type DriverProfile } from '@biyahe/shared';
import RouteMap from '../components/RouteMap';
import { Brand } from '../components/Screen';
import { BottomTabBar } from '../components/BottomTabBar';
import { ClockPill } from '../components/ClockPill';
import { DraggableMapSheet } from '../components/DraggableMapSheet';
import { PlateBadge, StatusBadge } from '../components/Badges';
import { Button, Notice } from '../components/Controls';
import { DriverRequests } from '../components/DriverRequests';
import { DriverShiftCard, type ShiftAction } from '../components/DriverShiftCard';
import { api } from '../data/api';
import {
  EMPTY_SHIFT,
  loadDriverShift,
  saveDriverShift,
  type DriverShift,
} from '../data/driverShift';
import { getCurrentCoords } from '../features/getCurrentCoords';
import { useDriverPresence } from '../features/useDriverLocation';
import { useAuth } from '../store/auth';
import { colors, ui } from '../theme/tokens';

export default function DriverPage() {
  const client = useQueryClient();
  const user = useAuth((state) => state.session?.user);
  const userId = user?.id;
  const gpsError = useDriverPresence((state) => state.error);
  const [shift, setShift] = useState<DriverShift>(EMPTY_SHIFT);

  const profile = useQuery({
    queryKey: ['driver', userId],
    queryFn: () => api<DriverProfile | null>('/drivers/me'),
  });
  const driver = profile.data;

  useEffect(() => {
    if (!userId) return;
    void loadDriverShift(userId).then((saved) => {
      if (driver?.isOnline && saved.status !== 'active') {
        const synced: DriverShift = {
          ...saved,
          status: 'active',
          startedAt: saved.startedAt || new Date().toISOString(),
        };
        setShift(synced);
        void saveDriverShift(userId, synced);
      } else {
        setShift(saved);
      }
    });
  }, [userId, driver?.isOnline]);

  const shiftMutation = useMutation({
    mutationFn: async (action: ShiftAction) => {
      const goingOnline = action === 'start' || action === 'resume';
      if (goingOnline) {
        const coords = await getCurrentCoords('Allow location access before starting a trip.');
        await api('/drivers/location', 'PATCH', { lat: coords.latitude, lng: coords.longitude });
      }
      const updated = await api<DriverProfile>('/drivers/availability', 'PATCH', {
        isOnline: goingOnline,
      });
      return { action, updated };
    },
    onSuccess: ({ action, updated }) => {
      client.setQueryData(['driver', userId], updated);
      const now = new Date().toISOString();
      const next: DriverShift =
        action === 'start'
          ? { status: 'active', startedAt: now, pausedAt: null, finishedAt: null }
          : action === 'pause'
            ? { ...shift, status: 'paused', pausedAt: now }
            : action === 'resume'
              ? { ...shift, status: 'active', pausedAt: null }
              : { status: 'idle', startedAt: null, pausedAt: null, finishedAt: now };
      setShift(next);
      if (userId) void saveDriverShift(userId, next);
    },
  });

  const footer = (
    <BottomTabBar
      items={[
        { key: 'history', label: 'History', onPress: () => router.push('/history') },
        { key: 'drive', label: 'Drive', active: true, featured: true, onPress: () => {} },
        { key: 'profile', label: 'Profile', onPress: () => router.push('/profile') },
      ]}
    />
  );

  return (
    <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Brand size="sm" />
        <View style={styles.topRight}>
          <ClockPill />
          {driver ? <PlateBadge plate={driver.plateNumber} /> : null}
        </View>
      </View>

      {driver?.verificationStatus === 'approved' ? (
        <DraggableMapSheet
          defaultMapHeight={235}
          peekLabel={driver.isOnline ? 'Show dispatch panel' : 'Show shift controls'}
          map={
            <View style={{ flex: 1 }}>
              <RouteMap onPick={() => {}} />
              <View style={styles.mapBadge}>
                <StatusBadge
                  dot
                  tone={
                    driver.isOnline ? 'success' : shift.status === 'paused' ? 'warning' : 'neutral'
                  }
                  label={
                    driver.isOnline
                      ? 'On Shift'
                      : shift.status === 'paused'
                        ? 'On Break'
                        : 'Off Shift'
                  }
                />
              </View>
            </View>
          }
        >
          {!user?.avatarUrl && shift.status === 'idle' ? (
            <View style={{ gap: 12 }}>
              <Notice
                warning
                message="Add a profile photo first so passengers can verify your identity."
              />
              <Button title="Add profile photo" onPress={() => router.push('/profile')} />
            </View>
          ) : (
            <DriverShiftCard
              shift={shift}
              todaZone={driver.todaZone}
              loading={shiftMutation.isPending}
              error={shiftMutation.error?.message || gpsError}
              onAction={(action) => shiftMutation.mutate(action)}
            />
          )}
          <DriverRequests online={driver.isOnline} />
        </DraggableMapSheet>
      ) : (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
          {profile.isPending ? (
            <View style={ui.content}>
              <Text style={ui.body}>Checking your driver profile…</Text>
            </View>
          ) : profile.isError ? (
            <View style={ui.content}>
              <Notice message={profile.error.message} />
              <Button title="Try again" onPress={() => void profile.refetch()} />
            </View>
          ) : !driver ? (
            <View style={ui.content}>
              <View style={styles.iconBox}>
                <Ionicons name="id-card-outline" size={28} color={colors.primary} />
              </View>
              <Text style={ui.title}>Start driving with Biyahe</Text>
              <Text style={ui.body}>
                Submit your tricycle plate and ID details. Calbayog TODA Admins will verify your
                credentials before you can start a trip.
              </Text>
              <Button
                title="Start driver application"
                onPress={() => router.push('/(driver)/apply')}
              />
            </View>
          ) : driver.verificationStatus === 'pending' ? (
            <View style={ui.content}>
              <View style={[styles.iconBox, { backgroundColor: colors.warningBg }]}>
                <Ionicons name="time-outline" size={28} color={colors.warning} />
              </View>
              <Text style={ui.title}>Under review</Text>
              <Text style={ui.body}>
                TODA Admins are checking your plate and ID details. You’ll be notified as soon as
                you’re approved.
              </Text>
              <View style={ui.card}>
                <StepRow label="Application submitted" status="Done" color={colors.success} />
                <StepRow label="Plate & TODA zone check" status="In review" color={colors.warning} />
                <StepRow label="Start & accept trips" status="Locked" color={colors.subtle} />
              </View>
              <Button
                title="Refresh status"
                variant="dark"
                loading={profile.isFetching}
                onPress={() => void profile.refetch()}
              />
            </View>
          ) : (
            <View style={ui.content}>
              <StatusBadge dot tone="danger" label={driver.verificationStatus.toUpperCase()} />
              <View style={ui.card}>
                <Text style={ui.heading}>
                  {driver.verificationStatus === 'rejected'
                    ? 'Application needs updates'
                    : 'Account suspended'}
                </Text>
                <Text style={ui.body}>
                  {driver.rejectionReason || 'Contact your Calbayog TODA Admin for details.'}
                </Text>
                {driver.verificationStatus === 'rejected' && (
                  <Button
                    title="Update and resubmit"
                    onPress={() => router.push('/(driver)/apply')}
                  />
                )}
              </View>
            </View>
          )}
        </ScrollView>
      )}
      {footer}
    </SafeAreaView>
  );
}

function StepRow({ label, status, color }: { label: string; status: string; color: string }) {
  return (
    <View style={styles.stepRow}>
      <Text style={styles.stepLabel}>{label}</Text>
      <Text style={[styles.stepStatus, { color }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  map: { height: 230, backgroundColor: '#E6F0EC' },
  mapBadge: { position: 'absolute', top: 14, left: 20 },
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
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: colors.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  stepStatus: { fontSize: 12, fontWeight: '700' },
});
