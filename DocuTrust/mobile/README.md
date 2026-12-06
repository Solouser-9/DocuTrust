# DocuTrust mobile — Expo / React Native client

The DocuTrust vault app: documents, folders, shares, verification, notifications, orgs and admin, built with Expo SDK 58 (`expo ~58.0.25`), React Native 0.88.1, React 19.3.0, plain JavaScript, MVP pattern (View → Presenter → Model) with 9 frontend microservices under `src/microservices/`.

## Scripts (package.json)

| Script | Command | What it does |
|---|---|---|
| `start` | `expo start` | Dev server + QR code (Expo Go, or press `i` / `a`) |
| `android` | `expo run:android` | Native run on a connected Android device/emulator |
| `ios` | `expo run:ios` | Native run on iOS |
| `web` | `expo start --web` | Metro web bundler (static output) |

```bash
npm install
cp .env.example .env    # set EXPO_PUBLIC_API_URL=http://<YOUR-PC-LAN-IP>:8080
npx expo start
```

The phone and the PC must share the same Wi-Fi network; emulators reach the host via `10.0.2.2` instead of `localhost`.

## Environment

`EXPO_PUBLIC_API_URL` — the one address the app talks to: the **gateway** (default `http://localhost:8080`). Read in `src/core/config/env.js`, trailing slashes stripped; exported as `API_URL` alongside `MAX_FILE_BYTES` (25 MB) and helpers building public verify/share URLs.

The session (JWT pair + profile) is persisted in AsyncStorage under the `docutrust.session.v1` key (`src/core/store/AuthStore.js`).

## EAS builds

`eas.json` (EAS CLI ≥ 27.5.0, `appVersionSource: remote`):

- `development` — development client, internal distribution.
- `preview` — internal distribution, Android `apk`.
- `production` — auto-incremented builds, `submit.production` configured.

The `preview` and `production` profiles bake `EXPO_PUBLIC_API_URL=https://docutrust-backend-jafu.onrender.com` into the binary, so release builds point straight at the Render gateway. Build with `eas build --profile <profile> -p android|ios`.

## App identity (app.json)

Slug `docutrust`, scheme `docutrust`, version 1.1.0, portrait, light UI style, background `#F7F3EA`; iOS bundle identifier and Android package are both `app.docutrust.mobile`; splash screen shows the seal mark (`splash-icon.png`, image width 200) on parchment.

## Theme tokens

`src/core/theme/palette.js` is the single source of truth (mirrored by the web site and the asset generator — see `docs/BRAND.md`):

| Token | Value | Used for |
|---|---|---|
| `ink` | `#0E1B2C` | Primary text, solid buttons, the engraved check |
| `parchment` | `#F7F3EA` | App background, icon canvas |
| `paper` | `#FFFFFF` | Cards |
| `amber` | `#D9A441` | Accent fills, active states, the seal body |
| `amberText` | `#8A5E00` | Accessible accent text on light surfaces |
| `coral` / `coralText` | `#E2603F` / `#B03A21` | Destructive/expired fills + accessible text |
| `sage` / `sageText` | `#7A9E7E` / `#456D4A` | Success/approved fills + accessible text |
| `slate` | `#58677C` | Muted text |
| `line` | `#E5DCC9` | Borders |
| `cream` | `#EFE7D6` | Subtle fills, chips |

Companions: `radius.js`, `spacing.js`, `shadows.js`, `typography.js`, plus per-document-type colors (`palette.documentType`).

## Brand assets

The bundled PNGs (`assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash-icon.png` and the web favicons) are all generated from the canonical seal mark. To regenerate them:

```bash
node scripts/gen-brand-assets.mjs    # run from DocuTrust/ (the monorepo root)
```

Do not hand-edit those PNGs — the generator is the source. The mark geometry is shared verbatim by `src/components/Logo.js`, `web/components/Logo.jsx` and the generator script.
