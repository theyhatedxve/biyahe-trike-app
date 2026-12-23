import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useTrip } from '../features/useTrip';
import { Button, Notice } from './Controls';
import { colors, ui } from '../theme/tokens';
import { isActiveTrip } from '@biyahe/shared';

export function ActiveTripLink() {
  const state = useTrip();
  if (!state.trip || !isActiveTrip(state.trip)) return null;
  return (
    <View style={[ui.card, { borderColor: colors.primary }]}>
      <Text style={ui.heading}>Your ride is underway.</Text>
      <Text style={ui.body}>{state.trip.dropoff.label}</Text>
      <Notice
        message={
          state.showingSaved ? 'No connection — your saved trip is still available.' : undefined
        }
        warning
      />
      <Button
        title="Open active trip"
        onPress={() => router.push({ pathname: '/trip/[id]', params: { id: state.trip!.id } })}
      />
    </View>
  );
}
