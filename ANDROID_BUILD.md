# Building & Publishing the NOVA PIXEL STUDIO Android APK

This web workspace does not include GitHub credentials, a Git remote, Java, or the Android SDK, so the APK cannot be compiled inside this sandbox. The repository already includes a fixed, ready-to-run Capacitor + GitHub Actions pipeline.

## Why the APK Currently Shows "Not built yet"
`public/apk-manifest.json` intentionally stays at `"status": "not_built"` with `"downloadUrl": null` until a real `.apk` is compiled and uploaded. No fake APK or placeholder URL is used.

## Option A — GitHub Actions (Recommended, Zero Local SDK Needed)
1. **Sync this project to GitHub** (create a repository or connect your repo).
2. Enable workflow write permissions in GitHub:
   - **Settings → Actions → General → Workflow permissions → Read and write permissions → Save**.
3. *(Optional for signed Play/release APK)* Add these repository secrets under **Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64` — base64-encoded `.jks` / `.keystore` file
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`
   > If omitted, `build_type: auto` builds an installable **debug-signed** APK automatically so you can install and test immediately on Android.
4. Open **Actions → Build and Publish Android APK → Run workflow**, enter a version (e.g. `1.0.0`), and click **Run workflow**.
5. After the build succeeds, the workflow automatically:
   - Uploads the real `.apk` to a **GitHub Release** (`v1.0.0`)
   - Saves the `.apk` and updated `apk-manifest.json` as workflow artifacts
   - Updates and commits `public/apk-manifest.json` with the real HTTPS download URL, exact file size, SHA-256 checksum, and build date.
6. Redeploy your web app (or set `VITE_APK_MANIFEST_URL` to the raw GitHub URL of `public/apk-manifest.json`) so **Download Android APK** serves the real published APK immediately.

## Option B — Android Studio (Local Build)
```bash
npm install
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npm run android:init
npm run android:sync
npm run android:open
```
In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)** (or **Generate Signed Bundle / APK**). Upload the real `.apk` to your HTTPS host and update `public/apk-manifest.json`.

## Native Android Gallery Saving (`Pictures/NOVA PIXEL STUDIO`)
Both GitHub Actions and `npm run android:sync` automatically run `scripts/configure-android-native.mjs`, which copies `android-native/GallerySaverPlugin.java` into the Capacitor Android project, registers it in `MainActivity.java`, and adds only the legacy `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion="28"`) permission. On Android 10+ (API 29+), resized JPG, JPEG, PNG, and WEBP images save directly through `MediaStore` with zero broad storage permissions so they appear immediately in Google Photos and Gallery apps.

