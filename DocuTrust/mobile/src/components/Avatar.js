import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { SERIF } from '../core/theme/typography';
import { API_URL } from '../core/config/env';

// Avatar in a circle: when the user has a profile picture on the server (user.avatarUrl from the
// API, served by the public avatars endpoint) it is rendered as a cover image inside the disc;
// otherwise the warm ink disc with the serif initial remains the fallback.
export default function Avatar({ name, size = 44, tone = 'ink', style, user }) {
  const { palette } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const initial = ((name || '').trim()[0] || '?').toUpperCase();
  const avatarUri = user && user.avatarUrl ? `${API_URL}${user.avatarUrl}` : null;
  return (
    <View style={[styles.circle, style, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette[tone] || palette.ink }]}>
      {avatarUri ? (
        <Image source={{ uri: avatarUri }} resizeMode="cover" style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initial}</Text>
      )}
    </View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initial: { fontFamily: SERIF, fontWeight: '700', color: palette.parchment },
});
