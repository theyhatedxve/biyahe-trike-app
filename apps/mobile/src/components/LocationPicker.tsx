import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { landmarks, type Point } from '@biyahe/shared';
import { Field } from './Controls';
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
  const matches = landmarks.filter((point) =>
    point.label.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <BottomSheet visible={field !== null} title={`Choose ${field || 'location'}`} onClose={onClose}>
      <ScrollView contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled">
        <Field
          label="Search Calbayog landmarks"
          placeholder="Try NwSSU or Coffee Haus"
          value={search}
          onChangeText={setSearch}
        />
        <Text style={ui.label}>LOCAL LANDMARKS</Text>
        {matches.map((point, index) => (
          <Pressable
            key={point.label}
            accessibilityRole="button"
            onPress={() => {
              onSelect(point);
              setSearch('');
            }}
            style={({ pressed }) => [
              {
                paddingVertical: 16,
                borderBottomWidth: 1,
                borderColor: colors.line,
                flexDirection: 'row',
                gap: 16,
                alignItems: 'center',
              },
              pressed && { backgroundColor: colors.pale },
            ]}
          >
            <Ionicons
              name={index === 0 ? 'school-outline' : 'location-outline'}
              size={22}
              color={colors.dark}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>
                {point.label}
              </Text>
              <Text style={ui.body}>Calbayog City, Samar</Text>
            </View>
            <Ionicons name="arrow-up-outline" size={18} color={colors.muted} />
          </Pressable>
        ))}
        {!matches.length && (
          <Text style={ui.body}>No matching landmark. Choose a point on the map instead.</Text>
        )}
        <Pressable accessibilityRole="button" onPress={onMap} style={[ui.row, { minHeight: 54 }]}>
          <Ionicons name="map-outline" size={22} color={colors.dark} />
          <Text style={{ color: colors.dark, fontWeight: '700' }}>Choose on map</Text>
        </Pressable>
      </ScrollView>
    </BottomSheet>
  );
}
