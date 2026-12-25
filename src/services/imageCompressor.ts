import type { CompressionSettings, OutputFormat } from '../types';
import { formatBytes, formatSupportsLossyQuality } from './imageConverter';

export interface CompressionOutcome {
  blob: Blob;
  qualityUsed: number; // 1..100
  targetMet: boolean | null;
  note?: string;
}

export function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mime: OutputFormat,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size <= 0) {
          reject(new Error(`Browser failed to encode image as ${mime}.`));
          return;
        }
        const actualType = blob.type.toLowerCase();
        const normalizedActual = actualType === 'image/jpg' ? 'image/jpeg' : actualType;
        if (normalizedActual && normalizedActual !== mime) {
          reject(
            new Error(
              `This browser does not support encoding ${mime.replace('image/', '').toUpperCase()} (returned ${actualType}). Choose JPG or PNG instead.`
            )
          );
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

export function getTargetBytes(settings: CompressionSettings): number | null {
  if (!settings.useTargetSize || !Number.isFinite(settings.targetSize) || settings.targetSize <= 0) {
    return null;
  }
  return settings.targetUnit === 'MB'
    ? Math.round(settings.targetSize * 1024 * 1024)
    : Math.round(settings.targetSize * 1024);
}

/**
 * Compresses a rendered canvas into an output Blob.
 * Uses iterative binary search over quality (0.05..0.98) for JPEG/WebP when a target file size is enabled.
 */
export async function compressCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  settings: CompressionSettings
): Promise<CompressionOutcome> {
  const supportsLossy = formatSupportsLossyQuality(format);
  const desiredQuality = settings.enabled ? Math.max(1, Math.min(100, settings.quality)) : 96;
  const targetBytes = settings.enabled ? getTargetBytes(settings) : null;

  // Lossless PNG path
  if (!supportsLossy) {
    const blob = await canvasToBlobAsync(canvas, format);
    if (targetBytes !== null) {
      const met = blob.size <= targetBytes;
      return {
        blob,
        qualityUsed: 100,
        targetMet: met,
        note: met
          ? undefined
          : `PNG is lossless and ignores quality sliders. Output is ${formatBytes(blob.size)}; switch to JPG or WEBP to reduce file size toward ${formatBytes(targetBytes)}.`,
      };
    }
    return {
      blob,
      qualityUsed: 100,
      targetMet: null,
    };
  }

  // Standard quality path (no target size)
  if (targetBytes === null) {
    const blob = await canvasToBlobAsync(canvas, format, desiredQuality / 100);
    return {
      blob,
      qualityUsed: desiredQuality,
      targetMet: null,
    };
  }

  // Iterative binary search for target file size
  let low = 0.05;
  let high = 0.98;
  let bestBlob: Blob | null = null;
  let bestQuality = high;

  // First check highest quality; if it already fits, try returning it directly
  const highBlob = await canvasToBlobAsync(canvas, format, high);
  if (highBlob.size <= targetBytes) {
    return {
      blob: highBlob,
      qualityUsed: Math.round(high * 100),
      targetMet: true,
    };
  }

  // Check lowest quality floor
  const lowBlob = await canvasToBlobAsync(canvas, format, low);
  if (lowBlob.size > targetBytes) {
    return {
      blob: lowBlob,
      qualityUsed: Math.round(low * 100),
      targetMet: false,
      note: `Smallest achievable size at these dimensions is ${formatBytes(lowBlob.size)} (target ${formatBytes(targetBytes)}). Try smaller pixel dimensions to hit the target.`,
    };
  }

  bestBlob = lowBlob;
  bestQuality = low;

  for (let i = 0; i < 7; i++) {
    const mid = (low + high) / 2;
    const blob = await canvasToBlobAsync(canvas, format, mid);
    if (blob.size <= targetBytes) {
      bestBlob = blob;
      bestQuality = mid;
      low = mid;
    } else {
      high = mid;
    }
    // Stop early when within 2% of target under ceiling
    if (bestBlob.size >= targetBytes * 0.97 && bestBlob.size <= targetBytes) {
      break;
    }
  }

  return {
    blob: bestBlob,
    qualityUsed: Math.round(bestQuality * 100),
    targetMet: bestBlob.size <= targetBytes,
  };
}
