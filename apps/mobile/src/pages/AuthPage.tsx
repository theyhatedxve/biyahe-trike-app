import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { loginSchema, registerSchema, type Session } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { Button, Field, Notice, SegmentedControl } from '../components/Controls';
import { api } from '../data/api';
import { useAuth } from '../store/auth';
import { colors, ui } from '../theme/tokens';

export default function AuthPage({ register = false }: { register?: boolean }) {
  const params = useLocalSearchParams<{ role?: string }>();
  const initialRole = params.role === 'driver' ? 'driver' : 'passenger';
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: initialRole as 'passenger' | 'driver',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState(false);

  const set = (key: keyof typeof form, value: string) => {
    setForm((old) => ({ ...old, [key]: value }));
    setErrors({});
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const parsed = (register ? registerSchema : loginSchema).safeParse(form);
      if (!parsed.success) {
        setErrors(
          Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])),
        );
        throw new Error('Check the highlighted fields.');
      }
      const session = await api<Session>(
        `/auth/${register ? 'register' : 'login'}`,
        'POST',
        parsed.data,
        false,
      );
      await useAuth.getState().setSession(session);
      router.replace('/');
    },
  });

  const eyeToggle = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={visible ? 'Hide password' : 'Show password'}
      hitSlop={10}
      onPress={() => setVisible((v) => !v)}
      style={styles.eyeBtn}
    >
      <Ionicons
        name={visible ? 'eye-off-outline' : 'eye-outline'}
        size={20}
        color={colors.subtle}
      />
    </Pressable>
  );

  return (
    <Screen back>
      <View style={styles.headerCopy}>
        <Text style={ui.title}>{register ? 'Create your account' : 'Log in to Biyahe'}</Text>
        <Text style={ui.body}>
          {register
            ? 'Takes less than a minute to start riding.'
            : 'Enter your account details to continue.'}
        </Text>
      </View>

      {register && (
        <SegmentedControl
          value={form.role}
          onChange={(v) => set('role', v)}
          options={[
            { value: 'passenger', label: 'Passenger' },
            { value: 'driver', label: 'Trike Driver' },
          ]}
        />
      )}

      <View style={styles.fields}>
        {register && (
          <Field
            label="Full name"
            placeholder="Maria Clara Santos"
            value={form.fullName}
            onChangeText={(v) => set('fullName', v)}
            autoComplete="name"
            error={errors.fullName}
          />
        )}

        <Field
          label="Email address"
          placeholder="name@example.com"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
        />

        {register && (
          <Field
            label="Mobile number"
            placeholder="09xxxxxxxxx"
            value={form.phone}
            onChangeText={(v) => set('phone', v)}
            keyboardType="phone-pad"
            autoComplete="tel"
            error={errors.phone}
          />
        )}

        <Field
          label="Password"
          placeholder={register ? 'At least 12 characters' : 'Your password'}
          value={form.password}
          onChangeText={(v) => set('password', v)}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoComplete={register ? 'new-password' : 'current-password'}
          error={errors.password}
          right={eyeToggle}
        />
      </View>

      <Notice message={mutation.error?.message} />

      {register && (
        <Text style={styles.privacy}>
          Your phone number is encrypted and never shared publicly.
        </Text>
      )}

      <Button
        title={register ? 'Create account' : 'Log in'}
        loading={mutation.isPending}
        onPress={() => mutation.mutate()}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace(register ? '/(auth)/login' : '/(auth)/register')}
        style={styles.switchBtn}
      >
        <Text style={styles.switchText}>
          {register ? 'Already have an account? ' : 'New to Biyahe? '}
          <Text style={styles.switchAccent}>{register ? 'Log in' : 'Create account'}</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerCopy: { gap: 6 },
  fields: { gap: 14 },
  eyeBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacy: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.subtle,
    textAlign: 'center',
  },
  switchBtn: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: { fontSize: 14, color: colors.muted },
  switchAccent: { color: colors.primary, fontWeight: '700' },
});
