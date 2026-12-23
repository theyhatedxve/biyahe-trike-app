import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import type { DriverProfile } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { BottomTabBar } from '../components/BottomTabBar';
import { PlateBadge, StatusBadge } from '../components/Badges';
import { Button, Notice } from '../components/Controls';
import { api } from '../data/api';
import { colors, ui } from '../theme/tokens';
import { useAuth } from '../store/auth';
import { DriverRequests } from '../components/DriverRequests';
import { useDriverPresence } from '../features/useDriverLocation';

export default function DriverPage() {
  const client = useQueryClient();
  const userId = useAuth((state) => state.session?.user.id);
  const gpsError = useDriverPresence((state) => state.error);

  const profile = useQuery({
    queryKey: ['driver', userId],
    queryFn: () => api<DriverProfile | null>('/drivers/me'),
  });
  const driver = profile.data;

  const toggle = useMutation({
    mutationFn: async () => {
      if (!driver?.isOnline) {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) throw new Error('Allow location access before going online.');
        const { coords } = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        await api('/drivers/location', 'PATCH', { lat: coords.latitude, lng: coords.longitude });
      }
      return api<DriverProfile>('/drivers/availability', 'PATCH', { isOnline: !driver?.isOnline });
    },
    onSuccess: (value) => {
      client.setQueryData(['driver', userId], value);
    },
  });

  const footer = (
    <BottomTabBar
      items={[
        { key: 'drive', label: 'Drive', active: true, onPress: () => {} },
        { key: 'history', label: 'History', onPress: () => router.push('/history') },
        { key: 'profile', label: 'Profile', onPress: () => router.push('/profile') },
      ]}
    />
  );

  return (
    <Screen title="DRIVER WORKSPACE" footer={footer}>
      {profile.isPending ? (
        <Text style={ui.body}>Checking your application…</Text>
      ) : profile.isError ? (
        <>
          <Notice message={profile.error.message} />
          <Button
            title="Try again"
            onPress={() => {
              void profile.refetch();
            }}
          />
        </>
      ) : !driver ? (
        <View style={{ gap: 20 }}>
          <View style={styles.pendingIcon}>
            <Ionicons name="id-card-outline" size={28} color={colors.primary} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.title}>Start riding with Biyahe</Text>
            <Text style={ui.body}>
              Submit your tricycle plate and ID details. Local TODA admins will verify your
              application before you can go online.
            </Text>
          </View>
          <Button
            title="Start driver application"
            onPress={() => router.push('/(driver)/apply')}
          />
        </View>
      ) : driver.verificationStatus === 'pending' ? (
        <View style={{ gap: 20 }}>
          <View style={[styles.pendingIcon, { backgroundColor: colors.warningBg }]}>
            <Ionicons name="time-outline" size={28} color={colors.warning} />
          </View>
          <View style={{ gap: 8 }}>
            <Text style={ui.title}>Under review</Text>
            <Text style={ui.body}>
              Barangay & TODA admins are checking your plate and ID details. You’ll be notified as
              soon as you’re approved.
            </Text>
          </View>
          <View style={ui.card}>
            <StepRow label="Application submitted" status="Done" color={colors.success} />
            <StepRow label="Plate & TODA zone check" status="In review" color={colors.warning} />
            <StepRow label="Go online & accept trips" status="Locked" color={colors.subtle} />
          </View>
          <Button
            title="Refresh status"
            variant="dark"
            loading={profile.isFetching}
            onPress={() => {
              void profile.refetch();
            }}
          />
        </View>
      ) : (
        <View style={{ gap: 18 }}>
          <View style={styles.topStatusRow}>
            <StatusBadge
              dot
              tone={
                driver.verificationStatus === 'approved'
                  ? driver.isOnline
                    ? 'success'
                    : 'neutral'
                  : 'danger'
              }
              label={
                driver.verificationStatus === 'approved'
                  ? driver.isOnline
                    ? `You’re Online · ${driver.plateNumber}`
                    : `Offline · ${driver.plateNumber}`
                  : driver.verificationStatus.toUpperCase()
              }
            />
            <PlateBadge plate={driver.plateNumber} />
          </View>

          {driver.verificationStatus !== 'approved' ? (
            <View style={ui.card}>
              <Text style={ui.heading}>
                {driver.verificationStatus === 'rejected'
                  ? 'Application needs updates'
                  : 'Account on hold'}
              </Text>
              <Text style={ui.body}>
                {driver.rejectionReason || 'Contact your local administrator for the next step.'}
              </Text>
              {driver.verificationStatus === 'rejected' && (
                <Button
                  title="Update and resubmit"
                  onPress={() => router.push('/(driver)/apply')}
                />
              )}
            </View>
          ) : (
            <>
              <Notice message={toggle.error?.message || gpsError} />
              <Button
                title={driver.isOnline ? 'Go offline' : 'Go online'}
                secondary={driver.isOnline}
                loading={toggle.isPending}
                onPress={() => toggle.mutate()}
              />
              <DriverRequests online={driver.isOnline} />
            </>
          )}
        </View>
      )}
    </Screen>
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
  pendingIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 26,
  },
  stepLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  stepStatus: { fontSize: 12, fontWeight: '700' },
  topStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});
