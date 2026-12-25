# NOVA PIXEL STUDIO — Code-Verified Privacy Audit

- **Application**: NOVA PIXEL STUDIO (`com.novapixelstudio.app`)
- **Version Inspected**: `1.0.0` (source workspace)
- **Audit Scope**: `src/`, `index.html`, `package.json`, `metadata.json`, `capacitor.config.json`, `android-native/GallerySaverPlugin.java`, `scripts/configure-android-native.mjs`, and Capacitor 7's default `AndroidManifest.xml` template.
- **Status**: Draft audit prepared for Google Play review preparation. Does not constitute legal advice.

---

## Summary Table

| Audit Area | Finding | Verification Status |
| --- | --- | --- |
| 1. Image processing location | Local in-device browser/WebView memory (`HTML5 Canvas API`, `JSZip`). No upload endpoint exists in app code. | **Verified** |
| 2. Local image storage | Originals/processed blobs live only in temporary memory unless the user explicitly exports/saves them. Lightweight history **metadata** and theme preference are stored in `localStorage`. On Android, saved photos are written to `Pictures/NOVA PIXEL STUDIO`. | **Verified** |
| 3. Analytics / advertising SDKs | None found in `src/`, `index.html`, `package.json`, or Capacitor 7 Android template dependencies. | **Verified** (with Play/OS caveat below) |
| 4. Personal information collected | App has no login, account registration, profile, contact form, location, camera, microphone, or contacts access. No app-code personal data transmission exists. | **Verified** (standard web request metadata applies to APK manifest/download URLs in non-Play builds or web hosting) |
| 5. Third-party sharing of files/images | No code uploads or shares user photos/files with third parties. | **Verified** |
| 6. Android permissions | `INTERNET` (Capacitor template), `WRITE_EXTERNAL_STORAGE` with `android:maxSdkVersion="28"` (Android 8–9 only), `FileProvider` (`exported="false"`), `android:allowBackup="false"`, and `android:networkSecurityConfig="@xml/network_security_config"` (`cleartextTrafficPermitted="false"`). | **Verified** (generated template; final merged manifest not compiled in this sandbox) |
| 7. External network requests | **No Google Fonts requests** (fonts are self-hosted locally under `public/fonts/`). **Remaining network activity (non-Play web/direct-APK builds):** APK manifest fetch (`/apk-manifest.json` or `VITE_APK_MANIFEST_URL`) and user-triggered APK HTTPS downloads / external GitHub Actions link in APK Download Center. | **Verified** |
| 8. Crash reports / diagnostics | No crash reporting, APM, or telemetry SDK found (no Sentry, Firebase Crashlytics, Bugsnag, etc.). | **Verified** (Google Play / Android OS-level vitals are outside app code) |
| 9. Data deletion & retention | Temporary object URLs are revoked on item removal / clear. Android temp files (`gallery_save_tmp`) are deleted in `finally` / `cancelSession` / `handleOnDestroy`. Users can click **Clear History** or **Clear Temp Data** inside the app. Saved Gallery files remain until deleted by the user. Android Auto Backup is disabled (`android:allowBackup="false"`). | **Verified** |

---

## Detailed Findings

### 1. Image Processing (Local vs. Server)
- **Verified Fact**: All decoding, cropping, rotation, flipping, zooming, resizing (up to 8,192 px / 40 MP), brightness/contrast/saturation/grayscale/blur/sharpen adjustments, background fills, transparency handling, compression (`imageCompressor.ts`), format conversion (`JPG`, `PNG`, `WEBP` from `JPG`, `JPEG`, `PNG`, `WEBP`, `BMP`, `GIF`, `AVIF`), and batch ZIP creation (`JSZip`) execute locally in the client browser / Android WebView via `HTML5 Canvas API`.
- **Verified Fact**: Zero `fetch()`, `XMLHttpRequest`, `WebSocket`, `EventSource`, or `sendBeacon` calls send image blobs, base64 image data, or filenames to any remote server.
- **Verified Fact (Dependency Note)**: `@google/genai`, `express`, `dotenv`, `@types/express`, `tsx`, and `autoprefixer` have been **removed from direct dependencies** in `package.json`. (`metadata.json` still retains the starter-template `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` entry; `tsx` remains only as an optional peer entry of `vite@8.4.6` in `package-lock.json` and is not imported by app code.)

### 2. Local Storage & Temporary Files
- **Verified Fact — In-Memory Queue**: Uploaded files and processed output blobs are held in React state / `URL.createObjectURL()` memory only for the active session and revoked when removed or cleared (`src/hooks/useImageQueue.ts`).
- **Verified Fact — `localStorage` Keys**:
  1. `nova-pixel-studio:history-v1` (`src/hooks/useImageProcessor.ts`): Stores up to **40** lightweight `HistoryEntry` metadata records containing:
     - `id`, `originalName`, `outputName`, `originalWidth`, `originalHeight`, `finalWidth`, `finalHeight`, `originalSize`, `finalSize`, `format`, `presetLabel`, `processedAt`, optional `batchCount`.
     - **Does not store** image pixels, thumbnails, file contents, or EXIF GPS data.
  2. `nova-pixel-studio:theme` (`src/App.tsx`): Stores `'dark'` or `'light'`.
- **Verified Fact — Android Native Temporary Cache**: When exporting large images (`> 512 KB`) on Android, `GallerySaverPlugin.java` creates temporary chunk files under `getCacheDir()/gallery_save_tmp/nps_*.img` solely to stream bytes across the WebView bridge into `MediaStore`, then deletes them in `finally`, `cancelSession()`, and `handleOnDestroy()`.
- **Verified Fact — Android Shared Gallery**: When the user clicks **Download / Save to Gallery**, `GallerySaverPlugin.java` writes the final image (`JPG`, `JPEG`, `PNG`, or `WEBP`) into `Pictures/NOVA PIXEL STUDIO` via Android `MediaStore` (API 29+) or public Pictures dir + `MediaScannerConnection` (API 26–28).
- **Verified Fact — Android Auto Backup Disabled**: Capacitor 7's default template sets `android:allowBackup="true"`, but `scripts/configure-android-native.mjs` idempotently overrides this to `android:allowBackup="false"` in the generated `AndroidManifest.xml`. As a result, Android Auto Backup does not back up app-private `localStorage` (`history-v1` metadata/filenames and theme preference) to cloud backups, while the app's own on-device **History** feature continues to work normally.

### 3. Analytics & Advertising SDKs
- **Verified Fact**: No analytics, attribution, or advertising SDKs exist in `package.json`, `src/`, `index.html`, or Capacitor 7's `app/build.gradle` template.
- Verified runtime imports in `src/` are limited to: `react`, `react-dom/client`, `lucide-react`, `jszip`, and local project modules (plus Capacitor native bridge `GallerySaverPlugin.java` on Android).
- **Unknown / Needs Verification**: If you add Google Analytics, AdMob, Firebase, or third-party SDKs in future versions, the Privacy Policy and Play Data Safety form **must** be updated prior to shipping.

### 4. Personal Information Collection
- **Verified Fact**: The app contains **no** user accounts, sign-in/authentication, name/email/phone inputs, payment flows, contact pickers, GPS/location APIs, camera capture calls, microphone access, or advertising ID queries.
- **Nuance**: Processing history stores the user's **original filename** locally in `localStorage` (e.g., if a user uploads `john-passport-photo.jpg`, that filename string is stored locally until cleared). It is **not** transmitted off the device.
- **Nuance**: Standard HTTP/HTTPS network metadata (such as IP address and User-Agent) is automatically received by external servers **only** when network requests occur (see Section 7).

### 5. Sharing Files or Images with Third Parties
- **Verified Fact**: The app contains no code that transmits, sells, rents, or shares user photos, filenames, or processing history with any third party.

### 6. Android Permissions & Components
Based on Capacitor 7's default `AndroidManifest.xml` template plus `scripts/configure-android-native.mjs`:

| Permission / Component | Source | Purpose |
| --- | --- | --- |
| `android.permission.INTERNET` | Capacitor 7 template | Required for WebView asset loading compatibility and—in the non-Play web/direct-APK edition only—APK Download Center manifest checks and user-initiated HTTPS downloads. Typography loads from bundled local fonts under `public/fonts/`. |
| `android.permission.WRITE_EXTERNAL_STORAGE` (`android:maxSdkVersion="28"`) | `scripts/configure-android-native.mjs` + `GallerySaverPlugin.java` | Requested at runtime **only on Android 8–9 (API 26–28)** so exported images can be saved to `Pictures/NOVA PIXEL STUDIO`. Not requested or granted on Android 10+ (API 29+), which uses Scoped Storage `MediaStore` with zero storage permissions. |
| `androidx.core.content.FileProvider` (`exported="false"`) | Capacitor 7 template | Standard internal Capacitor provider; not exported to other apps. |
| `android:allowBackup="false"` | `scripts/configure-android-native.mjs` (overrides Capacitor 7 template default `"true"`) | Disables Android Auto Backup so app-private `localStorage` history metadata/filenames and theme preference are not copied to OS cloud backups. On-device local **History** remains enabled. |
| `android:networkSecurityConfig="@xml/network_security_config"` | `scripts/configure-android-native.mjs` | Applies `res/xml/network_security_config.xml` with `<base-config cleartextTrafficPermitted="false" />`, blocking unencrypted HTTP traffic at the OS level while keeping HTTPS connections working. |

- **Unknown / Needs Verification**: The final **merged** `AndroidManifest.xml` generated by Gradle (including any transitive AndroidX library permissions) cannot be inspected in this sandbox because Java/Gradle/Android SDK are unavailable here. Inspect `android/app/build/intermediates/merged_manifest/` after a real CI/Android Studio build before submitting to Google Play.
- **Additional Android Configuration & Security Findings**:
  - `minSdkVersion`: Capacitor 7 template `variables.gradle` defaults to `minSdkVersion = 23` (Android 6.0); `scripts/configure-android-native.mjs` idempotently sets `minSdkVersion = 26` (Android 8.0+) while preserving `compileSdkVersion = 35` and `targetSdkVersion = 35`.
  - `file_paths.xml` (**Inspected & Left Unchanged**): Capacitor 7.6.11's default `res/xml/file_paths.xml` defines `<external-path name="my_images" path="." />` and `<cache-path name="my_cache_images" path="." />` behind `androidx.core.content.FileProvider` (`android:exported="false"`, `android:grantUriPermissions="true"`). Inspection confirmed zero references to `FileProvider`, `fileprovider`, or `file_paths` in `src/` or `android-native/`, so there is no active file-sharing exposure risk. Left unchanged to preserve default Capacitor compatibility; narrow these paths if any future feature exposes `content://` URIs via `FileProvider`.
  - `network_security_config.xml` (**Configured**): Generated idempotently by `scripts/configure-android-native.mjs` at `android/app/src/main/res/xml/network_security_config.xml` with `<base-config cleartextTrafficPermitted="false" />` and wired into `<application>` as OS-level defense-in-depth alongside WebView HTTPS settings.
  - `minifyEnabled false`: Capacitor 7 default. If enabling R8/ProGuard shrinking before launch, add explicit keep rules for `GallerySaverPlugin` and Capacitor annotations and re-test on device.

### 7. External Network Requests
- **Verified Fact — Local Self-Hosted Typography**:
  - `DM Sans` (normal `400 700`, italic `400`), `Plus Jakarta Sans` (normal `500 800`), and `JetBrains Mono` (normal `400 600`) are bundled locally as variable **WOFF2** files (`latin` and `latin-ext` subsets, ~225 KB total) under `public/fonts/`, with SIL Open Font License 1.1 files (`DM-Sans-OFL.txt`, `Plus-Jakarta-Sans-OFL.txt`, `JetBrains-Mono-OFL.txt`) and documentation (`public/fonts/README.md`).
  - `src/index.css` declares local `@font-face` rules pointing to `/fonts/*.woff2`, and `index.html` preloads the three primary `latin` WOFF2 files. Fonts load locally without requesting Google Fonts (`fonts.googleapis.com` or `fonts.gstatic.com`).
  - Note: Removing Google Fonts eliminates font-related network calls, **not** all possible network activity (see remaining APK manifest/download behavior below and web-hosting server logs when accessed as a website).
- **Verified Fact — Regular Web/APK Build Only (`IS_PLAY_STORE_BUILD = false`)**:
  - When opening the **APK** tab, `loadManifest()` calls `fetch()` on `CONFIGURED_MANIFEST_URL` (default local `/apk-manifest.json`, or `VITE_APK_MANIFEST_URL` if configured to a remote HTTPS host).
  - If the user taps **Download Android APK**, `downloadApkFile()` performs an HTTPS `GET` to `manifest.downloadUrl` (currently `https://github.com/shubhamsingh33612-sys/NOVA-PIXEL-STUDIO/releases/download/...` in `public/apk-manifest.json`).
  - If the user taps **View GitHub Actions Run**, it opens `manifest.buildRunUrl` externally (`target="_blank"`, `rel="noopener noreferrer"`).
- **Verified Fact — Play Store Production Build (`VITE_PLAY_STORE_BUILD=true` / `.github/workflows/build-android-aab.yml`)**:
  - **External APK downloading, `ApkDownloadCenter`, `apkConfig`, `apkService`, and `dist/apk-manifest.json` are excluded at compile time** via `__PLAY_STORE_BUILD__` and Vite's `exclude-apk-manifest-in-play-build` hook.
  - The regular web/APK build and `public/apk-manifest.json` (`v1.0.0`) remain 100% intact.
- **Verified Fact — Transport Security (`capacitor.config.json`, `scripts/configure-android-native.mjs`, & `apkConfig.ts`)**:
  - OS-level `res/xml/network_security_config.xml` enforces `<base-config cleartextTrafficPermitted="false" />` via `android:networkSecurityConfig="@xml/network_security_config"`, blocking cleartext HTTP while preserving HTTPS connections.
  - `server.androidScheme: "https"`, `server.cleartext: false`, `android.allowMixedContent: false`, `android.webContentsDebuggingEnabled: false`.
  - `isValidApkUrl()` restricts external APK URLs strictly to `https:`.

### 8. Crash Reports & Diagnostics
- **Verified Fact**: No crash reporting, diagnostics, or error-tracking SDK is installed or initialized in `package.json` or `src/`.
- **Unknown / Needs Verification**: Google Play Store / Android OS may collect anonymized crash/ANR diagnostics (Android Vitals) at the platform level according to the user's device and Google account settings.

### 9. Data Deletion & Retention
- **Verified Fact**:
  - Session images and object URLs are retained only in volatile memory until removed or until the app/tab closes.
  - Android temporary cache files (`gallery_save_tmp`) are deleted immediately after save/cancel or when the plugin is destroyed.
  - Local history metadata (`nova-pixel-studio:history-v1`) is capped at **40 entries** and can be deleted at any time via **Clear History** in the **History** tab.
  - **Clear Temp Data** clears queued session images and revokes object URLs.
  - Uninstalling the app or clearing App Storage in Android Settings deletes all app-local `localStorage` data and cache files.
  - Photos explicitly saved to `Pictures/NOVA PIXEL STUDIO` remain on the user's device until deleted by the user via Android Gallery / Google Photos / Files.
- **Verified Fact**: Because no user accounts or developer-hosted databases exist, there is no remote account or cloud copy held by the developer to delete.

---

## Dependency Audit (Completed — Direct Dependencies Cleaned Up)

| Package | Previous Section | Status in Codebase & `package.json` | Lockfile / Notes |
| --- | --- | --- | --- |
| `@google/genai` (`^2.4.0`) | `dependencies` | **Removed from direct dependencies** | Absent from `package.json` and `package-lock.json`. (`metadata.json` still retains starter-template `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`.) |
| `express` (`^4.21.2`) | `dependencies` | **Removed from direct dependencies** | Absent from `package.json` and `package-lock.json`. |
| `dotenv` (`^17.2.3`) | `dependencies` | **Removed from direct dependencies** | Absent from `package.json` and `package-lock.json`. |
| `@types/express` (`^4.17.21`) | `devDependencies` | **Removed from direct dependencies** | Absent from `package.json` and `package-lock.json`. |
| `tsx` (`^4.21.0`) | `devDependencies` | **Removed from direct dependencies** | Absent from `package.json`; remains in `package-lock.json` only as an **optional peer entry** (`peer: true, optional: true`) declared by `vite@8.4.6`. |
| `autoprefixer` (`^10.4.21`) | `devDependencies` | **Removed from direct dependencies** | Absent from `package.json` and `package-lock.json` (`@tailwindcss/vite` v4 uses Lightning CSS internally). |
| `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` (`7.6.11`) | `deps`/`devDeps` | **Retained** (pinned) | Required by Capacitor Android generation & sync. |
| `react`, `react-dom`, `lucide-react`, `jszip`, `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `tailwindcss`, `esbuild`, `typescript`, `@types/react`, `@types/react-dom`, `@types/node` | `deps`/`devDeps` | **Retained** | Required by runtime/build/lint. |

*Lockfile note*: `package-lock.json` was regenerated via `npm install` (130 packages removed) and verified with `npm ci`, `npx tsc --noEmit`, `npm run build`, and `npm run build:play`. Transitive or optional peer packages declared by retained tooling (such as `vite@8.4.6`'s optional `tsx` peer entry) are managed by npm and are **not** claimed to be universally absent. Both `package-lock.json` (used by GitHub Actions `npm ci`) and `bun.lock` are present.

---

## Unknowns / Items Requiring Verification Before August 2027 Launch
1. **Final merged `AndroidManifest.xml`** after a real Gradle build (to confirm zero unexpected transitive permissions and verify applied `allowBackup="false"`, `networkSecurityConfig`, and `minSdkVersion = 26`).
2. **Hosting / CDN server logs** if the web app or `VITE_APK_MANIFEST_URL` is hosted on an external web server.
3. **Legal identity, jurisdiction, contact email, effective date, and public Privacy Policy URL** — must be supplied by the developer before publishing.
