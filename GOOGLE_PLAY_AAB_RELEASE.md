# Google Play Store Release AAB & Signing Guide

This guide covers building a **signed production Android App Bundle (`.aab`)** for **NOVA PIXEL STUDIO** (`com.novapixelstudio.app`) using **Google Play App Signing**.

> The existing **Build and Publish Android APK** workflow (`.github/workflows/build-android-apk.yml`) and `public/apk-manifest.json` (`v1.0.0`) remain completely unchanged and separate.

## 1. Required GitHub Actions Signing Secrets (Exact 4)

Configure these four secrets in your GitHub repository under:
**Settings → Secrets and variables → Actions → New repository secret**

| Secret Name | What to Store | Notes |
| --- | --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded contents of your **upload keystore** (`.jks` or `.keystore`) | Encode the file locally; never commit the keystore or `.b64` file. |
| `ANDROID_KEYSTORE_PASSWORD` | Password for the upload keystore | Never print or paste into code or chat. |
| `ANDROID_KEY_ALIAS` | Alias name of the upload key inside the keystore | Example naming: `upload` (use your actual alias). |
| `ANDROID_KEY_PASSWORD` | Password for the upload key alias | Must match the key password (for PKCS12 keystores this matches the store password). |

The AAB workflow validates all four secrets before decoding the keystore or invoking Gradle. If any secret is missing, the workflow fails immediately and lists the missing secret name(s) without printing any credential values.

## 2. Google Play App Signing (Upload Key Setup)

1. Generate a **dedicated upload keystore** locally on a trusted machine (do **not** run this inside a shared CI repo or commit the output):
   ```bash
   keytool -genkeypair -v -storetype PKCS12 \
     -keystore upload-keystore.jks \
     -keyalg RSA -keysize 2048 -validity 10000 \
     -alias upload
   ```
2. **Back up** `upload-keystore.jks` and its passwords in a secure offline password manager / encrypted vault.
3. Base64-encode the keystore locally (do not commit the encoded output):
   - **macOS / Linux**:
     ```bash
     base64 -i upload-keystore.jks | tr -d '\n' > upload-keystore.jks.b64
     ```
   - **Windows PowerShell**:
     ```powershell
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("upload-keystore.jks")) | Set-Content -NoNewline upload-keystore.jks.b64
     ```
4. Paste the contents of `upload-keystore.jks.b64` into `ANDROID_KEYSTORE_BASE64`, and set the other three secrets (`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`). Then delete the temporary `.b64` file locally.
5. In **Google Play Console**, enable **Google Play App Signing** when creating the app release (recommended / required for new Play apps). Google manages the final **App Signing Key**, and this workflow signs the `.aab` with your **Upload Key**.

## 3. Versioning & `versionCode`

Every upload to Google Play must have a **strictly higher `versionCode`** than the previous upload (`1` to `2100000000`).

- **Automatic formula** (default, matching the APK workflow):
  `versionCode = major * 10000 + minor * 100 + patch`
  - `1.0.0` → `10000`
  - `1.0.1` → `10001`
  - `1.1.0` → `10100`
  - `2.0.0` → `20000`
  *(Enforces `minor < 100` and `patch < 100` so codes never collide.)*
- **Manual override** (for re-uploading a fix with the same `versionName`):
  Pass the optional `version_code` input in GitHub Actions (or `ANDROID_VERSION_CODE` locally). It must be an integer between `1` and `2100000000` and strictly greater than any previously uploaded Play Store `versionCode`.

## 4. Building a Signed Release AAB via GitHub Actions

1. Once you decide to sync this repo to GitHub, confirm all four secrets above are set.
2. Open **Actions → Build Signed Android AAB (Google Play) → Run workflow**.
3. Enter:
   - `version` (e.g. `1.0.0` or `1.0.1`)
   - `version_code` (optional override; leave empty for auto calculation)
   - `release_notes` (optional; stored inside `aab-metadata.json` artifact only)
4. The workflow:
   - Validates all four signing secrets without printing values
   - Runs `npm ci`, builds the web app with `APP_VERSION`, runs `npx cap sync android`, `scripts/configure-android-native.mjs`, and `scripts/configure-android-signing.mjs`
   - Decodes the upload keystore with `umask 077` and verifies alias integrity via `keytool -list -storepass:env`
   - Runs `./gradlew bundleRelease --no-daemon` (signing credentials passed via environment variables, never CLI arguments)
   - Verifies `GallerySaverPlugin.class` compiled
   - Verifies the `.aab` contains `BundleConfig.pb`, `base/manifest/AndroidManifest.xml`, and `META-INF` signature files, passes `jarsigner -verify` (`jar verified.`) and `keytool -printcert -jarfile`
   - Generates `<aab>.sha256` and `aab-metadata.json`
   - Always deletes the temporary keystore (`shred -u` / `rm -f` under `if: always()`)
   - Uploads the `.aab`, `.sha256`, and `aab-metadata.json` as a private **workflow artifact** (30-day retention). It does **not** publish a GitHub Release or modify `public/apk-manifest.json`.
5. Download the artifact from the completed workflow run, verify the SHA-256 checksum locally, and upload the `.aab` to **Google Play Console** (Internal Testing first, then Production).

## 5. Local Signed AAB Build (Android Studio / Gradle)

You can configure signing locally in either of two ways:

1. **Environment variables** (preferred):
   - `ANDROID_KEYSTORE_PATH` (absolute path or path relative to `android/`)
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`
   - Optional: `APP_VERSION`, `ANDROID_VERSION_CODE`
2. **Untracked `android/key.properties`** (ignored by `.gitignore`):
   ```properties
   storeFile=/absolute/path/to/upload-keystore.jks
   storePassword=YOUR_KEYSTORE_PASSWORD
   keyAlias=YOUR_KEY_ALIAS
   keyPassword=YOUR_KEY_PASSWORD
   ```

Then run:
```bash
npm run android:init   # only if android/ does not exist yet
npm run android:sync
cd android && ./gradlew bundleRelease
```

`configure-android-signing.mjs` includes a `taskGraph.whenReady` guard so `bundleRelease` fails immediately with a clear error if signing credentials or the keystore file are missing.

## 6. Security Checklist
- Never commit `*.jks`, `*.keystore`, `*.b64`, `key.properties`, `signing.properties`, `*.aab`, or `*.apk` (all ignored in `.gitignore`).
- Never print signing passwords, aliases, or key material in CI logs.
- Keep `android/app/upload-keystore.jks` backed up offline; if lost, you must request an **upload key reset** through Google Play Console (possible specifically because Google Play App Signing is enabled).
