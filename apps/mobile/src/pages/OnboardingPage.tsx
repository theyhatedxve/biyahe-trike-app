import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { Brand } from '../components/Screen';
import { Button } from '../components/Controls';
import { FareStage, RouteStage, SafetyStage } from '../components/OnboardingVisuals';
import { markOnboardingSeen } from '../data/onboardingState';
import { useAuth } from '../store/auth';
import { colors, ui } from '../theme/tokens';

const SLIDES = [
  {
    key: 'book',
    title: 'Get a trike without waiting by the road.',
    body: 'Pin your pickup around Calbayog and get matched with the nearest online, TODA-verified driver in seconds.',
    renderStage: () => <RouteStage />,
  },
  {
    key: 'fare',
    title: 'Know the exact fare before you ride.',
    body: 'No guessing or bargaining. Fares follow official Calbayog rates with built-in Student, PWD, and Senior discounts.',
    renderStage: () => <FareStage />,
  },
  {
    key: 'safety',
    title: 'Every ride tracked and shareable.',
    body: 'See your driver’s name, plate number, and exact takeoff time—even if your signal drops mid-trip.',
    renderStage: () => <SafetyStage />,
  },
];

function StepDot({
  index,
  scrollX,
  pageWidth,
}: {
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
}) {
  const style = useAnimatedStyle(() => {
    const input = [(index - 1) * pageWidth, index * pageWidth, (index + 1) * pageWidth];
    return {
      width: interpolate(scrollX.value, input, [7, 26, 7], Extrapolation.CLAMP),
      opacity: interpolate(scrollX.value, input, [0.35, 1, 0.35], Extrapolation.CLAMP),
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

function SlideItem({
  slide,
  index,
  scrollX,
  pageWidth,
}: {
  slide: (typeof SLIDES)[number];
  index: number;
  scrollX: SharedValue<number>;
  pageWidth: number;
}) {
  const stageStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * pageWidth, index * pageWidth, (index + 1) * pageWidth];
    return {
      transform: [{ scale: interpolate(scrollX.value, input, [0.92, 1, 0.92], Extrapolation.CLAMP) }],
      opacity: interpolate(scrollX.value, input, [0.55, 1, 0.55], Extrapolation.CLAMP),
    };
  });

  return (
    <View style={[styles.slide, { width: pageWidth }]}>
      <Animated.View style={stageStyle}>{slide.renderStage()}</Animated.View>
      <View style={styles.copy}>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.body}>{slide.body}</Text>
      </View>
    </View>
  );
}

export default function OnboardingPage() {
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width, 560);
  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const scrollX = useSharedValue(0);
  const [step, setStep] = useState(0);

  const finish = async () => {
    await markOnboardingSeen();
    useAuth.getState().setOnboardingSeen(true);
    router.replace('/(auth)/welcome');
  };

  const next = () => {
    if (step < SLIDES.length - 1) {
      const target = step + 1;
      setStep(target);
      scrollRef.current?.scrollTo({ x: target * pageWidth, animated: true });
    } else {
      void finish();
    }
  };

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x;
    },
    onMomentumEnd: (event) => {
      const idx = Math.round(event.contentOffset.x / pageWidth);
      if (idx >= 0 && idx < SLIDES.length) runOnJS(setStep)(idx);
    },
  });

  return (
    <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Brand size="sm" />
        <Pressable accessibilityRole="button" onPress={() => void finish()} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={{ flex: 1 }}
      >
        {SLIDES.map((slide, index) => (
          <SlideItem
            key={slide.key}
            slide={slide}
            index={index}
            scrollX={scrollX}
            pageWidth={pageWidth}
          />
        ))}
      </Animated.ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((slide, idx) => (
            <StepDot key={slide.key} index={idx} scrollX={scrollX} pageWidth={pageWidth} />
          ))}
        </View>
        <Button title={step === SLIDES.length - 1 ? 'Get Started' : 'Next'} onPress={next} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  skipText: { fontSize: 15, fontWeight: '600', color: colors.muted },
  slide: { paddingHorizontal: 24, paddingTop: 14, gap: 26 },
  copy: { gap: 10 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: colors.ink,
  },
  body: { fontSize: 15, lineHeight: 23, color: colors.muted },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24, gap: 20 },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dot: { height: 7, borderRadius: 4, backgroundColor: colors.primary },
});
