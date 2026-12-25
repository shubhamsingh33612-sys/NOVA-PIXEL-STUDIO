import { lazy } from 'react';
import type { ToolModuleDefinition } from '../../types/tool';
import { BATCH_PROCESSING_METADATA } from './config';
import { validateBatchProcessingInput } from './validation';

export const batchProcessingTool: ToolModuleDefinition = {
  metadata: BATCH_PROCESSING_METADATA,
  component: lazy(() => import('./ToolView')),
  validateInput: validateBatchProcessingInput,
};
