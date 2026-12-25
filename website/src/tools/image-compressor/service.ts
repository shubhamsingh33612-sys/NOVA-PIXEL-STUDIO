import {
  buildOutputFilename,
  decodeImageFile,
  encodeCanvasToBlob,
  renderImageToCanvas,
  resolveFileMimeType,
  type OutputImageMime,
} from '../../core/processing/imageCodec';
import type { LocalProcessingEngineContract } from '../../core/processing/processingPipeline';
import { validateCompressorInput } from './validation';

export interface CompressionOptions {
  readonly mode: 'quality' | 'target-size';
  readonly quality: number;
  readonly targetSizeKb?: number;
  readonly maxDimensionPx?: number;
  readonly outputMime: OutputImageMime;
  readonly maxIterations: number;
  readonly backgroundColor: string;
  readonly onProgress?: (step: number, totalSteps: number, candidateBytes: number) => void;
}

export interface CompressionResult {
  readonly blob: Blob;
  readonly filename: string;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
  readonly outputWidth: number;
  readonly outputHeight: number;
  readonly actualMime: string;
  readonly finalQualityPercent: number;
  readonly iterationsUsed: number;
  readonly targetMet: boolean;
  readonly mimeFallbackOccurred: boolean;
  readonly animatedNotice: boolean;
  readonly note?: string;
}

export const imageCompressorEngine: LocalProcessingEngineContract<
  CompressionOptions,
  CompressionResult
> = {
  engineId: 'nova.compressor.binary-search-v1',
  supportsWebWorker: false,
  status: 'ready',
  async execute(file: File, options: CompressionOptions): Promise<CompressionResult> {
    const mimeType = resolveFileMimeType(file);
    const validation = validateCompressorInput({
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
      quality: options.quality,
      targetSizeKb: options.mode === 'target-size' ? options.targetSizeKb : undefined,
    });
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }

    const decoded = await decodeImageFile(file);
    try {
      let targetW = decoded.width;
      let targetH = decoded.height;
      const cap = options.maxDimensionPx;
      if (cap && cap > 0 && (targetW > cap || targetH > cap)) {
        const scale = Math.min(cap / targetW, cap / targetH);
        targetW = Math.max(1, Math.round(targetW * scale));
        targetH = Math.max(1, Math.round(targetH * scale));
      }

      const canvas = renderImageToCanvas(decoded, {
        targetWidth: targetW,
        targetHeight: targetH,
        mode: 'fit',
        backgroundColor: options.outputMime === 'image/jpeg' ? options.backgroundColor : undefined,
        flattenAlpha: options.outputMime === 'image/jpeg',
      });

      if (options.outputMime === 'image/png') {
        options.onProgress?.(1, 1, 0);
        const encoded = await encodeCanvasToBlob(canvas, 'image/png', 1);
        options.onProgress?.(1, 1, encoded.blob.size);
        const targetBytes =
          options.mode === 'target-size' && options.targetSizeKb
            ? options.targetSizeKb * 1024
            : undefined;
        return {
          blob: encoded.blob,
          filename: buildOutputFilename(file.name, 'compressed', encoded.actualMime),
          sourceWidth: decoded.width,
          sourceHeight: decoded.height,
          outputWidth: encoded.width,
          outputHeight: encoded.height,
          actualMime: encoded.actualMime,
          finalQualityPercent: 100,
          iterationsUsed: 1,
          targetMet: targetBytes ? encoded.blob.size <= targetBytes : true,
          mimeFallbackOccurred: encoded.mimeFallbackOccurred,
          animatedNotice: decoded.isAnimatedHint,
          note: 'PNG is lossless; browser Canvas ignores quality sliders for PNG. Switch to JPG or WEBP for stronger size reduction.',
        };
      }

      if (options.mode === 'quality' || !options.targetSizeKb) {
        const encoded = await encodeCanvasToBlob(
          canvas,
          options.outputMime,
          options.quality / 100
        );
        options.onProgress?.(1, 1, encoded.blob.size);
        return {
          blob: encoded.blob,
          filename: buildOutputFilename(file.name, 'compressed', encoded.actualMime),
          sourceWidth: decoded.width,
          sourceHeight: decoded.height,
          outputWidth: encoded.width,
          outputHeight: encoded.height,
          actualMime: encoded.actualMime,
          finalQualityPercent: Math.round(options.quality),
          iterationsUsed: 1,
          targetMet: true,
          mimeFallbackOccurred: encoded.mimeFallbackOccurred,
          animatedNotice: decoded.isAnimatedHint,
        };
      }

      const targetBytes = options.targetSizeKb * 1024;
      const totalSteps = Math.max(4, Math.min(10, options.maxIterations));
      let low = 0.05;
      let high = 0.96;
      let bestUnder: { blob: Blob; quality: number; actualMime: string; fallback: boolean } | null =
        null;
      let smallest: { blob: Blob; quality: number; actualMime: string; fallback: boolean } | null =
        null;
      let iterationsUsed = 0;

      for (let i = 1; i <= totalSteps; i += 1) {
        const mid = (low + high) / 2;
        const encoded = await encodeCanvasToBlob(canvas, options.outputMime, mid);
        iterationsUsed = i;
        options.onProgress?.(i, totalSteps, encoded.blob.size);

        if (!smallest || encoded.blob.size < smallest.blob.size) {
          smallest = {
            blob: encoded.blob,
            quality: mid,
            actualMime: encoded.actualMime,
            fallback: encoded.mimeFallbackOccurred,
          };
        }

        if (encoded.blob.size <= targetBytes) {
          if (!bestUnder || encoded.blob.size > bestUnder.blob.size) {
            bestUnder = {
              blob: encoded.blob,
              quality: mid,
              actualMime: encoded.actualMime,
              fallback: encoded.mimeFallbackOccurred,
            };
          }
          low = mid;
        } else {
          high = mid;
        }

        if (high - low < 0.02 && bestUnder) {
          break;
        }
      }

      const chosen = bestUnder ?? smallest;
      if (!chosen) {
        throw new Error('Compression produced no output blob.');
      }

      const targetMet = chosen.blob.size <= targetBytes;
      return {
        blob: chosen.blob,
        filename: buildOutputFilename(file.name, 'compressed', chosen.actualMime),
        sourceWidth: decoded.width,
        sourceHeight: decoded.height,
        outputWidth: targetW,
        outputHeight: targetH,
        actualMime: chosen.actualMime,
        finalQualityPercent: Math.round(chosen.quality * 100),
        iterationsUsed,
        targetMet,
        mimeFallbackOccurred: chosen.fallback,
        animatedNotice: decoded.isAnimatedHint,
        note: targetMet
          ? undefined
          : `Minimum quality (${Math.round(chosen.quality * 100)}%) produced ${Math.ceil(
              chosen.blob.size / 1024
            )} KB, which is above your ${options.targetSizeKb} KB target. Try lowering the max dimension cap or choosing WEBP.`,
      };
    } finally {
      decoded.dispose();
    }
  },
};
