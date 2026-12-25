import type { ToolMetadata } from '../../types/tool';

export type IdentityCountryCode =
  | 'india'
  | 'usa'
  | 'uk'
  | 'eu'
  | 'canada'
  | 'australia'
  | 'global';

export interface PassportCountryPreset {
  readonly code: IdentityCountryCode;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly unit: 'mm' | 'in';
  readonly recommendedDpi: 300;
  readonly note: string;
}

export const PASSPORT_COUNTRY_PRESETS: readonly PassportCountryPreset[] = [
  {
    code: 'india',
    label: 'India (35 × 45 mm)',
    width: 35,
    height: 45,
    unit: 'mm',
    recommendedDpi: 300,
    note: 'Common offline/studio reference. Some online portals require 51 × 51 mm (2 × 2 in).',
  },
  {
    code: 'usa',
    label: 'United States (2 × 2 in)',
    width: 2,
    height: 2,
    unit: 'in',
    recommendedDpi: 300,
    note: 'Square 600 × 600 px minimum reference at 300 DPI.',
  },
  {
    code: 'uk',
    label: 'United Kingdom (35 × 45 mm)',
    width: 35,
    height: 45,
    unit: 'mm',
    recommendedDpi: 300,
    note: 'Plain light grey or cream background is commonly requested.',
  },
  {
    code: 'eu',
    label: 'European Union (35 × 45 mm)',
    width: 35,
    height: 45,
    unit: 'mm',
    recommendedDpi: 300,
    note: 'Biometric ICAO reference ratio. Verify specific national office guidelines.',
  },
  {
    code: 'canada',
    label: 'Canada (50 × 70 mm)',
    width: 50,
    height: 70,
    unit: 'mm',
    recommendedDpi: 300,
    note: 'Larger portrait format with specific head-height requirements.',
  },
  {
    code: 'australia',
    label: 'Australia (35 × 45 mm)',
    width: 35,
    height: 45,
    unit: 'mm',
    recommendedDpi: 300,
    note: 'Verify latest Australian Passport Office photo specifications.',
  },
  {
    code: 'global',
    label: 'ICAO Reference (35 × 45 mm)',
    width: 35,
    height: 45,
    unit: 'mm',
    recommendedDpi: 300,
    note: 'General starting reference only; confirm exact issuing authority rules.',
  },
];

export const IDENTITY_COUNTRY_CODES: readonly IdentityCountryCode[] = PASSPORT_COUNTRY_PRESETS.map(
  (item) => item.code
);

export const PASSPORT_PHOTO_METADATA: ToolMetadata = {
  id: 'passport-photo-maker',
  slug: 'passport-photo-maker',
  name: 'Passport Photo Maker',
  shortName: 'Passport Photo',
  tagline: 'Prepare country-reference passport photos and 4×6 print sheets locally.',
  description:
    'A dedicated browser-first module for preparing passport and ID photo dimensions across seven reference regions with interactive pan/zoom framing and optional 4×6 print-sheet tiling. Always verify exact rules with the issuing authority before submission.',
  category: 'identity',
  categoryLabel: 'Identity',
  route: '/tools/passport-photo-maker',
  version: '1.0.0',
  availability: 'available',
  tier: 'free',
  keywords: ['passport', 'id photo', 'visa', 'india', 'usa', 'uk', 'eu', 'canada', 'australia', 'dpi'],
  plannedCapabilities: [
    'Reference region selectors: India, USA, UK, EU, Canada, Australia, and Global',
    'Physical millimeter and inch dimension mapping at 200, 300, or 600 DPI',
    'Interactive pan and zoom crop framing with guide overlay',
    'Solid light-neutral background fill controls',
    'Printable 4×6 inch sheet tiling with optional cut guides',
    'Local-only processing with zero portrait uploads',
  ],
  relatedToolIds: ['image-resizer', 'image-compressor'],
  accentToken: 'sky',
  supportsBatch: false,
  localOnly: true,
  config: {
    schemaVersion: '1.0.0',
    maxInputBytes: 50 * 1024 * 1024,
    maxBatchCount: 1,
    maxDimensionPx: 8192,
    acceptedInputMimes: ['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/gif', 'image/avif'],
    supportedOutputMimes: ['image/jpeg', 'image/png', 'image/webp'],
    localOnly: true,
    requiresNetwork: false,
  },
};
