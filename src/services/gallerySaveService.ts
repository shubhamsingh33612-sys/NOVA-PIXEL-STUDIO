import type { OutputFormat } from '../types';
import { triggerBlobDownload } from './zipService';

export type SaveDestination = 'gallery' | 'downloads' | 'none';

export interface SaveImageResult {
  ok: boolean;
  destination: SaveDestination;
  filename: string;
  relativePath?: string;
  uri?: string;
  message: string;
  error?: string;
}

export interface ItemSaveState {
  status: 'idle' | 'saving' | 'saved-gallery' | 'saved-downloads' | 'error';
  filename?: string;
  relativePath?: string;
  error?: string;
}

export interface BatchSaveProgress {
  current: number;
  total: number;
  succeeded: number;
  failed: number;
}

interface GallerySavePluginResponse {
  saved: boolean;
  uri: string;
  filename: string;
  mimeType: string;
  relativePath: string;
  bytesWritten: number;
}

interface BeginSaveResponse {
  uploadId: string;
  filename: string;
  mimeType: string;
}

interface CapacitorGallerySaverPlugin {
  saveImageToGallery: (options: {
    base64: string;
    filename: string;
    mimeType: string;
  }) => Promise<GallerySavePluginResponse>;
  beginGallerySave: (options: {
    filename: string;
    mimeType: string;
  }) => Promise<BeginSaveResponse>;
  appendGalleryChunk: (options: {
    uploadId: string;
    chunk: string;
  }) => Promise<{ bytesReceived: number }>;
  finishGallerySave: (options: {
    uploadId: string;
  }) => Promise<GallerySavePluginResponse>;
  cancelGallerySave: (options: {
    uploadId: string;
  }) => Promise<{ cancelled: boolean }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  isPluginAvailable?: (name: string) => boolean;
  Plugins?: {
    GallerySaver?: CapacitorGallerySaverPlugin;
  };
  nativePromise?: <T>(pluginName: string, methodName: string, options?: Record<string, unknown>) => Promise<T>;
}

/** 384 KB binary chunk → ~512 KB base64 payload (safe across Android WebView bridge) */
const CHUNK_BYTE_SIZE = 384 * 1024;
const DIRECT_SAVE_MAX_BYTES = 512 * 1024;

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return cap ?? null;
}

export function isAndroidNativeApp(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  const isNative = typeof cap.isNativePlatform === 'function' ? cap.isNativePlatform() : false;
  const platform = typeof cap.getPlatform === 'function' ? cap.getPlatform() : '';
  return isNative && platform === 'android';
}

function getGallerySaverPlugin(): CapacitorGallerySaverPlugin | null {
  if (!isAndroidNativeApp()) return null;
  const cap = getCapacitor();
  if (!cap) return null;

  const pluginAvailable =
    typeof cap.isPluginAvailable === 'function' ? cap.isPluginAvailable('GallerySaver') : true;

  if (cap.Plugins?.GallerySaver && pluginAvailable) {
    return cap.Plugins.GallerySaver;
  }

  if (typeof cap.nativePromise === 'function' && pluginAvailable) {
    const invoke = cap.nativePromise.bind(cap);
    return {
      saveImageToGallery: (options) =>
        invoke<GallerySavePluginResponse>('GallerySaver', 'saveImageToGallery', options),
      beginGallerySave: (options) =>
        invoke<BeginSaveResponse>('GallerySaver', 'beginGallerySave', options),
      appendGalleryChunk: (options) =>
        invoke<{ bytesReceived: number }>('GallerySaver', 'appendGalleryChunk', options),
      finishGallerySave: (options) =>
        invoke<GallerySavePluginResponse>('GallerySaver', 'finishGallerySave', options),
      cancelGallerySave: (options) =>
        invoke<{ cancelled: boolean }>('GallerySaver', 'cancelGallerySave', options),
    };
  }

  return null;
}

export function isAndroidGallerySaveAvailable(): boolean {
  return getGallerySaverPlugin() !== null;
}

function uint8ToBase64(bytes: Uint8Array): string {
  const step = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, Math.min(i + step, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function saveViaNativeGallery(
  plugin: CapacitorGallerySaverPlugin,
  blob: Blob,
  filename: string,
  mimeType: OutputFormat
): Promise<SaveImageResult> {
  if (blob.size <= 0) {
    return {
      ok: false,
      destination: 'none',
      filename,
      message: 'Could not save photo: image file is empty.',
      error: 'Image file is empty.',
    };
  }

  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (bytes.length <= DIRECT_SAVE_MAX_BYTES) {
    const base64 = uint8ToBase64(bytes);
    const response = await plugin.saveImageToGallery({
      base64,
      filename,
      mimeType,
    });

    if (!response || !response.saved || !response.uri) {
      throw new Error('Android MediaStore did not confirm the saved image.');
    }

    return {
      ok: true,
      destination: 'gallery',
      filename: response.filename || filename,
      relativePath: response.relativePath || 'Pictures/NOVA PIXEL STUDIO',
      uri: response.uri,
      message: 'Photo saved to Gallery successfully!',
    };
  }

  // Chunked streaming save for large PNG/WEBP/JPG files
  const session = await plugin.beginGallerySave({ filename, mimeType });
  const uploadId = session.uploadId;
  if (!uploadId) {
    throw new Error('Failed to start Android Gallery save session.');
  }

  try {
    for (let offset = 0; offset < bytes.length; offset += CHUNK_BYTE_SIZE) {
      const chunkBytes = bytes.subarray(offset, Math.min(offset + CHUNK_BYTE_SIZE, bytes.length));
      const chunk = uint8ToBase64(chunkBytes);
      await plugin.appendGalleryChunk({ uploadId, chunk });
    }

    const response = await plugin.finishGallerySave({ uploadId });
    if (!response || !response.saved || !response.uri) {
      throw new Error('Android MediaStore did not confirm the saved image.');
    }

    return {
      ok: true,
      destination: 'gallery',
      filename: response.filename || session.filename || filename,
      relativePath: response.relativePath || 'Pictures/NOVA PIXEL STUDIO',
      uri: response.uri,
      message: 'Photo saved to Gallery successfully!',
    };
  } catch (err) {
    try {
      await plugin.cancelGallerySave({ uploadId });
    } catch {
      // Ignore cleanup errors
    }
    throw err;
  }
}

/**
 * Saves an image using Android MediaStore (Pictures/NOVA PIXEL STUDIO) when running
 * inside the Capacitor Android APK, or triggers a standard browser download on the web.
 * Never reports Gallery success unless MediaStore actually confirms the saved URI.
 */
export async function saveImageFile(
  blob: Blob,
  filename: string,
  mimeType: OutputFormat
): Promise<SaveImageResult> {
  const actualMime =
    (blob.type === 'image/jpeg' || blob.type === 'image/png' || blob.type === 'image/webp'
      ? blob.type
      : mimeType) as OutputFormat;

  const nativeAndroid = isAndroidNativeApp();
  const plugin = getGallerySaverPlugin();

  if (nativeAndroid && plugin) {
    try {
      return await saveViaNativeGallery(plugin, blob, filename, actualMime);
    } catch (err) {
      const errorMessage =
        err instanceof Error && err.message
          ? err.message
          : typeof err === 'string' && err
            ? err
            : 'Unable to save image to Android Gallery.';
      return {
        ok: false,
        destination: 'none',
        filename,
        message: `Failed to save to Gallery: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }

  // Browser download (or older APK without GallerySaver plugin compiled in)
  try {
    triggerBlobDownload(blob, filename);
    if (nativeAndroid && !plugin) {
      return {
        ok: true,
        destination: 'downloads',
        filename,
        message: 'Saved to Downloads only (update APK to save directly to Gallery).',
      };
    }
    return {
      ok: true,
      destination: 'downloads',
      filename,
      message: 'Saved to Downloads folder.',
    };
  } catch (err) {
    const errorMessage =
      err instanceof Error && err.message ? err.message : 'Browser download failed.';
    return {
      ok: false,
      destination: 'none',
      filename,
      message: `Download failed: ${errorMessage}`,
      error: errorMessage,
    };
  }
}
