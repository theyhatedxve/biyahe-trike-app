import { useEffect, useMemo, useRef, type ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { type RouteMapProps, mapStyle } from './RouteMap.types';

const NativeWebView = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: unknown }>;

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
    const map = new maplibregl.Map({
      container: 'map',
      style: ${JSON.stringify(styleUrl)},
      center: [124.6001, 12.0672],
      zoom: 14,
      attributionControl: false
    });
    let loaded = false;
    let pendingState = null;
    let markerA = null, markerB = null, markerD = null;

    function makeEl(cls, text) {
      const el = document.createElement('div');
      el.className = cls;
      if (text) el.textContent = text;
      return el;
    }

    function applyState(s) {
      pendingState = s;
      if (!loaded) return;
      if (markerA) markerA.remove();
      if (markerB) markerB.remove();
      if (markerD) { markerD.remove(); markerD = null; }
      markerA = new maplibregl.Marker({ element: makeEl('pin pin-a', 'A') }).setLngLat([s.pickup.lng, s.pickup.lat]).addTo(map);
      markerB = new maplibregl.Marker({ element: makeEl('pin pin-b', 'B') }).setLngLat([s.dropoff.lng, s.dropoff.lat]).addTo(map);
      const pts = [[s.pickup.lng, s.pickup.lat], [s.dropoff.lng, s.dropoff.lat]];
      if (s.driverPath && s.driverPath.length > 0) {
        const last = s.driverPath[s.driverPath.length - 1];
        markerD = new maplibregl.Marker({ element: makeEl('pin-d') }).setLngLat(last).addTo(map);
        pts.push(...s.driverPath);
      }
      const lngs = pts.map(p => p[0]), lats = pts.map(p => p[1]);
      map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 55, duration: 0, maxZoom: 16 });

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

    window.__updateBiyaheMap = applyState;
    map.on('load', () => { loaded = true; if (pendingState) applyState(pendingState); });
    map.on('click', (e) => {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
    });
  </script>
</body>
</html>`;

export default function RouteMap({ pickup, dropoff, geometry, driverPath, onPick }: RouteMapProps) {
  const webview = useRef<WebView>(null);
  const html = useMemo(() => buildHtml(mapStyle), []);
  const payload = JSON.stringify({ pickup, dropoff, geometry, driverPath });

  useEffect(() => {
    webview.current?.injectJavaScript(`window.__updateBiyaheMap && window.__updateBiyaheMap(${payload}); true;`);
  }, [payload]);

  return (
    <View style={styles.container}>
      <NativeWebView
        ref={webview}
        originWhitelist={['*']}
        source={{ html }}
        style={styles.webview}
        scrollEnabled={false}
        onLoadEnd={() =>
          webview.current?.injectJavaScript(
            `window.__updateBiyaheMap && window.__updateBiyaheMap(${payload}); true;`,
          )
        }
        onMessage={(event: WebViewMessageEvent) => {
          try {
            const point = JSON.parse(event.nativeEvent.data) as { lat: number; lng: number };
            if (typeof point.lat === 'number' && typeof point.lng === 'number') {
              onPick({ lat: point.lat, lng: point.lng, label: 'Pinned location' });
            }
          } catch {}
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E6F0EC' },
  webview: { flex: 1, backgroundColor: '#E6F0EC' },
});
