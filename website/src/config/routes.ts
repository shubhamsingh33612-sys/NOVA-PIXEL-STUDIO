import type { RoutePath } from '../types/platform';

export interface RouteMeta {
  readonly path: RoutePath;
  readonly title: string;
  readonly description: string;
}

export const ROUTES: Record<RoutePath, RouteMeta> = {
  '/': {
    path: '/',
    title: 'NOVA PIXEL STUDIO — Modular Local-First Image Platform',
    description:
      'Explore the modular, browser-first NOVA PIXEL STUDIO platform and companion hub for the Android app.',
  },
  '/tools': {
    path: '/tools',
    title: 'All Tools — NOVA PIXEL STUDIO',
    description: 'Browse every registered tool module by workflow category.',
  },
  '/tools/image-resizer': {
    path: '/tools/image-resizer',
    title: 'Image Resizer — NOVA PIXEL STUDIO',
    description: 'Resize images in the browser by exact pixels, mm, cm, inch, and DPI.',
  },
  '/tools/image-compressor': {
    path: '/tools/image-compressor',
    title: 'Image Compressor — NOVA PIXEL STUDIO',
    description: 'Compress JPG, PNG, and WEBP images locally by quality or target KB/MB.',
  },
  '/tools/image-converter': {
    path: '/tools/image-converter',
    title: 'Image Converter — NOVA PIXEL STUDIO',
    description: 'Convert images locally between JPG, PNG, and WEBP with background fill controls.',
  },
  '/tools/passport-photo-maker': {
    path: '/tools/passport-photo-maker',
    title: 'Passport Photo Maker — NOVA PIXEL STUDIO',
    description: 'Prepare country-reference ID/passport photos and 6×4 print sheets locally.',
  },
  '/tools/batch-image-processing': {
    path: '/tools/batch-image-processing',
    title: 'Batch Image Processing — NOVA PIXEL STUDIO',
    description: 'Process up to 50 images locally with individual downloads and ZIP export.',
  },
  '/workspace': {
    path: '/workspace',
    title: 'My Workspace — NOVA PIXEL STUDIO',
    description: 'Manage local browser preferences, Aura theme, and recent tool activity.',
  },
  '/about': {
    path: '/about',
    title: 'About NOVA — NOVA PIXEL STUDIO',
    description: 'Learn about the modular architecture, local-first philosophy, and roadmap.',
  },
  '/help': {
    path: '/help',
    title: 'Help & Support — NOVA PIXEL STUDIO',
    description: 'Answers to common questions and a client-side support message composer.',
  },
  '/privacy': {
    path: '/privacy',
    title: 'Privacy Policy — NOVA PIXEL STUDIO',
    description: 'Honest summary of local browser storage, zero uploads, and Android privacy.',
  },
  '/android': {
    path: '/android',
    title: 'Android App — NOVA PIXEL STUDIO',
    description: 'Details for the NOVA PIXEL STUDIO Android companion app and Play launch preparation.',
  },
};

export function isKnownRoute(value: string): value is RoutePath {
  return Object.prototype.hasOwnProperty.call(ROUTES, value);
}

export function normalizeRoutePath(raw: string): RoutePath {
  const cleaned = raw.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  return isKnownRoute(cleaned) ? cleaned : '/';
}
