import React from 'react';
import { Linking, Text, View } from 'react-native';
import { C } from '../theme';
import { LEGAL_URLS } from '../legal';

const LINKS = [['About', 'about'], ['Safety', 'safety'], ['Privacy Policy', 'privacy'], ['Terms of Service', 'terms']];

export const openLegal = key => Linking.openURL(LEGAL_URLS[key]).catch(() => {});

// Row of tappable legal links (opens the public pages in the browser).
export default function LegalLinks({ style }) {
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }, style]}>
      {LINKS.map(([label, key], i) => (
        <Text key={key} onPress={() => openLegal(key)} accessibilityRole="link" style={{ color: C.muted, fontSize: 13, textDecorationLine: 'underline' }}>
          {label}{i < LINKS.length - 1 ? '   ·' : ''}
        </Text>
      ))}
    </View>
  );
}
