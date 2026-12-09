import { Alert, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

const ASKED = 'galleryPermissionAsked';
// Profile photos are saved inside the Firestore user document, so keep them tiny.
const nativeProfile = opts => (opts?.base64 && Platform.OS !== 'web' ? { base64: true, quality: 0.3 } : {});

// Asks for gallery permission ONCE. Later calls go straight to the gallery.
export async function pickPhoto(opts) {
  const current = await ImagePicker.getMediaLibraryPermissionsAsync();
  if (!current.granted) {
    if (await AsyncStorage.getItem(ASKED)) {
      return { denied: true };
    }
    await AsyncStorage.setItem(ASKED, '1');
    const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!res.granted) return { denied: true };
  }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7, ...nativeProfile(opts) });
  return r.canceled ? null : r.assets[0];
}
export async function takePhoto(opts) {
  const p = await ImagePicker.requestCameraPermissionsAsync();
  if (!p.granted) return null;
  const r = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.7, cameraType: ImagePicker.CameraType.front, ...nativeProfile(opts) });
  return r.canceled ? null : r.assets[0];
}
// TODO: replace with real blur + face detection (e.g. ML Kit through a native module). This only checks size.
export async function checkPhoto(asset) {
  const issues = [];
  if (asset.width < 300 || asset.height < 300) issues.push('Photo is too small or blurry');
  return { ok: issues.length === 0, issues };
}
export async function uploadPhoto(uid, asset, name = 'profile.jpg') {
  const blob = await (await fetch(asset.uri)).blob();
  const r = ref(storage, `users/${uid}/${name}`);
  await uploadBytes(r, blob);
  return getDownloadURL(r);
}

const MAX_PROFILE_PHOTO_CHARS = 200000;

// Returns a small square JPEG data URL that fits in a Firestore document (no Storage needed).
export async function profilePhotoDataUrl(asset) {
  let url;
  if (Platform.OS === 'web') {
    const img = await new Promise((resolve, reject) => {
      const i = new window.Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not read that image. Try a different photo.'));
      i.src = asset.uri;
    });
    const size = 256; const side = Math.min(img.width, img.height);
    const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
    canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
    url = canvas.toDataURL('image/jpeg', 0.75);
  } else {
    if (!asset.base64) throw new Error('Could not read that image. Try a different photo.');
    url = `data:image/jpeg;base64,${asset.base64}`;
  }
  if (url.length > MAX_PROFILE_PHOTO_CHARS) throw new Error('That photo is too large. Please choose a smaller one.');
  return url;
}
