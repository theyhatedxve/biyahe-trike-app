import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { landmarks, type Point } from '@biyahe/shared';
import { Field } from './Controls';
import { searchCalbayogPlaces } from '../features/searchPlaces';
import { colors, ui } from '../theme/tokens';
import { BottomSheet } from './BottomSheet';

export function LocationPicker({
  field,
  onSelect,
  onClose,
  onMap,
}: {
  field: 'pickup' | 'dropoff' | null;
  onSelect: (point: Point) => void;
  onClose: () => void;
  onMap: () => void;
}) {
  const [search, setSearch] = useState('');
  const [remote, setRemote] = useState<Point[]>([]);
  const [searching, setSearching] = useState(false);

  const localMatches = landmarks.filter((point) =>
    point.label.toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setRemote([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(() => {
      void searchCalbayogPlaces(q, controller.signal)
        .then((results) => setRemote(results))
        .catch(() => {})
        .finally(() => setSearching(false));
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const combined = [...localMatches];
  for (const place of remote) {
    if (!combined.some((item) => item.label.toLowerCase() === place.label.toLowerCase())) {
      combined.push(place);
    }
  }

  return (
    <BottomSheet visible={field !== null} title={`Choose ${field || 'location'}`} onClose={onClose}>
      <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        <Field
          label="Search Calbayog places & landmarks"
          placeholder="Try NwSSU, Gaisano, Nijaga, or street name"
          value={search}
          onChangeText={setSearch}
          right={searching ? <ActivityIndicator size="small" color={colors.primary} /> : undefined}
        />

        <Text style={ui.label}>
          {search.trim().length >= 2 ? 'MATCHING PLACES' : 'LOCAL LANDMARKS'}
        </Text>

        {combined.map((point, index) => (
          <Pressable
            key={`${point.label}-${point.lat}-${point.lng}`}
            accessibilityRole="button"
            onPress={() => {
              onSelect(point);
              setSearch('');
              setRemote([]);
            }}
            style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.pale }]}
          >
            <Ionicons
              name={index === 0 && search.trim().length < 2 ? 'school-outline' : 'location-outline'}
              size={22}
              color={colors.dark}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.label}>{point.label}</Text>
              <Text style={ui.caption}>Calbayog City, Samar</Text>
            </View>
            <Ionicons name="arrow-up-outline" size={18} color={colors.muted} />
          </Pressable>
        ))}

        {!combined.length && !searching && (
          <Text style={ui.body}>No matching place found. Choose a point on the map instead.</Text>
        )}

        <Pressable accessibilityRole="button" onPress={onMap} style={[ui.row, { minHeight: 54 }]}>
          <Ionicons name="map-outline" size={22} color={colors.dark} />
          <Text style={{ color: colors.dark, fontWeight: '700' }}>Choose on map</Text>
        </Pressable>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  label: { fontSize: 15, fontWeight: '600', color: colors.ink },
});
