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
import { createZipArchive } from '../../core/processing/zipBuilder';

export interface BatchJobOptions {
  readonly operation: 'resize' | 'compress' | 'convert';
  readonly outputMime: OutputImageMime;
  readonly quality: number;
  readonly maxWidthPx?: number;
  readonly maxHeightPx?: number;
  readonly fitMode: ResizeFitMode;
  readonly backgroundColor: string;
  readonly filenameSuffix: string;
}

export interface BatchProcessedItem {
  readonly id: string;
  readonly sourceName: string;
  readonly sourceBytes: number;
  readonly blob: Blob;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
  readonly actualMime: string;
  readonly mimeFallbackOccurred: boolean;
}

export interface BatchJobSummary {
  readonly completedCount: number;
  readonly failedCount: number;
  readonly archiveBlob?: Blob;
}

export async function processSingleBatchFile(
  id: string,
  file: File,
  options: BatchJobOptions
): Promise<BatchProcessedItem> {
  const decoded = await decodeImageFile(file);
  try {
    let targetW = decoded.width;
    let targetH = decoded.height;
    let drawMode: ResizeFitMode = options.fitMode;

    if (options.operation === 'resize' && options.maxWidthPx && options.maxHeightPx) {
      targetW = options.maxWidthPx;
      targetH = options.maxHeightPx;
    } else if (options.operation === 'compress' && options.maxWidthPx && options.maxWidthPx > 0) {
      const cap = options.maxWidthPx;
      if (targetW > cap || targetH > cap) {
        const scale = Math.min(cap / targetW, cap / targetH);
        targetW = Math.max(1, Math.round(targetW * scale));
        targetH = Math.max(1, Math.round(targetH * scale));
      }
      drawMode = 'fit';
    } else if (options.operation === 'convert') {
      drawMode = 'stretch';
    }

    const shouldFillBg = options.outputMime === 'image/jpeg' || drawMode === 'fit';
    const canvas = renderImageToCanvas(decoded, {
      targetWidth: targetW,
      targetHeight: targetH,
      mode: drawMode,
      backgroundColor: shouldFillBg ? options.backgroundColor : undefined,
      flattenAlpha: shouldFillBg,
    });

    const encoded = await encodeCanvasToBlob(
      canvas,
      options.outputMime,
      options.quality / 100
    );

    const suffix = options.filenameSuffix.trim() || options.operation;
    return {
      id,
      sourceName: file.name,
      sourceBytes: file.size,
      blob: encoded.blob,
      filename: buildOutputFilename(file.name, suffix, encoded.actualMime),
      width: encoded.width,
      height: encoded.height,
      actualMime: encoded.actualMime,
      mimeFallbackOccurred: encoded.mimeFallbackOccurred,
    };
  } finally {
    decoded.dispose();
  }
}

export function validateBatchFileMime(file: File, acceptedMimes: readonly string[]): boolean {
  const mime = resolveFileMimeType(file);
  return acceptedMimes.includes(mime);
}

export async function buildBatchZipArchive(
  items: readonly BatchProcessedItem[]
): Promise<Blob> {
  return createZipArchive(
    items.map((item) => ({
      filename: item.filename,
      blob: item.blob,
    }))
  );
}

export const batchProcessingEngine: LocalProcessingEngineContract<
  BatchJobOptions,
  BatchJobSummary
> = {
  engineId: 'nova.batch.queue-v1',
  supportsWebWorker: false,
  status: 'ready',
};
