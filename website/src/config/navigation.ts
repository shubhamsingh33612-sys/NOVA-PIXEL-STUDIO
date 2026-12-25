import type { RoutePath } from '../types/platform';

export interface NavItem {
  readonly label: string;
  readonly route: RoutePath;
}

/**
 * Top bar strictly keeps 5 concise single-line links to honor the 3-zone contract:
 * [Brand wordmark] — [5 concise links] — [1 primary CTA]
 */
export const HEADER_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Tools', route: '/tools' },
  { label: 'Workspace', route: '/workspace' },
  { label: 'About', route: '/about' },
  { label: 'Android', route: '/android' },
  { label: 'Support', route: '/help' },
];

export interface FooterColumn {
  readonly heading: string;
  readonly links: readonly NavItem[];
}

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    heading: 'Platform',
    links: [
      { label: 'Home', route: '/' },
      { label: 'All Tools', route: '/tools' },
      { label: 'My Workspace', route: '/workspace' },
      { label: 'Android App', route: '/android' },
    ],
  },
  {
    heading: 'Tool Modules',
    links: [
      { label: 'Image Resizer', route: '/tools/image-resizer' },
      { label: 'Image Compressor', route: '/tools/image-compressor' },
      { label: 'Image Converter', route: '/tools/image-converter' },
      { label: 'Passport Photo Maker', route: '/tools/passport-photo-maker' },
      { label: 'Batch Image Processing', route: '/tools/batch-image-processing' },
    ],
  },
  {
    heading: 'Company & Legal',
    links: [
      { label: 'About NOVA', route: '/about' },
      { label: 'Help & Support', route: '/help' },
      { label: 'Privacy Policy', route: '/privacy' },
    ],
  },
];
