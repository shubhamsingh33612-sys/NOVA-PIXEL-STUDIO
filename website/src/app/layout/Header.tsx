import { Menu, X } from 'lucide-react';
import { HEADER_NAV_ITEMS } from '../../config/navigation';
import { Button } from '../../shared/components/Button';
import type { RoutePath } from '../../types/platform';

interface HeaderProps {
  readonly currentRoute: RoutePath;
  readonly isUnknownRoute: boolean;
  readonly isMobileMenuOpen: boolean;
  readonly onNavigate: (route: RoutePath) => void;
  readonly onToggleMobileMenu: () => void;
}

export function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="28" height="28" rx="8" fill="#2563EB" />
      <rect x="6.5" y="6.5" width="7" height="7" rx="1.5" fill="#FFFFFF" />
      <rect x="14.5" y="6.5" width="7" height="7" rx="1.5" fill="#93C5FD" />
      <rect x="6.5" y="14.5" width="7" height="7" rx="1.5" fill="#60A5FA" />
      <rect x="14.5" y="14.5" width="7" height="7" rx="1.5" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}

export function Header({
  currentRoute,
  isUnknownRoute,
  isMobileMenuOpen,
  onNavigate,
  onToggleMobileMenu,
}: HeaderProps) {
  const isNavActive = (route: RoutePath) => {
    if (isUnknownRoute) return false;
    if (route === '/tools') {
      return currentRoute === '/tools' || currentRoute.startsWith('/tools/');
    }
    return currentRoute === route;
  };

  return (
    <header className="sticky top-0 z-40 aura-glass border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-2.5 text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <BrandMark />
          <span className="font-bold tracking-tight text-sm sm:text-base whitespace-nowrap">
            NOVA PIXEL STUDIO
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 lg:gap-8">
          {HEADER_NAV_ITEMS.map((item) => {
            const active = isNavActive(item.route);
            return (
              <a
                key={item.route}
                href={`#${item.route}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                aria-current={active ? 'page' : undefined}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          <Button size="sm" onClick={() => onNavigate('/tools')}>
            Explore Tools
          </Button>
        </div>

        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#60A5FA] shrink-0 cursor-pointer"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
    </header>
  );
}
