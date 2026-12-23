import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import type { SharedTrip } from '@biyahe/shared';
import { Screen } from '../components/Screen';
import { Button, Notice, SectionHeading } from '../components/Controls';
import { TripSafetyCard } from '../components/TripSafetyCard';
import { LoadingState } from '../components/LoadingState';
import { api, ApiError } from '../data/api';
import { Text } from 'react-native';
import { ui } from '../theme/tokens';

export default function SharePage() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const state = useQuery({
    queryKey: ['shared-trip', token],
    queryFn: () => api<SharedTrip>(`/trips/share/${token}`, 'GET', undefined, false),
    retry: false,
    refetchInterval: (query) =>
      query.state.error || ['completed', 'cancelled'].includes(query.state.data?.status || '')
        ? false
        : 5000,
  });
  const expired = state.error instanceof ApiError && state.error.status === 404;
  return (
    <Screen title="SHARED TRIP">
      <SectionHeading eyebrow="A LITTLE PEACE OF MIND" title="Follow their Biyahe." />
      {state.isPending ? (
        <LoadingState />
      ) : state.data && !expired ? (
        <>
          <Text style={ui.heading}>{state.data.status.replace('_', ' ').toUpperCase()}</Text>
          <Notice
            warning
            message={
              state.isError ? 'Connection lost. These are the last received details.' : undefined
            }
          />
          <TripSafetyCard trip={state.data} publicView />
          <Text style={ui.body}>
            This read-only safety card expires two hours after the trip ends. It contains no
            passenger contact information or route locations.
          </Text>
        </>
      ) : (
        <Notice message={state.error?.message || 'This trip link is unavailable.'} />
      )}
      <Button
        title="Refresh details"
        secondary
        loading={state.isFetching}
        onPress={() => {
          void state.refetch();
        }}
      />
    </Screen>
  );
}
