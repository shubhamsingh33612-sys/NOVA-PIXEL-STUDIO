import type { ToolCapabilityConfig, ToolValidationResult } from '../../types/tool';

export interface FileValidationInput {
  readonly name: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface DimensionValidationInput {
  readonly width: number;
  readonly height: number;
}

/**
 * Pure local validation helpers shared across isolated tool modules.
 * Business logic and validation stay decoupled from React UI components.
 */
export function validateImageFileInput(
  file: FileValidationInput,
  config: ToolCapabilityConfig
): ToolValidationResult {
  const errors: string[] = [];

  if (!file.name.trim()) {
    errors.push('File name cannot be empty.');
  }
  if (!Number.isFinite(file.sizeBytes) || file.sizeBytes <= 0) {
    errors.push('File size must be greater than zero bytes.');
  } else if (file.sizeBytes > config.maxInputBytes) {
    const maxMb = Math.round(config.maxInputBytes / (1024 * 1024));
    errors.push(`File exceeds the ${maxMb} MB safety limit for this tool.`);
  }
  if (
    !config.acceptedInputMimes.includes(
      file.mimeType as ToolCapabilityConfig['acceptedInputMimes'][number]
    )
  ) {
    errors.push(`Unsupported format "${file.mimeType || 'unknown'}".`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateOutputDimensions(
  dims: DimensionValidationInput,
  maxDimensionPx: number
): ToolValidationResult {
  const errors: string[] = [];
  if (!Number.isFinite(dims.width) || dims.width <= 0) {
    errors.push('Width must be a positive number.');
  } else if (dims.width > maxDimensionPx) {
    errors.push(`Width cannot exceed ${maxDimensionPx} px.`);
  }
  if (!Number.isFinite(dims.height) || dims.height <= 0) {
    errors.push('Height must be a positive number.');
  } else if (dims.height > maxDimensionPx) {
    errors.push(`Height cannot exceed ${maxDimensionPx} px.`);
  }
  return { valid: errors.length === 0, errors };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatMimeLabel(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'JPG';
    case 'image/png':
      return 'PNG';
    case 'image/webp':
      return 'WEBP';
    case 'image/bmp':
      return 'BMP';
    case 'image/gif':
      return 'GIF';
    case 'image/avif':
      return 'AVIF';
    default:
      return mime.toUpperCase();
  }
}

export interface LocalProcessingEngineContract<TOptions, TOutput> {
  readonly engineId: string;
  readonly supportsWebWorker: boolean;
  readonly status: 'scheduled' | 'ready';
  execute?: (file: File, options: TOptions) => Promise<TOutput>;
}
