import { useState } from 'react';
import { Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isActiveTrip, type Trip } from '@biyahe/shared';
import { api } from '../data/api';
import { useAuth } from '../store/auth';
import { Button, Field, Notice } from './Controls';
import { ui } from '../theme/tokens';

export function TripActions({ trip, offline }: { trip: Trip; offline: boolean }) {
  const user = useAuth((state) => state.session?.user);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: (action: 'start' | 'complete' | 'cancel') =>
      api<Trip>(
        `/trips/${trip.id}/${action}`,
        'PATCH',
        action === 'cancel' ? { reason } : undefined,
      ),
    onSuccess: async (next) => {
      await client.cancelQueries({ queryKey: ['trip', user?.id] });
      client.setQueryData(['trip', user?.id, trip.id], next);
      client.setQueryData(['trip', user?.id, 'active'], isActiveTrip(next) ? next : null);
      await client.invalidateQueries({ queryKey: ['history'] });
      await client.invalidateQueries({ queryKey: ['earnings'] });
      setConfirming(false);
      setCancelOpen(false);
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: ['trip'] });
    },
  });
  const driver = user?.id === trip.driverId;
  const action = trip.status === 'matched' ? 'start' : 'complete';
  return (
    <View style={{ gap: 16 }}>
      <Notice message={mutation.error?.message} />
      {driver && ['matched', 'in_progress'].includes(trip.status) && (
        <>
          {confirming && (
            <Text style={ui.body}>
              {action === 'start'
                ? 'Confirm your passenger is aboard. This records the exact takeoff time.'
                : `Confirm you have arrived. The cash fare is ₱${trip.estimatedFarePhp}.`}
            </Text>
          )}
          <Button
            title={
              confirming
                ? action === 'start'
                  ? 'Passenger aboard · start trip'
                  : 'Arrived · complete trip'
                : action === 'start'
                  ? 'Start trip'
                  : 'Complete trip'
            }
            disabled={offline}
            loading={mutation.isPending}
            onPress={() => (confirming ? mutation.mutate(action) : setConfirming(true))}
          />
          {confirming && (
            <Button
              title="Go back"
              secondary
              disabled={mutation.isPending}
              onPress={() => setConfirming(false)}
            />
          )}
        </>
      )}
      {['requested', 'matched'].includes(trip.status) && (
        <>
          {cancelOpen && (
            <>
              {user?.id === trip.passengerId && (
                <Text style={ui.caption}>
                  Passengers can cancel up to 2 rides per day to prevent fake bookings.
                </Text>
              )}
              <Field
                label="Why are you cancelling?"
                placeholder="A short reason helps everyone"
                value={reason}
                onChangeText={setReason}
                maxLength={240}
                multiline
              />
            </>
          )}
          <Button
            title={cancelOpen ? 'Confirm cancellation' : 'Cancel ride'}
            secondary
            disabled={offline || (cancelOpen && reason.trim().length < 3)}
            loading={mutation.isPending}
            onPress={() => (cancelOpen ? mutation.mutate('cancel') : setCancelOpen(true))}
          />
          {cancelOpen && (
            <Button
              title="Keep this ride"
              secondary
              disabled={mutation.isPending}
              onPress={() => setCancelOpen(false)}
            />
          )}
        </>
      )}
    </View>
  );
}
