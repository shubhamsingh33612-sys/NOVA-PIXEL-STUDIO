import type { ToolModuleDefinition } from './tool';

export interface NovaToolPlugin {
  readonly pluginId: string;
  readonly pluginVersion: string;
  readonly pluginApiVersion: number;
  readonly displayName: string;
  readonly author: string;
  readonly tools: readonly ToolModuleDefinition[];
}

export interface PluginRegistrationResult {
  readonly accepted: boolean;
  readonly pluginId: string;
  readonly registeredToolIds: readonly string[];
  readonly errors: readonly string[];
}
