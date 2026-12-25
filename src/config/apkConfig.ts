import type { ApkReleaseManifest } from '../types';

/** Installed web/app version injected at build time from package.json / APP_VERSION. */
export const CURRENT_APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';
export const APP_PACKAGE_ID = 'com.novapixelstudio.app';
export const DEFAULT_MIN_ANDROID = 'Android 8.0 (API 26)+';

/**
 * Optional Vite environment overrides (set in hosting/CI environment when an APK host is connected):
 * - VITE_APK_MANIFEST_URL: URL to a hosted apk-manifest.json updated by CI/CD
 * - VITE_APK_DOWNLOAD_URL: Direct HTTPS URL to the latest real signed APK
 */
export const CONFIGURED_MANIFEST_URL: string =
  (import.meta.env.VITE_APK_MANIFEST_URL as string | undefined)?.trim() || '/apk-manifest.json';

export const CONFIGURED_DIRECT_APK_URL: string | null =
  (import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined)?.trim() || null;

export const APK_UNAVAILABLE_MESSAGE =
  'APK is not available yet. Please check again after the next successful build.';

const PLACEHOLDER_HOST_PATTERNS = [
  'example.com',
  'example.org',
  'placeholder',
  'your-domain',
  'your-bucket',
];

export function isValidApkUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#' || trimmed === 'null' || trimmed === 'undefined') {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (PLACEHOLDER_HOST_PATTERNS.some((p) => lower.includes(p))) {
    return false;
  }
  if (trimmed.startsWith('/')) {
    return lower.endsWith('.apk');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Compares two semantic version strings (e.g. "1.2.0" vs "1.1.4").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

export const FALLBACK_APK_MANIFEST: ApkReleaseManifest = {
  appName: 'NOVA PIXEL STUDIO',
  packageId: APP_PACKAGE_ID,
  latestVersion: CURRENT_APP_VERSION,
  minAndroidVersion: DEFAULT_MIN_ANDROID,
  status: isValidApkUrl(CONFIGURED_DIRECT_APK_URL) ? 'available' : 'not_built',
  buildDate: null,
  fileSizeBytes: null,
  sha256: null,
  downloadUrl: isValidApkUrl(CONFIGURED_DIRECT_APK_URL) ? CONFIGURED_DIRECT_APK_URL : null,
  releaseNotes: [
    'Initial release of NOVA PIXEL STUDIO with local Canvas resizing, presets, editing tools, compression, format conversion, and batch ZIP export.',
  ],
  previousVersions: [],
};
