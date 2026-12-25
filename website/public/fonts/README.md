# Self-Hosted Fonts — NOVA PIXEL STUDIO

All typography used by NOVA PIXEL STUDIO is bundled locally under `public/fonts/` so the web app and Android WebView render offline with zero requests to `fonts.googleapis.com` or `fonts.gstatic.com`.

## Bundled Font Files

| Font Family | Style | Weight Range | Subset | Format | File | Size (bytes) | Google Fonts Release | License File |
| --- | --- | --- | --- | --- | --- | ---: | --- | --- |
| DM Sans | `normal` | `400 700` (variable) | `latin` | WOFF2 | `dm-sans-latin.woff2` | 62,724 | `v17` | `DM-Sans-OFL.txt` |
| DM Sans | `normal` | `400 700` (variable) | `latin-ext` | WOFF2 | `dm-sans-latin-ext.woff2` | 31,292 | `v17` | `DM-Sans-OFL.txt` |
| DM Sans | `italic` | `400` | `latin` | WOFF2 | `dm-sans-italic-latin.woff2` | 28,464 | `v17` | `DM-Sans-OFL.txt` |
| DM Sans | `italic` | `400` | `latin-ext` | WOFF2 | `dm-sans-italic-latin-ext.woff2` | 15,344 | `v17` | `DM-Sans-OFL.txt` |
| JetBrains Mono | `normal` | `400 600` (variable) | `latin` | WOFF2 | `jetbrains-mono-latin.woff2` | 31,432 | `v24` | `JetBrains-Mono-OFL.txt` |
| JetBrains Mono | `normal` | `400 600` (variable) | `latin-ext` | WOFF2 | `jetbrains-mono-latin-ext.woff2` | 11,624 | `v24` | `JetBrains-Mono-OFL.txt` |
| Plus Jakarta Sans | `normal` | `500 800` (variable) | `latin` | WOFF2 | `plus-jakarta-sans-latin.woff2` | 27,348 | `v12` | `Plus-Jakarta-Sans-OFL.txt` |
| Plus Jakarta Sans | `normal` | `500 800` (variable) | `latin-ext` | WOFF2 | `plus-jakarta-sans-latin-ext.woff2` | 21,728 | `v12` | `Plus-Jakarta-Sans-OFL.txt` |

Total font payload: **229,956 bytes** (~225 KB across 8 WOFF2 files).

## CSS Integration

- Local `@font-face` declarations are defined at the top of `src/index.css` using `/fonts/*.woff2` with `font-display: swap` and Google Fonts' original `unicode-range` definitions.
- Tailwind v4 theme variables in `src/index.css` remain unchanged:
  - `--font-display`: `"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif`
  - `--font-sans`: `"DM Sans", ui-sans-serif, system-ui, sans-serif`
  - `--font-mono`: `"JetBrains Mono", ui-monospace, SFMono-Regular, monospace`
- `index.html` preloads the three primary `latin` WOFF2 files (`dm-sans-latin.woff2`, `plus-jakarta-sans-latin.woff2`, `jetbrains-mono-latin.woff2`) and contains no external Google Fonts `<link>` tags.

## Licenses

All three font families are licensed under the **SIL Open Font License, Version 1.1 (OFL-1.1)**:

- **DM Sans** — Copyright 2014 The DM Sans Project Authors (`https://github.com/googlefonts/dm-fonts`) — see `DM-Sans-OFL.txt`
- **JetBrains Mono** — Copyright 2020 The JetBrains Mono Project Authors (`https://github.com/JetBrains/JetBrainsMono`) — see `JetBrains-Mono-OFL.txt`
- **Plus Jakarta Sans** — Copyright 2020 The Plus Jakarta Sans Project Authors (`https://github.com/tokotype/PlusJakartaSans`) — see `Plus-Jakarta-Sans-OFL.txt`
