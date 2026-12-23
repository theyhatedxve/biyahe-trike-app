import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { api } from '../data/api';
import { EMPTY_SHIFT, saveDriverShift } from '../data/driverShift';
import { DEFAULT_AVATAR, saveProfileAvatar } from '../data/profileAvatar';
import { queryClient } from '../data/query';
import { clearTrip } from '../data/tripCache';
import { useAuth } from '../store/auth';
import { colors, ui } from '../theme/tokens';
import { Button, Notice } from './Controls';

export function DeleteAccountSection() {
  const session = useAuth((state) => state.session);
  const [confirming, setConfirming] = useState(false);

  const deletion = useMutation({
    mutationFn: async () => {
      await api('/users/me', 'DELETE');
      if (session) {
        await clearTrip(session.user.id);
        await saveProfileAvatar(session.user.id, DEFAULT_AVATAR);
        await saveDriverShift(session.user.id, EMPTY_SHIFT);
      }
      await useAuth.getState().setSession(null);
      queryClient.clear();
      router.replace('/(auth)/welcome');
    },
  });

  if (!confirming) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => setConfirming(true)}
        style={styles.trigger}
      >
        <Text style={styles.triggerText}>Delete account & data</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Delete your account?</Text>
      <Text style={ui.caption}>
        This permanently deletes your profile, photo, phone number, and saved data. Active trips
        must be finished first.
      </Text>
      <Notice message={deletion.error?.message} />
      <Button
        title="Confirm permanent deletion"
        variant="danger"
        loading={deletion.isPending}
        onPress={() => deletion.mutate()}
      />
      <Button
        title="Cancel"
        secondary
        disabled={deletion.isPending}
        onPress={() => {
          setConfirming(false);
          deletion.reset();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triggerText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  box: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.dangerBg,
    padding: 16,
    gap: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.danger,
  },
});
