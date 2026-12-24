import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { serverTimestamp } from 'firebase/firestore';
import { Screen, H1, Muted, Btn, Card } from '../components/ui';
import LegalLinks, { openLegal } from '../components/LegalLinks';
import { useAuth } from '../context/AuthContext';
import { TERMS_VERSION } from '../legal';
import { C } from '../theme';

// Shown after sign-in until the user has accepted the current Terms of Service and Privacy Policy.
export default function Terms() {
  const { profile, save, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const accept = async () => {
    try { setBusy(true); await save({ termsVersion: TERMS_VERSION, termsAcceptedAt: serverTimestamp() }); }
    catch (e) { Alert.alert('Could not save', e.message); } finally { setBusy(false); }
  };
  return (
    <Screen style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
      <H1 a="Before you" b="continue" />
      <Muted>Hi{profile.name ? ` ${profile.name.split(' ')[0]}` : ''}. Please review and accept our Terms of Service and Privacy Policy to use GO KAKUMA.</Muted>
      <Card>
        <Text style={{ color: C.text, fontWeight: '800' }}>In short</Text>
        <Muted>• GO KAKUMA connects passengers with independent boda boda riders in Kakuma. We do not provide the transport.</Muted>
        <Muted>• You must be 18 or older. Fares are paid in cash to the rider.</Muted>
        <Muted>• We use your location only while the app is open and after you allow it. We never sell your data.</Muted>
        <Muted>• SOS is not an emergency service. In an emergency call 999 or 112.</Muted>
      </Card>
      <View style={{ gap: 10 }}>
        <Btn kind="ghost" title="Read the Terms of Service" onPress={() => openLegal('terms')} />
        <Btn kind="ghost" title="Read the Privacy Policy" onPress={() => openLegal('privacy')} />
      </View>
      <Muted style={{ textAlign: 'center' }}>By tapping “I agree” you accept the Terms of Service and Privacy Policy (version {TERMS_VERSION}).</Muted>
      <Btn title={busy ? 'Saving…' : 'I agree'} disabled={busy} onPress={accept} />
      <Btn kind="text" title="I do not agree – log out" onPress={logout} />
      <LegalLinks style={{ marginTop: 8 }} />
    </Screen>
  );
}
