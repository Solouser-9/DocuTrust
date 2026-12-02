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
