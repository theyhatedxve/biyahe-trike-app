import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DriverReview as Review } from '@biyahe/shared';
import { PlateBadge } from './Badges';
import { Button, Field, Notice } from './Controls';
import { api } from '../data/api';
import { colors, monoFont, ui } from '../theme/tokens';

export function DriverReview({ id, onClose }: { id: string; onClose: () => void }) {
  const client = useQueryClient();
  const [reason, setReason] = useState('');

  const review = useQuery({
    queryKey: ['driver-review', id],
    queryFn: () => api<Review>(`/admin/drivers/${id}`),
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });

  const decision = useMutation({
    mutationFn: (status: 'approved' | 'rejected') =>
      api(`/admin/drivers/${id}/verify`, 'PATCH', { status, reason }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['pending-drivers'] });
      onClose();
    },
  });

  if (review.isPending) return <Text style={ui.body}>Loading credentials…</Text>;
  if (review.isError) {
    return (
      <>
        <Notice message={review.error.message} />
        <Button
          title="Retry review"
          secondary
          onPress={() => {
            void review.refetch();
          }}
        />
      </>
    );
  }

  const driver = review.data;
  return (
    <View style={{ gap: 16 }}>
      <View style={ui.card}>
        <View style={styles.topRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={ui.heading}>{driver.fullName}</Text>
            <Text style={ui.caption}>{driver.todaZone}</Text>
          </View>
          <PlateBadge plate={driver.plateNumber} />
        </View>

        <View style={ui.divider} />

        <View style={{ gap: 4 }}>
          <Text style={ui.label}>DRIVER’S LICENSE</Text>
          <Text selectable style={styles.monoValue}>
            {driver.licenseNo}
          </Text>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={ui.label}>GOVERNMENT ID</Text>
          <Text selectable style={styles.monoValue}>
            {driver.govId}
          </Text>
        </View>

        <Text style={ui.caption}>Private credentials · This access has been recorded.</Text>
      </View>

      <Field
        label="Review note"
        placeholder="Required when rejecting (at least 5 characters)"
        value={reason}
        onChangeText={setReason}
        multiline
        maxLength={300}
      />

      <Notice message={decision.error?.message} />

      <View style={styles.actions}>
        <View style={{ flex: 1 }}>
          <Button
            title="Reject"
            variant="danger"
            disabled={reason.trim().length < 5 || decision.isPending}
            onPress={() => decision.mutate('rejected')}
          />
        </View>
        <View style={{ flex: 2 }}>
          <Button
            title="Approve Driver"
            onPress={() => decision.mutate('approved')}
            loading={decision.isPending}
          />
        </View>
      </View>

      <Button title="Back to queue" secondary disabled={decision.isPending} onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  monoValue: {
    fontFamily: monoFont,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  actions: { flexDirection: 'row', gap: 10 },
});
