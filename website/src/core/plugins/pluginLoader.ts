import { PLATFORM_CONFIG } from '../../config/platform.config';
import type { NovaToolPlugin, PluginRegistrationResult } from '../../types/plugin';
import { toolRegistry } from '../registry/toolRegistry';

/**
 * Validates and registers a modular tool plugin into the central Tool Registry.
 * Enables future AI, background editing, advanced editing, and premium modules
 * to attach cleanly without modifying the website shell.
 */
export function registerToolPlugin(plugin: NovaToolPlugin): PluginRegistrationResult {
  const errors: string[] = [];

  if (!plugin.pluginId.trim()) {
    errors.push('Plugin id is required.');
  }
  if (plugin.pluginApiVersion !== PLATFORM_CONFIG.pluginApiVersion) {
    errors.push(
      `Plugin "${plugin.pluginId}" targets API v${plugin.pluginApiVersion}, expected v${PLATFORM_CONFIG.pluginApiVersion}.`
    );
  }
  if (plugin.tools.length === 0) {
    errors.push(`Plugin "${plugin.pluginId}" declares zero tool modules.`);
  }

  if (errors.length > 0) {
    return {
      accepted: false,
      pluginId: plugin.pluginId,
      registeredToolIds: [],
      errors,
    };
  }

  const registeredToolIds: string[] = [];
  for (const definition of plugin.tools) {
    try {
      if (!toolRegistry.has(definition.metadata.id)) {
        toolRegistry.register(definition);
        registeredToolIds.push(definition.metadata.id);
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  return {
    accepted: errors.length === 0,
    pluginId: plugin.pluginId,
    registeredToolIds,
    errors,
  };
}
