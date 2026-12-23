import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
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

const SPRING = { damping: 10, stiffness: 240, reduceMotion: ReduceMotion.System };

function FeaturedTabButton({
  item,
  iconName,
}: {
  item: TabItem;
  iconName: keyof typeof Ionicons.glyphMap;
}) {
  const circleScale = useSharedValue(1);
  const glideX = useSharedValue(0);
  const glideY = useSharedValue(0);
  const tilt = useSharedValue(0);

  const circleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: circleScale.value }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: glideX.value },
      { translateY: glideY.value },
      { rotate: `${tilt.value}deg` },
    ],
  }));

  const handlePress = () => {
    circleScale.value = withSequence(
      withTiming(0.88, { duration: 70 }),
      withSpring(1.08, SPRING),
      withSpring(1, SPRING),
    );
    glideX.value = withSequence(withTiming(6, { duration: 120 }), withSpring(0, SPRING));
    glideY.value = withSequence(withTiming(-6, { duration: 120 }), withSpring(0, SPRING));
    tilt.value = withSequence(withTiming(14, { duration: 120 }), withSpring(0, SPRING));
    item.onPress();
  };

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: !!item.active }}
      onPress={handlePress}
      style={styles.featuredWrap}
    >
      <Animated.View
        style={[
          styles.featuredCircle,
          item.active ? styles.featuredActive : styles.featuredIdle,
          circleStyle,
        ]}
      >
        <Animated.View style={iconStyle}>
          <Ionicons
            name={iconName}
            size={24}
            color={item.active ? colors.surface : colors.primary}
          />
        </Animated.View>
      </Animated.View>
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

function RegularTabButton({
  item,
  iconName,
}: {
  item: TabItem;
  iconName: keyof typeof Ionicons.glyphMap;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSequence(withTiming(0.9, { duration: 60 }), withSpring(1, SPRING));
    item.onPress();
  };

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: !!item.active }}
      onPress={handlePress}
      style={styles.tab}
    >
      <Animated.View style={[styles.tabInner, animStyle]}>
        <Ionicons name={iconName} size={20} color={item.active ? colors.primary : colors.subtle} />
        <Text style={[styles.label, item.active && styles.activeLabel]}>{item.label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export function BottomTabBar({ items }: { items: TabItem[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.outer, { bottom: Math.max(insets.bottom, 10) + 6 }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {items.map((item) => {
          const iconSet = ICONS[item.key] || {
            active: 'ellipse',
            inactive: 'ellipse-outline',
          };
          const iconName = item.active ? iconSet.active : iconSet.inactive;
          return item.featured ? (
            <FeaturedTabButton key={item.key} item={item} iconName={iconName} />
          ) : (
            <RegularTabButton key={item.key} item={item} iconName={iconName} />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 14,
    paddingHorizontal: 18,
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
    minHeight: 62,
    shadowColor: '#0F1729',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  tabInner: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11, fontWeight: '500', color: colors.subtle },
  activeLabel: { fontWeight: '700', color: colors.primary },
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
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  featuredActive: { backgroundColor: colors.primary },
  featuredIdle: { backgroundColor: colors.pale, borderWidth: 1.5, borderColor: colors.primary },
  featuredLabel: { fontSize: 11, fontWeight: '600', color: colors.muted },
});
