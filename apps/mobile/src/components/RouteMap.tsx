import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { type RouteMapProps, mapStyle } from './RouteMap.types';
import { colors } from '../theme/tokens';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
let MapLibre: typeof import('@maplibre/maplibre-react-native') | null = null;
if (!isExpoGo) {
  try {
    MapLibre = require('@maplibre/maplibre-react-native');
  } catch {
    MapLibre = null;
  }
}

export default function RouteMap({ pickup, dropoff, geometry, onPick }: RouteMapProps) {
  const camera = useRef<CameraRef>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!MapLibre) return;
    camera.current?.fitBounds(
      [
        Math.min(pickup.lng, dropoff.lng),
        Math.min(pickup.lat, dropoff.lat),
        Math.max(pickup.lng, dropoff.lng),
        Math.max(pickup.lat, dropoff.lat),
      ],
      { padding: { top: 70, bottom: 55, left: 55, right: 55 }, duration: 0 },
    );
  }, [pickup, dropoff]);

  if (!MapLibre) {
    return (
      <View style={styles.fallback}>
        <View style={styles.routeCard}>
          <Text numberOfLines={1} style={styles.pointA}>
            A · {pickup.label}
          </Text>
          <View style={styles.line} />
          <Text numberOfLines={1} style={styles.pointB}>
            B · {dropoff.label}
          </Text>
          <Text style={styles.note}>
            Live map tiles require the Biyahe dev build. Landmark selection works normally.
          </Text>
        </View>
      </View>
    );
  }

  const { Map, Camera, Marker, GeoJSONSource, Layer } = MapLibre;

  return (
    <View style={{ flex: 1 }}>
      <Map
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        onDidFailLoadingMap={() => setFailed(true)}
        onPress={(event) =>
          onPick({
            lng: event.nativeEvent.lngLat[0],
            lat: event.nativeEvent.lngLat[1],
            label: 'Pinned location',
          })
        }
      >
        <Camera ref={camera} initialViewState={{ center: [124.6001, 12.0672], zoom: 14 }} />
        {geometry && (
          <GeoJSONSource
            id="route"
            data={{
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: geometry.coordinates },
            }}
          >
            <Layer
              id="route-line"
              type="line"
              paint={{ 'line-color': colors.primary, 'line-width': 5 }}
            />
          </GeoJSONSource>
        )}
        <Marker id="pickup" lngLat={[pickup.lng, pickup.lat]}>
          <View style={{ padding: 9, borderRadius: 24, backgroundColor: colors.dark }}>
            <Text style={{ color: 'white', fontWeight: '700' }}>A</Text>
          </View>
        </Marker>
        <Marker id="dropoff" lngLat={[dropoff.lng, dropoff.lat]}>
          <View style={{ padding: 9, borderRadius: 24, backgroundColor: colors.amber }}>
            <Text style={{ color: colors.ink, fontWeight: '700' }}>B</Text>
          </View>
        </Marker>
      </Map>
      {failed && (
        <Text
          accessibilityRole="alert"
          style={{
            position: 'absolute',
            top: 80,
            margin: 20,
            backgroundColor: 'white',
            padding: 12,
          }}
        >
          Map unavailable. You can still select landmarks below.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    backgroundColor: '#E6F0EC',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
  },
  routeCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 8,
  },
  pointA: { fontSize: 13, fontWeight: '700', color: colors.primary },
  pointB: { fontSize: 13, fontWeight: '700', color: colors.ink },
  line: { height: 1, backgroundColor: colors.line },
  note: { fontSize: 11, color: colors.subtle },
});
