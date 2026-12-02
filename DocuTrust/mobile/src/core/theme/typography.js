import { Platform } from 'react-native';
import { palette } from './palette';

// Vault.io-modern typography: the system sans stack everywhere (SF Pro on iOS,
// Roboto on Android) — the standard in modern file-manager apps. The legacy
// SERIF export is kept because ~20 screens still import it; it now resolves
// to `undefined`, which React Native reads as "no custom font", i.e. the
// platform system font. MONO stays for OTP codes and SHA-256 hashes.
export const SERIF = undefined; // legacy export name -> system sans via RN fallback
export const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const type = {
  display: { fontSize: 28, lineHeight: 35, fontWeight: '700', color: palette.ink },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '700', color: palette.ink },
  body: { fontSize: 15, lineHeight: 22, color: palette.ink },
  caption: { fontSize: 12.5, lineHeight: 18, color: palette.slate },
  micro: { fontSize: 11, lineHeight: 14, letterSpacing: 1, textTransform: 'uppercase', fontWeight: '600', color: palette.slate },
};

export const mono = { fontFamily: MONO, fontSize: 12.5, color: palette.ink };
