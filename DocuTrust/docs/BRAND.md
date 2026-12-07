# DocuTrust — Brand

One canonical mark, one palette, one generator. The seal geometry lives in a 0..100 design space and is shared verbatim by three renderers; the palette lives in one file and is mirrored by the web theme.

## The canonical seal mark

A notary seal — circle on top, pointed bottom (a tangent triangle with its apex below) — holding an engraved check. Geometry in the shared 0..100 design space:

| Element | Value |
|---|---|
| Seal circle | center (50, 40), radius 32 |
| Tangent points | (24.78, 59.69) and (75.22, 59.69) |
| Apex | (50, 92) |
| Check polyline | (34, 46) → (46, 58) → (68, 34) |
| Check stroke width | 7 design units, round caps/joins |
| Seal body color | `palette.amber` `#2563EB` |
| Check color | `palette.ink` `#0F172A` |

The three renderers:

1. **`mobile/src/components/Logo.js`** — plain React Native `View`s (no images, no vector deps): the circle is a borderRadius View, the point is a CSS-border triangle, each check segment is a rotated rounded bar (+STROKE compensates the round caps so endpoints match SVG exactly).
2. **`web/components/Logo.jsx`** — inline SVG twin (two `<path>` elements: `M50 8 A32 32 0 0 0 24.78 59.69 L50 92 L75.22 59.69 A32 32 0 0 0 50 8 Z` for the body, `M34 46 L46 58 L68 34` for the check).
3. **`scripts/gen-brand-assets.mjs`** — rasterizes the same geometry into the PNG assets listed below with a hand-rolled PNG encoder (Node core only: `zlib.deflateSync` + manual CRC32 chunks, RGBA8, color type 6, filter type 0 — no dependencies).

If the mark ever changes, change all three (the generator header documents this contract).

## Palette tokens

Single source of truth: `mobile/src/core/theme/palette.js`. The web site mirrors it as Tailwind v4 `@theme` variables in `web/app/globals.css` (with dark-mode overrides in the `.dark` class); the generator uses the same hex values as constants.

The active scheme is the **Vault.io-modern** palette — near-white canvas, white cards, one royal-blue accent (the token names from the earlier warm theme are unchanged, only their values moved): `ink` slate-900, `parchment` slate-50, `amber` blue-600, red = destructive, green = success. All text pairs are verified ≥ 4.5:1 (WCAG AA).

| Token | Hex | Role |
|---|---|---|
| `ink` | `#0F172A` | primary text, solid buttons, engraved check |
| `parchment` | `#F8FAFC` | app background, icon canvas |
| `paper` | `#FFFFFF` | cards |
| `amber` (`seal`) | `#2563EB` | THE accent: fills, active states, links, seal body |
| `amberText` (`seal-text`) | `#1D4ED8` | accessible accent text on light surfaces |
| `coral` | `#EF4444` | destructive/expired fills |
| `coralText` | `#B91C1C` | accessible destructive text |
| `sage` | `#10B981` | success/approved fills |
| `sageText` | `#047857` | accessible success text |
| `slate` (`muted`) | `#475569` | muted text |
| `line` | `#E2E8F0` | borders |
| `cream` | `#F1F5F9` | subtle fills, chips |
| `scrim` | `rgba(15, 23, 42, 0.45)` | modal/sheet backdrops |
| `shadow` | `#0F172A` | shadow color used by `shadows.js` |
| `info` (web only) | `#0EA5E9` | informational accents (from `documentType.financialStatement`) |

`palette.documentType` additionally assigns a token color per document type (passport, nationalId, driversLicense, birthCertificate, marriageCertificate, medicalRecord, financialStatement, insurancePolicy, propertyDeed, academicTranscript, contract, other).

Dark mode: `palette.js` exports a full dark scheme alongside the light one (deep-navy canvas `#0B1220`, paper cards `#111A2E`, blue-500 accent `#3B82F6`, 400-level document-type tints), and the mobile app uses `ThemeProvider` for system-following dark mode — `app.json` sets `userInterfaceStyle: "automatic"`, so the shell follows the OS light/dark setting. The web site remaps the same tokens in its `.dark` class (e.g. `parchment` → `#0b1220`, `paper` → `#111a2e`, `seal` → `#3b82f6`).

## Asset generator

```bash
node scripts/gen-brand-assets.mjs    # run from DocuTrust/ (the monorepo root)
```

No arguments, no dependencies (Node core only). It regenerates **every** brand PNG — never hand-edit these files:

| Output | Size | Background | Mark ratio |
|---|---|---|---|
| `mobile/assets/icon.png` | 1024×1024 | parchment `#F8FAFC` | 0.72 (app icon) |
| `mobile/assets/adaptive-icon.png` | 1024×1024 | transparent | 0.66 (inside the safe zone) |
| `mobile/assets/splash-icon.png` | 512×512 | transparent | 0.56 (mark only) |
| `web/app/icon.png` | 512×512 | transparent | 0.66 (favicon) |
| `web/app/apple-icon.png` | 180×180 | parchment `#F8FAFC` | 0.66 (Apple touch icon) |

These five PNGs are committed; the generator exists so they can be reproduced byte-for-byte from the canonical mark and palette rather than edited by hand. `app.json` references the generated trio (icon, adaptive-icon foreground, splash image on parchment with image width 200) plus a separate `icon-192.png` as the Android icon; Next.js picks up `web/app/icon.png` / `web/app/apple-icon.png` by convention.

## Usage rules

- The mark renders in the two brand colors only: blue accent body (`palette.amber` `#2563EB`), ink check (`palette.ink` `#0F172A`) — on parchment, on paper/white, or on transparent.
- Keep the geometry in the shared 0..100 space; scale with a single `size` prop (`Logo.js` / `Logo.jsx`), never by stretching.
- Accessibility: `Logo.js` exposes `accessibilityLabel="DocuTrust seal"`, `Logo.jsx` uses `role="img"` with a title; both default to 40 px.
- The seal is also the hero of the web verify page (`web/app/page.jsx`) and appears in the site header/footer (`SiteHeader.jsx`, `SiteFooter.jsx`) and on the verification result page's sealed metadata.
