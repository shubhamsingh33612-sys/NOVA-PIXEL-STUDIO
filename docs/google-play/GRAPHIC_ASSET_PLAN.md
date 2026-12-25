# Google Play Graphic Asset & Screenshot Plan — NOVA PIXEL STUDIO

> **Asset status**: `docs/google-play/assets/app-icon-512x512.png` (`512 × 512 px`, 24-bit RGB PNG) and `docs/google-play/assets/feature-graphic-1024x500.png` (`1024 × 500 px`, 24-bit RGB PNG, no alpha) have been created. **Phone screenshots (2–8)** have **not** been generated — capture real screenshots directly from the compiled Play Store mobile app UI (`360–412 px` portrait width, 4-tab nav) before uploading to Google Play Console.

---

## 1. App Icon (`512 × 512 px`)

| Requirement | Specification |
| --- | --- |
| Dimensions | **512 × 512 px** exact |
| Format | **32-bit PNG** (with or without alpha; solid/full-bleed recommended for Play) |
| Max file size | **1,024 KB** (1 MB) |
| Shape / masking | Provide a **full square** image (do **not** pre-round corners or add drop shadows). Google Play automatically applies rounded corners (~20% radius) and subtle elevation. |
| Safe zone | Keep the core symbol/logo mark inside the central **384 × 384 px** (approx. 75% width/height) so masking never clips it. |
| Brand palette tokens | Primary: `#2563EB` · Light accent: `#60A5FA` · Dark bg: `#0B1120` · Light bg: `#F8FAFC` · Success: `#16A34A` · Typography: `Plus Jakarta Sans` (headings), `DM Sans` (body), `JetBrains Mono` (dimensions/metrics). |
| Visual direction | Match NOVA PIXEL STUDIO's existing inline logo emblem (nested rounded frame marks from `Header.tsx`): crisp electric blue (`#2563EB`) container with clean white inner geometry, recognizable at small launcher sizes (`48 dp`). Avoid putting small text inside the icon. |
| Export settings | sRGB color profile, 72–96 ppi, zero pre-rounded corners, zero outer drop shadow. |
| Parity check | Keep the same icon artwork in the Android launcher mipmaps (`ic_launcher`, `ic_launcher_round`, adaptive foreground/background) before release. |

---

## 2. Feature Graphic (`1024 × 500 px`)

| Requirement | Specification |
| --- | --- |
| Dimensions | **1024 × 500 px** exact |
| Format | **JPEG** or **24-bit PNG** (**no alpha / no transparency**) |
| Max file size | **15 MB** (recommended < 2 MB for fast loading) |
| Safe margin | Keep essential text and logo centered inside roughly **824 × 360 px** (avoid bottom/corner edges where Play overlays video play icons or badges). |
| Layout concept | Deep slate or crisp light-blue gradient backdrop (`#0B1120` → `#1E3A8A` or clean `#F8FAFC` → `#DBEAFE`) with **left side**: NOVA PIXEL STUDIO icon + bold title + short tagline (*"Resize • Edit • Compress • Convert — Locally"*), and **right side**: clean angled mockup frames showing the real mobile Studio, Presets, and Batch Export screens. |
| Restrictions | No "Free", "#1", "Best", star ratings, Play Store badges, or misleading device claims. |

---

## 3. Phone Screenshots

| Requirement | Specification |
| --- | --- |
| Count | **2 minimum, 8 maximum** (**6–8 recommended**) |
| Format | **JPEG** or **24-bit PNG** (no alpha) |
| Aspect ratio | **16:9** or **9:16** (portrait **9:16** strongly recommended for this mobile-first app) |
| Recommended size | **1080 × 1920 px** (valid range: min side ≥ 320 px, max side ≤ 3,840 px, max dimension ≤ 2× min dimension) |
| Max file size | **8 MB** per screenshot |
| Source material | Capture real screenshots from the Android app using sample **royalty-free / synthetic** photos (never use real personal passport/ID photos or copyrighted brand assets). |
| Status bar hygiene | Hide distracting notifications, low battery icons, or debug badges before framing. |
| Optional promo framing | Simple clean header caption above a phone frame on a neutral slate/blue backdrop improves readability in Play search results. Keep UI authentic and unmodified. |

---

## 4. Recommended 7-Screenshot Storyboard & Captions

| # | Screen to Capture | Primary Caption (Headline) | Supporting Sub-caption (Optional) |
| --- | --- | --- | --- |
| **1** | **Home / Upload Screen** (clean mobile layout with bottom nav & quick presets) | **Resize Photos in Seconds** | Fast, clean studio built for Android |
| **2** | **Preset Selector** (showing Identity / Social / Print / Web categories) | **37 Ready-to-Use Size Presets** | Passport, Visa, Social Media, Print & Web |
| **3** | **Dimension Editor** (`px / mm / cm / in`, DPI selector, Fill/Fit/Stretch) | **Exact Pixels, mm, cm, Inches & DPI** | Custom dimensions up to 8,192 px |
| **4** | **Image Editor** (crop/rotate/flip/brightness/contrast/background color) | **Crop, Rotate & Enhance Locally** | Transparency support for PNG & WEBP |
| **5** | **Compression & Format Panel** (JPG/PNG/WEBP + quality presets + Target KB/MB) | **Hit Exact KB or MB File Limits** | Convert between JPG, PNG & WEBP |
| **6** | **Batch Processing & ZIP Export** (multiple queued photos with progress/done state) | **Batch Resize & Export as ZIP** | Process multiple images in one tap |
| **7** | **Gallery Save Success Toast / History & Privacy Screen** | **Saved Straight to Your Gallery** | 100% local processing — no uploads |

---

## 5. Additional Optional Assets (If Expanding Later)
- **7-inch & 10-inch Tablet Screenshots** *(optional)*: 16:9 or 9:16 landscape/portrait tablet layouts (`1200 × 1920 px` or `1920 × 1200 px`) since the app supports responsive tablet layouts.
- **Promo Video** *(optional)*: Unlisted/public YouTube URL (30–60 sec real screen recording showing upload → preset → edit → compress → save to Gallery).

---

## 6. Asset QA Checklist Before Upload
- [ ] All screenshots show the **real, current** UI without fake or unbuilt features.
- [ ] No real personal documents, faces from private IDs, emails, or GitHub URLs appear in sample screenshots.
- [ ] If the Play Store flavor removes/hides the APK Download tab, ensure screenshots do **not** highlight that tab.
- [ ] Feature graphic has **no transparency** (24-bit PNG or JPEG).
- [ ] App icon is **full square 512 × 512 px** with centered safe-zone artwork.
- [ ] Text inside captions is sharp, legible at thumbnail size, and free of spelling errors.
