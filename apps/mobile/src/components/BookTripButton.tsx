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
  const userId = useAuth((state) => state.session?.user.id);
  const booking = useMutation({
    mutationFn: () => api<Trip>('/trips', 'POST', { quoteId, requestId }),
    onSuccess: async (trip) => {
      await client.cancelQueries({ queryKey: ['trip', userId] });
      client.setQueryData(['trip', userId, 'active'], trip);
      router.push({ pathname: '/trip/[id]', params: { id: trip.id } });
    },
  });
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
