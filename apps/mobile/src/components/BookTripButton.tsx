import { useState } from 'react';
import { View } from 'react-native';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Trip } from '@biyahe/shared';
import { api } from '../data/api';
import { Button, Notice } from './Controls';
import { useAuth } from '../store/auth';

export function BookTripButton({ quoteId }: { quoteId: string }) {
  const [requestId] = useState(() => Crypto.randomUUID());
  const client = useQueryClient();
  const user = useAuth((state) => state.session?.user);
  const booking = useMutation({
    mutationFn: () => api<Trip>('/trips', 'POST', { quoteId, requestId }),
    onSuccess: async (trip) => {
      await client.cancelQueries({ queryKey: ['trip', user?.id] });
      client.setQueryData(['trip', user?.id, 'active'], trip);
      router.push({ pathname: '/trip/[id]', params: { id: trip.id } });
    },
  });
  if (!user?.avatarUrl) {
    return (
      <View style={{ gap: 10 }}>
        <Notice
          warning
          message="Add a profile photo first so your driver can recognize you at pickup."
        />
        <Button title="Add profile photo" onPress={() => router.push('/profile')} />
      </View>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <Notice message={booking.error?.message} />
      <Button
        title="Book this trike ride"
        loading={booking.isPending}
        onPress={() => booking.mutate()}
      />
    </View>
  );
}
