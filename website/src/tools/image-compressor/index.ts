import { lazy } from 'react';
import type { ToolModuleDefinition } from '../../types/tool';
import { IMAGE_COMPRESSOR_METADATA } from './config';
import { validateCompressorInput } from './validation';

export const imageCompressorTool: ToolModuleDefinition = {
  metadata: IMAGE_COMPRESSOR_METADATA,
  component: lazy(() => import('./ToolView')),
  validateInput: validateCompressorInput,
};
