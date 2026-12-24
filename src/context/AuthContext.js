import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Platform } from 'react-native';
import { onAuthStateChanged, signInWithCredential, GoogleAuthProvider, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, deleteUser } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { TERMS_VERSION } from '../legal';

WebBrowser.maybeCompleteAuthSession();
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

function GoogleSignInHandler({ onPromptReady }) {
  const [, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });

  useEffect(() => {
    onPromptReady(promptAsync);
    return () => onPromptReady(null);
  }, [onPromptReady, promptAsync]);

  useEffect(() => {
    if (response?.type === 'success') {
      const cred = GoogleAuthProvider.credential(response.params.id_token);
      signInWithCredential(auth, cred).catch(e => alert(e.message));
    }
  }, [response]);

  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);   // undefined = still loading
  const [profile, setProfile] = useState(null);
  const [googlePromptAsync, setGooglePromptAsync] = useState(null);
  const pendingGoogleRole = useRef(null);
  const deleting = useRef(false);
  const googleClientId = Platform.OS === 'web' ? process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN
    : Platform.OS === 'android' ? process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID
      : Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID : undefined;
  const googleSignInReady = Platform.OS === 'web' ? Boolean(googleClientId) : Boolean(googlePromptAsync);
  const onPromptReady = useCallback(promptAsync => setGooglePromptAsync(() => promptAsync), []);

  useEffect(() => {
    let unsub = () => {};
    const off = onAuthStateChanged(auth, async u => {
      unsub(); setUser(u || null);
      if (!u) { deleting.current = false; return setProfile(null); }
      try {
        const ref = doc(db, 'users', u.uid);
        const acceptedTerms = (await AsyncStorage.getItem('pendingTerms')) === TERMS_VERSION;
        await AsyncStorage.removeItem('pendingTerms');
        if (!(await getDoc(ref)).exists()) {
          const role = pendingGoogleRole.current || (await AsyncStorage.getItem('pendingRole')) || 'passenger';
          pendingGoogleRole.current = null;
          const name = (await AsyncStorage.getItem('pendingName')) || u.displayName || '';
          await setDoc(ref, { role, name, email: u.email || '', photoURL: u.photoURL || null, ratingSum: 0, ratingCount: 0,
            settings: { shareTrip: true, notifications: true }, createdAt: serverTimestamp(),
            ...(acceptedTerms ? { termsVersion: TERMS_VERSION, termsAcceptedAt: serverTimestamp() } : {}) });
        }
        unsub = onSnapshot(ref, s => { if (!deleting.current) setProfile({ uid: u.uid, ...s.data() }); }, e => {
          if (deleting.current) return;
          alert(`Could not load your profile: ${e.message}`);
          signOut(auth);
        });
      } catch (e) {
        alert(`Signed in, but could not set up your profile: ${e.message}\n\nCheck that Firestore is created and its security rules are published.`);
        signOut(auth);
      }
    });
    return () => { off(); unsub(); };
  }, []);

  const value = {
    user, profile, googleSignInConfigured: Boolean(googleClientId), googleSignInReady,
    signInGoogle: async role => {
      if (!googleClientId) throw new Error('Google sign-in is not configured for this platform.');
      if (Platform.OS === 'web') {
        pendingGoogleRole.current = role;
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await signInWithPopup(auth, provider);
        return;
      }
      if (!googlePromptAsync) throw new Error('Google sign-in is still loading. Please try again.');
      await AsyncStorage.setItem('pendingRole', role);
      googlePromptAsync();
    },
    signUpEmail: async (name, email, pw, role) => {
      await AsyncStorage.multiSet([['pendingRole', role], ['pendingName', name]]);
      const c = await createUserWithEmailAndPassword(auth, email.trim(), pw);
      await updateProfile(c.user, { displayName: name });
    },
    signInEmail: (email, pw) => signInWithEmailAndPassword(auth, email.trim(), pw),
    logout: () => signOut(auth),
    save: patch => updateDoc(doc(db, 'users', user.uid), patch),
    // Permanently removes the profile, the live-position record and the sign-in account.
    deleteAccount: async () => {
      const u = auth.currentUser;
      if (!u) throw new Error('You are not signed in.');
      const lastSignIn = Date.parse(u.metadata?.lastSignInTime || '') || 0;
      if (Date.now() - lastSignIn > 4 * 60 * 1000) {
        throw new Error('For your security, please log out, sign in again, and then delete your account.');
      }
      deleting.current = true;
      try {
        await deleteDoc(doc(db, 'riderPresence', u.uid)).catch(() => {});
        await deleteDoc(doc(db, 'users', u.uid));
        await deleteUser(u);
      } catch (e) {
        deleting.current = false;
        throw e;
      }
    },
  };
  return <Ctx.Provider value={value}>
    {Platform.OS !== 'web' && googleClientId ? <GoogleSignInHandler onPromptReady={onPromptReady} /> : null}
    {children}
  </Ctx.Provider>;
}
