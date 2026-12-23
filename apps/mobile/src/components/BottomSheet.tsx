import { useEffect, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  SlideInDown,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors, ui } from '../theme/tokens';

export function BottomSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const offset = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (visible) offset.value = 0;
  }, [visible, offset]);
  const pan = Gesture.Pan()
    .onUpdate((event) => {
      offset.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (event.translationY > 100) runOnJS(onClose)();
      else offset.value = withTiming(0, { duration: reduced ? 0 : 180 });
    });
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={styles.root}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Animated.View
            entering={reduced ? undefined : FadeIn.duration(180)}
            style={StyleSheet.absoluteFill}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close location picker"
              onPress={onClose}
              style={styles.overlay}
            />
          </Animated.View>
          <Animated.View
            entering={reduced ? undefined : SlideInDown.duration(220)}
            style={[styles.sheet, dragStyle]}
            accessibilityViewIsModal
          >
            <GestureDetector gesture={pan}>
              <View style={styles.dragArea} accessibilityElementsHidden>
                <View style={styles.handle} />
              </View>
            </GestureDetector>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={ui.heading}>
                {title}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close location picker"
                onPress={onClose}
                style={styles.close}
              >
                <Ionicons name="close" size={24} color={colors.ink} />
              </Pressable>
            </View>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.35)' },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    backgroundColor: colors.background,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingBottom: 16,
    overflow: 'hidden',
  },
  dragArea: { height: 32, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 36, height: 4, borderRadius: 4, backgroundColor: '#94A3B8' },
  header: {
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  close: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
});
