import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { pointSchema } from '@biyahe/shared';
import { Button, Field, Notice } from './Controls';
import { api } from '../data/api';
import { getCurrentCoords } from '../features/getCurrentCoords';
import { colors, ui } from '../theme/tokens';

export function AdminAddLandmark({ onClose }: { onClose: () => void }) {
  const [label, setLabel] = useState('');
  const [lat, setLat] = useState('12.0672');
  const [lng, setLng] = useState('124.5961');
  const [locating, setLocating] = useState(false);
  const [savedName, setSavedName] = useState('');
  const [error, setError] = useState('');

  const useGps = async () => {
    setLocating(true);
    setError('');
    try {
      const coords = await getCurrentCoords('Allow location access to capture landmark GPS.');
      setLat(coords.latitude.toFixed(5));
      setLng(coords.longitude.toFixed(5));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get GPS coordinates.');
    } finally {
      setLocating(false);
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      const parsed = pointSchema.safeParse({
        label: label.trim(),
        lat: Number(lat),
        lng: Number(lng),
      });
      if (!parsed.success) {
        throw new Error('Enter a landmark name and valid Calbayog coordinates.');
      }
      return api('/admin/landmarks', 'POST', parsed.data);
    },
    onSuccess: () => {
      setSavedName(label.trim());
      setLabel('');
    },
  });

  return (
    <View style={{ gap: 14 }}>
      <View style={ui.card}>
        <Text style={ui.heading}>Record Calbayog landmark</Text>
        <Text style={ui.caption}>
          Verified landmarks appear immediately in every passenger’s search bar.
        </Text>
        <Field
          label="Landmark name"
          placeholder="e.g. Paper Prince Balud"
          value={label}
          onChangeText={(v) => {
            setLabel(v);
            setSavedName('');
          }}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="Latitude" value={lat} onChangeText={setLat} keyboardType="decimal-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Longitude" value={lng} onChangeText={setLng} keyboardType="decimal-pad" />
          </View>
        </View>
        <Button title="Use current GPS" secondary loading={locating} onPress={() => void useGps()} />
      </View>

      <Notice message={error || save.error?.message} />
      {savedName ? (
        <Text accessibilityLiveRegion="polite" style={styles.saved}>
          Saved “{savedName}” to Calbayog landmarks.
        </Text>
      ) : null}

      <Button title="Save landmark" loading={save.isPending} onPress={() => save.mutate()} />
      <Button title="Back" secondary onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  saved: {
    backgroundColor: colors.successBg,
    color: colors.success,
    padding: 12,
    borderRadius: 12,
    fontSize: 13,
    fontWeight: '600',
  },
});
