import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { palette } from '../core/theme/palette';
import { spacing } from '../core/theme/spacing';
import { SERIF, type } from '../core/theme/typography';
import Logo from '../components/Logo';

// Shown by RootNavigator until AuthStore hydration completes.
export default function SplashScreen() {
  return (
    <View style={styles.root}>
      <Logo size={64} style={styles.mark} />
      <Text style={styles.wordmark}>DocuTrust</Text>
      <View style={styles.rule} />
      <Text style={styles.tagline}>Sealed records. Verified proof.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.parchment, alignItems: 'center', justifyContent: 'center' },
  mark: { marginBottom: spacing(6) },
  wordmark: { fontFamily: SERIF, fontSize: 30, fontWeight: '700', color: palette.ink, letterSpacing: 0.5 },
  rule: { width: 42, height: 3, backgroundColor: palette.amber, marginTop: spacing(3), borderRadius: 2 },
  tagline: { ...type.caption, marginTop: spacing(3), letterSpacing: 0.4 },
});
