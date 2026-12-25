import { FOOTER_COLUMNS } from '../../config/navigation';
import { PLATFORM_CONFIG } from '../../config/platform.config';
import { ThemeToggle } from '../../shared/components/ThemeToggle';
import type { AuraTheme, RoutePath } from '../../types/platform';
import { BrandMark } from './Header';

interface FooterProps {
  readonly theme: AuraTheme;
  readonly onThemeChange: (theme: AuraTheme) => void;
  readonly onNavigate: (route: RoutePath) => void;
}

export function Footer({ theme, onThemeChange, onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-2.5 text-slate-900 dark:text-white"
            >
              <BrandMark />
              <span className="font-bold tracking-tight text-sm sm:text-base">
                {PLATFORM_CONFIG.brand.name}
              </span>
            </a>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
              Modular, local-first image studio platform and official web hub for the NOVA PIXEL
              STUDIO Android app.
            </p>
            <div className="pt-2">
              <ThemeToggle theme={theme} onChange={onThemeChange} />
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.heading}>
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                  {column.heading}
                </h2>
                <ul className="space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.route}>
                      <a
                        href={`#${link.route}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(link.route);
                        }}
                        className="text-sm text-slate-600 dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <p>© {new Date().getFullYear()} {PLATFORM_CONFIG.brand.name}. All rights reserved.</p>
          <p className="font-mono tabular-nums">
            Platform v{PLATFORM_CONFIG.platformVersion} · Plugin API v{PLATFORM_CONFIG.pluginApiVersion}
          </p>
        </div>
      </div>
    </footer>
  );
}
