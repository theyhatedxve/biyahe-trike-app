import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { applicationSchema } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { Button, Field, Notice } from '../components/Controls';
import { api } from '../data/api';
import { colors, ui } from '../theme/tokens';

export default function DriverApplicationPage() {
  const client = useQueryClient();
  const [form, setForm] = useState({ plateNumber: '', todaZone: '', licenseNo: '', govId: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = applicationSchema.safeParse(form);
      if (!parsed.success) {
        setErrors(
          Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
        );
        throw new Error('Check your application details.');
      }
      return api('/drivers/apply', 'POST', parsed.data);
    },
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['driver'] });
      router.replace('/(driver)');
    },
  });

  const fields: { key: keyof typeof form; label: string; placeholder: string }[] = [
    { key: 'plateNumber', label: 'Tricycle plate number', placeholder: 'TODA-0428' },
    { key: 'todaZone', label: 'TODA zone', placeholder: 'Calbayog Central / NwSSU' },
    { key: 'licenseNo', label: 'Driver’s license number', placeholder: 'Enter license ID' },
    { key: 'govId', label: 'Government ID number', placeholder: 'National ID / Postal ID' },
  ];

  return (
    <Screen back title="VERIFICATION">
      <View style={{ gap: 6 }}>
        <Text style={ui.title}>Driver verification</Text>
        <Text style={ui.body}>Submit your TODA credentials for admin approval.</Text>
      </View>

      <View style={{ gap: 14 }}>
        {fields.map((field) => (
          <Field
            key={field.key}
            label={field.label}
            placeholder={field.placeholder}
            value={form[field.key]}
            onChangeText={(value) => {
              setForm((old) => ({ ...old, [field.key]: value }));
              setErrors({});
            }}
            autoCapitalize="characters"
            error={errors[field.key]}
          />
        ))}
      </View>

      <View style={styles.securityBanner}>
        <Ionicons name="shield-checkmark" size={24} color={colors.dark} />
        <Text style={styles.securityText}>
          License and ID numbers are encrypted with AES-256-GCM before storage.
        </Text>
      </View>

      <Notice message={mutation.error?.message} />

      <Button
        title="Submit application"
        loading={mutation.isPending}
        onPress={() => mutation.mutate()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  securityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.pale,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    color: colors.dark,
  },
});
