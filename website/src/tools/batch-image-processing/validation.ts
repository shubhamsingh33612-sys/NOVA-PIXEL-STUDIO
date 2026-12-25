import { validateImageFileInput } from '../../core/processing/processingPipeline';
import type { ToolValidationResult } from '../../types/tool';
import { BATCH_PROCESSING_METADATA } from './config';

export interface BatchQueueFile {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface BatchProcessingInput {
  readonly files: readonly BatchQueueFile[];
}

export function validateBatchProcessingInput(input: unknown): ToolValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Batch queue input object is required.'] };
  }
  const candidate = input as Partial<BatchProcessingInput>;
  if (!Array.isArray(candidate.files) || candidate.files.length === 0) {
    return { valid: false, errors: ['At least one image file is required in the batch queue.'] };
  }
  const errors: string[] = [];
  const maxBatch = BATCH_PROCESSING_METADATA.config.maxBatchCount;
  if (candidate.files.length > maxBatch) {
    errors.push(`Batch queue exceeds the limit of ${maxBatch} files per run.`);
  }
  candidate.files.forEach((file, index) => {
    const check = validateImageFileInput(
      {
        name: String(file?.fileName ?? ''),
        mimeType: String(file?.mimeType ?? ''),
        sizeBytes: Number(file?.sizeBytes ?? 0),
      },
      BATCH_PROCESSING_METADATA.config
    );
    check.errors.forEach((err) => {
      errors.push(`File ${index + 1}: ${err}`);
    });
  });
  return { valid: errors.length === 0, errors };
}
