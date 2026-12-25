import type { DimensionUnit, IdentityCountry, PresetCategory, SizePreset } from '../types';

export const PRESET_CATEGORIES: Array<{
  id: PresetCategory;
  label: string;
  description: string;
}> = [
  {
    id: 'identity',
    label: 'Identity Photos',
    description: 'Passport, visa, ID, and application reference dimensions by country.',
  },
  {
    id: 'social',
    label: 'Social Media',
    description: 'Standard pixel frames for posts, stories, banners, and profile avatars.',
  },
  {
    id: 'print',
    label: 'Documents & Print',
    description: 'ISO paper sizes, US sheets, and classic photo print dimensions at your chosen DPI.',
  },
  {
    id: 'web',
    label: 'Web & Digital',
    description: 'Thumbnails, hero banners, logos, product shots, app icons, and favicons.',
  },
];

export const IDENTITY_COUNTRIES: Array<{ id: IdentityCountry; label: string }> = [
  { id: 'india', label: 'India' },
  { id: 'usa', label: 'United States' },
  { id: 'uk', label: 'United Kingdom' },
  { id: 'eu', label: 'European Union' },
  { id: 'canada', label: 'Canada' },
  { id: 'australia', label: 'Australia' },
  { id: 'global', label: 'Standard Reference' },
];

export const DPI_OPTIONS = [72, 96, 150, 200, 300, 600];

/**
 * Centralized editable preset catalog.
 * Note: Government ID, passport, and visa dimensions change over time and vary
 * by portal or embassy. Always verify against the issuing authority's latest guidelines.
 */
export const SIZE_PRESETS: SizePreset[] = [
  // A. IDENTITY PHOTOS
  {
    id: 'passport-photo',
    name: 'Passport Photo',
    category: 'identity',
    width: 35,
    height: 45,
    unit: 'mm',
    dpi: 300,
    description: 'Configurable reference size by country. Verify latest authority guidelines.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
    variants: [
      { country: 'india', label: 'India (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300, note: 'Common offline/studio reference. Some online portals require 51 × 51 mm.' },
      { country: 'usa', label: 'United States (2 × 2 in)', width: 2, height: 2, unit: 'in', dpi: 300, note: 'Square 600 × 600 px minimum reference for US digital uploads.' },
      { country: 'uk', label: 'United Kingdom (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300, note: 'Light grey or cream background is commonly requested.' },
      { country: 'eu', label: 'European Union (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300, note: 'Biometric ICAO reference ratio. Check national office rules.' },
      { country: 'canada', label: 'Canada (50 × 70 mm)', width: 50, height: 70, unit: 'mm', dpi: 300, note: 'Larger portrait format with head-height requirements.' },
      { country: 'australia', label: 'Australia (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
      { country: 'global', label: 'ICAO Reference (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
    ],
  },
  {
    id: 'visa-photo',
    name: 'Visa Photo',
    category: 'identity',
    width: 2,
    height: 2,
    unit: 'in',
    dpi: 300,
    description: 'Embassy requirements vary widely. Select region and confirm specifications.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
    variants: [
      { country: 'usa', label: 'US Visa (2 × 2 in)', width: 2, height: 2, unit: 'in', dpi: 300, note: '600 × 600 px square reference.' },
      { country: 'eu', label: 'Schengen Visa (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
      { country: 'uk', label: 'UK Visa (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
      { country: 'india', label: 'India e-Visa (2 × 2 in)', width: 2, height: 2, unit: 'in', dpi: 300, note: 'Confirm KB limit required by the portal.' },
      { country: 'canada', label: 'Canada Visa (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
      { country: 'australia', label: 'Australia Visa (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
      { country: 'global', label: 'Standard Square (600 × 600 px)', width: 600, height: 600, unit: 'px', dpi: 300 },
    ],
  },
  {
    id: 'pan-card-photo',
    name: 'PAN Card Photo',
    category: 'identity',
    width: 25,
    height: 35,
    unit: 'mm',
    dpi: 200,
    description: 'Common India PAN portal reference (check NSDL / UTIITSL rules before uploading).',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
    variants: [
      { country: 'india', label: 'India PAN (25 × 35 mm · 200 DPI)', width: 25, height: 35, unit: 'mm', dpi: 200, note: 'Roughly 197 × 276 px. Check KB limit (often 20–50 KB).' },
      { country: 'global', label: 'Compact Portrait (213 × 213 px)', width: 213, height: 213, unit: 'px', dpi: 300, note: 'UTIITSL reference alternative — always confirm portal.' },
    ],
  },
  {
    id: 'aadhaar-photo',
    name: 'Aadhaar Photo',
    category: 'identity',
    width: 35,
    height: 45,
    unit: 'mm',
    dpi: 300,
    description: 'Standard portrait reference for supporting documents and ID copies.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
    variants: [
      { country: 'india', label: 'India Reference (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300, note: 'Biometric enrollment photos are captured at centers.' },
      { country: 'global', label: 'Digital Copy (413 × 531 px)', width: 413, height: 531, unit: 'px', dpi: 300 },
    ],
  },
  {
    id: 'driving-licence-photo',
    name: 'Driving Licence Photo',
    category: 'identity',
    width: 35,
    height: 45,
    unit: 'mm',
    dpi: 300,
    description: 'Reference size for regional driving licence portals and forms.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
    variants: [
      { country: 'india', label: 'India Sarathi Ref (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300, note: 'Some state RTO portals request 20 KB JPEG limits.' },
      { country: 'uk', label: 'UK Licence (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
      { country: 'eu', label: 'EU Licence (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
      { country: 'usa', label: 'US Reference (2 × 2 in)', width: 2, height: 2, unit: 'in', dpi: 300, note: 'DMV photos are typically taken in person.' },
      { country: 'global', label: 'Portrait Reference (35 × 45 mm)', width: 35, height: 45, unit: 'mm', dpi: 300 },
    ],
  },
  {
    id: 'id-card-photo',
    name: 'ID Card Photo',
    category: 'identity',
    width: 30,
    height: 40,
    unit: 'mm',
    dpi: 300,
    description: 'Corporate badge and organization ID card portrait reference.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'student-id-photo',
    name: 'Student ID Photo',
    category: 'identity',
    width: 300,
    height: 400,
    unit: 'px',
    dpi: 300,
    description: 'Clean 3:4 portrait frame suitable for school and university portals.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'job-application-photo',
    name: 'Job Application Photo',
    category: 'identity',
    width: 400,
    height: 500,
    unit: 'px',
    dpi: 300,
    description: '4:5 vertical headshot for recruiting portals and exam applications.',
    defaultMode: 'fill',
    defaultBg: '#F8FAFC',
  },
  {
    id: 'resume-photo',
    name: 'Resume Photo',
    category: 'identity',
    width: 600,
    height: 600,
    unit: 'px',
    dpi: 300,
    description: 'Crisp square portrait for CVs, portfolios, and professional profiles.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
  },

  // B. SOCIAL MEDIA
  {
    id: 'ig-square',
    name: 'Instagram Square',
    category: 'social',
    width: 1080,
    height: 1080,
    unit: 'px',
    dpi: 72,
    description: '1:1 square feed post.',
    defaultMode: 'fill',
  },
  {
    id: 'ig-portrait',
    name: 'Instagram Portrait',
    category: 'social',
    width: 1080,
    height: 1350,
    unit: 'px',
    dpi: 72,
    description: '4:5 vertical feed post for maximum feed space.',
    defaultMode: 'fill',
  },
  {
    id: 'ig-story',
    name: 'Instagram Story',
    category: 'social',
    width: 1080,
    height: 1920,
    unit: 'px',
    dpi: 72,
    description: '9:16 vertical frame for Stories and Reels covers.',
    defaultMode: 'fill',
  },
  {
    id: 'yt-thumbnail',
    name: 'YouTube Thumbnail',
    category: 'social',
    width: 1280,
    height: 720,
    unit: 'px',
    dpi: 72,
    description: '16:9 HD video thumbnail.',
    defaultMode: 'fill',
  },
  {
    id: 'yt-banner',
    name: 'YouTube Channel Art',
    category: 'social',
    width: 2560,
    height: 1440,
    unit: 'px',
    dpi: 72,
    description: '16:9 high-resolution channel banner.',
    defaultMode: 'fill',
  },
  {
    id: 'yt-profile',
    name: 'YouTube Profile',
    category: 'social',
    width: 800,
    height: 800,
    unit: 'px',
    dpi: 72,
    description: '1:1 square avatar.',
    defaultMode: 'fill',
  },
  {
    id: 'fb-post',
    name: 'Facebook Post',
    category: 'social',
    width: 1200,
    height: 630,
    unit: 'px',
    dpi: 72,
    description: 'Landscape link preview and feed image.',
    defaultMode: 'fill',
  },
  {
    id: 'fb-cover',
    name: 'Facebook Cover',
    category: 'social',
    width: 820,
    height: 312,
    unit: 'px',
    dpi: 72,
    description: 'Desktop page cover banner.',
    defaultMode: 'fill',
  },
  {
    id: 'whatsapp-dp',
    name: 'WhatsApp DP',
    category: 'social',
    width: 640,
    height: 640,
    unit: 'px',
    dpi: 72,
    description: 'Square display picture optimized for circular crop.',
    defaultMode: 'fill',
  },
  {
    id: 'linkedin-profile',
    name: 'LinkedIn Profile',
    category: 'social',
    width: 400,
    height: 400,
    unit: 'px',
    dpi: 72,
    description: 'Standard professional avatar.',
    defaultMode: 'fill',
  },
  {
    id: 'linkedin-banner',
    name: 'LinkedIn Banner',
    category: 'social',
    width: 1584,
    height: 396,
    unit: 'px',
    dpi: 72,
    description: '4:1 profile background header.',
    defaultMode: 'fill',
  },
  {
    id: 'x-post',
    name: 'X/Twitter Post',
    category: 'social',
    width: 1600,
    height: 900,
    unit: 'px',
    dpi: 72,
    description: '16:9 sharp timeline photo.',
    defaultMode: 'fill',
  },

  // C. DOCUMENTS & PRINT
  {
    id: 'print-a4',
    name: 'A4',
    category: 'print',
    width: 210,
    height: 297,
    unit: 'mm',
    dpi: 300,
    description: 'ISO standard document sheet (2480 × 3508 px at 300 DPI).',
    defaultMode: 'fit',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'print-a5',
    name: 'A5',
    category: 'print',
    width: 148,
    height: 210,
    unit: 'mm',
    dpi: 300,
    description: 'Half of A4 for booklets and flyers.',
    defaultMode: 'fit',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'print-a6',
    name: 'A6',
    category: 'print',
    width: 105,
    height: 148,
    unit: 'mm',
    dpi: 300,
    description: 'Postcard and pocket print size.',
    defaultMode: 'fit',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'print-letter',
    name: 'Letter',
    category: 'print',
    width: 8.5,
    height: 11,
    unit: 'in',
    dpi: 300,
    description: 'North American standard document sheet.',
    defaultMode: 'fit',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'print-legal',
    name: 'Legal',
    category: 'print',
    width: 8.5,
    height: 14,
    unit: 'in',
    dpi: 300,
    description: 'Extended North American legal document sheet.',
    defaultMode: 'fit',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'print-4x6',
    name: '4 × 6 inch',
    category: 'print',
    width: 4,
    height: 6,
    unit: 'in',
    dpi: 300,
    description: 'Classic album photo print.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'print-5x7',
    name: '5 × 7 inch',
    category: 'print',
    width: 5,
    height: 7,
    unit: 'in',
    dpi: 300,
    description: 'Framed greeting and portrait print.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'print-8x10',
    name: '8 × 10 inch',
    category: 'print',
    width: 8,
    height: 10,
    unit: 'in',
    dpi: 300,
    description: 'Wall frame and studio print.',
    defaultMode: 'fill',
    defaultBg: '#FFFFFF',
  },

  // D. WEB & DIGITAL
  {
    id: 'web-thumb-sm',
    name: 'Small Thumbnail',
    category: 'web',
    width: 150,
    height: 150,
    unit: 'px',
    dpi: 72,
    description: 'Compact list or avatar preview.',
    defaultMode: 'fill',
  },
  {
    id: 'web-thumb-md',
    name: 'Medium Thumbnail',
    category: 'web',
    width: 320,
    height: 240,
    unit: 'px',
    dpi: 72,
    description: '4:3 gallery card preview.',
    defaultMode: 'fill',
  },
  {
    id: 'web-thumb-lg',
    name: 'Large Thumbnail',
    category: 'web',
    width: 640,
    height: 480,
    unit: 'px',
    dpi: 72,
    description: 'High-clarity blog or showcase preview.',
    defaultMode: 'fill',
  },
  {
    id: 'web-banner',
    name: 'Website Banner',
    category: 'web',
    width: 1920,
    height: 600,
    unit: 'px',
    dpi: 72,
    description: 'Wide hero or promotional strip.',
    defaultMode: 'fill',
  },
  {
    id: 'web-logo',
    name: 'Website Logo',
    category: 'web',
    width: 512,
    height: 512,
    unit: 'px',
    dpi: 72,
    description: 'Clean square mark container; preserves PNG transparency.',
    defaultMode: 'fit',
  },
  {
    id: 'web-ecommerce',
    name: 'E-commerce Product Image',
    category: 'web',
    width: 1200,
    height: 1200,
    unit: 'px',
    dpi: 72,
    description: 'Centered product frame suitable for zoomable storefronts.',
    defaultMode: 'fit',
    defaultBg: '#FFFFFF',
  },
  {
    id: 'web-app-icon',
    name: 'App Icon',
    category: 'web',
    width: 512,
    height: 512,
    unit: 'px',
    dpi: 72,
    description: 'PWA and app store master icon size.',
    defaultMode: 'fill',
  },
  {
    id: 'web-favicon',
    name: 'Favicon',
    category: 'web',
    width: 64,
    height: 64,
    unit: 'px',
    dpi: 72,
    description: 'Crisp browser tab icon (export as PNG).',
    defaultMode: 'fit',
  },
];

export const QUICK_PRESET_IDS = [
  'passport-photo',
  'ig-square',
  'ig-story',
  'yt-thumbnail',
  'print-a4',
  'web-ecommerce',
];

const MM_PER_INCH = 25.4;
const CM_PER_INCH = 2.54;

export function toPixels(value: number, unit: DimensionUnit, dpi: number): number {
  const safeDpi = Math.max(1, dpi || 96);
  const safeVal = Number.isFinite(value) && value > 0 ? value : 1;
  switch (unit) {
    case 'px':
      return Math.max(1, Math.round(safeVal));
    case 'in':
      return Math.max(1, Math.round(safeVal * safeDpi));
    case 'cm':
      return Math.max(1, Math.round((safeVal / CM_PER_INCH) * safeDpi));
    case 'mm':
      return Math.max(1, Math.round((safeVal / MM_PER_INCH) * safeDpi));
  }
}

export function fromPixels(px: number, unit: DimensionUnit, dpi: number): number {
  const safeDpi = Math.max(1, dpi || 96);
  const safePx = Number.isFinite(px) && px > 0 ? px : 1;
  switch (unit) {
    case 'px':
      return Math.round(safePx);
    case 'in':
      return Number((safePx / safeDpi).toFixed(2));
    case 'cm':
      return Number(((safePx / safeDpi) * CM_PER_INCH).toFixed(2));
    case 'mm':
      return Number(((safePx / safeDpi) * MM_PER_INCH).toFixed(1));
  }
}

export function convertUnit(
  value: number,
  fromUnit: DimensionUnit,
  toUnit: DimensionUnit,
  dpi: number
): number {
  if (fromUnit === toUnit) return value;
  const px = toPixels(value, fromUnit, dpi);
  return fromPixels(px, toUnit, dpi);
}

export function resolvePresetDimensions(
  preset: SizePreset,
  country: IdentityCountry
): { width: number; height: number; unit: DimensionUnit; dpi: number; label: string; note?: string } {
  if (preset.variants && preset.variants.length > 0) {
    const match =
      preset.variants.find((v) => v.country === country) ||
      preset.variants.find((v) => v.country === 'global') ||
      preset.variants[0];
    return {
      width: match.width,
      height: match.height,
      unit: match.unit,
      dpi: match.dpi,
      label: `${preset.name} (${match.country === 'global' ? 'Ref' : IDENTITY_COUNTRIES.find((c) => c.id === match.country)?.label ?? match.country})`,
      note: match.note,
    };
  }
  return {
    width: preset.width,
    height: preset.height,
    unit: preset.unit,
    dpi: preset.dpi,
    label: preset.name,
  };
}

export function formatPresetSize(width: number, height: number, unit: DimensionUnit, dpi: number): string {
  const pxW = toPixels(width, unit, dpi);
  const pxH = toPixels(height, unit, dpi);
  if (unit === 'px') {
    return `${pxW} × ${pxH} px`;
  }
  return `${width} × ${height} ${unit} (${pxW} × ${pxH} px @ ${dpi} DPI)`;
}
