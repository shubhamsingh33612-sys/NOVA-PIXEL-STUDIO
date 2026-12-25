import { validateImageFileInput } from '../../core/processing/processingPipeline';
import type { ToolValidationResult } from '../../types/tool';
import { IMAGE_COMPRESSOR_METADATA } from './config';

export interface CompressorInput {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly quality: number;
  readonly targetSizeKb?: number;
}

const MIN_QUALITY = 1;
const MAX_QUALITY = 100;
const MIN_TARGET_KB = 5;
const MAX_TARGET_KB = 50 * 1024;

export function validateCompressorInput(input: unknown): ToolValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Compression input object is required.'] };
  }
  const candidate = input as Partial<CompressorInput>;
  const fileCheck = validateImageFileInput(
    {
      name: String(candidate.fileName ?? ''),
      mimeType: String(candidate.mimeType ?? ''),
      sizeBytes: Number(candidate.sizeBytes ?? 0),
    },
    IMAGE_COMPRESSOR_METADATA.config
  );
  const errors = [...fileCheck.errors];
  const quality = Number(candidate.quality ?? NaN);
  if (!Number.isFinite(quality) || quality < MIN_QUALITY || quality > MAX_QUALITY) {
    errors.push(`Quality must be between ${MIN_QUALITY} and ${MAX_QUALITY}.`);
  }
  if (candidate.targetSizeKb !== undefined) {
    const targetKb = Number(candidate.targetSizeKb);
    if (!Number.isFinite(targetKb) || targetKb < MIN_TARGET_KB || targetKb > MAX_TARGET_KB) {
      errors.push(
        `Target size must be between ${MIN_TARGET_KB} KB and ${MAX_TARGET_KB} KB.`
      );
    }
  }
  return { valid: errors.length === 0, errors };
}
