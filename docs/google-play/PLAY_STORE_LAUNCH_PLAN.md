# NOVA PIXEL STUDIO — Google Play Launch Plan (Target: 08 August 2027)

> **Preparation roadmap only.** No app has been published, no Play Store production release created, and nothing pushed to GitHub.

---

## 1. Distribution Separation Architecture

| Build Variant | Trigger / Script | `IS_PLAY_STORE_BUILD` | APK Download Center | Output |
| --- | --- | --- | --- | --- |
| **Regular Web & Direct APK** | `npm run build` / `npm run android:sync` / `.github/workflows/build-android-apk.yml` | `false` *(default)* | **Enabled** (5-tab BottomNav, Header link, footer link, `public/apk-manifest.json`) | Web bundle / sideload `.apk` |
| **Google Play Store AAB** | `npm run build:play` / `npm run android:sync:play` / `.github/workflows/build-android-aab.yml` | `true` | **Excluded at compile time** (4-tab BottomNav, no `ApkDownloadCenter`/`apkConfig`/`apkService`, `dist/apk-manifest.json` removed) | Signed `.aab` artifact for Play Console |

- Protected `public/apk-manifest.json` (`v1.0.0`) and `.github/workflows/build-android-apk.yml` are **unchanged**.

---

## 2. Launch Timeline Toward 08 August 2027

### Phase A — Engineering Hardening (Q1 2027)
- [ ] Sync approved changes to GitHub when ready and verify both workflows run cleanly.
- [ ] Verify the **regular APK workflow** builds and still shows the APK Download Center (`v1.x`).
- [ ] Verify the **Play Store AAB workflow** compiles `GallerySaverPlugin.class`, passes `jarsigner -verify` and `keytool -printcert`, and excludes `apk-manifest.json` + APK download code.
- [ ] Inspect the **merged `AndroidManifest.xml`** (`android/app/build/intermediates/merged_manifest/`) for unexpected transitive permissions.
- [x] Set `minSdkVersion = 26` in `scripts/configure-android-native.mjs` (preserving `compileSdkVersion = 35`, `targetSdkVersion = 35`).
- [ ] Check **Google Play's target API requirement for August 2027** (Google updates required `targetSdkVersion` annually every August — verify API 36+ requirement well ahead of launch!).
- [x] Configure `android:allowBackup="false"` and cleartext-blocking `network_security_config.xml` in `scripts/configure-android-native.mjs` (pending final Gradle merged-manifest verification).
- [x] **Self-host fonts** (`DM Sans`, `Plus Jakarta Sans`, `JetBrains Mono`) as local WOFF2 files under `public/fonts/` with SIL OFL 1.1 license files (`DM-Sans-OFL.txt`, `Plus-Jakarta-Sans-OFL.txt`, `JetBrains-Mono-OFL.txt`) — no Google Fonts network requests remain (APK manifest checks and user-initiated HTTPS downloads still apply in the web and direct-APK builds).
- [x] Remove unused starter-template direct dependencies (`@google/genai`, `express`, `dotenv`, `@types/express`, `tsx`, `autoprefixer`) from `package.json` and verify `npm install`, `npm ci`, `tsc --noEmit`, `npm run build`, and `npm run build:play` (note: `tsx` remains in `package-lock.json` only as Vite `8.4.6`'s optional peer entry; Android CI verification still pending).

### Phase B — Signing, Legal & Store Assets (Q2 2027)
- [ ] Create your **upload keystore** locally (never commit or share) and back it up offline in an encrypted vault.
- [ ] Configure the 4 GitHub Actions secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and enroll in **Google Play App Signing**.
- [ ] Replace all placeholders in `docs/google-play/PRIVACY_POLICY.md` and `docs/google-play/PLAY_STORE_LISTING.md` (`[YOUR_DEVELOPER_OR_LEGAL_NAME]`, `[YOUR_CONTACT_EMAIL]`, `[COUNTRY_OR_REGION]`, dates, URLs).
- [ ] Host the finalized Privacy Policy at a public HTTPS URL.
- [ ] Produce the `512 × 512` app icon (and Android adaptive launcher icons), `1024 × 500` feature graphic, and 7 real phone screenshots per `docs/google-play/GRAPHIC_ASSET_PLAN.md` (Play Store 4-tab UI, non-personal sample photos).

### Phase C — QA, Closed Testing & Pre-Launch (June–July 2027)
- [ ] Device test on **Android 8–9 (API 26–28)** (runtime `WRITE_EXTERNAL_STORAGE` prompt + `MediaScannerConnection`) and **Android 10–15+ (API 29+)** (zero storage permission Scoped Storage `MediaStore` + Google Photos visibility).
- [ ] Test edge cases: large PNG/WEBP (> 512 KB chunked transfer), 8,192 px / 40 MP clamp, transparent WEBP/PNG, target KB compression, batch ZIP export, invalid dimension errors, clear history/temp data.
- [ ] Upload signed `.aab` to **Internal Testing** and **Closed Testing** in Google Play Console (new personal developer accounts must satisfy Google Play's current tester count / testing window requirements before production access!).
- [ ] Complete **Data Safety**, **Ads declaration (`No ads`)**, **Content Rating (IARC)**, **App Access**, and **Store Listing** forms in Play Console.
- [ ] Review Pre-launch Report (crashes, ANRs, accessibility, layout) and fix any findings.

### Phase D — Go / No-Go & Launch (01–08 August 2027)
- [ ] Confirm final signed `.aab` `versionCode` is strictly higher than all prior uploads and matches `SHA-256` checksum.
- [ ] Submit production release for review early enough to account for Play Store review lead time (typically several days) targeting **08 August 2027**.
- [ ] Confirm staged rollout plan (e.g., 10% → 25% → 50% → 100%) and monitor Android Vitals post-launch.
