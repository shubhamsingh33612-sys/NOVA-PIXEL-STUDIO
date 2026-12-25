import { registerToolPlugin } from '../core/plugins/pluginLoader';
import type { NovaToolPlugin, PluginRegistrationResult } from '../types/plugin';
import { batchProcessingTool } from './batch-image-processing';
import { imageCompressorTool } from './image-compressor';
import { imageConverterTool } from './image-converter';
import { imageResizerTool } from './image-resizer';
import { passportPhotoTool } from './passport-photo-maker';

export const CORE_TOOLS_PLUGIN: NovaToolPlugin = {
  pluginId: 'nova.core.tools',
  pluginVersion: '1.0.0',
  pluginApiVersion: 1,
  displayName: 'NOVA Core Studio Tools',
  author: 'NOVA PIXEL STUDIO',
  tools: [
    imageResizerTool,
    imageCompressorTool,
    imageConverterTool,
    passportPhotoTool,
    batchProcessingTool,
  ],
};

let initialized = false;

export function registerBuiltinTools(): PluginRegistrationResult | null {
  if (initialized) {
    return null;
  }
  initialized = true;
  return registerToolPlugin(CORE_TOOLS_PLUGIN);
}
