import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { adminCreateDriverSchema } from '@biyahe/shared';
import { Button, Field, Notice } from './Controls';
import { api } from '../data/api';
import { colors, ui } from '../theme/tokens';

const emptyForm = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  plateNumber: '',
  todaZone: '',
  licenseNo: '',
  govId: '',
};

export function AdminCreateDriver({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdPlate, setCreatedPlate] = useState('');

  const set = (key: keyof typeof emptyForm, value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
    setErrors({});
    setCreatedPlate('');
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = adminCreateDriverSchema.safeParse(form);
      if (!parsed.success) {
        setErrors(
          Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
        );
        throw new Error('Check the highlighted driver fields.');
      }
      return api<{ driver: { plateNumber: string } }>('/admin/drivers', 'POST', parsed.data);
    },
    onSuccess: (data) => {
      setCreatedPlate(data.driver.plateNumber);
      setForm(emptyForm);
    },
  });

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.heading}>New verified driver</Text>
        <Text style={ui.caption}>
          Creates a ready-to-use Trike Driver account after verifying license and plate number.
        </Text>

        <Field
          label="Full name"
          placeholder="Ramon Santos"
          value={form.fullName}
          onChangeText={(v) => set('fullName', v)}
          error={errors.fullName}
        />
        <Field
          label="Email address"
          placeholder="driver@biyahe.ph"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          autoCapitalize="none"
          keyboardType="email-address"
          error={errors.email}
        />
        <Field
          label="Mobile number"
          placeholder="09xxxxxxxxx"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          keyboardType="phone-pad"
          error={errors.phone}
        />
        <Field
          label="Temporary password"
          placeholder="At least 12 characters"
          value={form.password}
          onChangeText={(v) => set('password', v)}
          secureTextEntry
          autoCapitalize="none"
          error={errors.password}
        />
        <Field
          label="Tricycle plate number"
          placeholder="TODA-0428"
          value={form.plateNumber}
          onChangeText={(v) => set('plateNumber', v)}
          autoCapitalize="characters"
          error={errors.plateNumber}
        />
        <Field
          label="TODA zone"
          placeholder="Calbayog Central / NwSSU"
          value={form.todaZone}
          onChangeText={(v) => set('todaZone', v)}
          error={errors.todaZone}
        />
        <Field
          label="Driver’s license number"
          placeholder="Verified license ID"
          value={form.licenseNo}
          onChangeText={(v) => set('licenseNo', v)}
          autoCapitalize="characters"
          error={errors.licenseNo}
        />
        <Field
          label="Government ID number"
          placeholder="National ID / Postal ID"
          value={form.govId}
          onChangeText={(v) => set('govId', v)}
          autoCapitalize="characters"
          error={errors.govId}
        />
      </View>

      <Notice message={mutation.error?.message} />
      {createdPlate ? (
        <Text accessibilityLiveRegion="polite" style={styles.success}>
          Driver account created and approved ({createdPlate}). Ready to sign in.
        </Text>
      ) : null}

      <Button
        title="Create verified driver"
        loading={mutation.isPending}
        onPress={() => mutation.mutate()}
      />
      <Button title="Back to approvals" secondary onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  success: {
    backgroundColor: colors.successBg,
    color: colors.success,
    padding: 14,
    borderRadius: 14,
    fontSize: 13,
    fontWeight: '600',
  },
});
