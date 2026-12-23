import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { PlateBadge } from './Badges';
import { colors, ui } from '../theme/tokens';
export { RouteStage } from './OnboardingRouteStage';

export function FareStage() {
  const float = useSharedValue(0);

  useEffect(() => {
    float.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
      undefined,
      ReduceMotion.System,
    );
  }, []);

  const ticketStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: float.value }],
  }));

  return (
    <View style={styles.stage}>
      <View style={styles.routeStrip}>
        <Ionicons name="navigate" size={14} color="#34D399" />
        <Text style={styles.routeStripText}>NwSSU Main Gate → Coffee Haus · 1.8 km</Text>
      </View>

      <Animated.View style={[styles.card, ticketStyle]}>
        <View style={styles.rowBetween}>
          <Text style={styles.ticketLabel}>Official City Fare</Text>
          <View style={styles.discountChip}>
            <Text style={styles.discountChipText}>Student -20%</Text>
          </View>
        </View>

        <View style={styles.priceRow}>
          <Text style={[styles.priceMain, ui.tabular]}>₱16</Text>
          <Text style={[styles.priceStrike, ui.tabular]}>₱20</Text>
          <Text style={styles.priceUnit}>exact cash</Text>
        </View>

        <View style={styles.ticketFoot}>
          <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
          <Text style={styles.ticketFootText}>0% platform cut · No bargaining</Text>
        </View>
      </Animated.View>
    </View>
  );
}

export function SafetyStage() {
  const beacon = useSharedValue(0);

  useEffect(() => {
    beacon.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.3, { duration: 900, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
      undefined,
      ReduceMotion.System,
    );
  }, []);

  const beaconStyle = useAnimatedStyle(() => ({ opacity: beacon.value }));

  return (
    <View style={styles.stage}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.liveBadge}>
            <Animated.View style={[styles.liveDot, beaconStyle]} />
            <Text style={styles.liveBadgeText}>On trip · Verified</Text>
          </View>
          <PlateBadge plate="TODA-0428" />
        </View>

        <View style={styles.driverRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>RS</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.driverName}>Kuya Ramon Santos</Text>
            <Text style={styles.driverSub}>Calbayog TODA · Licensed</Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Takeoff</Text>
            <Text style={[styles.metricValue, ui.tabular]}>3:14 PM</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Safety Card</Text>
            <Text style={styles.metricValue}>Offline Ready</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: 292,
    borderRadius: 26,
    overflow: 'hidden',
    justifyContent: 'center',
    padding: 18,
    backgroundColor: '#0B352D',
    gap: 12,
  },
  routeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  routeStripText: { fontSize: 12, fontWeight: '600', color: '#E2F7F0' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    gap: 13,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  ticketLabel: { fontSize: 13, fontWeight: '700', color: colors.muted },
  discountChip: { backgroundColor: colors.warningBg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  discountChipText: { fontSize: 11, fontWeight: '700', color: colors.warning },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  priceMain: { fontSize: 44, fontWeight: '800', letterSpacing: -1.4, color: colors.ink },
  priceStrike: { fontSize: 18, fontWeight: '600', color: colors.subtle, textDecorationLine: 'line-through' },
  priceUnit: { fontSize: 13, fontWeight: '600', color: colors.muted },
  ticketFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  ticketFootText: { fontSize: 12, fontWeight: '600', color: colors.dark },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  liveBadgeText: { fontSize: 11, fontWeight: '700', color: colors.success },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: colors.surface },
  driverName: { fontSize: 16, fontWeight: '800', color: colors.ink },
  driverSub: { fontSize: 12, fontWeight: '600', color: colors.muted },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metricBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 2,
  },
  metricLabel: { fontSize: 11, fontWeight: '600', color: colors.subtle },
  metricValue: { fontSize: 13, fontWeight: '700', color: colors.ink },
});
