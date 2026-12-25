import type { ApkReleaseManifest, ApkVersionRecord } from '../types';
import {
  APK_UNAVAILABLE_MESSAGE,
  APP_PACKAGE_ID,
  CONFIGURED_DIRECT_APK_URL,
  CONFIGURED_MANIFEST_URL,
  CURRENT_APP_VERSION,
  DEFAULT_MIN_ANDROID,
  FALLBACK_APK_MANIFEST,
  compareVersions,
  isValidApkUrl,
} from '../config/apkConfig';
import { triggerBlobDownload } from './zipService';

export interface UpdateCheckResult {
  manifest: ApkReleaseManifest;
  hasUpdate: boolean;
  isApkAvailable: boolean;
  checkedAt: number;
  message: string;
  source: 'remote' | 'fallback';
}

export interface ApkDownloadProgress {
  receivedBytes: number;
  totalBytes: number | null;
  percent: number | null;
}

export interface ApkDownloadResult {
  ok: boolean;
  filename: string;
  message: string;
  method: 'stream' | 'direct' | 'none';
}

function normalizeManifest(raw: Partial<ApkReleaseManifest>): ApkReleaseManifest {
  const directOverride = isValidApkUrl(CONFIGURED_DIRECT_APK_URL) ? CONFIGURED_DIRECT_APK_URL : null;
  const manifestUrl = isValidApkUrl(raw.downloadUrl) ? raw.downloadUrl : null;
  const effectiveUrl = manifestUrl || directOverride;

  const previousVersions: ApkVersionRecord[] = Array.isArray(raw.previousVersions)
    ? raw.previousVersions.filter((item) => item && item.version && isValidApkUrl(item.downloadUrl))
    : [];

  return {
    appName: raw.appName || 'NOVA PIXEL STUDIO',
    packageId: raw.packageId || APP_PACKAGE_ID,
    latestVersion: raw.latestVersion || CURRENT_APP_VERSION,
    minAndroidVersion: raw.minAndroidVersion || DEFAULT_MIN_ANDROID,
    status: effectiveUrl ? 'available' : raw.status === 'building' || raw.status === 'failed' ? raw.status : 'not_built',
    buildType: raw.buildType === 'release' || raw.buildType === 'debug' ? raw.buildType : null,
    buildDate: raw.buildDate ?? null,
    fileSizeBytes: typeof raw.fileSizeBytes === 'number' && raw.fileSizeBytes > 0 ? raw.fileSizeBytes : null,
    sha256: raw.sha256 ?? null,
    downloadUrl: effectiveUrl,
    buildRunUrl: typeof raw.buildRunUrl === 'string' && raw.buildRunUrl.startsWith('https://') ? raw.buildRunUrl : null,
    releaseNotes: Array.isArray(raw.releaseNotes) ? raw.releaseNotes.filter(Boolean) : [],
    previousVersions,
  };
}

/**
 * Fetches the configured APK release manifest without caching so update checks reflect the latest CI build.
 */
export async function fetchApkManifest(): Promise<{ manifest: ApkReleaseManifest; source: 'remote' | 'fallback' }> {
  try {
    const sep = CONFIGURED_MANIFEST_URL.includes('?') ? '&' : '?';
    const response = await fetch(`${CONFIGURED_MANIFEST_URL}${sep}t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Manifest returned HTTP ${response.status}`);
    }
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('json')) {
      throw new Error('Manifest endpoint did not return JSON.');
    }
    const data = (await response.json()) as Partial<ApkReleaseManifest>;
    return { manifest: normalizeManifest(data), source: 'remote' };
  } catch {
    return { manifest: normalizeManifest(FALLBACK_APK_MANIFEST), source: 'fallback' };
  }
}

export async function checkForApkUpdates(): Promise<UpdateCheckResult> {
  const { manifest, source } = await fetchApkManifest();
  const isApkAvailable = isValidApkUrl(manifest.downloadUrl);
  const hasUpdate = isApkAvailable && compareVersions(manifest.latestVersion, CURRENT_APP_VERSION) > 0;

  let message: string;
  if (!isApkAvailable) {
    message = APK_UNAVAILABLE_MESSAGE;
  } else if (hasUpdate) {
    message = `Version ${manifest.latestVersion} is available for download (installed: ${CURRENT_APP_VERSION}).`;
  } else {
    message = `You are on the latest version (${CURRENT_APP_VERSION}).`;
  }

  return {
    manifest,
    hasUpdate,
    isApkAvailable,
    checkedAt: Date.now(),
    message,
    source,
  };
}

/**
 * Downloads a real APK binary with live byte progress where CORS allows streaming.
 * Falls back to a clean browser anchor download for cross-origin hosts that omit CORS headers.
 */
export async function downloadApkFile(
  url: string,
  version: string,
  onProgress?: (progress: ApkDownloadProgress) => void
): Promise<ApkDownloadResult> {
  const filename = `nova-pixel-studio-${version.replace(/^v/i, '')}.apk`;

  if (!isValidApkUrl(url)) {
    return {
      ok: false,
      filename,
      method: 'none',
      message: APK_UNAVAILABLE_MESSAGE,
    };
  }

  try {
    const response = await fetch(url, { method: 'GET' });
    if (!response.ok) {
      return {
        ok: false,
        filename,
        method: 'none',
        message:
          response.status === 404
            ? 'APK file could not be found on the release server (HTTP 404). Please try again after the next successful build.'
            : `Download failed with HTTP ${response.status}.`,
      };
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    // Guard against SPA HTML fallback pages masquerading as a downloadable APK
    if (contentType.includes('text/html')) {
      return {
        ok: false,
        filename,
        method: 'none',
        message: APK_UNAVAILABLE_MESSAGE,
      };
    }

    const totalHeader = response.headers.get('content-length');
    const totalBytes = totalHeader ? parseInt(totalHeader, 10) || null : null;

    if (!response.body) {
      const blob = await response.blob();
      triggerBlobDownload(blob, filename);
      onProgress?.({ receivedBytes: blob.size, totalBytes: blob.size, percent: 100 });
      return {
        ok: true,
        filename,
        method: 'stream',
        message: `Downloaded ${filename}. Open the file on Android to install.`,
      };
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let receivedBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        receivedBytes += value.byteLength;
        onProgress?.({
          receivedBytes,
          totalBytes,
          percent: totalBytes ? Math.min(100, Math.round((receivedBytes / totalBytes) * 100)) : null,
        });
      }
    }

    if (receivedBytes === 0) {
      return {
        ok: false,
        filename,
        method: 'none',
        message: 'Received an empty file instead of a valid APK package.',
      };
    }

    const blobParts: BlobPart[] = chunks.map(
      (chunk) => chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer
    );
    const apkBlob = new Blob(blobParts, {
      type: 'application/vnd.android.package-archive',
    });
    triggerBlobDownload(apkBlob, filename);

    return {
      ok: true,
      filename,
      method: 'stream',
      message: `Downloaded ${filename}. Tap the file on your Android device to install.`,
    };
  } catch {
    // Only fall back to direct navigation if it's a verified external HTTPS URL (CORS-blocked release hosts like GitHub Releases)
    if (url.startsWith('https://')) {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return {
        ok: true,
        filename,
        method: 'direct',
        message: `Started direct download for ${filename}. Check your browser downloads.`,
      };
    }

    return {
      ok: false,
      filename,
      method: 'none',
      message: 'Could not download the APK file. Verify the release host URL and network connection.',
    };
  }
}
