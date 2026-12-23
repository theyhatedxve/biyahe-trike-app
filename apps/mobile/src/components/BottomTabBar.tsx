import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/tokens';

export interface TabItem {
  key: string;
  label: string;
  active?: boolean;
  featured?: boolean;
  onPress: () => void;
}

const ICONS: Record<
  string,
  { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }
> = {
  ride: { active: 'navigate', inactive: 'navigate-outline' },
  drive: { active: 'navigate', inactive: 'navigate-outline' },
  history: { active: 'time', inactive: 'time-outline' },
  profile: { active: 'person', inactive: 'person-outline' },
  approvals: { active: 'shield-checkmark', inactive: 'shield-checkmark-outline' },
  drivers: { active: 'people', inactive: 'people-outline' },
  fares: { active: 'pricetag', inactive: 'pricetag-outline' },
};

export function BottomTabBar({ items }: { items: TabItem[] }) {
  return (
    <View style={styles.outer} pointerEvents="box-none">
      <View style={styles.bar}>
        {items.map((item) => {
          const iconSet = ICONS[item.key] || {
            active: 'ellipse',
            inactive: 'ellipse-outline',
          };
          const iconName = item.active ? iconSet.active : iconSet.inactive;

          if (item.featured) {
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: !!item.active }}
                onPress={item.onPress}
                style={({ pressed }) => [styles.featuredWrap, pressed && { opacity: 0.85 }]}
              >
                <View
                  style={[
                    styles.featuredCircle,
                    item.active ? styles.featuredActive : styles.featuredIdle,
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={24}
                    color={item.active ? colors.surface : colors.primary}
                  />
                </View>
                <Text
                  style={[
                    styles.featuredLabel,
                    item.active && { color: colors.primary, fontWeight: '700' },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: !!item.active }}
              onPress={item.onPress}
              style={({ pressed }) => [styles.tab, pressed && { opacity: 0.75 }]}
            >
              <Ionicons
                name={iconName}
                size={20}
                color={item.active ? colors.primary : colors.subtle}
              />
              <Text style={[styles.label, item.active && styles.activeLabel]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 12,
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 64,
    shadowColor: '#0F1729',
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.subtle,
  },
  activeLabel: {
    fontWeight: '700',
    color: colors.primary,
  },
  featuredWrap: {
    flex: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    gap: 4,
  },
  featuredCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#095B4B',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  featuredActive: {
    backgroundColor: colors.primary,
  },
  featuredIdle: {
    backgroundColor: colors.pale,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  featuredLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.muted,
  },
});
