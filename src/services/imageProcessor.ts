import type {
  CompressionSettings,
  EditSettings,
  OutputFormat,
  ProcessedResult,
  ResizeSettings,
} from '../types';
import { toPixels } from '../config/presets';
import { compressCanvasToBlob } from './imageCompressor';
import { buildOutputFilename, formatSupportsTransparency } from './imageConverter';

/** Safe upper dimension per side for cross-browser / Android Chrome memory reliability */
export const MAX_CANVAS_SIDE = 8192;
const MAX_CANVAS_PIXELS = 40_000_000;

interface DecodedSource {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

/**
 * Loads an image respecting EXIF orientation via createImageBitmap when available,
 * falling back safely to HTMLImageElement with object URL cleanup.
 */
export async function decodeImageFile(file: File): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: 'from-image',
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => {
          try {
            bitmap.close();
          } catch {
            // ignore already closed
          }
        },
      };
    } catch {
      // Fallback below for browsers/formats where options fail (e.g. BMP, older Safari)
    }
  }

  return new Promise<DecodedSource>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to decode "${file.name}". Your browser may not support this image encoding.`));
    };
    img.src = objectUrl;
  });
}

export async function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  const decoded = await decodeImageFile(file);
  try {
    return { width: decoded.width, height: decoded.height };
  } finally {
    decoded.cleanup();
  }
}

export function validateResizeDimensions(resize: ResizeSettings): string | null {
  if (!Number.isFinite(resize.width) || resize.width <= 0) {
    return 'Width must be a positive number greater than 0.';
  }
  if (!Number.isFinite(resize.height) || resize.height <= 0) {
    return 'Height must be a positive number greater than 0.';
  }
  if (resize.unit !== 'px' && (!Number.isFinite(resize.dpi) || resize.dpi <= 0)) {
    return 'DPI must be a positive number greater than 0.';
  }
  return null;
}

export function getTargetPixelSize(resize: ResizeSettings): { width: number; height: number; clamped: boolean } {
  let width = toPixels(resize.width, resize.unit, resize.dpi);
  let height = toPixels(resize.height, resize.unit, resize.dpi);
  let clamped = false;

  if (width > MAX_CANVAS_SIDE || height > MAX_CANVAS_SIDE) {
    const scale = Math.min(MAX_CANVAS_SIDE / width, MAX_CANVAS_SIDE / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
    clamped = true;
  }

  if (width * height > MAX_CANVAS_PIXELS) {
    const scale = Math.sqrt(MAX_CANVAS_PIXELS / (width * height));
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
    clamped = true;
  }

  return { width, height, clamped };
}

/**
 * Applies a 3x3 unsharp-mask convolution kernel for real sharpening on the canvas.
 */
function applySharpen(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number): void {
  if (amount <= 0) return;
  const strength = Math.min(1, amount / 100) * 0.85;
  const srcData = ctx.getImageData(0, 0, width, height);
  const dstData = ctx.createImageData(width, height);
  const src = srcData.data;
  const dst = dstData.data;

  // Convolution weights: center = 1 + 4*s, cardinal neighbors = -s
  const center = 1 + 4 * strength;
  const side = -strength;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x++) {
      const idx = rowOffset + x * 4;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        dst[idx] = src[idx];
        dst[idx + 1] = src[idx + 1];
        dst[idx + 2] = src[idx + 2];
        dst[idx + 3] = src[idx + 3];
        continue;
      }
      const up = idx - width * 4;
      const down = idx + width * 4;
      const left = idx - 4;
      const right = idx + 4;

      for (let c = 0; c < 3; c++) {
        const val =
          src[idx + c] * center +
          (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * side;
        dst[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
      dst[idx + 3] = src[idx + 3];
    }
  }
  ctx.putImageData(dstData, 0, 0);
}

function normalizeRotation(deg: number): number {
  const n = Math.round(deg) % 360;
  return n < 0 ? n + 360 : n;
}

/**
 * Renders the transformed source image (rotation + flips + optional crop) onto an intermediate canvas.
 */
function renderTransformedSource(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  edit: EditSettings,
  maxIntermediateSide = 4096
): HTMLCanvasElement {
  const rot = normalizeRotation(edit.rotation);
  const swap = rot === 90 || rot === 270;
  let fullW = swap ? srcH : srcW;
  let fullH = swap ? srcW : srcH;

  let scale = 1;
  if (Math.max(fullW, fullH) > maxIntermediateSide) {
    scale = maxIntermediateSide / Math.max(fullW, fullH);
    fullW = Math.max(1, Math.round(fullW * scale));
    fullH = Math.max(1, Math.round(fullH * scale));
  }
  if (fullW * fullH > MAX_CANVAS_PIXELS) {
    const pixelScale = Math.sqrt(MAX_CANVAS_PIXELS / (fullW * fullH));
    scale *= pixelScale;
    fullW = Math.max(1, Math.round(fullW * pixelScale));
    fullH = Math.max(1, Math.round(fullH * pixelScale));
  }

  const rotatedCanvas = document.createElement('canvas');
  rotatedCanvas.width = fullW;
  rotatedCanvas.height = fullH;
  const rctx = rotatedCanvas.getContext('2d');
  if (!rctx) throw new Error('Could not initialize 2D canvas context.');

  rctx.imageSmoothingEnabled = true;
  rctx.imageSmoothingQuality = 'high';
  rctx.save();
  rctx.translate(fullW / 2, fullH / 2);
  rctx.rotate((rot * Math.PI) / 180);
  rctx.scale(edit.flipHorizontal ? -1 : 1, edit.flipVertical ? -1 : 1);
  rctx.drawImage(source, (-srcW * scale) / 2, (-srcH * scale) / 2, srcW * scale, srcH * scale);
  rctx.restore();

  if (!edit.crop) {
    return rotatedCanvas;
  }

  const cx = Math.max(0, Math.min(0.95, edit.crop.x));
  const cy = Math.max(0, Math.min(0.95, edit.crop.y));
  const cw = Math.max(0.05, Math.min(1 - cx, edit.crop.width));
  const ch = Math.max(0.05, Math.min(1 - cy, edit.crop.height));

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = Math.max(1, Math.round(fullW * cw));
  cropCanvas.height = Math.max(1, Math.round(fullH * ch));
  const cctx = cropCanvas.getContext('2d');
  if (!cctx) throw new Error('Could not initialize crop canvas context.');

  cctx.imageSmoothingEnabled = true;
  cctx.imageSmoothingQuality = 'high';
  cctx.drawImage(
    rotatedCanvas,
    fullW * cx,
    fullH * cy,
    fullW * cw,
    fullH * ch,
    0,
    0,
    cropCanvas.width,
    cropCanvas.height
  );

  // Release intermediate buffer
  rotatedCanvas.width = 0;
  rotatedCanvas.height = 0;
  return cropCanvas;
}

/**
 * Stepped downscale helper for sharper downsampling when shrinking images >2x.
 */
function steppedResize(
  srcCanvas: HTMLCanvasElement,
  targetW: number,
  targetH: number
): HTMLCanvasElement {
  let current = srcCanvas;
  let curW = srcCanvas.width;
  let curH = srcCanvas.height;

  while (curW * 0.5 > targetW && curH * 0.5 > targetH) {
    const nextW = Math.max(targetW, Math.round(curW * 0.5));
    const nextH = Math.max(targetH, Math.round(curH * 0.5));
    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sctx = step.getContext('2d');
    if (!sctx) break;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(current, 0, 0, nextW, nextH);
    if (current !== srcCanvas) {
      current.width = 0;
      current.height = 0;
    }
    current = step;
    curW = nextW;
    curH = nextH;
  }
  return current;
}

export interface ProcessImageOptions {
  file: File;
  resize: ResizeSettings;
  edit: EditSettings;
  format: OutputFormat;
  compression: CompressionSettings;
  customFilename?: string;
  filenamePrefix?: string;
  index?: number;
  existingNames?: Set<string>;
  previewMaxSide?: number;
  onProgress?: (percent: number) => void;
}

export async function renderProcessedCanvas(
  file: File,
  resize: ResizeSettings,
  edit: EditSettings,
  format: OutputFormat,
  previewMaxSide?: number
): Promise<{ canvas: HTMLCanvasElement; targetWidth: number; targetHeight: number; clamped: boolean }> {
  const decoded = await decodeImageFile(file);
  try {
    const { width: fullTargetW, height: fullTargetH, clamped } = getTargetPixelSize(resize);

    let renderW = fullTargetW;
    let renderH = fullTargetH;
    if (previewMaxSide && Math.max(renderW, renderH) > previewMaxSide) {
      const pScale = previewMaxSide / Math.max(renderW, renderH);
      renderW = Math.max(1, Math.round(renderW * pScale));
      renderH = Math.max(1, Math.round(renderH * pScale));
    }

    const intermediateMaxSide = previewMaxSide
      ? Math.max(1400, previewMaxSide * 2)
      : Math.min(MAX_CANVAS_SIDE, Math.max(4096, Math.max(fullTargetW, fullTargetH)));

    const transformed = renderTransformedSource(
      decoded.source,
      decoded.width,
      decoded.height,
      edit,
      intermediateMaxSide
    );

    const outCanvas = document.createElement('canvas');
    outCanvas.width = renderW;
    outCanvas.height = renderH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) {
      transformed.width = 0;
      transformed.height = 0;
      throw new Error('Could not initialize output canvas context.');
    }

    const allowTransparency = formatSupportsTransparency(format) && edit.transparentBackground;
    if (!allowTransparency) {
      ctx.fillStyle = edit.backgroundColor || '#FFFFFF';
      ctx.fillRect(0, 0, renderW, renderH);
    }

    // Build CSS filter string for live brightness/contrast/saturation/grayscale/blur
    const filters: string[] = [];
    if (edit.brightness !== 100) filters.push(`brightness(${edit.brightness}%)`);
    if (edit.contrast !== 100) filters.push(`contrast(${edit.contrast}%)`);
    if (edit.saturation !== 100) filters.push(`saturate(${edit.saturation}%)`);
    if (edit.grayscale) filters.push('grayscale(100%)');
    if (edit.blur > 0) filters.push(`blur(${edit.blur}px)`);
    ctx.filter = filters.length > 0 ? filters.join(' ') : 'none';

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const srcW = transformed.width;
    const srcH = transformed.height;
    const zoom = Math.max(1, Math.min(3, edit.zoom || 1));

    let drawX = 0;
    let drawY = 0;
    let drawW = renderW;
    let drawH = renderH;

    if (resize.mode === 'stretch') {
      drawW = renderW * zoom;
      drawH = renderH * zoom;
      drawX = (renderW - drawW) / 2;
      drawY = (renderH - drawH) / 2;
    } else if (resize.mode === 'fit') {
      const ratio = Math.min(renderW / srcW, renderH / srcH) * zoom;
      drawW = srcW * ratio;
      drawH = srcH * ratio;
      drawX = (renderW - drawW) / 2;
      drawY = (renderH - drawH) / 2;
    } else {
      // 'fill' and 'crop' cover the frame symmetrically
      const ratio = Math.max(renderW / srcW, renderH / srcH) * zoom;
      drawW = srcW * ratio;
      drawH = srcH * ratio;
      drawX = (renderW - drawW) / 2;
      drawY = (renderH - drawH) / 2;
    }

    const resizedSource = steppedResize(
      transformed,
      Math.max(1, Math.round(drawW)),
      Math.max(1, Math.round(drawH))
    );

    ctx.drawImage(resizedSource, drawX, drawY, drawW, drawH);
    ctx.filter = 'none';

    if (edit.sharpen > 0 && renderW * renderH <= 12_000_000) {
      applySharpen(ctx, renderW, renderH, edit.sharpen);
    }

    if (resizedSource !== transformed) {
      resizedSource.width = 0;
      resizedSource.height = 0;
    }
    transformed.width = 0;
    transformed.height = 0;

    return {
      canvas: outCanvas,
      targetWidth: fullTargetW,
      targetHeight: fullTargetH,
      clamped,
    };
  } finally {
    decoded.cleanup();
  }
}

export async function processImage(options: ProcessImageOptions): Promise<ProcessedResult> {
  const {
    file,
    resize,
    edit,
    format,
    compression,
    customFilename,
    filenamePrefix,
    index,
    existingNames,
    onProgress,
  } = options;

  const dimensionError = validateResizeDimensions(resize);
  if (dimensionError) {
    throw new Error(dimensionError);
  }

  onProgress?.(15);
  const { canvas, targetWidth, targetHeight, clamped } = await renderProcessedCanvas(
    file,
    resize,
    edit,
    format
  );

  onProgress?.(60);
  const compressed = await compressCanvasToBlob(canvas, format, compression);

  // Free canvas GPU/RAM backing store immediately
  canvas.width = 0;
  canvas.height = 0;

  onProgress?.(90);
  const filename = buildOutputFilename(file.name, targetWidth, targetHeight, format, {
    customName: customFilename,
    prefix: filenamePrefix,
    index,
    existingNames,
  });

  const url = URL.createObjectURL(compressed.blob);
  const notes: string[] = [];
  if (clamped) {
    notes.push(`Dimensions capped to ${targetWidth} × ${targetHeight} px for browser memory safety.`);
  }
  if (compressed.note) {
    notes.push(compressed.note);
  }

  onProgress?.(100);
  return {
    blob: compressed.blob,
    url,
    width: targetWidth,
    height: targetHeight,
    size: compressed.blob.size,
    format,
    filename,
    qualityUsed: compressed.qualityUsed,
    targetMet: compressed.targetMet,
    note: notes.length > 0 ? notes.join(' ') : undefined,
    processedAt: Date.now(),
  };
}
