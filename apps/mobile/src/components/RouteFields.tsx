import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Point } from '@biyahe/shared';
import { colors } from '../theme/tokens';

export function RouteFields({
  pickup,
  dropoff,
  onChoose,
  onSwap,
}: {
  pickup: Point;
  dropoff: Point;
  onChoose: (field: 'pickup' | 'dropoff') => void;
  onSwap: () => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <View style={styles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Change pickup: ${pickup.label}`}
          onPress={() => onChoose('pickup')}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
        >
          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
          <Text numberOfLines={1} style={[styles.text, { color: colors.primary }]}>
            PICKUP · {pickup.label}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Change dropoff: ${dropoff.label}`}
          onPress={() => onChoose('dropoff')}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.75 }]}
        >
          <View style={[styles.dot, { backgroundColor: colors.amber }]} />
          <Text numberOfLines={1} style={[styles.text, { color: colors.ink }]}>
            DROPOFF · {dropoff.label}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.subtle} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Swap pickup and dropoff"
        onPress={onSwap}
        style={styles.swap}
      >
        <Ionicons name="swap-vertical" size={16} color={colors.primary} />
        <Text style={styles.swapText}>Swap pickup & dropoff</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flex: 1, fontSize: 13, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.line, marginHorizontal: 16 },
  swap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 4,
  },
  swapText: { fontSize: 13, fontWeight: '600', color: colors.primary },
});
