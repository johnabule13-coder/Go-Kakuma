import React, { useEffect, useRef } from 'react';
import { View, Linking } from 'react-native';
import { Btn } from './ui';
import { C } from '../theme';

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist';
const MOVE_MS = 1000;
let leafletReady;

// Loads Leaflet from a CDN once (no npm package needed). Tiles come from OpenStreetMap.
function loadLeaflet() {
  if (leafletReady) return leafletReady;
  leafletReady = new Promise((resolve, reject) => {
    if (window.L) return resolve(window.L);
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = `${LEAFLET}/leaflet.css`;
    const dark = document.createElement('style');
    dark.textContent = '.gk-tiles{filter:invert(1) hue-rotate(180deg) brightness(.9) contrast(.9)}';
    const js = document.createElement('script');
    js.src = `${LEAFLET}/leaflet.js`;
    js.onload = () => resolve(window.L);
    js.onerror = () => { leafletReady = null; reject(new Error('Could not load the map')); };
    document.head.append(css, dark, js);
  });
  return leafletReady;
}

const dot = (L, p, color, label, radius = 10) =>
  L.circleMarker([p.lat, p.lng], { radius, color, weight: 4, fillColor: '#0B0B0C', fillOpacity: 1 }).bindTooltip(label);

// Glide a marker to a new position instead of jumping.
function moveTo(marker, to) {
  const from = marker.getLatLng();
  if (from.lat === to.lat && from.lng === to.lng) return;
  cancelAnimationFrame(marker._raf);
  const start = performance.now();
  const step = now => {
    const t = Math.min(1, (now - start) / MOVE_MS);
    marker.setLatLng([from.lat + (to.lat - from.lat) * t, from.lng + (to.lng - from.lng) * t]);
    if (t < 1) marker._raf = requestAnimationFrame(step);
  };
  marker._raf = requestAnimationFrame(step);
}

// pickup and rider are { lat, lng }; riders is a list of nearby online riders { id, lat, lng }.
// The map is created once; later updates only move the pins, so zoom and pan are never reset.
export default function RideMap({ pickup, rider, riders = [], height = 220 }) {
  const node = useRef(null);
  const state = useRef({ map: null, L: null, pickup: null, rider: null, nearby: {}, fitted: false });
  const latest = useRef({});
  latest.current = { pickup, rider, riders };
  const hasPoints = (pickup?.lat != null) || (rider?.lat != null);
  const key = `${pickup?.lat},${pickup?.lng}|${rider?.lat},${rider?.lng}|${riders.map(r => `${r.id}:${r.lat},${r.lng}`).join(';')}`;

  const draw = () => {
    const s = state.current; const { pickup: pk, rider: rd, riders: rs } = latest.current;
    if (!s.map) return;
    const { L, map } = s;

    if (pk?.lat != null) {
      if (!s.pickup) s.pickup = dot(L, pk, '#FFFFFF', 'Pickup').addTo(map); else moveTo(s.pickup, pk);
    } else if (s.pickup) { s.pickup.remove(); s.pickup = null; }

    if (rd?.lat != null) {
      if (!s.rider) s.rider = dot(L, rd, '#FF6B00', 'Rider', 12).addTo(map); else moveTo(s.rider, rd);
    } else if (s.rider) { s.rider.remove(); s.rider = null; }

    const seen = new Set();
    (rs || []).forEach(r => {
      seen.add(r.id);
      if (!s.nearby[r.id]) s.nearby[r.id] = dot(L, r, '#FF6B00', 'Boda rider nearby', 6).addTo(map); else moveTo(s.nearby[r.id], r);
    });
    Object.keys(s.nearby).forEach(id => { if (!seen.has(id)) { s.nearby[id].remove(); delete s.nearby[id]; } });

    const pts = [pk, rd].filter(p => p && p.lat != null).map(p => [p.lat, p.lng]);
    if (!pts.length) return;
    if (!s.fitted) {
      s.fitted = true;
      if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [50, 50] }); else map.setView(pts[0], 15);
    } else if (pts.some(p => !map.getBounds().contains(p))) {
      // only re-frame when a tracked point has left the view
      map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], animate: true });
    }
  };

  useEffect(() => {
    if (!hasPoints || !node.current) return undefined;
    let cancelled = false;
    loadLeaflet().then(L => {
      if (cancelled || !node.current) return;
      const map = L.map(node.current, { zoomControl: true, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, className: 'gk-tiles', attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      state.current = { map, L, pickup: null, rider: null, nearby: {}, fitted: false };
      draw();
    }).catch(() => {});
    return () => {
      cancelled = true;
      const { map, pickup: a, rider: b, nearby } = state.current;
      [a, b, ...Object.values(nearby)].forEach(m => m && cancelAnimationFrame(m._raf));
      if (map) map.remove();
      state.current = { map: null, L: null, pickup: null, rider: null, nearby: {}, fitted: false };
    };
  }, [hasPoints]);

  useEffect(draw, [key]);

  if (!hasPoints) return null;
  const p = rider?.lat != null ? rider : pickup;
  return (
    <View>
      <View style={{ height, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.border, backgroundColor: '#121214' }}>
        <View ref={node} style={{ flex: 1 }} />
      </View>
      <Btn kind="text" title="Open in Google Maps" onPress={() => Linking.openURL(`https://maps.google.com/?q=${p.lat},${p.lng}`)} />
    </View>
  );
}
