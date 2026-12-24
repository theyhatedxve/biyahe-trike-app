import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { Discount, User } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { StatusBadge } from '../components/Badges';
import { Button, Choice, Field, Notice } from '../components/Controls';
import { AppUpdateSection } from '../components/AppUpdateSection';
import { DeleteAccountSection } from '../components/DeleteAccountSection';
import { AvatarPreview, ProfileAvatarPicker } from '../components/ProfileAvatarPicker';
import { api } from '../data/api';
import {
  DEFAULT_AVATAR,
  loadProfileAvatar,
  saveProfileAvatar,
  type AvatarChoice,
} from '../data/profileAvatar';
import { queryClient } from '../data/query';
import { clearTrip } from '../data/tripCache';
import { useAuth } from '../store/auth';
import { colors, ui } from '../theme/tokens';

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'B';

export default function ProfilePage() {
  const session = useAuth((state) => state.session);
  const [name, setName] = useState(session?.user.fullName || '');
  const [discount, setDiscount] = useState<Discount>(session?.user.discountType || 'none');
  const [avatar, setAvatar] = useState<AvatarChoice>({
    uri: session?.user.avatarUrl ?? null,
  });

  useEffect(() => {
    if (session?.user.id && !session.user.avatarUrl) {
      void loadProfileAvatar(session.user.id).then((saved) => {
        if (saved.uri) setAvatar(saved);
      });
    }
  }, [session?.user.id, session?.user.avatarUrl]);

  const profile = useQuery({
    queryKey: ['profile', session?.user.id],
    queryFn: () => api<User>('/users/me'),
    enabled: !!session,
  });

  useEffect(() => {
    if (profile.data) {
      setName(profile.data.fullName);
      setDiscount(profile.data.discountType);
      if (profile.data.avatarUrl !== undefined) {
        setAvatar({ uri: profile.data.avatarUrl ?? null });
      }
    }
  }, [profile.data]);

  const save = useMutation({
    mutationFn: (overrideAvatar?: AvatarChoice) =>
      api<User>('/users/me', 'PATCH', {
        fullName: name,
        discountType: discount,
        avatarUrl: (overrideAvatar ?? avatar).uri,
      }),
    onSuccess: async (user) => {
      const current = useAuth.getState().session;
      if (current) await useAuth.getState().setSession({ ...current, user });
      queryClient.setQueryData(['profile', user.id], user);
    },
  });

  const logout = useMutation({
    mutationFn: async () => {
      await api('/auth/logout', 'POST', { refreshToken: useAuth.getState().session?.refreshToken });
      if (session) await clearTrip(session.user.id);
      await useAuth.getState().setSession(null);
      queryClient.clear();
      router.replace('/(auth)/welcome');
    },
  });

  if (!session) return <Redirect href="/(auth)/login" />;
  const isPassenger = session.user.role === 'passenger';
  const roleLabel =
    session.user.role === 'driver'
      ? 'Trike Driver'
      : session.user.role === 'admin'
        ? 'TODA Admin'
        : 'Passenger';

  return (
    <Screen back title="PROFILE">
      <View style={styles.identityCard}>
        <AvatarPreview initials={initials(name || session.user.fullName)} choice={avatar} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name}>{name || session.user.fullName}</Text>
          <Text style={styles.email}>{session.user.email}</Text>
          <StatusBadge tone="success" label={roleLabel} />
        </View>
      </View>

      {session.user.role !== 'admin' && !avatar.uri && (
        <Notice
          warning
          message="A profile photo is required before booking or accepting rides."
        />
      )}

      <ProfileAvatarPicker
        initials={initials(name || session.user.fullName)}
        value={avatar}
        onChange={(next) => {
          setAvatar(next);
          void saveProfileAvatar(session.user.id, next);
          save.mutate(next);
        }}
      />

      <Notice message={profile.error?.message} />

      <View style={ui.card}>
        <Field
          label="Full name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            save.reset();
          }}
        />
        {profile.data?.phone ? (
          <>
            <View style={ui.divider} />
            <View style={styles.infoRow}>
              <View style={styles.infoLeft}>
                <Ionicons name="call-outline" size={16} color={colors.subtle} />
                <Text style={styles.infoLabel}>Mobile number</Text>
              </View>
              <Text style={styles.infoValue}>{profile.data.phone}</Text>
            </View>
          </>
        ) : null}
        <View style={ui.divider} />
        <View style={styles.infoRow}>
          <View style={styles.infoLeft}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.subtle} />
            <Text style={styles.infoLabel}>Account status</Text>
          </View>
          <Text style={styles.infoValue}>Active</Text>
        </View>
      </View>

      {isPassenger && (
        <View style={{ gap: 8 }}>
          <Text style={styles.sectionLabel}>Default discount</Text>
          <Choice
            value={discount}
            onChange={(value) => {
              setDiscount(value);
              save.reset();
            }}
            options={[
              { value: 'none', label: 'None' },
              { value: 'student', label: 'Student' },
              { value: 'pwd', label: 'PWD' },
              { value: 'senior', label: 'Senior' },
            ]}
          />
        </View>
      )}

      <Notice message={save.error?.message || logout.error?.message} />
      {save.isSuccess && (
        <Text accessibilityLiveRegion="polite" style={styles.saved}>
          Your profile has been saved.
        </Text>
      )}

      <Button title="Save changes" loading={save.isPending} onPress={() => save.mutate(undefined)} />

      <AppUpdateSection />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/about')}
        style={({ pressed }) => [styles.aboutRow, pressed && { opacity: 0.75 }]}
      >
        <View style={styles.aboutIcon}>
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.aboutTitle}>About Biyahe</Text>
          <Text style={ui.caption}>Data & privacy disclaimer, app info</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.subtle} />
      </Pressable>

      <Button
        title="Log out"
        variant="danger"
        loading={logout.isPending}
        onPress={() => logout.mutate()}
      />

      <DeleteAccountSection />

      <Text style={styles.version}>Biyahe v1.0.0 · Calbayog City</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 19, fontWeight: '700', color: colors.surface },
  name: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: colors.ink },
  email: { fontSize: 13, color: colors.muted },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  infoLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  infoLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  infoValue: { fontSize: 13, fontWeight: '600', color: colors.primary },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: colors.muted },
  saved: {
    backgroundColor: colors.successBg,
    color: colors.success,
    padding: 12,
    borderRadius: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  aboutIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  version: { textAlign: 'center', fontSize: 12, color: colors.subtle, marginTop: 4 },
});
