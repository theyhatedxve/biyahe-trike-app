import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { FareEstimate } from '@biyahe/shared';
import { colors, ui } from '../theme/tokens';

export function FareBreakdown({ fare }: { fare: FareEstimate }) {
  const discountNote =
    fare.discountType === 'none'
      ? 'Pay exact cash'
      : `Pay exact cash · 20% ${fare.discountType.toUpperCase()} off`;

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.banner}>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.meta}>
            {fare.distanceKm.toFixed(1)} km · ~{fare.durationMinutes} min · Official rate
          </Text>
          <Text style={styles.sub}>{discountNote}</Text>
        </View>
        <Text style={[styles.fare, ui.tabular]}>₱{fare.farePhp}</Text>
      </View>

      {fare.provisional && (
        <View style={styles.provisional}>
          <Ionicons name="information-circle-outline" size={18} color={colors.warning} />
          <Text style={styles.provisionalText}>
            Preview tariff. Rates are awaiting confirmation from the local TODA.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.pale,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  meta: { fontSize: 13, fontWeight: '600', color: colors.dark },
  sub: { fontSize: 12, fontWeight: '600', color: colors.primary },
  fare: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: colors.ink,
  },
  provisional: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.warningBg,
    borderRadius: 12,
    padding: 12,
  },
  provisionalText: {
    flex: 1,
    color: colors.warning,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
});
