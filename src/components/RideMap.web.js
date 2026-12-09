import React, { useEffect, useRef } from 'react';
import { View, Linking } from 'react-native';
import { Btn } from './ui';
import { C } from '../theme';

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist';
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

const pin = (L, p, color, label) =>
  L.circleMarker([p.lat, p.lng], { radius: 10, color, weight: 4, fillColor: '#0B0B0C', fillOpacity: 1 }).bindTooltip(label);

// pickup and rider are { lat, lng }. Shows both pins and keeps them in view.
export default function RideMap({ pickup, rider, height = 220 }) {
  const node = useRef(null);
  const pts = [pickup, rider].filter(p => p && p.lat != null);
  const key = pts.map(p => `${p.lat},${p.lng}`).join('|');

  useEffect(() => {
    if (!pts.length || !node.current) return undefined;
    let map; let cancelled = false;
    loadLeaflet().then(L => {
      if (cancelled || !node.current) return;
      map = L.map(node.current, { zoomControl: true, attributionControl: true });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, className: 'gk-tiles', attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      if (pickup?.lat != null) pin(L, pickup, '#FFFFFF', 'Pickup').addTo(map);
      if (rider?.lat != null) pin(L, rider, '#FF6B00', 'Rider').addTo(map);
      if (pts.length > 1) map.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])), { padding: [50, 50] });
      else map.setView([pts[0].lat, pts[0].lng], 15);
    }).catch(() => {});
    return () => { cancelled = true; if (map) map.remove(); };
  }, [key]);

  if (!pts.length) return null;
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
