import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '../theme/tokens';

const PEEK_HEIGHT = 64;
const PEEK_WITH_NAV = 152;
const SPRING = { damping: 22, stiffness: 210, mass: 0.9, reduceMotion: ReduceMotion.System };

export function DraggableMapSheet({
  map,
  children,
  peekLabel = 'Show details',
  defaultMapHeight = 270,
  hasFloatingNav = false,
}: {
  map: ReactNode;
  children: ReactNode;
  peekLabel?: string;
  defaultMapHeight?: number;
  hasFloatingNav?: boolean;
}) {
  const peekHeight = hasFloatingNav ? PEEK_WITH_NAV : PEEK_HEIGHT;
  const [fullMap, setFullMap] = useState(false);
  const fullMapRef = useRef(false);
  const containerHeight = useRef(640);
  const startHeight = useRef(defaultMapHeight);
  const mapHeight = useSharedValue(defaultMapHeight);

  const snapTo = (expandFull: boolean) => {
    fullMapRef.current = expandFull;
    setFullMap(expandFull);
    const maxMap = Math.max(defaultMapHeight + 120, containerHeight.current - peekHeight);
    mapHeight.value = withSpring(expandFull ? maxMap : defaultMapHeight, SPRING);
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const h = event.nativeEvent.layout.height;
    if (h > 0) {
      containerHeight.current = h;
      if (fullMapRef.current) {
        mapHeight.value = Math.max(defaultMapHeight + 120, h - peekHeight);
      }
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 6,
        onPanResponderGrant: () => {
          startHeight.current = mapHeight.value;
        },
        onPanResponderMove: (_, gesture) => {
          const maxMap = Math.max(defaultMapHeight + 120, containerHeight.current - peekHeight);
          const next = Math.min(maxMap, Math.max(defaultMapHeight - 40, startHeight.current + gesture.dy));
          mapHeight.value = next;
        },
        onPanResponderRelease: (_, gesture) => {
          const maxMap = Math.max(defaultMapHeight + 120, containerHeight.current - peekHeight);
          const midpoint = (defaultMapHeight + maxMap) / 2;
          if (gesture.vy > 0.35 || gesture.dy > 45) snapTo(true);
          else if (gesture.vy < -0.35 || gesture.dy < -45) snapTo(false);
          else snapTo(mapHeight.value > midpoint);
        },
      }),
    [defaultMapHeight, peekHeight],
  );

  const animatedMapStyle = useAnimatedStyle(() => ({
    height: mapHeight.value,
  }));

  return (
    <View style={styles.root} onLayout={onLayout}>
      <Animated.View style={[styles.mapWrap, animatedMapStyle]}>{map}</Animated.View>

      <View style={styles.sheet}>
        <View {...panResponder.panHandlers}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={fullMap ? 'Expand sheet' : 'Collapse sheet to full screen map'}
            onPress={() => snapTo(!fullMapRef.current)}
            style={styles.handleHit}
          >
            <View style={styles.handle} />
            {fullMap && (
              <View style={styles.peekRow}>
                <Ionicons name="chevron-up" size={16} color={colors.primary} />
                <Text style={styles.peekText}>{peekLabel}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.sheetContent}
          scrollEnabled={!fullMap}
        >
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  mapWrap: { backgroundColor: '#E6F0EC', overflow: 'hidden' },
  sheet: {
    flex: 1,
    marginTop: -22,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: '#0F1729',
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -6 },
    elevation: 8,
  },
  handleHit: {
    paddingTop: 12,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  handle: {
    height: 4,
    width: 44,
    backgroundColor: colors.borderStrong,
    borderRadius: 2,
  },
  peekRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  peekText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  sheetContent: {
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: 100,
    gap: 16,
  },
});
