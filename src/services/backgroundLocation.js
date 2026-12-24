import { Platform, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { doc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

// Android-only background location: a foreground service keeps sharing the rider's position
// while the screen is off or the app is closed. Other platforms use the in-app timers instead.
export const TASK = 'gokakuma-rider-location';
const KEY = 'riderTrackingState';
const ONLINE_MS = 40000; // availability pin for passengers
const RIDE_MS = 10000;   // live trip tracking
let lastPresence = 0;

const read = async () => { try { return JSON.parse(await AsyncStorage.getItem(KEY)) || {}; } catch { return {}; } };

TaskManager.defineTask(TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  const s = await read();
  if (!s.uid || (!s.online && !s.rideId)) return;
  try {
    await auth.authStateReady();
    if (!auth.currentUser || auth.currentUser.uid !== s.uid) return;
    const { latitude: lat, longitude: lng } = data.locations[data.locations.length - 1].coords;
    if (s.rideId) {
      await updateDoc(doc(db, 'rides', s.rideId), { riderLocation: { lat, lng } });
    } else if (Date.now() - lastPresence >= ONLINE_MS - 2000) {
      lastPresence = Date.now();
      await setDoc(doc(db, 'riderPresence', s.uid), { lat, lng, updatedAt: serverTimestamp() });
    }
  } catch { /* the next update will retry */ }
});

// Required by Google Play: explain background location before the system asks for it.
const disclose = () => new Promise(resolve => Alert.alert(
  'Share your location in the background',
  'GO KAKUMA collects your location while you are online or on a trip, even when the app is closed or your screen is off, so passengers can see you nearby and follow your ride. It stops when you go offline or finish the trip.',
  [{ text: 'Not now', style: 'cancel', onPress: () => resolve(false) }, { text: 'Continue', onPress: () => resolve(true) }],
  { cancelable: false },
));

async function ensureBackgroundPermission() {
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) return false;
  let bg = await Location.getBackgroundPermissionsAsync();
  if (bg.granted) return true;
  if (!(await disclose())) return false;
  bg = await Location.requestBackgroundPermissionsAsync();
  return bg.granted;
}

// Merges { online, rideId } into the tracking state and starts, retunes or stops the service.
// Resolves to { background } - false means the caller should keep using in-app tracking.
export async function setTracking(uid, patch) {
  if (Platform.OS !== 'android') return { background: false };
  const next = { ...(await read()), uid, ...patch };
  const wanted = Boolean(next.online || next.rideId);
  try {
    const running = await Location.hasStartedLocationUpdatesAsync(TASK);
    if (!wanted) {
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      if (running) await Location.stopLocationUpdatesAsync(TASK);
      if (patch.online === false) deleteDoc(doc(db, 'riderPresence', uid)).catch(() => {});
      return { background: false };
    }
    if (!(await ensureBackgroundPermission())) return { background: false };
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    if (running) await Location.stopLocationUpdatesAsync(TASK);
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: next.rideId ? RIDE_MS : ONLINE_MS,
      distanceInterval: 0,
      pausesUpdatesAutomatically: false,
      foregroundService: {
        notificationTitle: 'GO KAKUMA is sharing your location',
        notificationBody: next.rideId ? 'Your passenger can see your trip live.' : 'Passengers nearby can see you are online.',
        notificationColor: '#FF6B00',
      },
    });
    return { background: true };
  } catch { return { background: false }; }
}

export async function stopTracking(uid) {
  await setTracking(uid, { online: false, rideId: null });
}
