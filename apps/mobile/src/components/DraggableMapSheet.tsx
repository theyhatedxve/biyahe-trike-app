import { useMemo, useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors } from '../theme/tokens';

const PEEK_HEIGHT = 64;
const PEEK_WITH_NAV = 152;
const SPRING_BASE = {
  damping: 26,
  stiffness: 260,
  mass: 0.85,
  reduceMotion: ReduceMotion.System,
};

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
  const expandedY = Math.max(120, defaultMapHeight - 22);
  const peekHeight = hasFloatingNav ? PEEK_WITH_NAV : PEEK_HEIGHT;

  const [fullMap, setFullMap] = useState(false);
  const collapsedY = useSharedValue(expandedY + 260);
  const translateY = useSharedValue(expandedY);
  const startY = useSharedValue(expandedY);
  const isCollapsed = useSharedValue(false);

  const animateTo = (collapse: boolean, velocity = 0) => {
    'worklet';
    isCollapsed.value = collapse;
    const target = collapse ? collapsedY.value : expandedY;
    translateY.value = withSpring(target, { ...SPRING_BASE, velocity });
    runOnJS(setFullMap)(collapse);
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const h = event.nativeEvent.layout.height;
    if (h > 0) {
      const nextCollapsed = Math.max(expandedY + 120, h - peekHeight);
      collapsedY.value = nextCollapsed;
      if (isCollapsed.value) {
        translateY.value = nextCollapsed;
      }
    }
  };

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .onBegin(() => {
          startY.value = translateY.value;
        })
        .onUpdate((event) => {
          const raw = startY.value + event.translationY;
          const minY = expandedY;
          const maxY = collapsedY.value;
          if (raw < minY) {
            translateY.value = minY - Math.min(20, (minY - raw) * 0.25);
          } else if (raw > maxY) {
            translateY.value = maxY + Math.min(20, (raw - maxY) * 0.25);
          } else {
            translateY.value = raw;
          }
        })
        .onEnd((event) => {
          const midpoint = (expandedY + collapsedY.value) / 2;
          const shouldCollapse =
            event.velocityY > 450 ||
            event.translationY > 55 ||
            (event.velocityY > -450 && event.translationY > -55 && translateY.value > midpoint);
          animateTo(shouldCollapse, event.velocityY);
        }),
    [expandedY],
  );

  const animatedSheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const toggle = () => {
    const next = !isCollapsed.value;
    isCollapsed.value = next;
    setFullMap(next);
    translateY.value = withSpring(next ? collapsedY.value : expandedY, SPRING_BASE);
  };

  return (
    <View style={styles.root} onLayout={onLayout}>
      <View style={StyleSheet.absoluteFill}>{map}</View>

      <Animated.View style={[styles.sheet, animatedSheetStyle]}>
        <GestureDetector gesture={pan}>
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={fullMap ? 'Expand sheet' : 'Collapse sheet to full screen map'}
              onPress={toggle}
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
        </GestureDetector>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.sheetContent,
            { paddingBottom: expandedY + (hasFloatingNav ? 104 : 32) },
          ]}
          scrollEnabled={!fullMap}
        >
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: '#E6F0EC' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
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
    gap: 16,
  },
});
