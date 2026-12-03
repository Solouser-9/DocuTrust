import { Platform } from 'react-native';
import { activePalette } from './palette';

// Vault.io-modern typography: the system sans stack everywhere (SF Pro on iOS,
// Roboto on Android) — the standard in modern file-manager apps. The legacy
// SERIF export is kept because ~20 screens still import it; it now resolves
// to `undefined`, which React Native reads as "no custom font", i.e. the
// platform system font. MONO stays for OTP codes and SHA-256 hashes.
export const SERIF = undefined; // legacy export name -> system sans via RN fallback
export const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

// Colour-bearing presets resolve through activePalette() at access time so
// they track the active scheme (light/dark) — ThemeProvider syncs the active
// palette before children render, and style factories run at render time.
export const type = {
  get display() { return { fontSize: 28, lineHeight: 35, fontWeight: '700', color: activePalette().ink }; },
  get title() { return { fontSize: 20, lineHeight: 26, fontWeight: '700', color: activePalette().ink }; },
  get body() { return { fontSize: 15, lineHeight: 22, color: activePalette().ink }; },
  get caption() { return { fontSize: 12.5, lineHeight: 18, color: activePalette().slate }; },
  get micro() { return { fontSize: 11, lineHeight: 14, letterSpacing: 1, textTransform: 'uppercase', fontWeight: '600', color: activePalette().slate }; },
};

export const mono = {
  get fontFamily() { return MONO; },
  get fontSize() { return 12.5; },
  get color() { return activePalette().ink; },
};
