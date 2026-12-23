import { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme/tokens';

export function RouteStage() {
  const travel = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    travel.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.cubic) }),
        withTiming(0, { duration: 2400, easing: Easing.inOut(Easing.cubic) }),
      ),
      -1,
      false,
      undefined,
      ReduceMotion.System,
    );
    pulse.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
      undefined,
      ReduceMotion.System,
    );
  }, []);

  const trikeStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(travel.value, [0, 1], [-58, 56]) },
      { translateY: interpolate(travel.value, [0, 1], [30, -30]) },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.8, 2.2]) }],
    opacity: interpolate(pulse.value, [0, 1], [0.45, 0]),
  }));

  return (
    <View style={styles.stage}>
      <View style={[styles.block, { top: 20, left: 18, width: 88, height: 54 }]} />
      <View style={[styles.block, { top: 18, right: 20, width: 108, height: 48 }]} />
      <View style={[styles.block, { bottom: 20, right: 24, width: 96, height: 64 }]} />
      <View style={[styles.roadH, { top: '42%' }]} />
      <View style={[styles.roadV, { left: '50%' }]} />
      <View style={styles.routeLine} />

      <Animated.View style={[styles.trikeChip, trikeStyle]}>
        <Image
          source={require('../../../../assets/biyahe/png/symbol-color.png')}
          resizeMode="contain"
          style={{ width: 22, height: 22 }}
        />
      </Animated.View>

      <View style={[styles.markerWrap, { top: 34, right: 22 }]}>
        <View style={styles.calloutDark}>
          <Text style={styles.calloutDarkText}>Bugallon St.</Text>
        </View>
        <View style={[styles.dotCore, { backgroundColor: colors.amber }]} />
      </View>

      <View style={[styles.markerWrap, { bottom: 30, left: 22 }]}>
        <View style={styles.pulseAnchor}>
          <Animated.View style={[styles.pulseRing, ringStyle]} />
          <View style={[styles.dotCore, { backgroundColor: colors.primary }]} />
        </View>
        <View style={styles.calloutLight}>
          <Text style={styles.calloutLightText}>NwSSU Main Gate</Text>
          <Text style={styles.calloutSub}>2 min away</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: 292,
    borderRadius: 26,
    overflow: 'hidden',
    justifyContent: 'center',
    padding: 18,
    backgroundColor: '#E8F2EE',
    borderWidth: 1,
    borderColor: '#D1E4DC',
  },
  block: { position: 'absolute', borderRadius: 14, backgroundColor: '#DCEAE4' },
  roadH: { position: 'absolute', left: 0, right: 0, height: 14, backgroundColor: '#F5FAF8' },
  roadV: { position: 'absolute', top: 0, bottom: 0, width: 14, backgroundColor: '#F5FAF8' },
  routeLine: {
    position: 'absolute',
    left: '24%',
    right: '24%',
    top: '50%',
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primary,
    transform: [{ rotate: '-28deg' }],
  },
  trikeChip: {
    alignSelf: 'center',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
    shadowColor: '#0F1729',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  markerWrap: { position: 'absolute', alignItems: 'center', gap: 6 },
  pulseAnchor: { alignItems: 'center', justifyContent: 'center' },
  pulseRing: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary },
  dotCore: { width: 14, height: 14, borderRadius: 7, borderWidth: 2.5, borderColor: colors.surface },
  calloutDark: { backgroundColor: colors.ink, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  calloutDarkText: { fontSize: 12, fontWeight: '700', color: colors.surface },
  calloutLight: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.line,
  },
  calloutLightText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  calloutSub: { fontSize: 11, fontWeight: '600', color: colors.primary },
});
