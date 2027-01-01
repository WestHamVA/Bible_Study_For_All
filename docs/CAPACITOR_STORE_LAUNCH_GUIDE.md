# Bible Study For Me — v0.4.0 Capacitor Native Launch Guide

## 1. Prerequisites
- **Node.js 20+** (Windows or Mac)
- **Android (Google Play):** Android Studio + Google Play Console account ($25 one-time)
- **iOS (Apple App Store):** Mac with Xcode 15+ + Apple Developer Program ($99/year)

## 2. One-Time Local Setup (Inside `Bible_Study_For_All` Repo Root)
```bash
npm install
npx cap add android
npx cap add ios      # Mac only
npx cap sync
```

## 3. Build & Test on Real Devices
- **Android:** `npm run cap:open:android` -> Click **Run** in Android Studio (or **Build -> Generate Signed App Bundle (.aab)** for Google Play Internal Testing).
- **iOS (Mac):** `npm run cap:open:ios` -> Select your Team under **Signing & Capabilities** -> **Product -> Archive** -> Upload to TestFlight / App Store Connect.

## 4. Store Compliance Checklist
- **Bundle / Application ID:** `me.biblestudyfor.app`
- **Copyright Guard (Important):** Never commit Korean NKRV (`개역개정`) JSON under `data/bible/km/` to GitHub; inject it into `bible_study_for_all_git_starter/data/bible/km/` right before `npx cap sync` for store builds, and keep `(재)대한성서공회` & `ESV Crossway` attribution intact.
- **Privacy Policy URL:** `https://biblestudyfor.me/` (zero account required, zero tracking cookies, optional zero-knowledge encrypted sync).
- **Native Bridge Active (`v0.4.0`):** `adapters.js` automatically handles native `StatusBar` Light/Sepia/Dark syncing, `SplashScreen.hide()`, Android hardware Back button, native `Share`, and `Haptics`.
