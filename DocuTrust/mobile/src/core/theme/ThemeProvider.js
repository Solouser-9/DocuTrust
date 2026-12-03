import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, StyleSheet } from 'react-native';
import { palette as lightPalette, dark as darkPalette, setActivePalette } from './palette';

// System-following theme context. Exposes the active palette (light or dark,
// resolved from the OS colour scheme) plus the scheme itself, and a
// useThemedStyles() helper that memoizes StyleSheet factories per scheme.
const ThemeContext = createContext(null);

const PALETTES = { light: lightPalette, dark: darkPalette };

function resolvePalette(scheme) {
  return PALETTES[scheme] || lightPalette;
}

export function ThemeProvider({ children }) {
  const [scheme, setScheme] = useState(() => Appearance.getColorScheme() || 'light');

  // Follow the OS: Appearance fires whenever the system toggles light/dark.
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme) setScheme(colorScheme);
    });
    return () => sub.remove();
  }, []);

  // Sync the module-level active palette BEFORE children render so static
  // helpers (typography presets, shadows) resolve against this render's
  // scheme. Idempotent — no state is mutated here.
  const palette = resolvePalette(scheme);
  setActivePalette(palette);

  const value = useMemo(() => ({ palette, scheme }), [scheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Falls back to the light palette when used outside the provider (tests,
// storybook-style mounts) so components never crash on a missing context.
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (ctx) return ctx;
  setActivePalette(lightPalette);
  return { palette: lightPalette, scheme: 'light' };
}

// Memoized-per-scheme styles: pass a module-scope factory
// `const makeStyles = (palette) => StyleSheet.create({...})` and call
// `const styles = useThemedStyles(makeStyles);` inside your component.
export function useThemedStyles(factory) {
  const { palette, scheme } = useTheme();
  return useMemo(() => StyleSheet.create(factory(palette)), [factory, scheme]);
}
