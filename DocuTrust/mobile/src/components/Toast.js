import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../core/theme/ThemeProvider';
import { radius } from '../core/theme/radius';
import { shadow } from '../core/theme/shadows';
import { spacing } from '../core/theme/spacing';
import { ToastStore } from '../core/store/ToastStore';

// Toast fills are light in both schemes, so the message text flips to
// near-black in dark mode: parchment on sage 9.7, on coral 6.8, on ink 15.2.
const makeTONES = (palette, scheme) =>
  scheme === 'dark'
    ? {
        success: { bg: palette.sage, fg: palette.parchment },
        error: { bg: palette.coral, fg: palette.parchment },
        info: { bg: palette.ink, fg: palette.parchment },
      }
    : {
        success: { bg: palette.sage, fg: palette.ink },
        error: { bg: palette.coral, fg: palette.ink },
        info: { bg: palette.ink, fg: palette.parchment },
      };

function ToastRow({ toast }) {
  const { palette, scheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tones = makeTONES(palette, scheme);
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [fade]);
  const tone = tones[toast.tone] || tones.info;
  return (
    <Animated.View style={[styles.toast, { backgroundColor: tone.bg, opacity: fade }]}>
      <Text style={[styles.text, { color: tone.fg }]}>{toast.message}</Text>
    </Animated.View>
  );
}

// Bottom toast host, mounted once above the tab bar.
export default function Toast() {
  const styles = useThemedStyles(makeStyles);
  const [items, setItems] = useState(ToastStore.getToasts());
  useEffect(() => ToastStore.subscribe(setItems), []);
  if (!items.length) return null;
  return (
    <View pointerEvents="none" style={styles.host}>
      {items.map((t) => <ToastRow key={t.id} toast={t} />)}
    </View>
  );
}

const makeStyles = (palette) => StyleSheet.create({
  host: {
    position: 'absolute',
    bottom: 84,
    left: spacing(4),
    right: spacing(4),
    alignItems: 'center',
  },
  toast: {
    borderRadius: radius.input,
    paddingHorizontal: spacing(4),
    paddingVertical: spacing(2.5),
    marginBottom: spacing(2),
    ...shadow,
  },
  text: { fontSize: 13.5, fontWeight: '600' },
});
