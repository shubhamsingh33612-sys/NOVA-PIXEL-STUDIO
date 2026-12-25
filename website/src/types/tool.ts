import type { ComponentType, LazyExoticComponent } from 'react';
import type { RoutePath } from './platform';

export type ToolCategory =
  | 'dimensions'
  | 'optimization'
  | 'format'
  | 'identity'
  | 'batch'
  | 'ai'
  | 'editing';

export type ToolAvailability = 'available' | 'foundation' | 'planned';

export type ToolTier = 'free' | 'future-pro';

export type SupportedMimeType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/bmp'
  | 'image/gif'
  | 'image/avif';

export interface ToolCapabilityConfig {
  readonly schemaVersion: string;
  readonly maxInputBytes: number;
  readonly maxBatchCount: number;
  readonly maxDimensionPx: number;
  readonly acceptedInputMimes: readonly SupportedMimeType[];
  readonly supportedOutputMimes: readonly ('image/jpeg' | 'image/png' | 'image/webp')[];
  readonly localOnly: boolean;
  readonly requiresNetwork: boolean;
}

export interface ToolValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
}

export interface ToolMetadata {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly description: string;
  readonly category: ToolCategory;
  readonly categoryLabel: string;
  readonly route: RoutePath;
  readonly version: string;
  readonly availability: ToolAvailability;
  readonly tier: ToolTier;
  readonly keywords: readonly string[];
  readonly plannedCapabilities: readonly string[];
  readonly relatedToolIds: readonly string[];
  readonly accentToken: 'blue' | 'sky';
  readonly supportsBatch: boolean;
  readonly localOnly: boolean;
  readonly config: ToolCapabilityConfig;
}

export interface ToolModuleDefinition {
  readonly metadata: ToolMetadata;
  readonly component: LazyExoticComponent<ComponentType<ToolViewProps>>;
  readonly validateInput?: (input: unknown) => ToolValidationResult;
}

export interface ToolViewProps {
  readonly tool: ToolMetadata;
  readonly onNavigate: (route: RoutePath) => void;
  readonly relatedTools: readonly ToolMetadata[];
}
