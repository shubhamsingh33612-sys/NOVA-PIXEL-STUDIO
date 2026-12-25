import { lazy } from 'react';
import type { ToolModuleDefinition } from '../../types/tool';
import { IMAGE_RESIZER_METADATA } from './config';
import { validateResizerInput } from './validation';

export const imageResizerTool: ToolModuleDefinition = {
  metadata: IMAGE_RESIZER_METADATA,
  component: lazy(() => import('./ToolView')),
  validateInput: validateResizerInput,
};
