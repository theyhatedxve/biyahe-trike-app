import { useEffect, useMemo, useRef, type ComponentType } from 'react';
import { StyleSheet, Text, TurboModuleRegistry, View } from 'react-native';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import { type RouteMapProps, mapStyle } from './RouteMap.types';
import { colors } from '../theme/tokens';

const hasWebView = TurboModuleRegistry.get('RNCWebViewModule') != null;
const hasMapLibre = !hasWebView && TurboModuleRegistry.get('MLRNCameraModule') != null;

const NativeWebView = hasWebView
  ? (require('react-native-webview').WebView as ComponentType<
      Record<string, unknown> & { ref?: unknown }
    >)
  : null;

const MapLibre = hasMapLibre
  ? (require('@maplibre/maplibre-react-native') as typeof import('@maplibre/maplibre-react-native'))
  : null;

const buildHtml = (styleUrl: string) => `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <link href="https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.css" rel="stylesheet" />
  <script src="https://unpkg.com/maplibre-gl@5.1.0/dist/maplibre-gl.js"></script>
  <style>
    html,body,#map{margin:0;padding:0;width:100%;height:100%;background:#E6F0EC;}
    .pin{width:26px;height:26px;border-radius:13px;display:flex;align-items:center;justify-content:center;font:700 12px system-ui;box-shadow:0 2px 6px rgba(0,0,0,.25);}
    .pin-a{background:#095B4B;color:#fff;}
    .pin-b{background:#F59E0B;color:#0F172A;}
    .pin-d{width:14px;height:14px;border-radius:7px;background:#0F172A;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);}
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = new maplibregl.Map({ container:'map', style:${JSON.stringify(styleUrl)}, center:[124.6001,12.0672], zoom:14, attributionControl:false });
    let loaded = false, pending = null, mA = null, mB = null, mD = null;
    const mk = (c, t) => { const e = document.createElement('div'); e.className = c; if (t) e.textContent = t; return e; };
    function apply(s) {
      pending = s; if (!loaded) return;
      if (mA) { mA.remove(); mA = null; } if (mB) { mB.remove(); mB = null; } if (mD) { mD.remove(); mD = null; }
      const pts = [];
      if (s.pickup) {
        mA = new maplibregl.Marker({ element: mk('pin pin-a', 'A') }).setLngLat([s.pickup.lng, s.pickup.lat]).addTo(map);
        pts.push([s.pickup.lng, s.pickup.lat]);
      }
      if (s.dropoff) {
        mB = new maplibregl.Marker({ element: mk('pin pin-b', 'B') }).setLngLat([s.dropoff.lng, s.dropoff.lat]).addTo(map);
        pts.push([s.dropoff.lng, s.dropoff.lat]);
      }
      if (s.driverPath && s.driverPath.length > 0) {
        mD = new maplibregl.Marker({ element: mk('pin-d') }).setLngLat(s.driverPath[s.driverPath.length - 1]).addTo(map);
        pts.push(...s.driverPath);
      }
      if (pts.length >= 2) {
        const lngs = pts.map(p => p[0]), lats = pts.map(p => p[1]);
        map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 55, duration: 0, maxZoom: 16 });
      } else if (s.center) {
        map.setCenter([s.center.lng, s.center.lat]);
        map.setZoom(14);
      }
      if (map.getLayer('route-line')) map.removeLayer('route-line');
      if (map.getSource('route')) map.removeSource('route');
      if (s.geometry && s.geometry.coordinates && s.geometry.coordinates.length >= 2) {
        map.addSource('route', { type: 'geojson', data: { type: 'Feature', geometry: s.geometry } });
        map.addLayer({ id: 'route-line', type: 'line', source: 'route', paint: { 'line-color': '#0E7C66', 'line-width': 5 } });
      }
      if (map.getLayer('driver-line')) map.removeLayer('driver-line');
      if (map.getSource('driver-path')) map.removeSource('driver-path');
      if (s.driverPath && s.driverPath.length >= 2) {
        map.addSource('driver-path', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: s.driverPath } } });
        map.addLayer({ id: 'driver-line', type: 'line', source: 'driver-path', paint: { 'line-color': '#F59E0B', 'line-width': 4, 'line-dasharray': [2, 1.5] } });
      }
    }
    window.__updateBiyaheMap = apply;
    map.on('load', () => { loaded = true; if (pending) apply(pending); });
    map.on('click', (e) => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ lat: e.lngLat.lat, lng: e.lngLat.lng })));
  </script>
</body>
</html>`;

export default function RouteMap({ pickup, dropoff, center, geometry, driverPath, onPick }: RouteMapProps) {
  const webview = useRef<{ injectJavaScript?: (js: string) => void }>(null);
  const camera = useRef<CameraRef>(null);
  const html = useMemo(() => buildHtml(mapStyle), []);
  const payload = JSON.stringify({ pickup, dropoff, center, geometry, driverPath });

  useEffect(() => {
    if (NativeWebView) {
      webview.current?.injectJavaScript?.(
        `window.__updateBiyaheMap && window.__updateBiyaheMap(${payload}); true;`,
      );
    } else if (MapLibre && pickup && dropoff) {
      camera.current?.fitBounds(
        [
          Math.min(pickup.lng, dropoff.lng),
          Math.min(pickup.lat, dropoff.lat),
          Math.max(pickup.lng, dropoff.lng),
          Math.max(pickup.lat, dropoff.lat),
        ],
        { padding: { top: 70, bottom: 55, left: 55, right: 55 }, duration: 0 },
      );
    }
  }, [payload, pickup, dropoff]);

  if (NativeWebView) {
    return (
      <View style={styles.container}>
        <NativeWebView
          ref={webview}
          originWhitelist={['*']}
          source={{ html }}
          style={styles.container}
          scrollEnabled={false}
          onLoadEnd={() =>
            webview.current?.injectJavaScript?.(
              `window.__updateBiyaheMap && window.__updateBiyaheMap(${payload}); true;`,
            )
          }
          onMessage={(event: { nativeEvent: { data: string } }) => {
            try {
              const p = JSON.parse(event.nativeEvent.data) as { lat: number; lng: number };
              if (typeof p.lat === 'number' && typeof p.lng === 'number') {
                onPick({ lat: p.lat, lng: p.lng, label: 'Pinned location' });
              }
            } catch {}
          }}
        />
      </View>
    );
  }

  if (MapLibre) {
    const { Map, Camera, Marker, GeoJSONSource, Layer } = MapLibre;
    return (
      <View style={styles.container}>
        <Map
          style={styles.container}
          mapStyle={mapStyle}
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
              data={{ type: 'Feature', properties: {}, geometry }}
            >
              <Layer id="route-line" type="line" paint={{ 'line-color': colors.primary, 'line-width': 5 }} />
            </GeoJSONSource>
          )}
          {driverPath && driverPath.length >= 2 && (
            <GeoJSONSource
              id="driver-path"
              data={{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: driverPath } }}
            >
              <Layer id="driver-line" type="line" paint={{ 'line-color': colors.amber, 'line-width': 4 }} />
            </GeoJSONSource>
          )}
          {pickup && (
            <Marker id="pickup" lngLat={[pickup.lng, pickup.lat]}>
              <View style={{ padding: 9, borderRadius: 24, backgroundColor: colors.dark }}>
                <Text style={{ color: 'white', fontWeight: '700' }}>A</Text>
              </View>
            </Marker>
          )}
          {dropoff && (
            <Marker id="dropoff" lngLat={[dropoff.lng, dropoff.lat]}>
              <View style={{ padding: 9, borderRadius: 24, backgroundColor: colors.amber }}>
                <Text style={{ color: colors.ink, fontWeight: '700' }}>B</Text>
              </View>
            </Marker>
          )}
        </Map>
      </View>
    );
  }

  return <View style={styles.container} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E6F0EC' },
});
