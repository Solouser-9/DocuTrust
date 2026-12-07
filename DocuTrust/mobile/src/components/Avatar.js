import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { SERIF } from '../core/theme/typography';
import { API_URL } from '../core/config/env';

export default function Avatar({ name, size = 44, tone = 'ink', style, user }) {
  const { palette } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const initial = ((name || '').trim()[0] || '?').toUpperCase();
  const rawUrl = user?.avatarUrl;

  const cacheBuster = user?.updatedAt ? `?v=${new Date(user.updatedAt).getTime()}` : '';

  let avatarUri = null;
  if (rawUrl) {
    const isAbsolute = rawUrl.startsWith('http');
    const baseUrl = isAbsolute ? rawUrl : `${API_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
    avatarUri = `${baseUrl}${cacheBuster}`;
  }

  return (
      <View style={[styles.circle, style, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette[tone] || palette.ink }]}>
        {avatarUri ? (
            <Image
                key={avatarUri} // FIX: Forces remount if URL changes
                source={{ uri: avatarUri }}
                resizeMode="cover"
                style={{ width: size, height: size, borderRadius: size / 2 }}
            />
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