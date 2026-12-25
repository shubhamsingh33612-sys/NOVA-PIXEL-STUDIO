import {
  buildOutputFilename,
  decodeImageFile,
  encodeCanvasToBlob,
  renderImageToCanvas,
  resolveFileMimeType,
  type OutputImageMime,
} from '../../core/processing/imageCodec';
import type { LocalProcessingEngineContract } from '../../core/processing/processingPipeline';
import { validateConverterInput } from './validation';

export interface ConversionOptions {
  readonly outputMime: OutputImageMime;
  readonly quality: number;
  readonly flattenAlphaWithHex: string;
  readonly filenameSuffix?: string;
}

export interface ConversionResult {
  readonly blob: Blob;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
  readonly sourceMime: string;
  readonly actualMime: string;
  readonly mimeFallbackOccurred: boolean;
  readonly animatedNotice: boolean;
}

export const imageConverterEngine: LocalProcessingEngineContract<
  ConversionOptions,
  ConversionResult
> = {
  engineId: 'nova.converter.codec-v1',
  supportsWebWorker: false,
  status: 'ready',
  async execute(file: File, options: ConversionOptions): Promise<ConversionResult> {
    const sourceMime = resolveFileMimeType(file);
    const validation = validateConverterInput({
      fileName: file.name,
      mimeType: sourceMime,
      sizeBytes: file.size,
      outputMime: options.outputMime,
      backgroundColor:
        options.outputMime === 'image/jpeg' ? options.flattenAlphaWithHex : undefined,
    });
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }

    const decoded = await decodeImageFile(file);
    try {
      const canvas = renderImageToCanvas(decoded, {
        targetWidth: decoded.width,
        targetHeight: decoded.height,
        mode: 'stretch',
        backgroundColor:
          options.outputMime === 'image/jpeg' ? options.flattenAlphaWithHex : undefined,
        flattenAlpha: options.outputMime === 'image/jpeg',
      });
      const encoded = await encodeCanvasToBlob(
        canvas,
        options.outputMime,
        options.quality / 100
      );
      return {
        blob: encoded.blob,
        filename: buildOutputFilename(
          file.name,
          options.filenameSuffix ?? 'converted',
          encoded.actualMime
        ),
        width: encoded.width,
        height: encoded.height,
        sourceMime,
        actualMime: encoded.actualMime,
        mimeFallbackOccurred: encoded.mimeFallbackOccurred,
        animatedNotice: decoded.isAnimatedHint,
      };
    } finally {
      decoded.dispose();
    }
  },
};
