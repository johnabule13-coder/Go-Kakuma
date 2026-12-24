import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { C } from '../theme';

// Free OpenStreetMap map (Leaflet) shown inside a WebView: no API key and no billing.
// The page is created once; later updates only move the pins, so zoom and pan are never reset.
const HTML = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{height:100%;margin:0;background:#121214}.gk-tiles{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function () {
  var map = L.map('map', { zoomControl: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'gk-tiles', attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
  var pickupPin = null, riderPin = null, nearby = {}, fitted = false;

  function dot(p, color, label, radius) {
    return L.circleMarker([p.lat, p.lng], { radius: radius, color: color, weight: 4, fillColor: '#0B0B0C', fillOpacity: 1 }).bindTooltip(label);
  }
  function moveTo(m, to) {
    var from = m.getLatLng();
    if (from.lat === to.lat && from.lng === to.lng) return;
    cancelAnimationFrame(m._raf);
    var start = performance.now();
    function step(now) {
      var t = Math.min(1, (now - start) / 1000);
      m.setLatLng([from.lat + (to.lat - from.lat) * t, from.lng + (to.lng - from.lng) * t]);
      if (t < 1) m._raf = requestAnimationFrame(step);
    }
    m._raf = requestAnimationFrame(step);
  }

  window.gkUpdate = function (s) {
    if (s.pickup) { if (!pickupPin) pickupPin = dot(s.pickup, '#FFFFFF', 'Pickup', 10).addTo(map); else moveTo(pickupPin, s.pickup); }
    else if (pickupPin) { pickupPin.remove(); pickupPin = null; }

    if (s.rider) { if (!riderPin) riderPin = dot(s.rider, '#FF6B00', 'Rider', 12).addTo(map); else moveTo(riderPin, s.rider); }
    else if (riderPin) { riderPin.remove(); riderPin = null; }

    var seen = {};
    (s.riders || []).forEach(function (r) {
      seen[r.id] = true;
      if (!nearby[r.id]) nearby[r.id] = dot(r, '#FF6B00', 'Boda rider nearby', 6).addTo(map); else moveTo(nearby[r.id], r);
    });
    Object.keys(nearby).forEach(function (id) { if (!seen[id]) { nearby[id].remove(); delete nearby[id]; } });

    var pts = [];
    if (s.pickup) pts.push([s.pickup.lat, s.pickup.lng]);
    if (s.rider) pts.push([s.rider.lat, s.rider.lng]);
    if (!pts.length) return;
    if (!fitted) {
      fitted = true;
      if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [50, 50] }); else map.setView(pts[0], 15);
    } else if (pts.some(function (p) { return !map.getBounds().contains(p); })) {
      map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], animate: true });
    }
  };
  window.gkReady = true;
})();
</script></body></html>`;

const pt = p => (p && p.lat != null ? { lat: p.lat, lng: p.lng } : null);

// pickup and rider are { lat, lng }; riders is a list of nearby online riders { id, lat, lng }.
export default function RideMap({ pickup, rider, riders = [], height = 220 }) {
  const view = useRef(null);
  const loaded = useRef(false);
  const payload = JSON.stringify({ pickup: pt(pickup), rider: pt(rider), riders: riders.filter(r => r.lat != null).map(r => ({ id: r.id, lat: r.lat, lng: r.lng })) });
  const latest = useRef(payload);
  latest.current = payload;
  const push = () => view.current?.injectJavaScript(`window.gkUpdate && window.gkUpdate(${latest.current}); true;`);

  useEffect(() => { if (loaded.current) push(); }, [payload]);

  if (!pt(pickup) && !pt(rider)) return null;
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.border, backgroundColor: '#121214' }}>
      <WebView
        ref={view}
        originWhitelist={['*']}
        source={{ html: HTML, baseUrl: 'https://www.gokakuma.org' }}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => { loaded.current = true; push(); }}
        style={{ flex: 1, backgroundColor: '#121214' }}
      />
    </View>
  );
}
