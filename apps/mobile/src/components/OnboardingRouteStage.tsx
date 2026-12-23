import { StyleSheet, Text, View } from 'react-native';
import RouteMap from './RouteMap';
import { colors } from '../theme/tokens';

// Verified Google Maps + OSM coordinates for Northwest Samar State University (A) and Nijaga Park (B)
const NWSSU = { lat: 12.070726, lng: 124.596784, label: 'NwSSU Main Gate' };
const NIJAGA = { lat: 12.06811, lng: 124.593126, label: 'Nijaga Park' };

// Exact OSRM street path: Rueda St → Magsaysay Blvd → Gomez St (Calbayog City)
const ROAD_COORDS: [number, number][] = [
  [124.596784, 12.070726],
  [124.596726, 12.070616],
  [124.596578, 12.070269],
  [124.59592, 12.068894],
  [124.595469, 12.069165],
  [124.595026, 12.069454],
  [124.594467, 12.069816],
  [124.594123, 12.070049],
  [124.593858, 12.069558],
  [124.593816, 12.069484],
  [124.593653, 12.069136],
  [124.593506, 12.068825],
  [124.593353, 12.068503],
  [124.593321, 12.068442],
  [124.593274, 12.068365],
  [124.593126, 12.06811],
];

const DEMO_GEOMETRY = {
  type: 'LineString' as const,
  coordinates: ROAD_COORDS,
};

export function RouteStage() {
  return (
    <View style={styles.stage}>
      <View style={styles.mapFill} pointerEvents="none">
        <RouteMap
          pickup={NWSSU}
          dropoff={NIJAGA}
          geometry={DEMO_GEOMETRY}
          animateRoute
          onPick={() => {}}
        />
      </View>

      <View style={styles.topBadge} pointerEvents="none">
        <View style={styles.liveDot} />
        <Text style={styles.topBadgeText}>Calbayog OSM · 0.7 km · 2 min</Text>
      </View>

      <View style={styles.routeBar} pointerEvents="none">
        <View style={styles.point}>
          <View style={[styles.dot, { backgroundColor: colors.primary }]} />
          <Text numberOfLines={1} style={styles.pointText}>
            NwSSU
          </Text>
        </View>
        <Text style={styles.arrow}>→</Text>
        <View style={styles.point}>
          <View style={[styles.dot, { backgroundColor: colors.amber }]} />
          <Text numberOfLines={1} style={styles.pointText}>
            Nijaga Park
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
    paddingHorizontal: 14,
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
