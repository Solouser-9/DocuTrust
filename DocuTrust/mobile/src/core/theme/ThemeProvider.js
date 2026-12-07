import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, StyleSheet } from 'react-native';
import { palette as lightPalette, dark as darkPalette, setActivePalette } from './palette';

const ThemeContext = createContext(null);

const PALETTES = { light: lightPalette, dark: darkPalette };

function resolvePalette(scheme) {
  return PALETTES[scheme] || lightPalette;
}

export function ThemeProvider({ children }) {
  const [scheme, setScheme] = useState(() => Appearance.getColorScheme() || 'light');

  // Follow the OS
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme) setScheme(colorScheme);
    });
    return () => sub.remove();
  }, []);

  const palette = resolvePalette(scheme);

  // Sync the module-level active palette AFTER render so it's safe
  useEffect(() => {
    setActivePalette(palette);
  }, [palette]);

  const value = useMemo(() => ({ palette, scheme }), [scheme, palette]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (ctx) return ctx;
  setActivePalette(lightPalette);
  return { palette: lightPalette, scheme: 'light' };
}

export function useThemedStyles(factory) {
  const { palette, scheme } = useTheme();
  return useMemo(() => StyleSheet.create(factory(palette)), [factory, scheme]);
}