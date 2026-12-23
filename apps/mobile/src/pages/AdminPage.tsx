import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import type { DriverProfile } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { BottomTabBar } from '../components/BottomTabBar';
import { PlateBadge, StatusBadge } from '../components/Badges';
import { Button, Notice } from '../components/Controls';
import { AdminAddLandmark } from '../components/AdminAddLandmark';
import { AdminCreateDriver } from '../components/AdminCreateDriver';
import { AdminDriverManager } from '../components/AdminDriverManager';
import { AdminFareRules } from '../components/AdminFareRules';
import { DriverReview } from '../components/DriverReview';
import { api } from '../data/api';
import { colors, ui } from '../theme/tokens';

type AdminTab = 'approvals' | 'drivers' | 'fares';

export default function AdminPage() {
  const [tab, setTab] = useState<AdminTab>('approvals');
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [addingLandmark, setAddingLandmark] = useState(false);
  const [offset, setOffset] = useState(0);

  const queue = useQuery({
    queryKey: ['pending-drivers', offset],
    queryFn: () => api<DriverProfile[]>(`/admin/drivers/pending?limit=20&offset=${offset}`),
  });

  const pendingCount = queue.data?.length ?? 0;

  const footer = (
    <BottomTabBar
      items={[
        {
          key: 'approvals',
          label: 'Approvals',
          active: tab === 'approvals',
          onPress: () => {
            setTab('approvals');
            setSelected(null);
            setCreating(false);
            setAddingLandmark(false);
          },
        },
        {
          key: 'drivers',
          label: 'Drivers',
          active: tab === 'drivers',
          onPress: () => {
            setTab('drivers');
            setSelected(null);
            setCreating(false);
            setAddingLandmark(false);
          },
        },
        {
          key: 'fares',
          label: 'Fare Rules',
          active: tab === 'fares',
          onPress: () => {
            setTab('fares');
            setSelected(null);
            setCreating(false);
            setAddingLandmark(false);
          },
        },
        { key: 'profile', label: 'Profile', onPress: () => router.push('/profile') },
      ]}
    />
  );

  const title =
    tab === 'fares'
      ? 'Calbayog Fare Rules'
      : tab === 'drivers'
        ? 'Manage Drivers'
        : creating
          ? 'Create Driver'
          : selected
            ? 'Review Driver'
            : 'Driver Approvals';

  const subtitle =
    tab === 'fares'
      ? 'Active CBY matrix used for all server-side estimates.'
      : tab === 'drivers'
        ? 'Suspend, ban, remove, or report drivers.'
        : 'Calbayog TODA Admin';

  return (
    <Screen title="TODA ADMIN" footer={footer}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={ui.title}>{title}</Text>
          <Text style={ui.caption}>{subtitle}</Text>
        </View>
        {tab === 'approvals' && !selected && !creating && (
          <StatusBadge
            tone={pendingCount > 0 ? 'warning' : 'success'}
            label={`${pendingCount} pending`}
          />
        )}
      </View>

      {tab === 'fares' ? (
        <AdminFareRules />
      ) : tab === 'drivers' ? (
        <AdminDriverManager />
      ) : addingLandmark ? (
        <AdminAddLandmark onClose={() => setAddingLandmark(false)} />
      ) : creating ? (
        <AdminCreateDriver onClose={() => setCreating(false)} />
      ) : selected ? (
        <DriverReview key={selected} id={selected} onClose={() => setSelected(null)} />
      ) : (
        <>
          <View style={ui.row}>
            <View style={{ flex: 1 }}>
              <Button title="+ Create Driver" onPress={() => setCreating(true)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="+ Landmark" secondary onPress={() => setAddingLandmark(true)} />
            </View>
          </View>

          {queue.isPending && <Text style={ui.body}>Loading the review queue…</Text>}
          <Notice message={queue.error?.message} />

          {queue.data?.length === 0 && (
            <View style={[ui.card, { paddingVertical: 28 }]}>
              <Ionicons name="checkmark-done-outline" size={32} color={colors.primary} />
              <Text style={ui.heading}>All caught up</Text>
              <Text style={ui.body}>
                No pending applications on this page. Use Create Driver Account above to issue a
                verified driver login.
              </Text>
            </View>
          )}

          <View style={{ gap: 14 }}>
            {queue.data?.map((driver) => (
              <Pressable
                key={driver.userId}
                accessibilityRole="button"
                accessibilityLabel={`Review ${driver.fullName}, ${driver.plateNumber}`}
                onPress={() => setSelected(driver.userId)}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.driverName}>{driver.fullName}</Text>
                    <Text style={styles.zone}>{driver.todaZone}</Text>
                  </View>
                  <PlateBadge plate={driver.plateNumber} />
                </View>
                <View style={styles.cardBottom}>
                  <Text style={styles.reviewLink}>Tap to review credentials</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                </View>
              </Pressable>
            ))}
          </View>

          <View style={ui.row}>
            <View style={{ flex: 1 }}>
              <Button
                title="Previous"
                secondary
                disabled={offset === 0 || queue.isFetching}
                onPress={() => setOffset(Math.max(0, offset - 20))}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Next"
                secondary
                disabled={!queue.data || queue.data.length < 20 || queue.isFetching}
                onPress={() => setOffset(offset + 20)}
              />
            </View>
          </View>

          <Button
            title="Refresh queue"
            secondary
            loading={queue.isFetching}
            onPress={() => {
              void queue.refetch();
            }}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 12,
    shadowColor: '#0F1729',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  driverName: { fontSize: 16, fontWeight: '700', color: colors.ink },
  zone: { fontSize: 12, color: colors.muted },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  reviewLink: { fontSize: 12, fontWeight: '600', color: colors.primary },
});
