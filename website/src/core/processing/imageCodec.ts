import type { SupportedMimeType } from '../../types/tool';

export type OutputImageMime = 'image/jpeg' | 'image/png' | 'image/webp';
export type ResizeUnit = 'px' | 'mm' | 'cm' | 'in';
export type ResizeFitMode = 'fill' | 'fit' | 'stretch';

export interface DecodedImage {
  readonly source: CanvasImageSource;
  readonly width: number;
  readonly height: number;
  readonly mimeType: string;
  readonly isAnimatedHint: boolean;
  readonly dispose: () => void;
}

export interface EncodedImageResult {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
  readonly requestedMime: OutputImageMime;
  readonly actualMime: string;
  readonly mimeFallbackOccurred: boolean;
}

export interface DrawOptions {
  readonly targetWidth: number;
  readonly targetHeight: number;
  readonly mode: ResizeFitMode;
  readonly backgroundColor?: string;
  readonly flattenAlpha?: boolean;
  readonly zoom?: number;
  readonly offsetXPercent?: number;
  readonly offsetYPercent?: number;
}

const EXTENSION_MIME_MAP: Record<string, SupportedMimeType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  bmp: 'image/bmp',
  gif: 'image/gif',
  avif: 'image/avif',
};

const OUTPUT_EXTENSION_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const ACCEPTED_FILE_INPUT_ATTR =
  '.jpg,.jpeg,.png,.webp,.bmp,.gif,.avif,image/jpeg,image/png,image/webp,image/bmp,image/gif,image/avif';

export function resolveFileMimeType(file: File): string {
  const raw = (file.type || '').trim().toLowerCase();
  if (raw === 'image/jpg') {
    return 'image/jpeg';
  }
  if (raw) {
    return raw;
  }
  const dotIndex = file.name.lastIndexOf('.');
  if (dotIndex !== -1) {
    const ext = file.name.slice(dotIndex + 1).toLowerCase();
    return EXTENSION_MIME_MAP[ext] ?? '';
  }
  return '';
}

export function unitToPixels(value: number, unit: ResizeUnit, dpi: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const safeDpi = Number.isFinite(dpi) && dpi > 0 ? dpi : 300;
  switch (unit) {
    case 'px':
      return Math.round(value);
    case 'in':
      return Math.round(value * safeDpi);
    case 'cm':
      return Math.round((value / 2.54) * safeDpi);
    case 'mm':
      return Math.round((value / 25.4) * safeDpi);
  }
}

export function pixelsToUnit(px: number, unit: ResizeUnit, dpi: number): number {
  if (!Number.isFinite(px) || px <= 0) return 0;
  const safeDpi = Number.isFinite(dpi) && dpi > 0 ? dpi : 300;
  switch (unit) {
    case 'px':
      return Math.round(px);
    case 'in':
      return Number((px / safeDpi).toFixed(2));
    case 'cm':
      return Number(((px / safeDpi) * 2.54).toFixed(2));
    case 'mm':
      return Number(((px / safeDpi) * 25.4).toFixed(1));
  }
}

export function stripFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot <= 0) return filename || 'image';
  return filename.slice(0, lastDot);
}

export function buildOutputFilename(
  originalName: string,
  suffix: string,
  actualMime: string
): string {
  const base =
    stripFileExtension(originalName)
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/\.{2,}/g, '.')
      .replace(/^[.-]+|[.-]+$/g, '') || 'nova-image';
  const cleanSuffix = suffix
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/^[.-]+|[.-]+$/g, '');
  const ext = OUTPUT_EXTENSION_MAP[actualMime] ?? 'png';
  return cleanSuffix ? `${base}-${cleanSuffix}.${ext}` : `${base}.${ext}`;
}

export function calculateSizeDeltaPercent(originalBytes: number, outputBytes: number): number {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0) return 0;
  return ((outputBytes - originalBytes) / originalBytes) * 100;
}

const encodingSupportCache = new Map<OutputImageMime, boolean>();

export async function supportsCanvasEncoding(mime: OutputImageMime): Promise<boolean> {
  const cached = encodingSupportCache.get(mime);
  if (cached !== undefined) {
    return cached;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, mime, 0.8);
    });
    const supported = Boolean(blob && blob.type === mime);
    encodingSupportCache.set(mime, supported);
    return supported;
  } catch {
    encodingSupportCache.set(mime, false);
    return false;
  }
}

export async function decodeImageFile(file: File): Promise<DecodedImage> {
  const mimeType = resolveFileMimeType(file);
  const isAnimatedHint = mimeType === 'image/gif';

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        mimeType,
        isAnimatedHint,
        dispose: () => {
          bitmap.close();
        },
      };
    } catch {
      // Fallback to HTMLImageElement decoding below for broader browser compatibility
    }
  }

  return new Promise<DecodedImage>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';

    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error(`Unable to read image dimensions from "${file.name}".`));
        return;
      }
      resolve({
        source: img,
        width,
        height,
        mimeType,
        isAnimatedHint,
        dispose: () => {
          URL.revokeObjectURL(objectUrl);
        },
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const formatLabel = mimeType || 'this format';
      reject(
        new Error(
          `Your browser could not decode "${file.name}" (${formatLabel}). Try converting to JPG, PNG, or WEBP first.`
        )
      );
    };

    img.src = objectUrl;
  });
}

export function renderImageToCanvas(
  decoded: DecodedImage,
  options: DrawOptions
): HTMLCanvasElement {
  const targetWidth = Math.max(1, Math.round(options.targetWidth));
  const targetHeight = Math.max(1, Math.round(options.targetHeight));
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize the browser 2D Canvas context.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const shouldFillBg =
    options.flattenAlpha || options.mode === 'fit' || Boolean(options.backgroundColor);
  if (shouldFillBg && options.backgroundColor) {
    ctx.fillStyle = options.backgroundColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  const srcW = decoded.width;
  const srcH = decoded.height;
  const zoom = Number.isFinite(options.zoom) && (options.zoom ?? 1) > 0 ? (options.zoom ?? 1) : 1;
  const offsetX = Math.max(-100, Math.min(100, options.offsetXPercent ?? 0)) / 100;
  const offsetY = Math.max(-100, Math.min(100, options.offsetYPercent ?? 0)) / 100;

  if (options.mode === 'stretch') {
    ctx.drawImage(decoded.source, 0, 0, srcW, srcH, 0, 0, targetWidth, targetHeight);
    return canvas;
  }

  if (options.mode === 'fit') {
    const scale = Math.min(targetWidth / srcW, targetHeight / srcH) * zoom;
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const dx = (targetWidth - drawW) / 2 + ((targetWidth - drawW) / 2) * offsetX;
    const dy = (targetHeight - drawH) / 2 + ((targetHeight - drawH) / 2) * offsetY;
    ctx.drawImage(decoded.source, 0, 0, srcW, srcH, dx, dy, drawW, drawH);
    return canvas;
  }

  const scale = Math.max(targetWidth / srcW, targetHeight / srcH) * zoom;
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const maxShiftX = Math.max(0, (drawW - targetWidth) / 2);
  const maxShiftY = Math.max(0, (drawH - targetHeight) / 2);
  const dx = (targetWidth - drawW) / 2 - maxShiftX * offsetX;
  const dy = (targetHeight - drawH) / 2 - maxShiftY * offsetY;
  ctx.drawImage(decoded.source, 0, 0, srcW, srcH, dx, dy, drawW, drawH);
  return canvas;
}

export async function encodeCanvasToBlob(
  canvas: HTMLCanvasElement,
  requestedMime: OutputImageMime,
  qualityNormalized = 0.9
): Promise<EncodedImageResult> {
  const clampedQuality = Math.max(0.01, Math.min(1, qualityNormalized));
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(
      resolve,
      requestedMime,
      requestedMime === 'image/png' ? undefined : clampedQuality
    );
  });
  if (!blob) {
    throw new Error(
      `Browser failed to encode canvas output as ${requestedMime}. Try a smaller dimension or another format.`
    );
  }
  const actualMime = blob.type || requestedMime;
  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    requestedMime,
    actualMime,
    mimeFallbackOccurred: actualMime !== requestedMime,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}
