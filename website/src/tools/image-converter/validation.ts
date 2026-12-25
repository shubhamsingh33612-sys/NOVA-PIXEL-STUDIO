import { validateImageFileInput } from '../../core/processing/processingPipeline';
import type { ToolValidationResult } from '../../types/tool';
import { IMAGE_CONVERTER_METADATA } from './config';

export type OutputMime = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ConverterInput {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly outputMime: string;
  readonly backgroundColor?: string;
}

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function validateConverterInput(input: unknown): ToolValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Conversion input object is required.'] };
  }
  const candidate = input as Partial<ConverterInput>;
  const fileCheck = validateImageFileInput(
    {
      name: String(candidate.fileName ?? ''),
      mimeType: String(candidate.mimeType ?? ''),
      sizeBytes: Number(candidate.sizeBytes ?? 0),
    },
    IMAGE_CONVERTER_METADATA.config
  );
  const errors = [...fileCheck.errors];
  const allowed = IMAGE_CONVERTER_METADATA.config.supportedOutputMimes as readonly string[];
  if (!candidate.outputMime || !allowed.includes(candidate.outputMime)) {
    errors.push(`Output format must be one of: ${allowed.join(', ')}.`);
  }
  if (
    candidate.outputMime === 'image/jpeg' &&
    candidate.backgroundColor !== undefined &&
    !HEX_COLOR_PATTERN.test(candidate.backgroundColor)
  ) {
    errors.push('Background fill color for JPG output must be a valid 6-digit hex color.');
  }
  return { valid: errors.length === 0, errors };
}
