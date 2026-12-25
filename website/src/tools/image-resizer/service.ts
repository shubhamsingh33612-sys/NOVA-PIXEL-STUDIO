import {
  buildOutputFilename,
  decodeImageFile,
  encodeCanvasToBlob,
  renderImageToCanvas,
  resolveFileMimeType,
  type OutputImageMime,
  type ResizeFitMode,
} from '../../core/processing/imageCodec';
import type { LocalProcessingEngineContract } from '../../core/processing/processingPipeline';
import { validateResizerInput } from './validation';

export interface ResizeOptions {
  readonly widthPx: number;
  readonly heightPx: number;
  readonly mode: ResizeFitMode;
  readonly outputMime: OutputImageMime;
  readonly quality: number;
  readonly backgroundColor: string;
}

export interface ResizeResult {
  readonly blob: Blob;
  readonly filename: string;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
  readonly outputWidth: number;
  readonly outputHeight: number;
  readonly actualMime: string;
  readonly mimeFallbackOccurred: boolean;
  readonly animatedNotice: boolean;
}

export const imageResizerEngine: LocalProcessingEngineContract<ResizeOptions, ResizeResult> = {
  engineId: 'nova.resizer.canvas-v1',
  supportsWebWorker: false,
  status: 'ready',
  async execute(file: File, options: ResizeOptions): Promise<ResizeResult> {
    const mimeType = resolveFileMimeType(file);
    const validation = validateResizerInput({
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
      widthPx: options.widthPx,
      heightPx: options.heightPx,
    });
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }

    const decoded = await decodeImageFile(file);
    try {
      const shouldFillBg = options.outputMime === 'image/jpeg' || options.mode === 'fit';
      const canvas = renderImageToCanvas(decoded, {
        targetWidth: options.widthPx,
        targetHeight: options.heightPx,
        mode: options.mode,
        backgroundColor: shouldFillBg ? options.backgroundColor : undefined,
        flattenAlpha: shouldFillBg,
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
          `${encoded.width}x${encoded.height}`,
          encoded.actualMime
        ),
        sourceWidth: decoded.width,
        sourceHeight: decoded.height,
        outputWidth: encoded.width,
        outputHeight: encoded.height,
        actualMime: encoded.actualMime,
        mimeFallbackOccurred: encoded.mimeFallbackOccurred,
        animatedNotice: decoded.isAnimatedHint,
      };
    } finally {
      decoded.dispose();
    }
  },
};
