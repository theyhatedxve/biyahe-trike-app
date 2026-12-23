import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AVATAR_COLORS,
  type AvatarChoice,
  type AvatarIconId,
} from '../data/profileAvatar';
import { colors } from '../theme/tokens';

const ICONS: { id: AvatarIconId; label: string; name?: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'initials', label: 'Initials' },
  { id: 'person', label: 'Profile', name: 'person' },
  { id: 'navigate', label: 'Route', name: 'navigate' },
  { id: 'shield', label: 'Verified', name: 'shield-checkmark' },
  { id: 'compass', label: 'Compass', name: 'compass' },
  { id: 'ribbon', label: 'Badge', name: 'ribbon' },
];

export function AvatarPreview({
  initials,
  choice,
  size = 58,
}: {
  initials: string;
  choice: AvatarChoice;
  size?: number;
}) {
  const iconDef = ICONS.find((i) => i.id === choice.icon);
  return (
    <View
      style={[
        styles.preview,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: choice.color,
        },
      ]}
    >
      {iconDef?.name ? (
        <Ionicons name={iconDef.name} size={Math.round(size * 0.44)} color={colors.surface} />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.33) }]}>{initials}</Text>
      )}
    </View>
  );
}

export function ProfileAvatarPicker({
  initials,
  value,
  onChange,
}: {
  initials: string;
  value: AvatarChoice;
  onChange: (next: AvatarChoice) => void;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Profile appearance</Text>
      <View style={styles.iconRow}>
        {ICONS.map((item) => {
          const active = value.icon === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="radio"
              accessibilityLabel={`Select ${item.label} profile icon`}
              accessibilityState={{ checked: active }}
              onPress={() => onChange({ ...value, icon: item.id })}
              style={[styles.iconBtn, active && { borderColor: value.color, borderWidth: 2 }]}
            >
              {item.name ? (
                <Ionicons
                  name={item.name}
                  size={20}
                  color={active ? value.color : colors.muted}
                />
              ) : (
                <Text style={[styles.chipInitials, active && { color: value.color }]}>
                  {initials}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.colorRow}>
        {AVATAR_COLORS.map((hex) => {
          const active = value.color === hex;
          return (
            <Pressable
              key={hex}
              accessibilityRole="radio"
              accessibilityLabel={`Select profile color ${hex}`}
              accessibilityState={{ checked: active }}
              onPress={() => onChange({ ...value, color: hex })}
              style={[styles.colorWrap, active && { borderColor: hex }]}
            >
              <View style={[styles.colorDot, { backgroundColor: hex }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontWeight: '700', color: colors.surface },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    gap: 12,
  },
  title: { fontSize: 13, fontWeight: '600', color: colors.muted },
  iconRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipInitials: { fontSize: 14, fontWeight: '700', color: colors.muted },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  colorWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: { width: 24, height: 24, borderRadius: 12 },
});
