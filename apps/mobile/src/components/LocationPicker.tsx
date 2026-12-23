import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { landmarks, type Point } from '@biyahe/shared';
import { Field } from './Controls';
import { fetchSavedLandmarks, searchCalbayogPlaces } from '../features/searchPlaces';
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
  const [saved, setSaved] = useState<Point[]>([]);
  const [remote, setRemote] = useState<Point[]>([]);
  const [searching, setSearching] = useState(false);

  const localMatches = landmarks.filter((point) =>
    point.label.toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    if (field === null) return;
    const q = search.trim();
    const controller = new AbortController();
    setSearching(q.length >= 2);

    const timer = setTimeout(async () => {
      try {
        const [dbRows, osmRows] = await Promise.all([
          fetchSavedLandmarks(q),
          q.length >= 2 ? searchCalbayogPlaces(q, controller.signal) : Promise.resolve([]),
        ]);
        setSaved(dbRows);
        setRemote(osmRows);
      } catch {
        // Keep local fallback landmarks on error.
      } finally {
        setSearching(false);
      }
    }, q.length >= 2 ? 300 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, field]);

  const combined: Point[] = [];
  const addUnique = (list: Point[]) => {
    for (const item of list) {
      if (!combined.some((p) => p.label.toLowerCase() === item.label.toLowerCase())) {
        combined.push(item);
      }
    }
  };
  addUnique(saved);
  addUnique(localMatches);
  addUnique(remote);

  return (
    <BottomSheet visible={field !== null} title={`Choose ${field || 'location'}`} onClose={onClose}>
      <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        <Field
          label="Search Calbayog places & landmarks"
          placeholder="Try Rebelitos, Paper Prince, NwSSU…"
          value={search}
          onChangeText={setSearch}
          right={searching ? <ActivityIndicator size="small" color={colors.primary} /> : undefined}
        />

        <Text style={ui.label}>
          {search.trim().length >= 2 ? 'MATCHING PLACES' : 'CALBAYOG LANDMARKS'}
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
