import {
  validateImageFileInput,
  validateOutputDimensions,
} from '../../core/processing/processingPipeline';
import type { ToolValidationResult } from '../../types/tool';
import { IMAGE_RESIZER_METADATA } from './config';

export interface ResizerInput {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly widthPx: number;
  readonly heightPx: number;
}

export function validateResizerInput(input: unknown): ToolValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Resize input object is required.'] };
  }
  const candidate = input as Partial<ResizerInput>;
  const fileCheck = validateImageFileInput(
    {
      name: String(candidate.fileName ?? ''),
      mimeType: String(candidate.mimeType ?? ''),
      sizeBytes: Number(candidate.sizeBytes ?? 0),
    },
    IMAGE_RESIZER_METADATA.config
  );
  const dimCheck = validateOutputDimensions(
    {
      width: Number(candidate.widthPx ?? 0),
      height: Number(candidate.heightPx ?? 0),
    },
    IMAGE_RESIZER_METADATA.config.maxDimensionPx
  );
  const errors = [...fileCheck.errors, ...dimCheck.errors];
  return { valid: errors.length === 0, errors };
}
