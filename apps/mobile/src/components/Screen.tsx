import type { ReactNode } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { ClockPill } from './ClockPill';
import { colors, ui } from '../theme/tokens';

export function Brand({ light = false, size = 'md' }: { light?: boolean; size?: 'sm' | 'md' }) {
  const dims = size === 'sm' ? { width: 112, height: 36 } : { width: 144, height: 46 };
  return (
    <Image
      source={
        light
          ? require('../../../../assets/biyahe/png/logo-horizontal-on-dark.png')
          : require('../../../../assets/biyahe/png/logo-horizontal-color.png')
      }
      accessibilityLabel="Biyahe"
      resizeMode="contain"
      style={dims}
    />
  );
}

export function BackButton({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={8}
      onPress={onPress || (() => (router.canGoBack() ? router.back() : router.replace('/')))}
      style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.75 }]}
    >
      <Ionicons name="arrow-back" size={20} color={colors.ink} />
    </Pressable>
  );
}

export function Screen({
  children,
  title,
  back = false,
  footer,
}: {
  children: ReactNode;
  title?: string;
  back?: boolean;
  footer?: ReactNode;
}) {
  return (
    <SafeAreaView style={ui.page} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          {back ? <BackButton /> : <Brand size="sm" />}
          <View style={styles.headerRight}>
            <ClockPill />
            {title ? <Text style={styles.headerTitle}>{title}</Text> : null}
          </View>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
          <Animated.View
            entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}
            style={{ gap: 20 }}
          >
            {children}
          </Animated.View>
        </ScrollView>
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 8,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.subtle,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
