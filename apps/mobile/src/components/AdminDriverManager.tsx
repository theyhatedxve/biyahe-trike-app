import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ManagedDriver } from '@biyahe/shared';
import { PlateBadge, StatusBadge } from './Badges';
import { Button, Field, Notice } from './Controls';
import { api } from '../data/api';
import { colors, ui } from '../theme/tokens';

type Action = 'suspend' | 'ban' | 'activate' | 'remove' | 'report_authority';

export function AdminDriverManager() {
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ManagedDriver | null>(null);
  const [reason, setReason] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const drivers = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: () => api<ManagedDriver[]>('/admin/drivers'),
  });

  const manage = useMutation({
    mutationFn: (payload: { id: string; action: Action; reason: string }) =>
      api<{
        ok: boolean;
        action: Action;
        report?: {
          driverName: string;
          plateNumber: string;
          todaZone: string;
          reason: string;
          reportedAt: string;
        };
      }>(`/admin/drivers/${payload.id}/manage`, 'PATCH', {
        action: payload.action,
        reason: payload.reason,
      }),
    onSuccess: async (res) => {
      await client.invalidateQueries({ queryKey: ['admin-drivers'] });
      if (res.action === 'report_authority' && res.report) {
        const text =
          `BIYAHE INCIDENT REPORT (Calbayog TODA)\n` +
          `Driver: ${res.report.driverName}\n` +
          `Plate: ${res.report.plateNumber}\n` +
          `Zone: ${res.report.todaZone}\n` +
          `Reason: ${res.report.reason}\n` +
          `Reported: ${new Date(res.report.reportedAt).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}`;
        await Share.share({ message: text }).catch(() => {});
        setStatusMessage('Incident logged and ready to send to authorities.');
        return;
      }
      setStatusMessage(`Driver ${res.action} completed.`);
      setReason('');
      setSelected(null);
    },
  });

  const filtered = (drivers.data || []).filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (d.fullName || '').toLowerCase().includes(q) || d.plateNumber.toLowerCase().includes(q)
    );
  });

  if (selected) {
    const isBanned = !selected.isActive;
    const isSuspended = selected.verificationStatus === 'suspended';
    const validReason = reason.trim().length >= 5;

    return (
      <View style={{ gap: 16 }}>
        <View style={ui.card}>
          <View style={styles.cardTop}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={ui.heading}>{selected.fullName}</Text>
              <Text style={ui.caption}>{selected.email}</Text>
              <Text style={ui.caption}>{selected.todaZone}</Text>
            </View>
            <PlateBadge plate={selected.plateNumber} />
          </View>
          <StatusBadge
            dot
            tone={isBanned ? 'danger' : isSuspended ? 'warning' : 'success'}
            label={isBanned ? 'Banned' : isSuspended ? 'Suspended' : 'Active'}
          />
          {selected.rejectionReason ? (
            <Text style={ui.caption}>Last note: {selected.rejectionReason}</Text>
          ) : null}
        </View>

        <Field
          label="Action reason / incident details"
          placeholder="Required (at least 5 characters)"
          value={reason}
          onChangeText={(v) => {
            setReason(v);
            setStatusMessage('');
          }}
          multiline
          maxLength={300}
        />

        <Notice message={manage.error?.message} />

        <View style={styles.actionGrid}>
          {isSuspended || isBanned ? (
            <Button
              title="Reactivate driver"
              disabled={!validReason || manage.isPending}
              loading={manage.isPending}
              onPress={() =>
                manage.mutate({ id: selected.userId, action: 'activate', reason: reason.trim() })
              }
            />
          ) : (
            <Button
              title="Suspend driver"
              secondary
              disabled={!validReason || manage.isPending}
              loading={manage.isPending}
              onPress={() =>
                manage.mutate({ id: selected.userId, action: 'suspend', reason: reason.trim() })
              }
            />
          )}

          <Button
            title="Report to authority"
            variant="outlineDark"
            disabled={!validReason || manage.isPending}
            onPress={() =>
              manage.mutate({
                id: selected.userId,
                action: 'report_authority',
                reason: reason.trim(),
              })
            }
          />

          <View style={styles.dangerRow}>
            <View style={{ flex: 1 }}>
              <Button
                title="Ban driver"
                variant="danger"
                disabled={!validReason || manage.isPending}
                onPress={() =>
                  manage.mutate({ id: selected.userId, action: 'ban', reason: reason.trim() })
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                title="Remove"
                variant="danger"
                disabled={!validReason || manage.isPending}
                onPress={() =>
                  manage.mutate({ id: selected.userId, action: 'remove', reason: reason.trim() })
                }
              />
            </View>
          </View>

          <Button
            title="Back to driver list"
            secondary
            disabled={manage.isPending}
            onPress={() => {
              setSelected(null);
              setReason('');
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <Field
        label="Search drivers"
        placeholder="Name or plate (e.g. TODA-0428)"
        value={search}
        onChangeText={setSearch}
      />

      {statusMessage ? (
        <Text accessibilityLiveRegion="polite" style={styles.saved}>
          {statusMessage}
        </Text>
      ) : null}

      <Notice message={drivers.error?.message} />
      {drivers.isPending && <Text style={ui.body}>Loading drivers…</Text>}

      {!drivers.isPending && filtered.length === 0 && (
        <View style={ui.card}>
          <Text style={ui.heading}>No drivers found</Text>
          <Text style={ui.body}>Create a verified driver account in the Approvals tab.</Text>
        </View>
      )}

      {filtered.map((driver) => {
        const tone = !driver.isActive
          ? 'danger'
          : driver.verificationStatus === 'suspended'
            ? 'warning'
            : 'success';
        const label = !driver.isActive
          ? 'Banned'
          : driver.verificationStatus === 'suspended'
            ? 'Suspended'
            : 'Active';
        return (
          <Pressable
            key={driver.userId}
            accessibilityRole="button"
            onPress={() => {
              setSelected(driver);
              setStatusMessage('');
            }}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.cardTop}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.name}>{driver.fullName}</Text>
                <Text style={ui.caption}>{driver.todaZone}</Text>
              </View>
              <PlateBadge plate={driver.plateNumber} />
            </View>
            <View style={styles.cardBottom}>
              <StatusBadge dot tone={tone} label={label} />
              <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  actionGrid: { gap: 10 },
  dangerRow: { flexDirection: 'row', gap: 10 },
  saved: {
    backgroundColor: colors.successBg,
    color: colors.success,
    padding: 12,
    borderRadius: 12,
    fontSize: 13,
    fontWeight: '600',
  },
});
