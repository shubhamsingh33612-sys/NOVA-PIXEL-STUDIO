# NOVA PIXEL STUDIO — Official Website (Foundation)

A standalone, modular, future-ready web platform built with React, TypeScript, Vite, and Tailwind CSS v4. It lives completely separately inside `website/` and does **not** modify the existing NOVA PIXEL STUDIO Android application in the repository root.

## Architecture Overview

- `src/app/` — App shell, providers (Aura Theme, Locale, Workspace), lazy-loaded client router, Header, MobileNavDrawer, and Footer.
- `src/config/` — Versioned platform configuration (`platform.config.ts`), typed route registry (`routes.ts`), navigation model (`navigation.ts`), and extensible locale catalog (`locales.ts`).
- `src/core/` — Framework-agnostic infrastructure:
  - `registry/toolRegistry.ts` — Central Tool Registry with route lookup, category filtering, search, and duplicate-ID protection.
  - `plugins/pluginLoader.ts` — Plugin-style registration contract checking schema/API compatibility.
  - `processing/processingPipeline.ts` — Local-first browser image processing contract and pure file/dimension validators.
  - `storage/workspaceStorage.ts` — Versioned `localStorage` adapter with schema validation and quota error handling.
- `src/shared/components/` — Reusable UI primitives (`Button`, `Surface`, `SectionHeader`, `ToolCard`, `LoadingFallback`, `ErrorBoundary`, `ThemeToggle`).
- `src/tools/` — Isolated, lazy-loaded tool modules (`image-resizer`, `image-compressor`, `image-converter`, `passport-photo-maker`, `batch-image-processing`). Each module owns `config.ts`, `validation.ts`, `service.ts`, `ToolView.tsx`, and `index.ts`.
- `src/pages/` — Lazy-loaded website sections (`HomePage`, `AllToolsPage`, `WorkspacePage`, `AboutPage`, `HelpSupportPage`, `PrivacyPolicyPage`, `AndroidAppPage`, `NotFoundPage`).
- `src/services/` — External integration adapters (`androidReleaseService.ts` for optional `VITE_APK_MANIFEST_URL` metadata fetching).

## Commands

From the repository root (sharing installed root dependencies, zero extra installs):

```bash
npx tsc -p website/tsconfig.json --noEmit
npx vite build --config website/vite.config.ts
npx vite --config website/vite.config.ts
```

When deploying `website/` as its own standalone repository:

```bash
npm install
npm run lint
npm run build
```

## Status Note

This first phase establishes the modular platform foundation, Tool Registry, plugin loader, versioned storage, Aura Light/Aura Dark themes, responsive navigation, and all 12 initial website sections. Individual browser image-processing engines are intentionally marked as scheduled foundation modules rather than fake stubs.
