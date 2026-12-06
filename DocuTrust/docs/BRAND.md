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
| Seal body color | `palette.amber` `#D9A441` |
| Check color | `palette.ink` `#0E1B2C` |

The three renderers:

1. **`mobile/src/components/Logo.js`** — plain React Native `View`s (no images, no vector deps): the circle is a borderRadius View, the point is a CSS-border triangle, each check segment is a rotated rounded bar (+STROKE compensates the round caps so endpoints match SVG exactly).
2. **`web/components/Logo.jsx`** — inline SVG twin (two `<path>` elements: `M50 8 A32 32 0 0 0 24.78 59.69 L50 92 L75.22 59.69 A32 32 0 0 0 50 8 Z` for the body, `M34 46 L46 58 L68 34` for the check).
3. **`scripts/gen-brand-assets.mjs`** — rasterizes the same geometry into the PNG assets listed below with a hand-rolled PNG encoder (Node core only: `zlib.deflateSync` + manual CRC32 chunks, RGBA8, color type 6, filter type 0 — no dependencies).

If the mark ever changes, change all three (the generator header documents this contract).

## Palette tokens

Single source of truth: `mobile/src/core/theme/palette.js`. The web site mirrors it as Tailwind v4 `@theme` variables in `web/app/globals.css` (with dark-mode overrides in the `.dark` class); the generator uses the same hex values as constants.

| Token | Hex | Role |
|---|---|---|
| `ink` | `#0E1B2C` | primary text, solid buttons, engraved check |
| `parchment` | `#F7F3EA` | app background, icon canvas |
| `paper` | `#FFFFFF` | cards |
| `amber` (`seal`) | `#D9A441` | accent fills, active states, seal body |
| `amberText` (`seal-text`) | `#8A5E00` | accessible accent text on light surfaces |
| `coral` | `#E2603F` | destructive/expired fills |
| `coralText` | `#B03A21` | accessible destructive text |
| `sage` | `#7A9E7E` | success/approved fills |
| `sageText` | `#456D4A` | accessible success text |
| `slate` (`muted`) | `#58677C` | muted text |
| `line` | `#E5DCC9` | borders |
| `cream` | `#EFE7D6` | subtle fills, chips |
| `info` (web only) | `#5B7C99` | informational accents (from `documentType.financialStatement`) |

`palette.documentType` additionally assigns a token color per document type (passport, nationalId, driversLicense, birthCertificate, marriageCertificate, medicalRecord, financialStatement, insurancePolicy, propertyDeed, academicTranscript, contract, other). Dark mode on the web remaps the same tokens (e.g. `parchment` → `#0f1723`, `paper` → `#16202e`, `seal` stays `#d9a441`); the mobile app pins a light UI style (`userInterfaceStyle: "light"` in `app.json`).

## Asset generator

```bash
node scripts/gen-brand-assets.mjs    # run from DocuTrust/ (the monorepo root)
```

No arguments, no dependencies (Node core only). It regenerates **every** brand PNG — never hand-edit these files:

| Output | Size | Background | Mark ratio |
|---|---|---|---|
| `mobile/assets/icon.png` | 1024×1024 | parchment `#F7F3EA` | 0.72 (app icon) |
| `mobile/assets/adaptive-icon.png` | 1024×1024 | transparent | 0.66 (inside the safe zone) |
| `mobile/assets/splash-icon.png` | 512×512 | transparent | 0.56 (mark only) |
| `web/app/icon.png` | 512×512 | transparent | 0.66 (favicon) |
| `web/app/apple-icon.png` | 180×180 | parchment `#F7F3EA` | 0.66 (Apple touch icon) |

These five PNGs are committed; the generator exists so they can be reproduced byte-for-byte from the canonical mark and palette rather than edited by hand. `app.json` references the mobile trio (icon, adaptive-icon foreground, splash image on parchment with image width 200); Next.js picks up `web/app/icon.png` / `web/app/apple-icon.png` by convention.

## Usage rules

- The mark renders in the two brand colors only: amber body, ink check — on parchment, on paper/white, or on transparent.
- Keep the geometry in the shared 0..100 space; scale with a single `size` prop (`Logo.js` / `Logo.jsx`), never by stretching.
- Accessibility: `Logo.js` exposes `accessibilityLabel="DocuTrust seal"`, `Logo.jsx` uses `role="img"` with a title; both default to 40 px.
- The seal is also the hero of the web verify page (`web/app/page.jsx`) and appears in the site header/footer (`SiteHeader.jsx`, `SiteFooter.jsx`) and on the verification result page's sealed metadata.
