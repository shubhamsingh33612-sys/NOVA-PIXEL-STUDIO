# Privacy Policy — NOVA PIXEL STUDIO

> **DRAFT — NOT FINAL / DO NOT PUBLISH AS-IS.**  
> Replace every bracketed placeholder (such as `[EFFECTIVE_DATE]`, `[YOUR_DEVELOPER_OR_LEGAL_NAME]`, `[YOUR_CONTACT_EMAIL]`, `[PRIVACY_POLICY_URL]`, and `[COUNTRY_OR_REGION]`) with verified, accurate information before hosting this policy publicly or submitting it to Google Play. Also verify the final merged `AndroidManifest.xml` and hosting setup match the statements below.

- **App Name**: NOVA PIXEL STUDIO
- **Package Name**: `com.novapixelstudio.app`
- **Effective Date**: `[EFFECTIVE_DATE]`
- **Last Updated**: `[LAST_UPDATED_DATE]`
- **Developer / Publisher**: `[YOUR_DEVELOPER_OR_LEGAL_NAME]`
- **Contact Email**: `[YOUR_CONTACT_EMAIL]`
- **Website / Privacy Policy URL**: `[PRIVACY_POLICY_URL]`

---

## 1. Overview

This Privacy Policy explains how **NOVA PIXEL STUDIO** ("the App", "we", "our", or "us") handles information when you use the NOVA PIXEL STUDIO mobile application and web application.

NOVA PIXEL STUDIO is designed as a **local image-processing tool**. Your photos are resized, edited, compressed, converted, and packaged into ZIP archives directly on your device using your browser or Android WebView memory rather than being uploaded to our servers.

## 2. Information We Collect

### a. No Account Required & No Direct Personal Data Collection
NOVA PIXEL STUDIO does **not** require account registration, login, payment information, or personal profile details. In our application source code, we do **not** collect your name, email address, phone number, physical address, precise or approximate GPS location, contacts, camera feed, microphone audio, or advertising identifiers.

### b. No Analytics or Advertising SDKs
The current version of the App does **not** integrate analytics SDKs, advertising networks, ad-tracking SDKs, or third-party crash-reporting SDKs.

### c. Standard Technical Information During Network Requests
While photo processing works locally, certain requests made by the App or platform (described in Section 5) involve standard network communication. When your device connects to a remote server (such as a hosted app-update manifest URL, a release download host, or the server hosting the web version), that server automatically receives standard technical request information such as your **IP address**, **device/browser user-agent**, **operating system version**, and request timestamp, governed by that provider's own privacy policy.

### d. Support Communications
If you choose to contact us at `[YOUR_CONTACT_EMAIL]`, we will receive the information you voluntarily include in your message (such as your email address and inquiry details) strictly to respond to your request.

## 3. Image and File Processing

When you select or upload images (`JPG`, `JPEG`, `PNG`, `WEBP`, `BMP`, `GIF`, or `AVIF`) into NOVA PIXEL STUDIO:

- All image decoding, cropping, rotation, flipping, zooming, resizing, color/filter adjustments, background fills, transparency handling, compression, format conversion (`JPG`, `PNG`, `WEBP`), and batch ZIP creation occur **locally on your device** using the HTML5 Canvas API and client-side libraries (`JSZip`).
- **Your photos and image contents are never uploaded to our servers** by the App.
- We do not view, analyze, sell, license, or use your photos to train machine learning models.

## 4. Local Storage and Device Files

NOVA PIXEL STUDIO stores limited data locally on your device for usability:

1. **Temporary Session Memory**: Selected photos and processed outputs exist temporarily in device memory (`Object URLs`) while you work and are released when you remove images, tap **Clear Temp Data**, or close the App.
2. **Processing History Metadata (`localStorage`)**: To display your recent activity in the **History** tab, the App stores up to **40 lightweight metadata entries** locally under `nova-pixel-studio:history-v1`. Each entry contains the original filename, output filename, original and final dimensions, file sizes, output format, selected preset label, timestamp, and optional batch count. **Image contents and thumbnails are not stored in this history.** Note that if a filename itself contains personal text (for example, a person's name), that text remains locally on your device until cleared.
3. **Theme Preference (`localStorage`)**: Your light/dark display preference is stored locally under `nova-pixel-studio:theme`.
4. **Temporary Android Cache**: When saving large images (`> 512 KB`) to the Android Gallery, our native `GallerySaver` component writes temporary chunk files in the app's private cache directory (`gallery_save_tmp`) during transfer to Android `MediaStore`, then deletes them after saving, cancelling, or closing the screen.
5. **Saved Images on Your Device**: When you choose to download or save a processed image:
   - On **Android**, images are saved to your device's shared **`Pictures/NOVA PIXEL STUDIO`** folder via Android `MediaStore` so they appear in Gallery and Google Photos.
   - On **web browsers**, files are saved using your browser's standard Downloads location.
6. **Android Device Backup**: The Android build sets `android:allowBackup="false"`, which disables Android Auto Backup for app-private data such as `localStorage` history metadata and theme preference. As a result, Android's OS-level cloud backup service does not back up those records, while your local on-device **History** feature continues to work until you clear it or uninstall the App.

## 5. Third-Party Services & External Requests

The App interacts with the following third-party services or external resources where applicable:

- **Self-Hosted Typography (Local Files)**: The interface fonts (`DM Sans`, `Plus Jakarta Sans`, and `JetBrains Mono`) are bundled locally inside the App as WOFF2 files under `public/fonts/` under the SIL Open Font License, Version 1.1 (`DM-Sans-OFL.txt`, `Plus-Jakarta-Sans-OFL.txt`, and `JetBrains-Mono-OFL.txt`). Loading fonts does **not** send network requests to Google Fonts (`fonts.googleapis.com` or `fonts.gstatic.com`).
- **APK Update Manifest & Release Download Links *(Web & Direct APK Edition Only)***: The Google Play Store build **excludes** the APK Download Center and external APK downloading. In the separate web app and direct-download APK edition, opening the **APK** section or tapping download/log links requests the configured manifest endpoint (`/apk-manifest.json` or an optional remote manifest URL set at build time) and, if initiated by you, downloads or opens HTTPS links (such as GitHub Releases or GitHub Actions pages) under those hosts' own privacy policies (for GitHub: https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).
- **Google Play & Android Operating System**: When installed via Google Play, Google Play and Android may process platform-level data (such as installation status, anonymized crash/ANR diagnostics under Android Vitals, or backup data) according to your Google Account settings and Google's Privacy Policy.
- **Hosting Provider Logs** *(if using the web version)*: Standard server/CDN access logs may be recorded by the web host (`[WEB_HOSTING_PROVIDER_IF_APPLICABLE]`).

We do **not** sell, rent, or share your images or personal information with advertisers or data brokers.

## 6. Android Permissions

NOVA PIXEL STUDIO requests only minimal permissions required for core functionality:

- **`INTERNET`**: Used by the WebView for compatibility and—only in the non-Play direct APK edition—optional manifest/download checks inside the APK Download Center. Interface fonts are bundled locally and do not require internet access.
- **`WRITE_EXTERNAL_STORAGE` (`maxSdkVersion="28"`)**: Requested **only on Android 8.0–9.0 (API 26–28)** when saving processed images to `Pictures/NOVA PIXEL STUDIO`. On **Android 10 (API 29) and newer**, the App uses Android Scoped Storage (`MediaStore`) and requires **no storage permission**.

The App does **not** request camera, microphone, location, contacts, phone, SMS, Bluetooth, or broad all-files-access (`MANAGE_EXTERNAL_STORAGE`) permissions.

## 7. Data Security

We use technical safeguards appropriate for a local image-processing application:

- Image processing happens directly on your device without server uploads.
- At the Android OS level, a network security configuration (`network_security_config.xml` with `cleartextTrafficPermitted="false"`) blocks unencrypted HTTP traffic while allowing standard HTTPS connections.
- The Android WebView enforces HTTPS (`androidScheme: "https"`), disables cleartext HTTP traffic (`cleartext: false`), disables mixed content (`allowMixedContent: false`), and disables remote WebView debugging in production config (`webContentsDebuggingEnabled: false`).
- External APK download links are validated to require `https:` URLs only.
- Exported filenames are sanitized before saving to device storage.

No method of electronic storage or transmission over the internet is 100% secure, so while we work to keep the App minimal and private, we cannot guarantee absolute security against risks outside our control (such as compromised devices or third-party networks).

## 8. Data Retention and Deletion

Because we do not operate user accounts or store your images on remote servers:

- **In-app history metadata**: Kept locally (up to 40 entries) until overwritten by newer entries or deleted by you via **History → Clear History**.
- **Temporary session data**: Cleared when you remove images, tap **History → Clear Temp Data**, or close the App.
- **Android cache files**: Automatically deleted upon completion, cancellation, or closing of a save operation.
- **All app-local data**: Permanently removed from your device if you clear the App's storage in **Android Settings → Apps → NOVA PIXEL STUDIO → Storage → Clear storage** or uninstall the App.
- **Saved Gallery photos**: Retained in `Pictures/NOVA PIXEL STUDIO` until you delete them using your Gallery, Google Photos, or file manager app.
- **Support emails**: If you email us, we retain correspondence only as long as necessary to address your inquiry or meet applicable legal obligations. You may request deletion of prior support emails by writing to `[YOUR_CONTACT_EMAIL]`.

## 9. Children's Privacy

NOVA PIXEL STUDIO is a general-purpose image utility and is not specifically directed to children under 13 (or the applicable age of digital consent in `[COUNTRY_OR_REGION]`). We do not knowingly collect personal information from children through the App. If you believe a child has sent personal information to us via email or support channels, please contact `[YOUR_CONTACT_EMAIL]` so we can delete it promptly.

## 10. International Users

If you access NOVA PIXEL STUDIO from outside `[COUNTRY_OR_REGION]`, note that any network requests to third-party infrastructure (such as GitHub release downloads in the non-Play edition or web hosting providers) may be processed on servers located outside your country of residence in accordance with those providers' privacy practices.

## 11. Changes to This Privacy Policy

We may update this Privacy Policy from time to time—for example, if we add new features, change permissions, integrate third-party services, or respond to legal or Google Play policy requirements. Updated versions will be posted at `[PRIVACY_POLICY_URL]` with a revised **Last Updated** date.

## 12. Contact Information

If you have questions, concerns, or requests regarding this Privacy Policy or NOVA PIXEL STUDIO, contact:

- **Developer / Legal Entity**: `[YOUR_DEVELOPER_OR_LEGAL_NAME]`
- **Email**: `[YOUR_CONTACT_EMAIL]`
- **Location / Country**: `[COUNTRY_OR_REGION]`
- **Privacy Policy URL**: `[PRIVACY_POLICY_URL]`
