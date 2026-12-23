import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { colors, ui } from '../theme/tokens';

type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'danger' | 'outlineDark';

export function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  secondary = false,
  variant,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  secondary?: boolean;
  variant?: ButtonVariant;
}) {
  const mode: ButtonVariant = variant || (secondary ? 'secondary' : 'primary');
  const isLight = mode === 'secondary' || mode === 'danger' || mode === 'outlineDark';
  const textColor =
    mode === 'danger' ? colors.danger : isLight ? colors.ink : colors.surface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        mode === 'secondary' && styles.secondary,
        mode === 'dark' && styles.dark,
        mode === 'danger' && styles.danger,
        mode === 'outlineDark' && styles.outlineDark,
        (disabled || loading) && { opacity: 0.55 },
        pressed && { opacity: 0.85 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  right,
  ...props
}: TextInputProps & { label: string; error?: string; right?: ReactNode }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          focused && { borderColor: colors.primary, borderWidth: 2 },
          error && { borderColor: colors.danger, borderWidth: 1.5 },
        ]}
      >
        <TextInput
          {...props}
          accessibilityLabel={label}
          placeholderTextColor="#94A3B8"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, props.style]}
        />
        {right}
      </View>
      {error && (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      )}
    </View>
  );
}

export function Notice({ message, warning = false }: { message?: string; warning?: boolean }) {
  if (!message) return null;
  return (
    <View
      style={[
        styles.notice,
        { backgroundColor: warning ? colors.warningBg : colors.dangerBg },
      ]}
    >
      <Text
        accessibilityRole="alert"
        style={{
          color: warning ? colors.warning : colors.danger,
          fontSize: 13,
          lineHeight: 19,
          fontWeight: '500',
        }}
      >
        {message}
      </Text>
    </View>
  );
}

export function Choice<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((option) => {
        const active = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={({ pressed }) => [
              styles.chip,
              active && { backgroundColor: colors.ink },
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={[styles.chipText, active && { color: colors.surface }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmentTrack}>
      {options.map((option) => {
        const active = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={[styles.segmentItem, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && styles.segmentActiveText]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SectionHeading({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <View style={{ gap: 6 }}>
      {eyebrow ? <Text style={ui.label}>{eyebrow}</Text> : null}
      <Text style={ui.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  dark: { backgroundColor: colors.ink },
  danger: { backgroundColor: colors.dangerBg },
  outlineDark: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  inputWrap: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  input: { flex: 1, minHeight: 48, fontSize: 15, color: colors.ink },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: '500' },
  notice: { padding: 14, borderRadius: 14 },
  chip: {
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: colors.surfaceMuted,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.surface,
    shadowColor: '#0F1729',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segmentText: { fontSize: 14, fontWeight: '600', color: colors.subtle },
  segmentActiveText: { fontWeight: '700', color: colors.ink },
});
