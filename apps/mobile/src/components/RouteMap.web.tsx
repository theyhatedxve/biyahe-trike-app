import { createElement, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { type RouteMapProps, mapStyle } from './RouteMap.types';

export default function RouteMap({
  pickup,
  dropoff,
  geometry,
  driverPath,
  onPick,
}: RouteMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!container.current) return;
    try {
      const instance = new maplibregl.Map({
        container: container.current,
        style: mapStyle,
        center: [124.6001, 12.0672],
        zoom: 14,
        attributionControl: { compact: true },
      });
      map.current = instance;
      instance.on('load', () => {
        setLoaded(true);
        setFailed(false);
      });
      instance.on('error', () => setFailed(true));
      instance.on('click', (e) =>
        pick.current({ lng: e.lngLat.lng, lat: e.lngLat.lat, label: 'Pinned location' }),
      );
      return () => {
        instance.remove();
        map.current = null;
      };
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    const instance = map.current;
    if (!instance || !loaded) return;
    const a = pickup
      ? new maplibregl.Marker({ color: '#095B4B' }).setLngLat([pickup.lng, pickup.lat]).addTo(instance)
      : null;
    const b = dropoff
      ? new maplibregl.Marker({ color: '#B45309' }).setLngLat([dropoff.lng, dropoff.lat]).addTo(instance)
      : null;
    if (pickup && dropoff) {
      instance.fitBounds(
        [
          [Math.min(pickup.lng, dropoff.lng), Math.min(pickup.lat, dropoff.lat)],
          [Math.max(pickup.lng, dropoff.lng), Math.max(pickup.lat, dropoff.lat)],
        ],
        { padding: 65, duration: 0, maxZoom: 16 },
      );
    }
    if (instance.getLayer('route-line')) instance.removeLayer('route-line');
    if (instance.getSource('route')) instance.removeSource('route');
    if (geometry) {
      instance.addSource('route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: geometry.coordinates },
        },
      });
      instance.addLayer({
        id: 'route-line',
        source: 'route',
        type: 'line',
        paint: { 'line-color': '#0E7C66', 'line-width': 5 },
      });
    }
    if (instance.getLayer('driver-line')) instance.removeLayer('driver-line');
    if (instance.getSource('driver-path')) instance.removeSource('driver-path');
    if (driverPath && driverPath.length >= 2) {
      instance.addSource('driver-path', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: driverPath },
        },
      });
      instance.addLayer({
        id: 'driver-line',
        source: 'driver-path',
        type: 'line',
        paint: { 'line-color': '#F59E0B', 'line-width': 4, 'line-dasharray': [2, 1.5] },
      });
    }
    return () => {
      a?.remove();
      b?.remove();
    };
  }, [pickup, dropoff, geometry, driverPath, loaded]);
  return (
    <View style={{ flex: 1, backgroundColor: '#EAF0EB' }}>
      {createElement('div', {
        ref: container,
        role: 'region',
        'aria-label': 'Calbayog route map. Use the location fields below for accessible selection.',
        style: { width: '100%', height: '100%', minHeight: 300 },
      })}
      {failed && (
        <View
          style={{
            position: 'absolute',
            top: 80,
            left: 20,
            right: 20,
            backgroundColor: 'white',
            borderRadius: 12,
            padding: 12,
          }}
        >
          <Text accessibilityRole="alert">
            Map tiles unavailable. Choose landmarks below to plan your route.
          </Text>
        </View>
      )}
    </View>
  );
}
