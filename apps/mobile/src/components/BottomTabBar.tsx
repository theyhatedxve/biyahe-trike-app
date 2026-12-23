import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/tokens';

export interface TabItem {
  key: string;
  label: string;
  active?: boolean;
  onPress: () => void;
}

export function BottomTabBar({ items }: { items: TabItem[] }) {
  return (
    <View style={styles.bar}>
      {items.map((item) => (
        <Pressable
          key={item.key}
          accessibilityRole="tab"
          accessibilityState={{ selected: !!item.active }}
          onPress={item.onPress}
          style={({ pressed }) => [styles.tab, pressed && { opacity: 0.75 }]}
        >
          <View style={item.active ? styles.activePill : styles.inactiveDot} />
          <Text style={[styles.label, item.active && styles.activeLabel]}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 10,
    paddingBottom: 14,
    paddingHorizontal: 16,
    minHeight: 68,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  activePill: {
    width: 24,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  inactiveDot: {
    width: 6,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.subtle,
  },
  activeLabel: {
    fontWeight: '700',
    color: colors.primary,
  },
});
