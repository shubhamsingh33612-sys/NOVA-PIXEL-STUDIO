import { validateImageFileInput } from '../../core/processing/processingPipeline';
import type { ToolValidationResult } from '../../types/tool';
import {
  IDENTITY_COUNTRY_CODES,
  PASSPORT_PHOTO_METADATA,
  type IdentityCountryCode,
} from './config';

export interface PassportPhotoInput {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly countryCode: string;
  readonly dpi: number;
}

const ALLOWED_DPI = [72, 96, 150, 200, 300, 600] as const;

export function isIdentityCountryCode(value: string): value is IdentityCountryCode {
  return (IDENTITY_COUNTRY_CODES as readonly string[]).includes(value);
}

export function validatePassportPhotoInput(input: unknown): ToolValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Passport photo input object is required.'] };
  }
  const candidate = input as Partial<PassportPhotoInput>;
  const fileCheck = validateImageFileInput(
    {
      name: String(candidate.fileName ?? ''),
      mimeType: String(candidate.mimeType ?? ''),
      sizeBytes: Number(candidate.sizeBytes ?? 0),
    },
    PASSPORT_PHOTO_METADATA.config
  );
  const errors = [...fileCheck.errors];
  const countryCode = String(candidate.countryCode ?? '');
  if (!isIdentityCountryCode(countryCode)) {
    errors.push(
      `Country reference must be one of: ${IDENTITY_COUNTRY_CODES.join(', ')}.`
    );
  }
  const dpi = Number(candidate.dpi ?? NaN);
  if (!(ALLOWED_DPI as readonly number[]).includes(dpi)) {
    errors.push(`DPI must be one of: ${ALLOWED_DPI.join(', ')}.`);
  }
  return { valid: errors.length === 0, errors };
}
