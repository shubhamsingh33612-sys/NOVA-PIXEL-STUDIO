import {
  buildOutputFilename,
  decodeImageFile,
  encodeCanvasToBlob,
  renderImageToCanvas,
  resolveFileMimeType,
  unitToPixels,
  type OutputImageMime,
} from '../../core/processing/imageCodec';
import type { LocalProcessingEngineContract } from '../../core/processing/processingPipeline';
import { PASSPORT_COUNTRY_PRESETS, type IdentityCountryCode } from './config';
import { validatePassportPhotoInput } from './validation';

export interface PassportPhotoOptions {
  readonly countryCode: IdentityCountryCode;
  readonly dpi: 200 | 300 | 600;
  readonly outputMime: OutputImageMime;
  readonly quality: number;
  readonly backgroundColor: string;
  readonly zoom: number;
  readonly offsetXPercent: number;
  readonly offsetYPercent: number;
  readonly includePrintSheet: boolean;
  readonly includeCutGuides: boolean;
}

export interface PassportSheetOutput {
  readonly blob: Blob;
  readonly filename: string;
  readonly width: number;
  readonly height: number;
  readonly copiesCount: number;
  readonly actualMime: string;
}

export interface PassportPhotoResult {
  readonly singleBlob: Blob;
  readonly singleFilename: string;
  readonly singleWidth: number;
  readonly singleHeight: number;
  readonly actualMime: string;
  readonly mimeFallbackOccurred: boolean;
  readonly printSheet?: PassportSheetOutput;
}

export function getPassportPresetPixels(countryCode: IdentityCountryCode, dpi: number) {
  const preset =
    PASSPORT_COUNTRY_PRESETS.find((item) => item.code === countryCode) ??
    PASSPORT_COUNTRY_PRESETS[0];
  return {
    preset,
    widthPx: unitToPixels(preset.width, preset.unit, dpi),
    heightPx: unitToPixels(preset.height, preset.unit, dpi),
  };
}

function buildPrintSheetCanvas(
  photoCanvas: HTMLCanvasElement,
  dpi: number,
  includeCutGuides: boolean
): { canvas: HTMLCanvasElement; copiesCount: number } {
  const sheetW = unitToPixels(6, 'in', dpi);
  const sheetH = unitToPixels(4, 'in', dpi);
  const marginPx = Math.max(12, Math.round(unitToPixels(4, 'mm', dpi)));
  const gapPx = Math.max(8, Math.round(unitToPixels(3, 'mm', dpi)));

  const cols = Math.max(1, Math.floor((sheetW - marginPx * 2 + gapPx) / (photoCanvas.width + gapPx)));
  const rows = Math.max(1, Math.floor((sheetH - marginPx * 2 + gapPx) / (photoCanvas.height + gapPx)));

  const sheet = document.createElement('canvas');
  sheet.width = sheetW;
  sheet.height = sheetH;
  const ctx = sheet.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to create print sheet Canvas context.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetW, sheetH);

  const totalGridW = cols * photoCanvas.width + (cols - 1) * gapPx;
  const totalGridH = rows * photoCanvas.height + (rows - 1) * gapPx;
  const startX = Math.round((sheetW - totalGridW) / 2);
  const startY = Math.round((sheetH - totalGridH) / 2);

  let count = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = startX + c * (photoCanvas.width + gapPx);
      const y = startY + r * (photoCanvas.height + gapPx);
      ctx.drawImage(photoCanvas, x, y);
      if (includeCutGuides) {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = Math.max(1, Math.round(dpi / 150));
        ctx.strokeRect(x, y, photoCanvas.width, photoCanvas.height);
      }
      count += 1;
    }
  }

  return { canvas: sheet, copiesCount: count };
}

export const passportPhotoEngine: LocalProcessingEngineContract<
  PassportPhotoOptions,
  PassportPhotoResult
> = {
  engineId: 'nova.passport.sheet-v1',
  supportsWebWorker: false,
  status: 'ready',
  async execute(file: File, options: PassportPhotoOptions): Promise<PassportPhotoResult> {
    const mime = resolveFileMimeType(file);
    const validation = validatePassportPhotoInput({
      fileName: file.name,
      mimeType: mime,
      sizeBytes: file.size,
      countryCode: options.countryCode,
      dpi: options.dpi,
    });
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }

    const { widthPx, heightPx } = getPassportPresetPixels(options.countryCode, options.dpi);
    const decoded = await decodeImageFile(file);
    try {
      const singleCanvas = renderImageToCanvas(decoded, {
        targetWidth: widthPx,
        targetHeight: heightPx,
        mode: 'fill',
        backgroundColor: options.backgroundColor,
        flattenAlpha: true,
        zoom: options.zoom,
        offsetXPercent: options.offsetXPercent,
        offsetYPercent: options.offsetYPercent,
      });

      const encodedSingle = await encodeCanvasToBlob(
        singleCanvas,
        options.outputMime,
        options.quality / 100
      );

      let printSheet: PassportSheetOutput | undefined;
      if (options.includePrintSheet) {
        const built = buildPrintSheetCanvas(
          singleCanvas,
          options.dpi,
          options.includeCutGuides
        );
        const encodedSheet = await encodeCanvasToBlob(
          built.canvas,
          options.outputMime,
          options.quality / 100
        );
        printSheet = {
          blob: encodedSheet.blob,
          filename: buildOutputFilename(
            file.name,
            `passport-${options.countryCode}-sheet-6x4`,
            encodedSheet.actualMime
          ),
          width: encodedSheet.width,
          height: encodedSheet.height,
          copiesCount: built.copiesCount,
          actualMime: encodedSheet.actualMime,
        };
      }

      return {
        singleBlob: encodedSingle.blob,
        singleFilename: buildOutputFilename(
          file.name,
          `passport-${options.countryCode}-${encodedSingle.width}x${encodedSingle.height}`,
          encodedSingle.actualMime
        ),
        singleWidth: encodedSingle.width,
        singleHeight: encodedSingle.height,
        actualMime: encodedSingle.actualMime,
        mimeFallbackOccurred: encodedSingle.mimeFallbackOccurred,
        printSheet,
      };
    } finally {
      decoded.dispose();
    }
  },
};
