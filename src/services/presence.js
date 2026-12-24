import { collection, doc, setDoc, deleteDoc, onSnapshot, query, where, serverTimestamp, Timestamp } from 'firebase/firestore';
import * as Location from 'expo-location';
import { db } from '../firebase';
import { km } from './geo';

export const PRESENCE_INTERVAL_MS = 40000;
// Anything not refreshed within ~3 publish intervals is treated as offline.
export const PRESENCE_MAX_AGE_MS = PRESENCE_INTERVAL_MS * 3;
export const NEARBY_KM = 5;

const ref = uid => doc(db, 'riderPresence', uid);

// Asks for permission (with the browser/OS prompt) and returns true if tracking may begin.
export async function ensureLocationPermission() {
  let p = await Location.getForegroundPermissionsAsync();
  if (!p.granted && p.canAskAgain !== false) p = await Location.requestForegroundPermissionsAsync();
  return p.granted;
}

// Publishes the rider's position now and then every 40 seconds. Returns a stop function.
export function startPublishing(uid, onError) {
  let stopped = false;
  const publish = async () => {
    try {
      const l = await Location.getCurrentPositionAsync({});
      if (stopped) return;
      await setDoc(ref(uid), { lat: l.coords.latitude, lng: l.coords.longitude, updatedAt: serverTimestamp() });
    } catch (e) { onError?.(e); }
  };
  publish();
  const timer = setInterval(publish, PRESENCE_INTERVAL_MS);
  return () => { stopped = true; clearInterval(timer); deleteDoc(ref(uid)).catch(() => {}); };
}

// Calls cb with online riders near `center` (nearest first). Re-filters as positions go stale.
export function watchNearbyRiders(center, cb) {
  let docs = [];
  const emit = () => {
    const cutoff = Date.now() - PRESENCE_MAX_AGE_MS;
    cb(docs
      .filter(r => (r.updatedAt?.toMillis?.() ?? Date.now()) >= cutoff)
      .map(r => ({ ...r, away: km(center, r) }))
      .filter(r => r.away === null || r.away <= NEARBY_KM)
      .sort((a, b) => (a.away ?? 0) - (b.away ?? 0)));
  };
  const q = query(collection(db, 'riderPresence'), where('updatedAt', '>', Timestamp.fromMillis(Date.now() - PRESENCE_MAX_AGE_MS)));
  const unsub = onSnapshot(q, s => { docs = s.docs.map(d => ({ id: d.id, ...d.data() })); emit(); }, () => cb([]));
  const tick = setInterval(emit, PRESENCE_INTERVAL_MS / 2);
  return () => { unsub(); clearInterval(tick); };
}
