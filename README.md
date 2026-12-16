# Odyssey X Vino — Customer App

**Odyssey X Vino** is the mobile customer experience for a Zambian wine and hospitality brand: shop wine for delivery, book chef-led tasting and dining packages, and take part in a moderated community with direct messaging. The app is a companion to the [Odyssey X Vino API](https://github.com/JacobEmmanuelChisenga/odysseyxvino) (Laravel), which powers authentication, catalog, orders, experiences, payments, and staff portals.

| | |
|--|--|
| **Display name** | Odyssey X Vino |
| **Expo project** | [@lord_pain/odyssey-x-vino](https://expo.dev/accounts/lord_pain/projects/odyssey-x-vino) |
| **Production API** | `https://api.odysseyxvino.com/api/v1` |
| **Android / iOS ID** | `com.odysseyxvino.app` |

Built with **Expo SDK 58**, **React Native 0.88**, **TypeScript**, and **expo-router**.

---

## What customers can do

- **Account** — Register with terms and privacy consent, PIN login, profile, saved addresses, account deletion  
- **Shop** — Wine catalog, promotions, wishlist, reviews, cart, delivery zones and time slots  
- **Checkout** — Place orders with mobile-money collection flow (API-backed; mock mode supported for demos)  
- **Orders** — History, detail, cancel when the API allows refunds  
- **Experiences** — Browse packages, **at your location** or **at the venue**, quotes, book, pay, manage and cancel bookings  
- **Community** — Feed, posts with photos, likes and comments, report content  
- **Inbox** — Direct messages with other customers (refresh on app resume; push on standalone builds when configured)  
- **Legal** — Terms and privacy loaded from the API  

Staff and operations use **Filament** on the API host (`/staff/login`), not this app.

---

## Architecture

```text
┌─────────────────────┐     HTTPS JSON      ┌──────────────────────────┐
│  Odyssey X Vino     │  ───────────────►   │  api.odysseyxvino.com    │
│  (this repo)        │     /api/v1         │  Laravel + Sanctum       │
│  Expo / RN          │                     │  PostgreSQL, Filament    │
└─────────────────────┘                     └──────────────────────────┘
```

Configuration is **environment-based**: the API base URL is set with `EXPO_PUBLIC_API_URL` at build or dev-server time (see below).

---

## Prerequisites

- Node.js 20+ (LTS recommended)  
- npm  
- [Expo CLI](https://docs.expo.dev/get-started/installation/) / `npx expo`  
- For device testing: [Expo Go](https://expo.dev/go) or an **EAS** build  
- A running API (local `wine-app-api` or production)  

On Windows, if `npm install` reports peer dependency conflicts:

```bash
npm install --legacy-peer-deps
```

---

## Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_API_URL` | API base including `/api/v1` (no trailing slash required) |
| `EXPO_PUBLIC_OTP_ENABLED` | `false` skips SMS OTP in register/forgot-PIN when API has `OTP_ENABLED=false` |

**Production**

```env
EXPO_PUBLIC_API_URL=https://api.odysseyxvino.com/api/v1
EXPO_PUBLIC_OTP_ENABLED=false
```

**Local API** (physical device must use your machine’s LAN IP, not `localhost`):

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:8000/api/v1
```

After any `.env` change:

```bash
npx expo start --clear
```

EAS **preview** and **production** profiles inject the same production URL via `eas.json`.

---

## Development

```bash
npm install --legacy-peer-deps
npx expo start --clear
```

Open in Expo Go (scan QR) or press `a` / `i` for emulators. Grant **location** when prompted for delivery pins and experience fulfilment.

**Typecheck**

```bash
npx tsc --noEmit
```

**Lint**

```bash
npm run lint
```

---

## EAS builds (internal / store)

Install and log in to EAS, then build.

**Before `eas build`:** commit and push `package-lock.json`, `eas.json`, and `.npmrc`. EAS runs `npm ci` and fails if the lockfile is out of sync with `package.json` or if GitHub is still on an old commit (e.g. Expo starter only).

```bash
npm install --legacy-peer-deps   # refresh lockfile after dependency changes
git add package-lock.json package.json eas.json .npmrc
git commit -m "Sync lockfile for EAS"
git push origin main

npm install -g eas-cli
eas login
eas build --profile preview --platform android
```

| Profile | Use |
|---------|-----|
| `development` | Dev client, internal distribution |
| `preview` | Internal APK/IPA for testers |
| `production` | Store-ready builds |

`eas.json` sets `appVersionSource: remote` and `autoIncrement: true` on all profiles so Android `versionCode` / iOS `buildNumber` increase automatically. Bump `version` in `app.json` when you want a new user-visible release (e.g. `1.0.0` → `1.0.1`).

---

## Project layout (high level)

| Path | Role |
|------|------|
| `src/app/` | expo-router screens (tabs, auth, shop, checkout, experiences, legal) |
| `src/services/api/` | Typed HTTP client and API modules |
| `src/contexts/` | Auth and shared state |
| `src/components/` | UI by feature (shop, cart, community, experiences, …) |
| `app.json` | Expo config, icons, bundle IDs |
| `eas.json` | EAS build profiles and env |

---

## Related repositories

- **API & staff portals:** [odysseyxvino](https://github.com/JacobEmmanuelChisenga/odysseyxvino) (Laravel)  
- If you use the full monorepo on disk, see the parent `DEV.md` for API demo credentials and smoke checks.

---

## GitHub repository settings

**Short description (About):**

> Customer app for Odyssey X Vino — wine delivery, experiences, and community (Expo SDK 58, TypeScript).

**Suggested topics:** `expo`, `react-native`, `typescript`, `wine`, `zambia`, `odyssey-x-vino`, `mobile-app`

---

## License

Proprietary — Odyssey X Vino. All rights reserved unless otherwise agreed.