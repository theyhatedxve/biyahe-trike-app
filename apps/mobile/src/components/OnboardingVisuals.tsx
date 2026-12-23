import { StyleSheet, Text, View } from 'react-native';
import { PlateBadge, StatusBadge } from './Badges';
import { colors, ui } from '../theme/tokens';

export function RouteStage() {
  return (
    <View style={styles.stage}>
      <View style={[styles.gridLineH, { top: '32%' }]} />
      <View style={[styles.gridLineH, { top: '66%' }]} />
      <View style={[styles.gridLineV, { left: '28%' }]} />
      <View style={[styles.gridLineV, { left: '72%' }]} />

      <View style={styles.routeTrack} />

      <View style={[styles.pinWrap, { top: 44, right: 34 }]}>
        <View style={styles.pinTag}>
          <Text style={styles.pinTagText}>Bugallon St.</Text>
        </View>
        <View style={[styles.pinRing, { backgroundColor: 'rgba(245, 158, 11, 0.22)' }]}>
          <View style={[styles.pinDot, { backgroundColor: colors.amber }]} />
        </View>
      </View>

      <View style={[styles.pinWrap, { bottom: 42, left: 26 }]}>
        <View style={[styles.pinRing, { backgroundColor: 'rgba(11, 122, 99, 0.2)' }]}>
          <View style={[styles.pinDot, { backgroundColor: colors.primary }]} />
        </View>
        <View style={styles.pinTag}>
          <Text style={styles.pinTagText}>NwSSU Main Gate</Text>
        </View>
      </View>
    </View>
  );
}

export function FareStage() {
  return (
    <View style={styles.stage}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.mutedLabel}>Estimated Fare</Text>
          <View style={styles.discountPill}>
            <Text style={styles.discountText}>Student · -20%</Text>
          </View>
        </View>
        <View style={styles.fareRow}>
          <Text style={[styles.fareValue, ui.tabular]}>₱16</Text>
          <Text style={styles.fareMeta}>1.8 km · Cash</Text>
        </View>
        <View style={ui.divider} />
        <Text style={styles.routeLine}>NwSSU Main Gate → Coffee Haus</Text>
      </View>
    </View>
  );
}

export function SafetyStage() {
  return (
    <View style={styles.stage}>
      <View style={styles.card}>
        <StatusBadge dot tone="success" label="On trip · Verified Driver" />
        <View style={styles.rowBetween}>
          <View style={{ gap: 2 }}>
            <Text style={styles.driverName}>Kuya Ramon Santos</Text>
            <Text style={styles.driverMeta}>Takeoff at 3:14 PM</Text>
          </View>
          <PlateBadge plate="TODA-0428" />
        </View>
        <View style={ui.divider} />
        <View style={styles.rowBetween}>
          <Text style={styles.safetyLink}>Shareable safety link</Text>
          <Text style={styles.offlineBadge}>Cached offline</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    height: 280,
    borderRadius: 24,
    backgroundColor: colors.pale,
    borderWidth: 1,
    borderColor: '#D6ECE5',
    justifyContent: 'center',
    padding: 20,
    overflow: 'hidden',
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(11, 122, 99, 0.1)',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(11, 122, 99, 0.1)',
  },
  routeTrack: {
    position: 'absolute',
    left: '26%',
    right: '24%',
    top: '48%',
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
    transform: [{ rotate: '-28deg' }],
  },
  pinWrap: { position: 'absolute', alignItems: 'center', gap: 6 },
  pinRing: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.surface },
  pinTag: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pinTagText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 12,
    shadowColor: '#0F1729',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  mutedLabel: { fontSize: 13, fontWeight: '600', color: colors.muted },
  discountPill: {
    backgroundColor: colors.warningBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  discountText: { fontSize: 11, fontWeight: '700', color: colors.warning },
  fareRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  fareValue: { fontSize: 40, fontWeight: '800', letterSpacing: -1, color: colors.ink },
  fareMeta: { fontSize: 13, fontWeight: '600', color: colors.muted },
  routeLine: { fontSize: 13, fontWeight: '600', color: colors.ink },
  driverName: { fontSize: 16, fontWeight: '800', color: colors.ink },
  driverMeta: { fontSize: 12, color: colors.muted },
  safetyLink: { fontSize: 12, fontWeight: '700', color: colors.primary },
  offlineBadge: { fontSize: 12, fontWeight: '600', color: colors.subtle },
});
