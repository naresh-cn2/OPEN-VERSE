# `mobile-shell/` — Mobile & Tablet Companion (Phase 2B)

This directory is the **isolated** home of the OPEN-VERSE Mobile & Tablet
Companion app. It is a React Native project and is **never** part of a web
(Vercel) build.

## Why it is isolated

The desktop app is the Phase 2 product: pure upstream Hermes Agent (`CN2`)
source, rebranded to OPEN-VERSE, shipped as Windows/macOS/Linux installers.
The mobile app is a companion that pairs with the desktop over the in-app QR
scanner — it is not a standalone download.

Because it carries native toolchains (Gradle, CocoaPods, `react-native-*`
modules), keeping it inside the web build path broke Vercel deployments. It
now lives here, outside the Vercel project Root Directory (`website/`), and is
additionally excluded by:

| File | Effect |
|---|---|
| `.vercelignore` (repo root) | Repo-root deployments never upload this tree |
| `website/vercel.json` | The published site is static HTML only |
| `tsconfig.json` (repo root) | Web TypeScript compilation excludes this path |
| `.github/workflows/build-v1-mobile.yml` | Mobile CI is scoped to `mobile-shell/**` |

## Current status

- Android and iOS are **not distributed as direct downloads**. There is no
  `.apk`/`.ipa` download link on the website.
- The website shows the badge *"Mobile & Tablet Companion (Android / iOS) —
  Coming via In-App QR Scanner"* in place of the old mobile download buttons.
- Phase 2B rollout: **v2.3.0 — QR Scanner + Companion app.**

## Branding

- Launcher icon: Orbital Infinity (`∞`), sourced from `assets/app-icons/`.
- Welcome splash: `src/assets/openverse-welcome-splash.png` (Obsidian `#05070D`,
  "Welcome to OPEN-VERSE" / "THINK • SEARCH • EXECUTE").
- App name / agent identity: **OPEN-VERSE** / **CN2**.
