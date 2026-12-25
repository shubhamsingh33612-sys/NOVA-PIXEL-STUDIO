import type { OutputFormat } from '../types';

export interface FormatOption {
  mime: OutputFormat;
  label: string;
  extension: string;
  supportsTransparency: boolean;
  supportsLossyQuality: boolean;
  description: string;
}

export const OUTPUT_FORMATS: FormatOption[] = [
  {
    mime: 'image/jpeg',
    label: 'JPG',
    extension: 'jpg',
    supportsTransparency: false,
    supportsLossyQuality: true,
    description: 'Smallest photo files for web, email, and government portals. Transparency fills with background color.',
  },
  {
    mime: 'image/png',
    label: 'PNG',
    extension: 'png',
    supportsTransparency: true,
    supportsLossyQuality: false,
    description: 'Lossless crisp edges and logos. Preserves full alpha transparency.',
  },
  {
    mime: 'image/webp',
    label: 'WEBP',
    extension: 'webp',
    supportsTransparency: true,
    supportsLossyQuality: true,
    description: 'Modern balanced format with transparency and strong lossy compression.',
  },
];

export const ACCEPTED_INPUT_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.bmp',
  '.gif',
  '.avif',
];

export const ACCEPTED_INPUT_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/bmp',
  'image/x-ms-bmp',
  'image/gif',
  'image/avif',
];

export function formatSupportsTransparency(mime: OutputFormat): boolean {
  return mime === 'image/png' || mime === 'image/webp';
}

export function formatSupportsLossyQuality(mime: OutputFormat): boolean {
  return mime === 'image/jpeg' || mime === 'image/webp';
}

export function getExtensionForFormat(mime: OutputFormat): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
  }
}

export function getLabelForFormat(mime: OutputFormat): string {
  switch (mime) {
    case 'image/jpeg':
      return 'JPG';
    case 'image/png':
      return 'PNG';
    case 'image/webp':
      return 'WEBP';
  }
}

/**
 * Checks whether the current browser can genuinely encode a given output MIME type via Canvas.
 */
export function isOutputFormatSupported(mime: OutputFormat): boolean {
  if (typeof document === 'undefined') return true;
  if (mime === 'image/png' || mime === 'image/jpeg') return true;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const dataUrl = canvas.toDataURL(mime, 0.8);
    return dataUrl.startsWith(`data:${mime}`);
  } catch {
    return false;
  }
}

/**
 * Checks whether the browser can likely decode AVIF images locally.
 */
export async function checkAvifDecodeSupport(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.width > 0 && img.height > 0);
    img.onerror = () => resolve(false);
    // Tiny valid 1x1 AVIF data URI
    img.src =
      'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRsc' +
      'gAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBj' +
      'bwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
  });
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  warning?: string;
  isAnimatedGif?: boolean;
}

export function validateInputFile(file: File): FileValidationResult {
  const lowerName = file.name.toLowerCase();
  const ext = lowerName.includes('.') ? lowerName.slice(lowerName.lastIndexOf('.')) : '';

  if (ext === '.heic' || ext === '.heif' || file.type === 'image/heic' || file.type === 'image/heif') {
    return {
      valid: false,
      error: `${file.name}: HEIC/HEIF requires a dedicated browser decoder that is not bundled here. Export as JPG or PNG first.`,
    };
  }

  if (ext === '.tiff' || ext === '.tif' || file.type === 'image/tiff') {
    return {
      valid: false,
      error: `${file.name}: TIFF is not natively decoded by most browsers. Convert to PNG or JPG first.`,
    };
  }

  if (ext === '.svg' || file.type === 'image/svg+xml') {
    return {
      valid: false,
      error: `${file.name}: Vector SVG files are excluded from raster photo processing to prevent rendering security issues. Upload JPG, PNG, or WEBP.`,
    };
  }

  const mimeOk = ACCEPTED_INPUT_MIME_TYPES.includes(file.type);
  const extOk = ACCEPTED_INPUT_EXTENSIONS.includes(ext);

  if (!mimeOk && !extOk) {
    return {
      valid: false,
      error: `${file.name}: Unsupported file type. Supported formats are JPG, JPEG, PNG, WEBP, BMP, GIF, and AVIF (browser dependent).`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `${file.name}: File appears to be empty.`,
    };
  }

  if (file.size > 60 * 1024 * 1024) {
    return {
      valid: false,
      error: `${file.name}: File exceeds 60 MB safe browser memory limit.`,
    };
  }

  if (ext === '.gif' || file.type === 'image/gif') {
    return {
      valid: true,
      isAnimatedGif: true,
      warning: 'GIF note: Canvas processing extracts the first frame as a static image; animation is not preserved.',
    };
  }

  if (ext === '.avif' || file.type === 'image/avif') {
    return {
      valid: true,
      warning: 'AVIF decoding depends on your browser version.',
    };
  }

  return { valid: true };
}

/**
 * Light inspection for multi-frame GIF files by checking for multiple Graphic Control Extension blocks or Image Descriptors.
 */
export async function detectAnimatedGif(file: File): Promise<boolean> {
  if (file.type !== 'image/gif' && !file.name.toLowerCase().endsWith('.gif')) {
    return false;
  }
  try {
    const slice = file.slice(0, Math.min(file.size, 256 * 1024));
    const buffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let frames = 0;
    for (let i = 0; i < bytes.length - 3; i++) {
      // Graphic Control Extension: 0x21 0xF9 0x04
      if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) {
        frames++;
        if (frames > 1) return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^\.+|\.+$/g, '')
    .trim() || 'image';
}

export function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function buildOutputFilename(
  originalName: string,
  targetWidth: number,
  targetHeight: number,
  format: OutputFormat,
  options?: {
    customName?: string;
    prefix?: string;
    index?: number;
    existingNames?: Set<string>;
  }
): string {
  const ext = getExtensionForFormat(format);
  let base: string;

  if (options?.customName && options.customName.trim()) {
    const cleaned = sanitizeFilename(stripExtension(options.customName.trim()));
    base = options.index !== undefined ? `${cleaned}-${options.index + 1}` : cleaned;
  } else {
    const origBase = sanitizeFilename(stripExtension(originalName));
    const prefix = options?.prefix ? `${sanitizeFilename(options.prefix)}-` : '';
    base = `${prefix}${origBase}-${targetWidth}x${targetHeight}`;
  }

  let candidate = `${base}.${ext}`;
  if (options?.existingNames) {
    let counter = 2;
    while (options.existingNames.has(candidate.toLowerCase())) {
      candidate = `${base}-${counter}.${ext}`;
      counter++;
    }
    options.existingNames.add(candidate.toLowerCase());
  }
  return candidate;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
