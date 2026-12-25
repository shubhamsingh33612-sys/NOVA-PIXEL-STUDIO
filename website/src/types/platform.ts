export type AuraTheme = 'light' | 'dark';

export type SupportedLocale = 'en';

export type RoutePath =
  | '/'
  | '/tools'
  | '/tools/image-resizer'
  | '/tools/image-compressor'
  | '/tools/image-converter'
  | '/tools/passport-photo-maker'
  | '/tools/batch-image-processing'
  | '/workspace'
  | '/about'
  | '/help'
  | '/privacy'
  | '/android';

export interface PlatformFeatureFlags {
  readonly localProcessingOnly: boolean;
  readonly cloudSyncEnabled: boolean;
  readonly accountsEnabled: boolean;
  readonly aiToolsEnabled: boolean;
  readonly backgroundEditingEnabled: boolean;
  readonly advancedEditingEnabled: boolean;
  readonly multiLanguageEnabled: boolean;
  readonly premiumTierEnabled: boolean;
}

export interface PlatformBrandTokens {
  readonly name: string;
  readonly shortName: string;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly darkBackground: string;
  readonly lightBackground: string;
  readonly packageId: string;
  readonly targetPlayLaunch: string;
}

export interface PlatformConfig {
  readonly schemaVersion: string;
  readonly platformVersion: string;
  readonly pluginApiVersion: number;
  readonly brand: PlatformBrandTokens;
  readonly flags: PlatformFeatureFlags;
  readonly defaultTheme: AuraTheme;
  readonly defaultLocale: SupportedLocale;
  readonly maxLocalRecentTools: number;
}

export interface RecentToolRecord {
  readonly toolId: string;
  readonly visitedAt: string;
}

export interface WorkspaceState {
  readonly schemaVersion: number;
  readonly theme: AuraTheme;
  readonly locale: SupportedLocale;
  readonly recentTools: readonly RecentToolRecord[];
  readonly updatedAt: string;
}
