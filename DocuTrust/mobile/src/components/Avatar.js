import React, { useState, useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { SERIF } from '../core/theme/typography';
import { API_URL } from '../core/config/env';

export default function Avatar({ name, size = 44, tone = 'ink', style, user }) {
  const { palette } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const initial = ((name || '').trim()[0] || '?').toUpperCase();
  const rawUrl = user?.avatarUrl;
  const [retryCount, setRetryCount] = useState(0);

  // Reset retry count if the user changes
  useEffect(() => {
    setRetryCount(0);
  }, [rawUrl]);

  const cacheBuster = user?.updatedAt ? `?v=${new Date(user.updatedAt).getTime()}` : '';
  const retryParam = retryCount > 0 ? (cacheBuster ? '&' : '?') + `retry=${retryCount}` : '';

  let avatarUri = null;
  if (rawUrl) {
    const isAbsolute = rawUrl.startsWith('http');
    const baseUrl = isAbsolute ? rawUrl : `${API_URL}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
    avatarUri = `${baseUrl}${cacheBuster}${retryParam}`;
  }

  // If the Render server is asleep, the image request will fail. We retry up to 3 times.
  const handleError = () => {
    if (retryCount < 3) {
      setTimeout(() => {
        setRetryCount((prev) => prev + 1);
      }, 3000);
    }
  };

  return (
      <View style={[styles.circle, style, { width: size, height: size, borderRadius: size / 2, backgroundColor: palette[tone] || palette.ink }]}>
        {avatarUri ? (
            <Image
                key={avatarUri} // Forces a fresh load when the URL changes
                source={{ uri: avatarUri }}
                resizeMode="cover"
                style={{ width: size, height: size, borderRadius: size / 2 }}
                onError={handleError}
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