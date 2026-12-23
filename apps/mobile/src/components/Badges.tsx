import { StyleSheet, Text, View } from 'react-native';
import { colors, monoFont } from '../theme/tokens';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'dark' | 'neutral';

const toneMap: Record<BadgeTone, { bg: string; fg: string; dot: string }> = {
  success: { bg: colors.successBg, fg: colors.success, dot: colors.success },
  warning: { bg: colors.warningBg, fg: colors.warning, dot: colors.amber },
  danger: { bg: colors.dangerBg, fg: colors.danger, dot: colors.danger },
  dark: { bg: colors.ink, fg: '#FFFFFF', dot: colors.amber },
  neutral: { bg: colors.surfaceMuted, fg: colors.muted, dot: colors.subtle },
};

export function PlateBadge({ plate }: { plate: string }) {
  return (
    <View style={styles.plate}>
      <Text style={styles.plateText}>{plate}</Text>
    </View>
  );
}

export function StatusBadge({
  label,
  tone = 'success',
  dot = false,
}: {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}) {
  const palette = toneMap[tone];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      {dot && <View style={[styles.dot, { backgroundColor: palette.dot }]} />}
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    backgroundColor: colors.warningBg,
    borderColor: colors.amber,
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  plateText: {
    fontFamily: monoFont,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.8,
    color: colors.ink,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },
});
