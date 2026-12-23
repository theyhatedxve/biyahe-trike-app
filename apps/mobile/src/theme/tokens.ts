import { Platform, StyleSheet } from 'react-native';

export const colors = {
  primary: '#0E7C66',
  dark: '#095B4B',
  amber: '#F59E0B',
  ink: '#0F172A',
  muted: '#475569',
  subtle: '#64748B',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  line: '#E2E8F0',
  borderStrong: '#CBD5E1',
  pale: '#E6F4F0',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
};

export const monoFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
});

export const ui = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, gap: 20, paddingBottom: 108 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.7,
  },
  heading: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  body: { fontSize: 15, lineHeight: 22, color: colors.muted },
  caption: { fontSize: 13, lineHeight: 18, color: colors.subtle },
  label: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.subtle,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { height: 1, backgroundColor: colors.line },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 14,
  },
  tabular: { fontVariant: ['tabular-nums'] },
});
