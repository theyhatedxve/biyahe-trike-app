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
  const passenger = user?.id === trip.passengerId;
  const action = trip.status === 'matched' ? 'start' : 'complete';
  const canConfirm =
    (driver && ['matched', 'in_progress'].includes(trip.status)) ||
    (passenger && trip.status === 'in_progress');
  return (
    <View style={{ gap: 16 }}>
      <Notice message={mutation.error?.message} />
      {canConfirm && (
        <>
          {confirming && (
            <Text style={ui.body}>
              {action === 'start'
                ? 'Confirm your passenger is aboard. This records the exact takeoff time.'
                : passenger
                  ? `Confirm you have arrived at ${trip.dropoff.label}. Pay ₱${trip.estimatedFarePhp} cash to your driver.`
                  : `Confirm you have arrived. The cash fare is ₱${trip.estimatedFarePhp}.`}
            </Text>
          )}
          <Button
            title={
              confirming
                ? action === 'start'
                  ? 'Passenger aboard · start trip'
                  : passenger
                    ? 'Confirm arrival'
                    : 'Arrived · complete trip'
                : action === 'start'
                  ? 'Start trip'
                  : passenger
                    ? 'I’ve arrived at destination'
                    : 'Complete trip'
            }
            disabled={offline}
            loading={mutation.isPending}
            onPress={() => (confirming ? mutation.mutate(action) : setConfirming(true))}
          />
          {confirming && (
            <Button
              title={passenger ? 'Not yet' : 'Go back'}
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
            <Field
              label="Why are you cancelling?"
              placeholder="A short reason helps everyone"
              value={reason}
              onChangeText={setReason}
              maxLength={240}
              multiline
            />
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
