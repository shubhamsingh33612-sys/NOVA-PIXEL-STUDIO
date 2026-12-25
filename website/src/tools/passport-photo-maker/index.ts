import { lazy } from 'react';
import type { ToolModuleDefinition } from '../../types/tool';
import { PASSPORT_PHOTO_METADATA } from './config';
import { validatePassportPhotoInput } from './validation';

export const passportPhotoTool: ToolModuleDefinition = {
  metadata: PASSPORT_PHOTO_METADATA,
  component: lazy(() => import('./ToolView')),
  validateInput: validatePassportPhotoInput,
};
