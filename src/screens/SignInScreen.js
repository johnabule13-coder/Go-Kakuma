import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, ActivityIndicator, Linking, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FontAwesome } from '@expo/vector-icons';
import { Screen, Btn, Field, Muted, Card } from '../components/ui';
import LegalLinks, { openLegal } from '../components/LegalLinks';
import { useAuth } from '../context/AuthContext';
import { TERMS_VERSION, CONTACT_EMAIL } from '../legal';
import { C } from '../theme';

export default function SignIn() {
  const { signInGoogle, signUpEmail, signInEmail, googleSignInConfigured, googleSignInReady } = useAuth();
  const [role, setRole] = useState('passenger');
  const [mode, setMode] = useState('register');
  const [agree, setAgree] = useState(false);
  const [f, setF] = useState({ name: '', email: '', pw: '' });
  const set = k => v => setF({ ...f, [k]: v });
  // Creating an account needs the Terms to be accepted. The accepted version is saved on the new profile.
  const accepted = async () => {
    if (!agree) {
      Alert.alert('Accept the Terms', 'Please tick the box to accept the Terms of Service and Privacy Policy before you continue.');
      return false;
    }
    await AsyncStorage.setItem('pendingTerms', TERMS_VERSION);
    return true;
  };
  const continueWithGoogle = async () => {
    try { if (!(await accepted())) return; await signInGoogle(role); }
    catch (e) {
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return;
      Alert.alert('Could not continue with Google', e.message);
    }
  };
  const go = async () => {
    try {
      if (mode === 'register') { if (!(await accepted())) return; await signUpEmail(f.name, f.email, f.pw, role); }
      else await signInEmail(f.email, f.pw);
    }
    catch (e) { Alert.alert('Could not continue', e.message); }
  };
  return (
    <Screen style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <Image source={require('../../assets/logo.png')} accessibilityLabel="GO KAKUMA" resizeMode="contain" style={{ width: 200, height: 88, marginTop: 16, alignSelf: 'flex-start' }} />
      <Text style={{ color: C.text, fontSize: 34, fontWeight: '800' }}>Get around Kakuma, <Text style={{ color: C.orange }}>safely.</Text></Text>
      <Muted>Request a boda boda, offer your fare, share your trip.</Muted>
      <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => setAgree(!agree)}
        style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: agree ? C.orange : C.muted, backgroundColor: agree ? C.orange : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
          {agree ? <FontAwesome name="check" size={14} color="#0B0B0C" /> : null}
        </View>
        <Text style={{ flex: 1, color: C.muted, fontSize: 14, lineHeight: 20 }}>
          I am 18 or older and I agree to the{' '}
          <Text onPress={() => openLegal('terms')} style={{ color: C.orange, textDecorationLine: 'underline' }}>Terms of Service</Text> and{' '}
          <Text onPress={() => openLegal('privacy')} style={{ color: C.orange, textDecorationLine: 'underline' }}>Privacy Policy</Text>
          {' '}(needed to create an account).
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
        accessibilityState={{ disabled: !googleSignInReady }}
        disabled={!googleSignInReady}
        onPress={continueWithGoogle}
        style={{
          minHeight: 62,
          width: '100%',
          borderRadius: 14,
          borderWidth: 1,
          borderColor: '#DADCE0',
          backgroundColor: '#FFFFFF',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          opacity: googleSignInReady ? 1 : 0.65,
          elevation: 2,
          shadowColor: '#000000',
          shadowOpacity: 0.16,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
        }}>
        {googleSignInReady
          ? <FontAwesome name="google" size={23} color="#4285F4" />
          : <ActivityIndicator size="small" color="#4285F4" />}
        <Text style={{ color: '#202124', fontSize: 17, fontWeight: '700' }}>
          {googleSignInReady ? 'Continue with Google' : 'Loading Google sign-in...'}
        </Text>
      </TouchableOpacity>
      {!googleSignInConfigured && <Muted>Google sign-in needs a platform OAuth client ID. You can still use email.</Muted>}
      <Muted style={{ textAlign: 'center' }}>or use email</Muted>
      <View style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 14, padding: 4, gap: 8 }}>
        {['passenger', 'rider'].map(r => (
          <TouchableOpacity key={r} onPress={() => setRole(r)} style={{ flex: 1, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: role === r ? C.orange : 'transparent' }}>
            <Text style={{ fontWeight: '800', color: role === r ? '#0B0B0C' : C.muted }}>{r === 'rider' ? 'Boda rider' : 'Passenger'}</Text>
          </TouchableOpacity>))}
      </View>
      {mode === 'register' && <Field placeholder="Full name" value={f.name} onChangeText={set('name')} />}
      <Field placeholder="Email address" autoCapitalize="none" keyboardType="email-address" value={f.email} onChangeText={set('email')} />
      <Field placeholder="Password (6+ characters)" secureTextEntry value={f.pw} onChangeText={set('pw')} />
      <Btn title={mode === 'register' ? 'Create account' : 'Log in'} onPress={go} />
      <TouchableOpacity onPress={() => setMode(mode === 'register' ? 'login' : 'register')}>
        <Muted style={{ textAlign: 'center' }}>{mode === 'register' ? 'Already have an account? ' : 'New here? '}<Text style={{ color: C.orange, fontWeight: '800' }}>{mode === 'register' ? 'Log in' : 'Register'}</Text></Muted>
      </TouchableOpacity>

      <Card style={{ marginTop: 18 }}>
        <Text style={{ color: C.text, fontWeight: '800', fontSize: 18 }}>About <Text style={{ color: C.orange }}>GO KAKUMA</Text></Text>
        <Muted>GO KAKUMA is a ride-request service for boda boda (motorcycle taxi) trips in Kakuma, Turkana County, Kenya. Passengers request a ride and offer a fare; approved riders nearby accept it. You can follow your rider on the map and share your trip with someone you trust.</Muted>
        <Text style={{ color: C.text, fontWeight: '700', marginTop: 8 }}>How it works</Text>
        <Muted>1. Sign up and tell us where you are going.</Muted>
        <Muted>2. Offer a fare. Nearby riders can accept it.</Muted>
        <Muted>3. Track your rider, ride safely and pay the rider in cash.</Muted>
        <Text style={{ color: C.text, fontWeight: '700', marginTop: 8 }}>Safety first</Text>
        <Muted>Riders are checked before they can accept trips. See the rider's photo and plate number, use Share My Trip, and hold SOS to alert your trusted contact. In an emergency call 999 or 112.</Muted>
        <Text style={{ color: C.text, fontWeight: '700', marginTop: 8 }}>Contact</Text>
        <Text onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})} style={{ color: C.orange, textDecorationLine: 'underline' }}>{CONTACT_EMAIL}</Text>
      </Card>
      <LegalLinks style={{ marginTop: 8, marginBottom: 8 }} />
      <Muted style={{ textAlign: 'center', fontSize: 12 }}>© 2027 GO KAKUMA · Kakuma, Kenya</Muted>
    </Screen>
  );
}
