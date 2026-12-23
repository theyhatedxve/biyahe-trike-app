import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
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

function pointAlongRoute(coords: number[][], progress: number): [number, number] {
  const segs: number[] = [];
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const dx = coords[i][0] - coords[i - 1][0];
    const dy = coords[i][1] - coords[i - 1][1];
    const len = Math.hypot(dx, dy);
    segs.push(len);
    total += len;
  }
  let target = progress * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const t = segs[i] > 0 ? target / segs[i] : 0;
      return [
        coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t,
        coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t,
      ];
    }
    target -= segs[i];
  }
  return [coords[0][0], coords[0][1]];
}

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
    .pin-live{width:16px;height:16px;border-radius:8px;background:#062E27;border:3px solid #fff;box-shadow:0 0 0 6px rgba(16,185,129,.28),0 2px 8px rgba(0,0,0,.35);}
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = new maplibregl.Map({ container:'map', style:${JSON.stringify(styleUrl)}, center:[124.5955,12.0695], zoom:15, attributionControl:false });
    let loaded = false, pending = null, mA = null, mB = null, mD = null, mAnim = null, raf = null;
    const mk = (c, t) => { const e = document.createElement('div'); e.className = c; if (t) e.textContent = t; return e; };
    function startAnim(coords) {
      if (raf) cancelAnimationFrame(raf);
      if (mAnim) { mAnim.remove(); mAnim = null; }
      const segs = []; let total = 0;
      for (let i = 1; i < coords.length; i++) { const d = Math.hypot(coords[i][0]-coords[i-1][0], coords[i][1]-coords[i-1][1]); segs.push(d); total += d; }
      if (!total) return;
      mAnim = new maplibregl.Marker({ element: mk('pin-live') }).setLngLat(coords[0]).addTo(map);
      let t0 = null;
      const loop = (ts) => {
        if (!t0) t0 = ts;
        let dist = (((ts - t0) % 6200) / 6200) * total;
        for (let i = 0; i < segs.length; i++) {
          if (dist <= segs[i] || i === segs.length - 1) {
            const f = segs[i] > 0 ? dist / segs[i] : 0;
            mAnim.setLngLat([coords[i][0] + (coords[i+1][0]-coords[i][0])*f, coords[i][1] + (coords[i+1][1]-coords[i][1])*f]);
            break;
          }
          dist -= segs[i];
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    function apply(s) {
      pending = s; if (!loaded) return;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      if (mA) { mA.remove(); mA = null; } if (mB) { mB.remove(); mB = null; } if (mD) { mD.remove(); mD = null; } if (mAnim) { mAnim.remove(); mAnim = null; }
      const pts = [];
      if (s.pickup) { mA = new maplibregl.Marker({ element: mk('pin pin-a', 'A') }).setLngLat([s.pickup.lng, s.pickup.lat]).addTo(map); pts.push([s.pickup.lng, s.pickup.lat]); }
      if (s.dropoff) { mB = new maplibregl.Marker({ element: mk('pin pin-b', 'B') }).setLngLat([s.dropoff.lng, s.dropoff.lat]).addTo(map); pts.push([s.dropoff.lng, s.dropoff.lat]); }
      if (s.driverPath && s.driverPath.length > 0) { mD = new maplibregl.Marker({ element: mk('pin-d') }).setLngLat(s.driverPath[s.driverPath.length - 1]).addTo(map); pts.push(...s.driverPath); }
      if (pts.length >= 2) {
        const lngs = pts.map(p => p[0]), lats = pts.map(p => p[1]);
        map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 54, duration: 0, maxZoom: 16.2 });
      } else if (s.center) { map.setCenter([s.center.lng, s.center.lat]); map.setZoom(14.5); }
      if (map.getLayer('route-line')) map.removeLayer('route-line');
      if (map.getSource('route')) map.removeSource('route');
      if (s.geometry && s.geometry.coordinates && s.geometry.coordinates.length >= 2) {
        map.addSource('route', { type: 'geojson', data: { type: 'Feature', geometry: s.geometry } });
        map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#0E7C66', 'line-width': 5 } });
        if (s.animateRoute) startAnim(s.geometry.coordinates);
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

export default function RouteMap({
  pickup,
  dropoff,
  center,
  geometry,
  driverPath,
  animateRoute,
  onPick,
}: RouteMapProps) {
  const webview = useRef<{ injectJavaScript?: (js: string) => void }>(null);
  const camera = useRef<CameraRef>(null);
  const [animPt, setAnimPt] = useState<[number, number] | null>(null);
  const html = useMemo(() => buildHtml(mapStyle), []);
  const payload = JSON.stringify({ pickup, dropoff, center, geometry, driverPath, animateRoute });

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
        { padding: { top: 64, bottom: 64, left: 54, right: 54 }, duration: 0 },
      );
    }
  }, [payload, pickup, dropoff]);

  useEffect(() => {
    if (!MapLibre || !animateRoute || !geometry?.coordinates || geometry.coordinates.length < 2) {
      setAnimPt(null);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      const p = ((Date.now() - start) % 6200) / 6200;
      setAnimPt(pointAlongRoute(geometry.coordinates, p));
    }, 33);
    return () => clearInterval(timer);
  }, [animateRoute, geometry]);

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
          <Camera ref={camera} initialViewState={{ center: [124.5955, 12.0695], zoom: 15 }} />
          {geometry && (
            <GeoJSONSource id="route" data={{ type: 'Feature', properties: {}, geometry }}>
              <Layer
                id="route-line"
                type="line"
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': colors.primary, 'line-width': 5 }}
              />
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
              <View style={styles.pinA}><Text style={styles.pinAText}>A</Text></View>
            </Marker>
          )}
          {dropoff && (
            <Marker id="dropoff" lngLat={[dropoff.lng, dropoff.lat]}>
              <View style={styles.pinB}><Text style={styles.pinBText}>B</Text></View>
            </Marker>
          )}
          {animPt && (
            <Marker id="live-trike" lngLat={animPt}>
              <View style={styles.liveTrike} />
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
  pinA: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.dark, alignItems: 'center', justifyContent: 'center' },
  pinAText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  pinB: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center' },
  pinBText: { color: colors.ink, fontWeight: '700', fontSize: 12 },
  liveTrike: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#062E27',
    borderWidth: 3,
    borderColor: '#fff',
  },
});
