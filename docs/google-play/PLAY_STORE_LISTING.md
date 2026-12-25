# Google Play Store Listing Package — NOVA PIXEL STUDIO

> **DRAFT FOR PLAY CONSOLE PREPARATION.**  
> Replace bracketed placeholders (`[YOUR_CONTACT_EMAIL]`, `[YOUR_DEVELOPER_OR_LEGAL_NAME]`, `[PRIVACY_POLICY_URL]`) with real details before submitting. Do **not** publish placeholder text.

---

## 1. Core Store Listing Metadata

- **App Name** *(max 30 chars)*: `NOVA PIXEL STUDIO` *(17 chars)*
- **Short Description** *(max 80 chars)*:
  `Resize, edit, compress & convert photos locally with batch ZIP export.` *(70 chars)*
- **Primary Category Recommendation**: **Photography**
  - *Alternative if preferred*: **Tools** (Photography fits image resizer/editor discovery best on Google Play).
- **Suggested Google Play Tags** *(choose up to 5 matching tags available in Play Console)*:
  1. Photo editor
  2. Photography
  3. Image resizer / Photo tools *(select closest available Play Console tag)*
  4. Utilities / Tools
  5. Productivity
- **Contact Email Placeholder**: `[YOUR_CONTACT_EMAIL]`
- **Privacy Policy URL Placeholder**: `[PRIVACY_POLICY_URL]`
- **Website Placeholder** *(optional)*: `[YOUR_WEBSITE_URL]`

---

## 2. Full Description *(max 4,000 chars — strictly factual features)*

**NOVA PIXEL STUDIO** is a fast, clean, mobile-first photo resizer, editor, compressor, and format converter built to run directly on your device—no cloud photo uploads, no sign-up required.

Whether you need exact passport or ID photo dimensions, crisp social media frames, print sheets at 300 DPI, or a compressed batch of images ready for web portals, NOVA PIXEL STUDIO keeps the workflow simple:

**Select Photos → Choose Preset or Dimensions → Resize → Save to Gallery or ZIP**

### Key Features

**• 37 Ready-to-Use Size Presets**
- **Identity Photos** *(with regional reference variants)*: Passport Photo (India, US, UK, EU, Canada, Australia, ICAO), Visa Photo, PAN Card Photo, Aadhaar Photo, Driving Licence Photo, ID Card, Student ID, Job Application, and Resume Photo. *(Always verify latest official authority specifications before submitting.)*
- **Social Media**: Instagram Square (1:1), Portrait (4:5), Story (9:16), YouTube Thumbnail, Channel Art & Profile, Facebook Post & Cover, WhatsApp DP, LinkedIn Profile & Banner, and X/Twitter Post.
- **Documents & Print**: A4, A5, A6, Letter, Legal, 4×6 in, 5×7 in, and 8×10 in at your selected DPI.
- **Web & Digital**: Thumbnails (Small, Medium, Large), Website Banner, Logo, E-commerce Product Image (1200×1200), App Icon (512×512), and Favicon (64×64).

**• Exact Dimensions & Units**
- Custom width and height in **px, mm, cm, or in**
- Selectable **DPI** presets (72, 96, 150, 200, 300, 600 DPI)
- Aspect-ratio lock and inline dimension validation
- High-resolution output support up to **8,192 px** per side (40 MP safety cap)
- Fit modes: **Fill**, **Fit**, and **Stretch**

**• Built-In Photo Editor**
- Crop, rotate (90° steps), flip horizontal/vertical, and zoom (1×–3×)
- Adjust brightness, contrast, saturation, grayscale, blur, and sharpen
- Custom background color fill or preserve **transparent background** for PNG & WEBP
- Live preview and before/after comparison

**• Compression & Target File Size**
- Quick presets: **Small File (55%)**, **Medium File (75%)**, **High Quality (90%)**, or custom quality slider
- **Target File Size mode**: automatically tunes JPG/WEBP quality to aim for your requested **KB** or **MB** limit

**• Format Conversion**
- Open **JPG, JPEG, PNG, WEBP, BMP, GIF, and AVIF** images
- Convert and export to **JPG, PNG, or WEBP** with MIME verification and transparency preservation where supported

**• Batch Processing & Export**
- Process multiple images in one queue with per-item progress and retry controls
- Custom filenames and prefixes with safe filename sanitization
- Save resized photos directly to your Android Gallery (**`Pictures/NOVA PIXEL STUDIO`**) so they appear in Gallery and Google Photos
- Download all processed images together as a **ZIP** archive

**• Privacy-First Local Processing**
- All cropping, resizing, editing, compression, conversion, and ZIP archiving run locally on your device—no photos are uploaded to external servers
- View lightweight processing history metadata (filename, dimensions, sizes, format, time) and clear history or temporary session data anytime
- Light and dark mode interface designed for comfortable one-hand mobile use

*Note: Official passport, visa, and ID photo rules vary by country and portal and may change over time. Always confirm exact requirements with the issuing authority before submission.*

---

## 3. Developer Description Draft

`[YOUR_DEVELOPER_OR_LEGAL_NAME]` builds practical, privacy-focused mobile and web utilities designed for fast everyday photo and document workflows. For questions or support, reach out at `[YOUR_CONTACT_EMAIL]`.

---

## 4. Privacy Policy Page Content

Host the finalized contents of `docs/google-play/PRIVACY_POLICY.md` as a public, non-password-protected HTTPS webpage (no PDF-only link required, plain responsive HTML works best) and paste that URL into:
- **Play Console → App content → Privacy policy**
- *(Optional)* Link it from your app's App Information screen in a future update.

Ensure every bracketed placeholder is replaced before hosting.

---

## 5. Google Play Data Safety Questionnaire Draft

> Answer strictly based on **verified code** and update this form if you add any SDKs (analytics, ads, crash reporting, AI/cloud APIs) or change `android:allowBackup`.

### Core Question
- **Does your app collect or share any of the required user data types?**
  - **Recommended Draft Answer**: **No** *(for app-controlled data collection/sharing)* — **with an important check before finalizing:**
    - In the inspected source code, the app does **not** send photos, filenames, history, personal info, identifiers, location, or diagnostics to developer servers, and contains **no** analytics/ads/crash SDKs.
    - **Before selecting "No"**, review these three Google Play nuances:
      1. **Fonts & Remaining Network Requests**: `DM Sans`, `Plus Jakarta Sans`, and `JetBrains Mono` are now self-hosted locally as WOFF2 files under `public/fonts/` (SIL OFL 1.1) and do **not** send requests to Google Fonts. However, in the separate web and direct-APK builds, any **remote APK manifest/download host** (or web server serving the app) receives standard HTTP request data (e.g., IP address) when contacted.
      2. **Android Auto Backup**: `scripts/configure-android-native.mjs` sets `android:allowBackup="false"` on the generated Android manifest, disabling Android Auto Backup for app-private `localStorage` metadata (while on-device local History remains enabled). Confirm the final merged manifest after a Gradle build.
      3. **Host/Platform logs**: Check whether any custom `VITE_APK_MANIFEST_URL` backend or web host logs IP addresses or analytics.
  - **If you want the most conservative disclosure** (only if remote manifest requests or hosting/SDK changes are deemed reportable in the future): mark **App info and performance** or **Device or other IDs** only if an SDK actually collects them — do **not** declare data types your app does not collect.

### Follow-Up Questions (If Applicable)
- **Is all user data collected by your app encrypted in transit?**
  - **Yes** — `capacitor.config.json` enforces `androidScheme: "https"`, `cleartext: false`, `allowMixedContent: false`, and `isValidApkUrl()` allows `https:` only for external URLs.
- **Do you provide a way for users to request that their data be deleted?**
  - Not applicable if no data is collected/stored on developer servers; in-app **Clear History**, **Clear Temp Data**, and uninstalling remove all local app data. (For support emails, mention email deletion requests in your Privacy Policy.)
- **Are you using any third-party SDKs that collect data?**
  - None in current source (`@google/genai`, `express`, `dotenv`, `@types/express`, `tsx`, and `autoprefixer` have been removed from direct dependencies in `package.json`).

---

## 6. Ads Declaration Recommendation

- **Does your app contain ads?**
  - **Recommended Answer**: **No, my app does not contain ads.**
- **Basis**: Verified zero ad SDKs (no AdMob, Unity Ads, Meta Audience Network, AppLovin, etc.) in `package.json`, `src/`, `index.html`, or Capacitor 7 Android dependencies.

---

## 7. Content Rating (IARC) Preparation Notes

- **Category in IARC questionnaire**: **Utility, Productivity, Communication, or Other** (or closest utility/tool option).
- **Expected answers (verify carefully in Play Console)**:
  - **Violence / Sexual content / Profanity / Drugs / Gambling**: **No** (general-purpose image utility; users process their own photos locally).
  - **User-generated content shared publicly between users / chat / social interaction**: **No** (no sharing/posting/messaging platform exists inside the app).
  - **Digital purchases / in-app purchases / loot boxes**: **No** (no billing SDK or monetization present).
  - **Location sharing**: **No** (no location permission or geolocation code).
  - **Web browser / unrestricted web access**: **No** (the app does not act as a general-purpose web browser; it only renders its own bundled UI plus optional external link to release logs).
- **Expected rating**: Likely **Everyone (PEGI 3 / USK 0 / IARC 3+)** depending on regional questionnaires. Final rating is issued by IARC inside Play Console.

---

## 8. Pre-Submission Policy Check (Status)

- **In-App APK Download Tab (`ApkDownloadCenter.tsx`) — Mitigated for Play Store Builds**:
  - `.github/workflows/build-android-aab.yml` builds with `VITE_PLAY_STORE_BUILD=true`, which removes the APK Download link/tab (BottomNav becomes an even 4-column bar: Home, Studio, Batch, History), excludes `ApkDownloadCenter`, `apkConfig`, and `apkService` from the JS bundle, and removes `dist/apk-manifest.json`.
  - The regular web app and `.github/workflows/build-android-apk.yml` keep the full APK Download Center unchanged.
- **Target API Level**: Capacitor 7 template targets API **35** (`targetSdkVersion = 35`). Re-check Google Play's current target API requirement ahead of the **08 August 2027** launch (API 36 may be required by late 2026/2027 — verify in Play Console well before launch!).
- **Direct Template Dependencies Cleaned Up**: `@google/genai`, `express`, `dotenv`, `@types/express`, `tsx`, and `autoprefixer` were removed from direct dependencies in `package.json` (`tsx` remains listed in `package-lock.json` only as an optional peer entry declared by `vite@8.4.6`). See `PRIVACY_AUDIT.md` Dependency Audit.
