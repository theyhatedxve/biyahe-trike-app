import { useEffect } from 'react';
import { Dimensions, Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  ReduceMotion,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { splashStyles as styles } from './splashStyles';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DISMISS_THRESHOLD = 90;
const DISMISS_VELOCITY = 600;

export function SplashCurtain({ onDismiss }: { onDismiss: () => void }) {
  const dragY = useSharedValue(0);
  const logoIn = useSharedValue(0);
  const copyIn = useSharedValue(0);
  const sheen = useSharedValue(0);
  const ripple1 = useSharedValue(0);
  const ripple2 = useSharedValue(0);
  const cueFloat = useSharedValue(0);

  useEffect(() => {
    logoIn.value = withSpring(1, {
      damping: 16,
      stiffness: 150,
      mass: 0.9,
      reduceMotion: ReduceMotion.System,
    });
    copyIn.value = withDelay(
      260,
      withTiming(1, {
        duration: 580,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
    sheen.value = withDelay(
      520,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }),
          withDelay(2400, withTiming(0, { duration: 0 })),
        ),
        -1,
        false,
        undefined,
        ReduceMotion.System,
      ),
    );
    ripple1.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
      undefined,
      ReduceMotion.System,
    );
    ripple2.value = withDelay(
      1300,
      withRepeat(
        withTiming(1, { duration: 2600, easing: Easing.out(Easing.cubic) }),
        -1,
        false,
        undefined,
        ReduceMotion.System,
      ),
    );
    cueFloat.value = withDelay(
      450,
      withRepeat(
        withSequence(
          withTiming(6, { duration: 800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
        undefined,
        ReduceMotion.System,
      ),
    );
  }, []);

  const dismiss = (direction: -1 | 1 = -1) => {
    'worklet';
    dragY.value = withTiming(
      direction * SCREEN_HEIGHT * 1.06,
      { duration: 420, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System },
      (finished) => {
        if (finished) runOnJS(onDismiss)();
      },
    );
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onUpdate((event) => {
      dragY.value = event.translationY;
    })
    .onEnd((event) => {
      const moved = Math.abs(event.translationY);
      const speed = Math.abs(event.velocityY);
      if (moved > DISMISS_THRESHOLD || speed > DISMISS_VELOCITY) {
        const dir: -1 | 1 = event.translationY < 0 || event.velocityY < -DISMISS_VELOCITY ? -1 : 1;
        dismiss(dir);
      } else {
        dragY.value = withSpring(0, {
          damping: 20,
          stiffness: 240,
          reduceMotion: ReduceMotion.System,
        });
      }
    });

  const curtainStyle = useAnimatedStyle(() => {
    const absY = Math.abs(dragY.value);
    return {
      transform: [
        { translateY: dragY.value },
        { scale: interpolate(absY, [0, SCREEN_HEIGHT * 0.75], [1, 0.95], Extrapolation.CLAMP) },
      ],
      borderRadius: interpolate(absY, [0, 120], [0, 38], Extrapolation.CLAMP),
    };
  });

  const gridStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dragY.value * -0.18 }],
    opacity: interpolate(Math.abs(dragY.value), [0, 260], [1, 0.25], Extrapolation.CLAMP),
  }));

  const logoStyle = useAnimatedStyle(() => {
    const absY = Math.abs(dragY.value);
    const tilt = interpolate(dragY.value, [-240, 0, 240], [-4, 0, 4], Extrapolation.CLAMP);
    return {
      opacity: interpolate(absY, [0, 280], [1, 0.15], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(logoIn.value, [0, 1], [24, 0]) + dragY.value * 0.12 },
        { scale: interpolate(logoIn.value, [0, 1], [0.74, 1]) },
        { rotate: `${tilt}deg` },
      ],
    };
  });

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(sheen.value, [0, 1], [-120, 120]) },
      { rotate: '24deg' },
    ],
  }));

  const copyStyle = useAnimatedStyle(() => ({
    opacity: copyIn.value * interpolate(Math.abs(dragY.value), [0, 220], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(copyIn.value, [0, 1], [16, 0]) }],
  }));

  const r1Style = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(ripple1.value, [0, 1], [0.65, 2.2]) }],
    opacity: interpolate(ripple1.value, [0, 0.2, 1], [0, 0.24, 0]),
  }));

  const r2Style = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(ripple2.value, [0, 1], [0.65, 2.2]) }],
    opacity: interpolate(ripple2.value, [0, 0.2, 1], [0, 0.2, 0]),
  }));

  const cueStyle = useAnimatedStyle(() => ({
    opacity: copyIn.value * interpolate(Math.abs(dragY.value), [0, 90], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: cueFloat.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${interpolate(Math.abs(dragY.value), [0, DISMISS_THRESHOLD], [18, 100], Extrapolation.CLAMP)}%`,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.curtain, curtainStyle]}>
        <View style={styles.glowTop} pointerEvents="none" />
        <View style={styles.glowBottom} pointerEvents="none" />

        <Animated.View style={[styles.gridLayer, gridStyle]} pointerEvents="none">
          <View style={[styles.lineH, { top: '24%' }]} />
          <View style={[styles.lineH, { top: '52%' }]} />
          <View style={[styles.lineH, { top: '78%' }]} />
          <View style={[styles.lineV, { left: '22%' }]} />
          <View style={[styles.lineV, { left: '78%' }]} />
        </Animated.View>

        <View style={styles.topPill}>
          <View style={styles.liveDot} />
          <Text style={styles.topPillText}>CALBAYOG CITY · TODA VERIFIED</Text>
        </View>

        <View style={styles.center}>
          <Animated.View style={[styles.ripple, r1Style]} />
          <Animated.View style={[styles.ripple, r2Style]} />

          <Animated.View style={[styles.logoShell, logoStyle]}>
            <View style={styles.logoCard}>
              <Image
                source={require('../../../../assets/biyahe/png/symbol-color.png')}
                resizeMode="contain"
                accessibilityLabel="Biyahe tricycle emblem"
                style={styles.logoImg}
              />
              <Animated.View style={[styles.sheenBar, sheenStyle]} pointerEvents="none" />
            </View>
          </Animated.View>

          <Animated.View style={[styles.copyBlock, copyStyle]}>
            <Text style={styles.wordmark}>Biyahe</Text>
            <Text style={styles.tagline}>Upfront fares. Verified local trikes.</Text>
          </Animated.View>
        </View>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scroll down to enter Biyahe"
            onPress={() => dismiss(-1)}
            style={styles.cueWrap}
          >
            <Animated.View style={[styles.cuePill, cueStyle]}>
              <Text style={styles.cueText}>Scroll down to enter</Text>
              <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
            </Animated.View>
            <View style={styles.track}>
              <Animated.View style={[styles.trackFill, progressStyle]} />
            </View>
          </Pressable>
          <Text style={styles.subFooter}>Safe, fair rides around the city.</Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}
