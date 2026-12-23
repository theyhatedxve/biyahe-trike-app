import type { ReactNode } from 'react';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';

export function MotionPanel({ children }: { children: ReactNode }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(220).reduceMotion(ReduceMotion.System)}
      style={{ gap: 20 }}
    >
      {children}
    </Animated.View>
  );
}
