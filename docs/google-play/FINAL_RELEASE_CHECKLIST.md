# NOVA PIXEL STUDIO — Final Play Store Release Checklist (Target: 08 August 2027)

- **App Name**: NOVA PIXEL STUDIO
- **Package ID**: `com.novapixelstudio.app`
- **Source Version**: `1.0.0` (protected `public/apk-manifest.json` remains unchanged at `v1.0.0` debug build)
- **Target Launch Date**: **08 August 2027**
- **Stage**: Preparation only — **nothing pushed to GitHub, nothing published to Google Play, no signing keys generated**.

---

## 1. Completed Preparation Work

- [x] **Pre-release audit fixes**: Dimension validation (blocks blank/zero/negative/invalid sizes, 8,192 px / 40 MP ceiling), WEBP transparency preservation, output MIME verification, accurate quality display, `sanitizeFilename()`, HTTPS-only APK URL validation, `GallerySaverPlugin.executeIo()`.
- [x] **Play Store build separation (strict)**: `VITE_PLAY_STORE_BUILD=true` is the sole switch (`src/config/buildConfig.ts`, `vite.config.ts`). `npm run build:play` excludes `ApkDownloadCenter`, `apkConfig`, `apkService`, and `dist/apk-manifest.json` and renders a 4-column `BottomNav` (`Home`, `Studio`, `Batch`, `History`). Regular `npm run build` retains the 5-column `BottomNav` and full APK Download Center.
- [x] **Separate CI workflows**: `.github/workflows/build-android-apk.yml` (regular APK build, `11/11` `run:` blocks pass `bash -n`) and `.github/workflows/build-android-aab.yml` (Play Store signed AAB build, `permissions: contents: read`, post-sync `apk-manifest.json` guard, `10/10` `run:` blocks pass `bash -n`).
- [x] **Android native configuration & security hardening**: `scripts/configure-android-native.mjs` idempotently copies/registers `GallerySaverPlugin.java`, scopes `WRITE_EXTERNAL_STORAGE` to `android:maxSdkVersion="28"`, sets `minSdkVersion = 26` (`compileSdkVersion = 35`, `targetSdkVersion = 35`), sets `android:allowBackup="false"` (preserving on-device local History), and writes/applies `res/xml/network_security_config.xml` (`<base-config cleartextTrafficPermitted="false" />`). `file_paths.xml` was inspected and left unchanged (`FileProvider` is `exported="false"` with zero app/plugin references).
- [x] **Android release signing script**: `scripts/configure-android-signing.mjs` configures env-var / untracked `key.properties` signing, monotonic `versionCode` validation (`major*10000+minor*100+patch` with explicit override support), and a `bundleRelease` / `signReleaseBundle` fail-fast guard.
- [x] **Self-hosted offline typography**: `DM Sans` (normal `400 700`, italic `400`), `JetBrains Mono` (`400 600`), and `Plus Jakarta Sans` (`500 800`) bundled as `latin` + `latin-ext` WOFF2 files under `public/fonts/` (~225 KB) with SIL OFL 1.1 license files (`DM-Sans-OFL.txt`, `JetBrains-Mono-OFL.txt`, `Plus-Jakarta-Sans-OFL.txt`) and `public/fonts/README.md`. Zero requests to `fonts.googleapis.com` or `fonts.gstatic.com` remain in `index.html`, `src/`, or `dist/`.
- [x] **Direct dependency cleanup**: Removed `@google/genai`, `express`, `dotenv`, `@types/express`, `tsx`, and `autoprefixer` from `package.json`; regenerated `package-lock.json` and verified `npm ci`, `tsc --noEmit`, `npm run build`, and `npm run build:play`. (`tsx` remains in `package-lock.json` only as an optional peer entry declared by `vite@8.4.6`.)
- [x] **Google Play documentation aligned**: `PRIVACY_AUDIT.md`, `PRIVACY_POLICY.md`, `PLAY_STORE_LISTING.md`, and `PLAY_STORE_LAUNCH_PLAN.md` updated to reflect self-hosted fonts, `android:allowBackup="false"`, `network_security_config.xml`, `minSdkVersion = 26`, and removed direct dependencies.
- [x] **Primary store graphics generated**:
  - `docs/google-play/assets/app-icon-512x512.png` (`512 × 512 px`, 8-bit/channel sRGB / 24-bit RGB PNG, no alpha, `229,636 bytes`, full-bleed square matching `Header.tsx` emblem).
  - `docs/google-play/assets/feature-graphic-1024x500.png` (`1024 × 500 px`, 8-bit/channel sRGB / 24-bit RGB PNG, no alpha, `506,447 bytes`, white & Electric Blue `#2563EB` / Light Blue `#60A5FA` glassmorphic banner with zero fake UI screenshots).

---

## 2. Store Graphics Status

| Asset | File / Status | Dimensions & Format | Notes |
| --- | --- | --- | --- |
| App Icon | **CREATED** — `docs/google-play/assets/app-icon-512x512.png` | `512 × 512 px`, 24-bit RGB PNG (no alpha), `229,636 B` | Full square, no rounded corners or drop shadow, centered safe zone. Also update Android adaptive launcher mipmaps (`ic_launcher*`) before Play release if desired. |
| Feature Graphic | **CREATED** — `docs/google-play/assets/feature-graphic-1024x500.png` | `1024 × 500 px`, 24-bit RGB PNG (no alpha), `506,447 B` | Crisp glassmorphic design, brand emblem, title & tagline, zero fake app screenshots. |
| Phone Screenshots (2–8 required, 6–8 recommended) | **NOT CREATED (BLOCKED)** | `1080 × 1920 px` (`9:16`), JPEG or 24-bit PNG (no alpha) | Must be captured from the **actual compiled Play Store build** (4-tab `BottomNav`, non-personal sample photos). Follow storyboard in `GRAPHIC_ASSET_PLAN.md`. |
| Tablet Screenshots *(optional)* | **NOT CREATED** | `1200 × 1920` or `1920 × 1200` | Optional for 7-inch / 10-inch Play Console slots. |
| Promo Video *(optional)* | **NOT CREATED** | YouTube URL | Optional 30–60 s real screen recording. |

---

## 3. Remaining Developer Information & Legal Placeholders

Replace every placeholder below before hosting `PRIVACY_POLICY.md` or submitting to Play Console. **Do not publish bracketed text.**

| Placeholder | Where Used | What You Must Supply |
| --- | --- | --- |
| `[YOUR_DEVELOPER_OR_LEGAL_NAME]` | `PRIVACY_POLICY.md`, `PLAY_STORE_LISTING.md` | Legal developer name, sole proprietor name, or registered entity matching your Google Play developer account. |
| `[YOUR_CONTACT_EMAIL]` | `PRIVACY_POLICY.md`, `PLAY_STORE_LISTING.md` | Active public support & privacy contact email address. |
| `[PRIVACY_POLICY_URL]` | `PRIVACY_POLICY.md`, `PLAY_STORE_LISTING.md` | Live, public, non-password-protected HTTPS URL hosting the finalized Privacy Policy. |
| `[EFFECTIVE_DATE]` | `PRIVACY_POLICY.md` | Date the published policy takes effect. |
| `[LAST_UPDATED_DATE]` | `PRIVACY_POLICY.md` | Date of the most recent revision. |
| `[COUNTRY_OR_REGION]` | `PRIVACY_POLICY.md` | Jurisdiction/country for contact & children's privacy age reference. |
| `[WEB_HOSTING_PROVIDER_IF_APPLICABLE]` | `PRIVACY_POLICY.md` | Hosting/CDN provider name for the web version (or note if not applicable). |
| `[YOUR_WEBSITE_URL]` | `PLAY_STORE_LISTING.md` *(optional)* | Public website URL for the Play Console listing (leave blank in Play Console if none). |

### Final Data Safety Questionnaire Draft (Verified App Behavior)
- **Data collected by app code**: **No** — no accounts, login, personal inputs, location, camera, microphone, contacts, ad IDs, analytics, ads, or crash-reporting SDKs. Photos and processing history stay locally on-device (`localStorage` capped at 40 metadata records, zero pixel data).
- **Data shared with third parties**: **No** — no code transmits, sells, or shares user photos or metadata.
- **Fonts**: Self-hosted WOFF2 under `public/fonts/` — zero Google Fonts network requests.
- **Remaining network activity nuance**: Web and direct-APK builds (`IS_PLAY_STORE_BUILD=false`) can fetch `/apk-manifest.json` (or configured `VITE_APK_MANIFEST_URL`) and initiate user-triggered HTTPS APK downloads / GitHub Actions links. The Play Store AAB build excludes those features. Web hosting servers (if used) may record standard HTTP access logs.
- **Encryption in transit**: **Yes** — OS-level `network_security_config.xml` (`cleartextTrafficPermitted="false"`), WebView `androidScheme: "https"`, `cleartext: false`, `allowMixedContent: false`, and `https:`-only `isValidApkUrl()`.
- **Backup**: `android:allowBackup="false"` disables Android Auto Backup of app-private `localStorage` data (on-device History still works).
- **Ads declaration**: **No, my app does not contain ads.**
- **Data deletion**: Users can run **Clear History**, **Clear Temp Data**, clear Android App Storage, or uninstall; email correspondence deletion requests go to `[YOUR_CONTACT_EMAIL]`.
- *Pre-submission check*: Confirm no third-party SDKs or transitive permissions were added in the final Gradle **merged `AndroidManifest.xml`**.

---

## 4. Android & Google Play Compatibility Checklist

| Requirement | Current State | Status | Action Required |
| --- | --- | --- | --- |
| **Android API 26+ (`minSdkVersion`)** | `scripts/configure-android-native.mjs` sets `minSdkVersion = 26` (Android 8.0+) in `variables.gradle`. | **VERIFIED** (template gen) / **NOT VERIFIED** (device) | Test install & launch on Android 8.0–9.0 device/emulator. |
| **Gallery Saving — Android 8–9 (API 26–28)** | `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion="28"`) + runtime permission callback + `Pictures/NOVA PIXEL STUDIO` + `MediaScannerConnection`. | **VERIFIED** (source/manifest) / **NOT VERIFIED** (device) | Test grant/deny/re-prompt + Gallery visibility on API 26–28. |
| **Gallery Saving — Android 10+ (API 29+)** | Scoped Storage `MediaStore` (`RELATIVE_PATH` + `IS_PENDING`), zero storage permissions requested. | **VERIFIED** (source/manifest) / **NOT VERIFIED** (device) | Test small & >512 KB chunked exports + Google Photos visibility on API 29–35+. |
| **Android 15+ (API 35) Edge-to-Edge** | `viewport-fit=cover` in `index.html`, `pt-safe` / `pb-safe` / `pb-mobile-nav` CSS safe-area helpers in `src/index.css`. | **NOT VERIFIED** (device) | Inspect header, BottomNav, toast, and modals under gesture nav & 3-button nav on Android 15 (enforced edge-to-edge for `targetSdk 35+`). |
| **Android 16+ (API 36) Compatibility** | Not tested; Capacitor 7 template targets API 35. | **NOT VERIFIED** (future OS) | Test on Android 16 emulator/device and verify edge-to-edge, predictive back, and storage behavior before launch. |
| **Target SDK Requirement (08 August 2027)** | Currently `compileSdkVersion = 35`, `targetSdkVersion = 35`. **Do NOT assume API 35 will satisfy August 2027 Play rules.** | **ACTION REQUIRED** (recheck 2026/2027) | Recheck Google Play's annual target API policy ahead of **08 August 2027** (API 36+ will likely be required; upgrade Capacitor/AGP if needed and retest). |
| **Capacitor `7.6.11` Compatibility** | Pinned `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` = `7.6.11`; `npx cap add/sync android` succeeded; generates `gradle-8.11.1-all.zip` (Java 21). | **VERIFIED** (CLI/sync) / **NOT VERIFIED** (Gradle build) | Confirm clean Gradle build in GitHub Actions and recheck Capacitor 8 / AGP updates if API 36+ is needed. |
| **64-bit ARM (`arm64-v8a`) Support** | Pure web + Java Capacitor app; no custom native C/C++ `.so` libraries in `android-native/`. | **VERIFIED** (source) / **NOT VERIFIED** (AAB inspect) | Inspect final AAB ABIs / 16 KB page-size alignment check in Play Console pre-launch report (required for native libs if any transitive deps include `.so` files). |
| **Permissions & Merged Manifest** | Template manifest has only `INTERNET`, `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion="28"`), `FileProvider` (`exported="false"`), `allowBackup="false"`, `networkSecurityConfig`. | **VERIFIED** (template) / **NOT VERIFIED** (merged) | Inspect `android/app/build/intermediates/merged_manifest/` after a real Gradle CI build for zero unexpected transitive permissions. |
| **Signed AAB Verification** | `build-android-aab.yml` checks `BundleConfig.pb`, `META-INF/*.{RSA,EC,DSA,SF}`, `jarsigner -verify`, `keytool -printcert`, and generates SHA-256 + `aab-metadata.json`. | **NOT VERIFIED** (no JDK/secrets here) | Run AAB workflow in GitHub Actions once the 4 signing secrets are configured. |

---

## 5. Final Feature QA Matrix

| # | Feature Area | Source / Build Check | Runtime / Device Check | Overall Status | Key Checks Still Needed on Device |
| --- | --- | --- | --- | --- | --- |
| 1 | Photo upload (`UploadArea.tsx`) | Verified (`accept=` types, queue hooks) | Not run | **NOT VERIFIED** | Android system photo picker / file chooser, multi-select, invalid file rejection. |
| 2 | Resize & presets (`PresetSelector.tsx`, `presets.ts`) | Verified (build & `tsc`) | Not run | **NOT VERIFIED** | All Identity, Social, Print, and Web presets render and apply exact px/mm/cm/in targets. |
| 3 | Custom dimensions & DPI (`DimensionEditor.tsx`) | Verified (validation, aspect lock, Fill/Fit/Stretch) | Not run | **NOT VERIFIED** | Blank/zero/negative/over-limit error banner; DPI conversion (`72–600`). |
| 4 | Crop, rotate & editing (`ImageEditor.tsx`) | Verified (build & `tsc`) | Not run | **NOT VERIFIED** | Touch drag/zoom, 90° rotate, flip H/V, brightness/contrast/saturation/grayscale/blur/sharpen, background fill. |
| 5 | Compression & target file size (`CompressionPanel.tsx`, `imageCompressor.ts`) | Verified (build & MIME normalization) | Not run | **NOT VERIFIED** | Small/Medium/High presets, slider, target KB/MB loop accuracy on real photos. |
| 6 | JPG, PNG & WEBP conversion (`FormatSelector.tsx`, `imageConverter.ts`) | Verified (MIME check, transparency helper) | Not run | **NOT VERIFIED** | Transparency checkerboard & alpha preserved on PNG/WEBP; accurate quality readout. |
| 7 | Batch processing & ZIP export (`BatchProcessor.tsx`, `zipService.ts`) | Verified (`JSZip`, `sanitizeFilename()`) | Not run | **NOT VERIFIED** | Multi-photo progress/retry, ZIP save/extract on Android Files app. |
| 8 | Gallery saving (`DownloadPanel.tsx`, `gallerySaveService.ts`, `GallerySaverPlugin.java`) | Verified (26 bridge refs, `executeIo()`, Scoped Storage + legacy paths) | Not run | **BLOCKED** (needs Gradle build & device) | Save JPG/PNG/WEBP `<512 KB` and `>512 KB` chunked transfers on API 26–28 & API 29+. |
| 9 | Preview & history (`PreviewPanel.tsx`, `HistoryPanel.tsx`, `localStorage`) | Verified (`nova-pixel-studio:history-v1`, 40-item cap) | Not run | **NOT VERIFIED** | Before/after preview, Clear History, Clear Temp Data, persistence across app restart (`allowBackup="false"`). |
| 10 | Light & dark themes (`App.tsx`, `index.css`) | Verified (`nova-pixel-studio:theme`, Tailwind v4 `@custom-variant dark`) | Not run | **NOT VERIFIED** | Contrast, status bar readability, persistence across restart. |
| 11 | Responsive Android navigation (`Header.tsx`, `BottomNav.tsx`) | Verified (4-col Play vs 5-col regular build) | Not run | **NOT VERIFIED** | 360–412 px phones, tablets, Android 15+ gesture bar safe areas. |
| 12 | Offline font loading (`public/fonts/`, `index.css`, `index.html`) | Verified (8 WOFF2 + 3 OFL files in `dist/` & synced Android assets, zero Google Fonts URLs) | Not run | **NOT VERIFIED** | Launch Android app in Airplane Mode and confirm `DM Sans`, `Plus Jakarta Sans`, and `JetBrains Mono` render cleanly. |
| 13 | Error handling & large images (8,192 px / 40 MP) | Verified (`tsc`, build, chunked save path) | Not run | **NOT VERIFIED** | OOM stability near 8,192 px / 40 MP on low-RAM Android devices; corrupted/empty file error messaging. |

---

## 6. Signing & GitHub Actions Security Checklist

### Required Secrets (Configure Only in GitHub → Settings → Secrets and variables → Actions)
Never generate, commit, print, or share secret values.

- [ ] `ANDROID_KEYSTORE_BASE64` — Base64-encoded upload keystore (`.jks`) created offline and backed up securely in an encrypted vault.
- [ ] `ANDROID_KEYSTORE_PASSWORD` — Keystore password.
- [ ] `ANDROID_KEY_ALIAS` — Upload key alias inside the keystore.
- [ ] `ANDROID_KEY_PASSWORD` — Upload key password.
- [ ] Enroll the app in **Google Play App Signing** in Play Console (upload key signs the `.aab`; Google holds the app signing key).

### Separate Workflow Execution Rules
- **Regular APK workflow** (`.github/workflows/build-android-apk.yml`):
  - Remains the regular direct-download APK build (`VITE_PLAY_STORE_BUILD` unset, includes APK Download Center and `public/apk-manifest.json`).
  - *Before running*: Approve syncing latest repo changes to GitHub; pick `version` and `build_type` (`debug`, `release`, or `auto`). Note: publishing commits an updated `public/apk-manifest.json` on the default branch.
- **Play Store AAB workflow** (`.github/workflows/build-android-aab.yml`):
  - Separate Play Store release build (`VITE_PLAY_STORE_BUILD: "true"`, excludes APK Download Center and `apk-manifest.json`, `permissions: contents: read`, uploads artifact only — does **not** publish a GitHub Release or push commits).
  - *Before running*: (1) Approve syncing latest repo changes to GitHub, (2) add all 4 signing secrets above, (3) confirm `version` and `version_code` are strictly higher than any prior Play upload, (4) inspect `GallerySaverPlugin.class`, `jarsigner -verify`, `keytool -printcert`, SHA-256 checksum, and merged `AndroidManifest.xml` after completion.

---

## 7. Play Console Preparation & Final Launch-Day Checks (08 August 2027)

### Remaining Launch Blockers (Must Clear Before Submission)
1. **GitHub Actions CI build & verification** (blocked until you approve pushing/syncing and add the 4 signing secrets for AAB).
2. **Real Play Store phone screenshots** (2–8 captures at `1080 × 1920` from the compiled 4-tab Play Store build).
3. **Developer legal/identity placeholders** filled in + Privacy Policy hosted over public HTTPS.
4. **Physical Android device testing** (API 26–28, API 29–34, API 35+, Airplane Mode fonts, Gallery save, >512 KB chunked export, batch ZIP, edge-to-edge UI).
5. **Merged `AndroidManifest.xml` inspection** & **Play target API level recheck for August 2027** (API 36+ likely required).

### Play Console Setup
- [ ] Create app (`com.novapixelstudio.app`), enroll in **Google Play App Signing**.
- [ ] Upload `app-icon-512x512.png`, `feature-graphic-1024x500.png`, and 6–8 verified phone screenshots.
- [ ] Enter finalized listing text from `PLAY_STORE_LISTING.md`, support email, website (optional), and HTTPS Privacy Policy URL.
- [ ] Complete **Data Safety**, **Ads (`No ads`)**, **Content Rating (IARC)**, and **App Access** (no login required).
- [ ] Complete **Internal Testing** and **Closed Testing** requirements (verify Play's current tester count / window rules for your developer account type).
- [ ] Review Play Console **Pre-launch Report** (crashes, ANRs, accessibility, 16 KB page-size/ABI checks) and resolve any issues.

### Launch-Day Go / No-Go (08 August 2027)
- [ ] Confirm final signed `.aab` matches verified `SHA-256` checksum and has strictly higher `versionCode`.
- [ ] Confirm Play Store review approval ahead of **08 August 2027** (submit early for review lead time).
- [ ] Start staged rollout (e.g., `10% → 25% → 50% → 100%`) and monitor **Android Vitals** (crash rate, ANR rate, user reviews).
