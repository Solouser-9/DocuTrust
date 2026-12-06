// Vault.io-modern palette — the style language of Figma Community's top
// document-storage kits (Vault.io File Manager UI Kit, Storix AI Storage Kit):
// near-white canvas, white cards, ONE royal-blue accent, red = destructive,
// green = success. Key names are unchanged so every screen keeps working;
// only the values moved. All text pairs verified >=4.5:1 (WCAG AA).
export const palette = {
  ink: '#0F172A',       // slate-900 — primary text, solid buttons
  parchment: '#F8FAFC', // slate-50 — app background
  paper: '#FFFFFF',     // cards
  amber: '#2563EB',     // blue-600 — THE accent: fills, active states, links
  amberText: '#1D4ED8', // blue-700 — accessible accent text on light surfaces
  coral: '#EF4444',     // red-500 — destructive and expired fills
  coralText: '#B91C1C', // red-700 — accessible destructive text on light surfaces
  sage: '#10B981',      // emerald-500 — success and approved fills
  sageText: '#047857',  // emerald-700 — accessible success text on light surfaces
  slate: '#475569',     // slate-600 — muted text (AA on paper, parchment and cream)
  line: '#E2E8F0',      // slate-200 — borders
  cream: '#F1F5F9',     // slate-100 — subtle fills, chips, tracks
  scrim: 'rgba(15,23,42,0.45)',
  shadow: '#0F172A',
  documentType: {
    passport: '#2563EB',
    nationalId: '#0F172A',
    driversLicense: '#10B981',
    birthCertificate: '#8B5CF6',
    marriageCertificate: '#EC4899',
    medicalRecord: '#EF4444',
    financialStatement: '#0EA5E9',
    insurancePolicy: '#059669',
    propertyDeed: '#6366F1',
    academicTranscript: '#F59E0B',
    contract: '#0F172A',
    other: '#64748B',
  },
};

// Dark scheme (phase 6) — same key contract, dark-safe values. Deep navy
// canvas, paper cards, blue-500 accent. Verified with WCAG relative
// luminance: ink/slate/amberText/coralText/sageText on parchment, paper and
// cream all land between 6.24:1 and 15.19:1 (>= 4.5:1 AA); control fills
// flip to dark text on light fills (5.09–15.19:1). documentType entries are
// 400-level tints chosen to stay legible as strips/chips on dark surfaces.
export const dark = {
  ink: '#E2E8F0',       // slate-200 — primary text on dark surfaces
  parchment: '#0B1220', // app background
  paper: '#111A2E',     // cards
  amber: '#3B82F6',     // blue-500 — accent fills, active states, links
  amberText: '#93C5FD', // blue-300 — accessible accent text on dark surfaces
  coral: '#F87171',     // red-400 — destructive and expired fills
  coralText: '#FCA5A5', // red-300 — accessible destructive text on dark surfaces
  sage: '#34D399',      // emerald-400 — success and approved fills
  sageText: '#6EE7B7',  // emerald-300 — accessible success text on dark surfaces
  slate: '#94A3B8',     // slate-400 — muted text (AA on paper, parchment and cream)
  line: '#24304A',      // borders
  cream: '#16213A',     // subtle fills, chips, tracks
  scrim: 'rgba(0,0,0,0.6)',
  shadow: '#000000',
  documentType: {
    passport: '#60A5FA',
    nationalId: '#CBD5E1',
    driversLicense: '#34D399',
    birthCertificate: '#A78BFA',
    marriageCertificate: '#F472B6',
    medicalRecord: '#F87171',
    financialStatement: '#38BDF8',
    insurancePolicy: '#2DD4BF',
    propertyDeed: '#818CF8',
    academicTranscript: '#FBBF24',
    contract: '#CBD5E1',
    other: '#94A3B8',
  },
};

export const palettes = { light: palette, dark };

// Active-scheme bookkeeping: ThemeProvider keeps this in sync before each
// render pass so colour-bearing static helpers (typography presets, shadows,
// module-level tone tables) resolve against the current scheme without any
// change to their call sites. Defaults to the light palette.
let active = palette;
export const setActivePalette = (p) => {
  active = p;
};
export const activePalette = () => active;
