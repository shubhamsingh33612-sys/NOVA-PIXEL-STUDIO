import type { PlatformConfig } from '../types/platform';

export const PLATFORM_CONFIG: PlatformConfig = {
  schemaVersion: '1.0.0',
  platformVersion: '0.1.0',
  pluginApiVersion: 1,
  brand: {
    name: 'NOVA PIXEL STUDIO',
    shortName: 'NOVA',
    primaryColor: '#2563EB',
    accentColor: '#60A5FA',
    darkBackground: '#0B1120',
    lightBackground: '#F8FAFC',
    packageId: 'com.novapixelstudio.app',
    targetPlayLaunch: '08 August 2027',
  },
  flags: {
    localProcessingOnly: true,
    cloudSyncEnabled: false,
    accountsEnabled: false,
    aiToolsEnabled: false,
    backgroundEditingEnabled: false,
    advancedEditingEnabled: false,
    multiLanguageEnabled: false,
    premiumTierEnabled: false,
  },
  defaultTheme: 'light',
  defaultLocale: 'en',
  maxLocalRecentTools: 12,
};

export interface ExpansionDomain {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly extensionPoint: string;
  readonly enabled: boolean;
}

export const FUTURE_EXPANSION_DOMAINS: readonly ExpansionDomain[] = [
  {
    id: 'ai-image-tools',
    title: 'AI Image Tools',
    summary: 'Plug in on-device or opt-in AI utilities through the plugin loader without altering the shell or existing tools.',
    extensionPoint: 'registerToolPlugin() · category: "ai"',
    enabled: PLATFORM_CONFIG.flags.aiToolsEnabled,
  },
  {
    id: 'background-editing',
    title: 'Background Editing',
    summary: 'Isolated background replacement, solid-color fill, and transparent mask workflows registered under editing.',
    extensionPoint: 'registerToolPlugin() · category: "editing"',
    enabled: PLATFORM_CONFIG.flags.backgroundEditingEnabled,
  },
  {
    id: 'advanced-editing',
    title: 'Advanced Image Editing',
    summary: 'Non-destructive adjustment pipelines, crop presets, and filter chains backed by pure processing adapters.',
    extensionPoint: 'src/core/processing/processingPipeline.ts',
    enabled: PLATFORM_CONFIG.flags.advancedEditingEnabled,
  },
  {
    id: 'new-formats',
    title: 'Additional File Formats',
    summary: 'Extend accepted and output MIME capabilities inside each tool config schema as browser codec support expands.',
    extensionPoint: 'ToolCapabilityConfig.supportedOutputMimes',
    enabled: true,
  },
  {
    id: 'multi-language',
    title: 'Additional Languages',
    summary: 'Message catalog architecture ready for additional locales without introducing a heavy i18n runtime.',
    extensionPoint: 'src/config/locales.ts',
    enabled: PLATFORM_CONFIG.flags.multiLanguageEnabled,
  },
  {
    id: 'premium-features',
    title: 'Optional Premium Modules',
    summary: 'Per-tool tier metadata cleanly isolates future pro modules while keeping core local utilities open.',
    extensionPoint: 'ToolMetadata.tier · PlatformFeatureFlags',
    enabled: PLATFORM_CONFIG.flags.premiumTierEnabled,
  },
];
