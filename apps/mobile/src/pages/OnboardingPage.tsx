import { useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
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

export default function OnboardingPage() {
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width, 560);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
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

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
    if (idx >= 0 && idx < SLIDES.length) setStep(idx);
  };

  return (
    <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Brand size="sm" />
        <Pressable
          accessibilityRole="button"
          onPress={() => void finish()}
          style={styles.skipBtn}
        >
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
        style={{ flex: 1 }}
      >
        {SLIDES.map((slide) => (
          <View key={slide.key} style={[styles.slide, { width: pageWidth }]}>
            {slide.renderStage()}
            <View style={styles.copy}>
              <Text style={styles.title}>{slide.title}</Text>
              <Text style={styles.body}>{slide.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((slide, idx) => (
            <View
              key={slide.key}
              style={[styles.dot, idx === step ? styles.dotActive : styles.dotIdle]}
            />
          ))}
        </View>
        <Button
          title={step === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          onPress={next}
        />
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
  slide: {
    paddingHorizontal: 24,
    paddingTop: 18,
    gap: 28,
  },
  copy: { gap: 12 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: colors.ink,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    color: colors.muted,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 20,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: { height: 7, borderRadius: 4 },
  dotActive: { width: 22, backgroundColor: colors.primary },
  dotIdle: { width: 7, backgroundColor: colors.borderStrong },
});
