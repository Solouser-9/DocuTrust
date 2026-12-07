import React, { useState, useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { SERIF } from '../core/theme/typography';
import { API_URL } from '../core/config/env';

export default function Avatar({ name, size = 44, tone = 'ink', style, user }) {
  const { palette } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [hasError, setHasError] = useState(false);

  const initial = ((name || '').trim()[0] || '?').toUpperCase();
  const rawUrl = user?.avatarUrl;
  const isAbsolute = rawUrl?.startsWith('http');
  const cacheBuster = user?.updatedAt ? `?v=${new Date(user.updatedAt).getTime()}` : '';

  const avatarUri = rawUrl && !hasError
      ? (isAbsolute ? rawUrl : `${API_URL}${rawUrl}${cacheBuster}`)
      : null;

  // Reset error state if the user or their URL changes
  useEffect(() => {
    setHasError(false);
  }, [rawUrl]);

  return (
      <View style={[styles.circle, style, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette[tone] || palette.ink }]}>
        {avatarUri ? (
            <Image
                source={{ uri: avatarUri }}
                resizeMode="cover"
                style={{ width: size, height: size, borderRadius: size / 2 }}
                onError={() => setHasError(true)}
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