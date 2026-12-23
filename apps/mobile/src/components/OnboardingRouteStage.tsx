import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import RouteMap from './RouteMap';
import { colors } from '../theme/tokens';

const PICKUP = { lat: 12.0672, lng: 124.5961, label: 'NwSSU Main Gate' };
const DROPOFF = { lat: 12.0669, lng: 124.6025, label: 'Bugallon St.' };

// Real OpenStreetMap road path from NwSSU Main Gate to Bugallon St., Calbayog City
const ROAD_COORDS: [number, number][] = [
  [124.596163, 12.067167],
  [124.596283, 12.067389],
  [124.596486, 12.067768],
  [124.596597, 12.067973],
  [124.596673, 12.068115],
  [124.597241, 12.067831],
  [124.59776, 12.067583],
  [124.598365, 12.067299],
  [124.599126, 12.066985],
  [124.599601, 12.06679],
  [124.600022, 12.066671],
  [124.600818, 12.06637],
  [124.601139, 12.066249],
  [124.601251, 12.066509],
  [124.601382, 12.066812],
  [124.6016, 12.06674],
  [124.601899, 12.06678],
  [124.602288, 12.066621],
  [124.602504, 12.066899],
];

const DEMO_GEOMETRY = {
  type: 'LineString' as const,
  coordinates: ROAD_COORDS,
};

export function RouteStage() {
  const [step, setStep] = useState(4);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => (prev >= ROAD_COORDS.length ? 2 : prev + 1));
    }, 650);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.stage}>
      <View style={styles.mapFill} pointerEvents="none">
        <RouteMap
          pickup={PICKUP}
          dropoff={DROPOFF}
          geometry={DEMO_GEOMETRY}
          driverPath={ROAD_COORDS.slice(0, step)}
          onPick={() => {}}
        />
      </View>

      <View style={styles.topBadge} pointerEvents="none">
        <View style={styles.liveDot} />
        <Text style={styles.topBadgeText}>Calbayog OSM · 2 min away</Text>
      </View>

      <View style={styles.routeBar} pointerEvents="none">
        <View style={styles.point}>
          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
          <Text numberOfLines={1} style={styles.pointText}>
            NwSSU Main Gate
          </Text>
        </View>
        <Text style={styles.arrow}>→</Text>
        <View style={styles.point}>
          <View style={[styles.dot, { backgroundColor: colors.amber }]} />
          <Text numberOfLines={1} style={styles.pointText}>
            Bugallon St.
          </Text>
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
    backgroundColor: '#E8F2EE',
    borderWidth: 1,
    borderColor: '#D1E4DC',
  },
  mapFill: { flex: 1 },
  topBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#34D399' },
  topBadgeText: { fontSize: 11, fontWeight: '700', color: colors.surface },
  routeBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 9,
    shadowColor: '#0F1729',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  point: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pointText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  arrow: { fontSize: 12, fontWeight: '700', color: colors.subtle },
});
