export type DimensionUnit = 'px' | 'cm' | 'mm' | 'in';

export type ResizeMode = 'fit' | 'fill' | 'stretch' | 'crop';

export type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export type PresetCategory = 'identity' | 'social' | 'print' | 'web';

export type IdentityCountry = 'india' | 'usa' | 'uk' | 'eu' | 'canada' | 'australia' | 'global';

export interface PresetVariant {
  country: IdentityCountry;
  label: string;
  width: number;
  height: number;
  unit: DimensionUnit;
  dpi: number;
  note?: string;
}

export interface SizePreset {
  id: string;
  name: string;
  category: PresetCategory;
  width: number;
  height: number;
  unit: DimensionUnit;
  dpi: number;
  description: string;
  defaultMode?: ResizeMode;
  defaultBg?: string;
  variants?: PresetVariant[];
}

export interface CropRect {
  /** Normalized 0..1 coordinates relative to the transformed image */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EditSettings {
  rotation: number; // degrees, multiples of 90
  flipHorizontal: boolean;
  flipVertical: boolean;
  zoom: number; // 1.0 .. 3.0
  brightness: number; // 0 .. 200 (100 default)
  contrast: number; // 0 .. 200 (100 default)
  saturation: number; // 0 .. 200 (100 default)
  grayscale: boolean;
  blur: number; // 0 .. 12 px
  sharpen: number; // 0 .. 100
  backgroundColor: string;
  transparentBackground: boolean;
  crop: CropRect | null;
}

export interface ResizeSettings {
  width: number;
  height: number;
  unit: DimensionUnit;
  dpi: number;
  lockAspectRatio: boolean;
  mode: ResizeMode;
  presetId: string | null;
  presetLabel: string | null;
  country: IdentityCountry;
}

export type CompressionProfile = 'custom' | 'small' | 'medium' | 'high';

export type TargetSizeUnit = 'KB' | 'MB';

export interface CompressionSettings {
  enabled: boolean;
  quality: number; // 1..100
  profile: CompressionProfile;
  useTargetSize: boolean;
  targetSize: number;
  targetUnit: TargetSizeUnit;
}

export interface ProcessedResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  size: number;
  format: OutputFormat;
  filename: string;
  qualityUsed: number;
  targetMet: boolean | null;
  note?: string;
  processedAt: number;
}

export type ItemStatus = 'idle' | 'processing' | 'done' | 'error';

export interface ImageQueueItem {
  id: string;
  file: File;
  name: string;
  size: number;
  mimeType: string;
  width: number;
  height: number;
  previewUrl: string;
  status: ItemStatus;
  progress: number;
  error?: string;
  warning?: string;
  result?: ProcessedResult;
  isAnimatedGif?: boolean;
}

export interface HistoryEntry {
  id: string;
  originalName: string;
  outputName: string;
  originalWidth: number;
  originalHeight: number;
  finalWidth: number;
  finalHeight: number;
  originalSize: number;
  finalSize: number;
  format: OutputFormat;
  presetLabel: string | null;
  processedAt: number;
  batchCount?: number;
}

export type ApkBuildStatus = 'available' | 'not_built' | 'building' | 'failed';

export type ApkBuildType = 'release' | 'debug';

export interface ApkVersionRecord {
  version: string;
  buildType?: ApkBuildType;
  buildDate: string | null;
  fileSizeBytes: number | null;
  downloadUrl: string;
  sha256?: string | null;
  releaseNotes: string[];
}

export interface ApkReleaseManifest {
  appName: string;
  packageId: string;
  latestVersion: string;
  minAndroidVersion: string;
  status: ApkBuildStatus;
  buildType?: ApkBuildType | null;
  buildDate: string | null;
  fileSizeBytes: number | null;
  sha256: string | null;
  downloadUrl: string | null;
  buildRunUrl?: string | null;
  releaseNotes: string[];
  previousVersions: ApkVersionRecord[];
}

export type AppView = 'dashboard' | 'studio' | 'batch' | 'history' | 'apk';

export type StudioTab = 'presets' | 'dimensions' | 'edit' | 'compress' | 'format';

export const DEFAULT_EDIT_SETTINGS: EditSettings = {
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  zoom: 1,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: false,
  blur: 0,
  sharpen: 0,
  backgroundColor: '#FFFFFF',
  transparentBackground: false,
  crop: null,
};

export const DEFAULT_RESIZE_SETTINGS: ResizeSettings = {
  width: 1080,
  height: 1080,
  unit: 'px',
  dpi: 300,
  lockAspectRatio: true,
  mode: 'fill',
  presetId: 'ig-square',
  presetLabel: 'Instagram Square',
  country: 'india',
};

export const DEFAULT_COMPRESSION_SETTINGS: CompressionSettings = {
  enabled: true,
  quality: 88,
  profile: 'high',
  useTargetSize: false,
  targetSize: 200,
  targetUnit: 'KB',
};
