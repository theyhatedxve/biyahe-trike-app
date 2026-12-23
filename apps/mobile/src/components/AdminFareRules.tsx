import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fareRulesSchema, type FareConfig } from '@biyahe/shared';
import { Button, Field, Notice } from './Controls';
import { api } from '../data/api';
import { colors, monoFont, ui } from '../theme/tokens';

export function AdminFareRules() {
  const client = useQueryClient();
  const [form, setForm] = useState({
    baseFarePhp: '15.00',
    baseDistanceKm: '2.00',
    perKmPhp: '5.00',
    discountPct: '20',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const rules = useQuery({
    queryKey: ['admin-fare-rules'],
    queryFn: () => api<FareConfig>('/admin/fare-rules'),
  });

  useEffect(() => {
    if (rules.data) {
      setForm({
        baseFarePhp: rules.data.baseFarePhp.toFixed(2),
        baseDistanceKm: rules.data.baseDistanceKm.toFixed(2),
        perKmPhp: rules.data.perKmPhp.toFixed(2),
        discountPct: String(rules.data.studentDiscountPct),
      });
    }
  }, [rules.data]);

  const set = (key: keyof typeof form, value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
    setErrors({});
  };

  const save = useMutation({
    mutationFn: async () => {
      const parsed = fareRulesSchema.safeParse(form);
      if (!parsed.success) {
        setErrors(
          Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
        );
        throw new Error('Check the highlighted fare values.');
      }
      return api<FareConfig>('/admin/fare-rules', 'PATCH', parsed.data);
    },
    onSuccess: (updated) => {
      client.setQueryData(['admin-fare-rules'], updated);
    },
  });

  const base = Number(form.baseFarePhp) || 0;
  const baseKm = Number(form.baseDistanceKm) || 0;
  const perKm = Number(form.perKmPhp) || 0;
  const pct = Number(form.discountPct) || 0;
  const extraKm = Math.max(0, 1.8 - baseKm);
  const previewFare = Math.round((base + extraKm * perKm) * (1 - pct / 100));

  return (
    <View style={{ gap: 16 }}>
      <Notice message={rules.error?.message} />

      <View style={{ gap: 14 }}>
        <Field
          label="Base fare (₱)"
          value={form.baseFarePhp}
          onChangeText={(v) => set('baseFarePhp', v)}
          keyboardType="decimal-pad"
          style={styles.monoInput}
          error={errors.baseFarePhp}
        />
        <Field
          label="Base distance (km)"
          value={form.baseDistanceKm}
          onChangeText={(v) => set('baseDistanceKm', v)}
          keyboardType="decimal-pad"
          style={styles.monoInput}
          error={errors.baseDistanceKm}
        />
        <Field
          label="Rate per extra km (₱)"
          value={form.perKmPhp}
          onChangeText={(v) => set('perKmPhp', v)}
          keyboardType="decimal-pad"
          style={styles.monoInput}
          error={errors.perKmPhp}
        />
        <Field
          label="Student / PWD / Senior discount (%)"
          value={form.discountPct}
          onChangeText={(v) => set('discountPct', v)}
          keyboardType="number-pad"
          style={styles.monoInput}
          error={errors.discountPct}
        />
      </View>

      <View style={styles.preview}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.previewTitle}>Preview: 1.8 km (Student)</Text>
          <Text style={styles.previewSub}>Rounded to nearest Peso</Text>
        </View>
        <Text style={[styles.previewFare, ui.tabular]}>₱{previewFare}</Text>
      </View>

      <Notice message={save.error?.message} />
      {save.isSuccess && (
        <Text accessibilityLiveRegion="polite" style={styles.saved}>
          Active Calbayog fare rules updated.
        </Text>
      )}

      <Button
        title="Update active fare rules"
        loading={save.isPending}
        onPress={() => save.mutate()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  monoInput: { fontFamily: monoFont, fontWeight: '700', fontSize: 15 },
  preview: {
    backgroundColor: colors.pale,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  previewTitle: { fontSize: 13, fontWeight: '600', color: colors.dark },
  previewSub: { fontSize: 11, color: colors.primary },
  previewFare: { fontSize: 24, fontWeight: '800', color: colors.ink },
  saved: {
    backgroundColor: colors.successBg,
    color: colors.success,
    padding: 12,
    borderRadius: 12,
    fontSize: 13,
    fontWeight: '600',
  },
});
