import { lazy } from 'react';
import type { ToolModuleDefinition } from '../../types/tool';
import { IMAGE_CONVERTER_METADATA } from './config';
import { validateConverterInput } from './validation';

export const imageConverterTool: ToolModuleDefinition = {
  metadata: IMAGE_CONVERTER_METADATA,
  component: lazy(() => import('./ToolView')),
  validateInput: validateConverterInput,
};
