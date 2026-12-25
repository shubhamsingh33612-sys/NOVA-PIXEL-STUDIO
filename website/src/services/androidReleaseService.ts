export interface AndroidReleaseInfo {
  readonly appName: string;
  readonly packageId: string;
  readonly latestVersion: string;
  readonly minAndroidVersion: string;
  readonly buildType: string;
  readonly buildDate: string;
  readonly fileSizeBytes: number;
  readonly downloadUrl?: string;
}

export type ReleaseFetchResult =
  | { readonly status: 'unconfigured' }
  | { readonly status: 'ready'; readonly data: AndroidReleaseInfo }
  | { readonly status: 'error'; readonly message: string };

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

/**
 * Optionally loads Android release metadata when VITE_APK_MANIFEST_URL is explicitly configured.
 * Returns an honest "unconfigured" state when no endpoint is supplied—never fabricates release data.
 */
export async function fetchConfiguredAndroidRelease(): Promise<ReleaseFetchResult> {
  const manifestUrl = (import.meta.env.VITE_APK_MANIFEST_URL ?? '').trim();
  if (!manifestUrl) {
    return { status: 'unconfigured' };
  }
  if (!isSafeHttpsUrl(manifestUrl)) {
    return { status: 'error', message: 'Configured manifest URL must use HTTPS.' };
  }

  try {
    const response = await fetch(manifestUrl, { cache: 'no-store' });
    if (!response.ok) {
      return {
        status: 'error',
        message: `Release manifest endpoint returned HTTP ${response.status}.`,
      };
    }
    const json: unknown = await response.json();
    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      return { status: 'error', message: 'Release manifest response format is invalid.' };
    }
    const record = json as Record<string, unknown>;
    const downloadUrl =
      typeof record.downloadUrl === 'string' && isSafeHttpsUrl(record.downloadUrl)
        ? record.downloadUrl
        : undefined;

    return {
      status: 'ready',
      data: {
        appName: typeof record.appName === 'string' ? record.appName : 'NOVA PIXEL STUDIO',
        packageId:
          typeof record.packageId === 'string' ? record.packageId : 'com.novapixelstudio.app',
        latestVersion: typeof record.latestVersion === 'string' ? record.latestVersion : 'Unknown',
        minAndroidVersion:
          typeof record.minAndroidVersion === 'string'
            ? record.minAndroidVersion
            : 'Android 8.0 (API 26)+',
        buildType: typeof record.buildType === 'string' ? record.buildType : 'unknown',
        buildDate: typeof record.buildDate === 'string' ? record.buildDate : '',
        fileSizeBytes:
          typeof record.fileSizeBytes === 'number' &&
          Number.isFinite(record.fileSizeBytes) &&
          record.fileSizeBytes >= 0
            ? record.fileSizeBytes
            : 0,
        downloadUrl,
      },
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Unable to reach release manifest endpoint.',
    };
  }
}
