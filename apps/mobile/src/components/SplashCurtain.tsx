import { useEffect } from 'react';
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { colors } from '../theme/tokens';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const DISMISS_THRESHOLD = 95;
const DISMISS_VELOCITY = 650;

export function SplashCurtain({ onDismiss }: { onDismiss: () => void }) {
  const dragY = useSharedValue(0);
  const intro = useSharedValue(0);
  const pulse = useSharedValue(0);
  const cueBounce = useSharedValue(0);

  useEffect(() => {
    intro.value = withTiming(1, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
      reduceMotion: ReduceMotion.System,
    });
    pulse.value = withDelay(
      400,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
        undefined,
        ReduceMotion.System,
      ),
    );
    cueBounce.value = withDelay(
      500,
      withRepeat(
        withSequence(
          withTiming(6, { duration: 750, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 750, easing: Easing.inOut(Easing.quad) }),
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
      direction * SCREEN_HEIGHT * 1.05,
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
    const radius = interpolate(absY, [0, 120], [0, 36], Extrapolation.CLAMP);
    const scale = interpolate(absY, [0, SCREEN_HEIGHT * 0.7], [1, 0.96], Extrapolation.CLAMP);
    return {
      transform: [{ translateY: dragY.value }, { scale }],
      borderRadius: radius,
    };
  });

  const markStyle = useAnimatedStyle(() => {
    const absY = Math.abs(dragY.value);
    const introScale = interpolate(intro.value, [0, 1], [0.76, 1], Extrapolation.CLAMP);
    const dragScale = interpolate(absY, [0, 260], [1, 1.12], Extrapolation.CLAMP);
    const dragOpacity = interpolate(absY, [0, 280], [1, 0.15], Extrapolation.CLAMP);
    const parallaxY = interpolate(dragY.value, [-300, 0, 300], [-42, 0, 42], Extrapolation.CLAMP);
    return {
      opacity: intro.value * dragOpacity,
      transform: [{ translateY: parallaxY }, { scale: introScale * dragScale }],
    };
  });

  const haloStyle = useAnimatedStyle(() => {
    const scale = interpolate(pulse.value, [0, 1], [0.95, 1.18], Extrapolation.CLAMP);
    const opacity = interpolate(pulse.value, [0, 1], [0.16, 0.05], Extrapolation.CLAMP);
    return { transform: [{ scale }], opacity };
  });

  const cueStyle = useAnimatedStyle(() => {
    const dragFade = interpolate(Math.abs(dragY.value), [0, 80], [1, 0], Extrapolation.CLAMP);
    return {
      opacity: intro.value * dragFade,
      transform: [{ translateY: cueBounce.value }],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.curtain, curtainStyle]}>
        <View style={styles.center}>
          <Animated.View style={[styles.haloOuter, haloStyle]} />
          <Animated.View style={[styles.markGroup, markStyle]}>
            <View style={styles.logoCard}>
              <Image
                source={require('../../../../assets/biyahe/png/symbol-color.png')}
                resizeMode="contain"
                accessibilityLabel="Biyahe tricycle emblem"
                style={styles.logoImg}
              />
            </View>
            <Text style={styles.wordmark}>Biyahe</Text>
            <Text style={styles.tagline}>Calbayog tricycle booking</Text>
          </Animated.View>
        </View>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scroll down to continue"
            onPress={() => dismiss(-1)}
          >
            <Animated.View style={[styles.cuePill, cueStyle]}>
              <Text style={styles.cueText}>Scroll down to enter</Text>
              <Ionicons name="chevron-down" size={16} color="#FFFFFF" />
            </Animated.View>
          </Pressable>
          <Text style={styles.subFooter}>Safe, fair rides around the city.</Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  curtain: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    backgroundColor: colors.dark,
    justifyContent: 'space-between',
    paddingVertical: 56,
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloOuter: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#34D399',
  },
  markGroup: {
    alignItems: 'center',
    gap: 14,
  },
  logoCard: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  logoImg: { width: 62, height: 62 },
  wordmark: {
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -1.2,
    color: colors.surface,
    marginTop: 4,
  },
  tagline: {
    fontSize: 15,
    fontWeight: '500',
    color: '#A7F3D0',
    letterSpacing: 0.2,
  },
  footer: {
    alignItems: 'center',
    gap: 16,
  },
  cuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  cueText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.surface,
  },
  subFooter: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.72)',
  },
});
