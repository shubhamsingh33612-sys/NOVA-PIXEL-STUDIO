import { useEffect } from 'react';
import { HEADER_NAV_ITEMS } from '../../config/navigation';
import { toolRegistry } from '../../core/registry/toolRegistry';
import { Button } from '../../shared/components/Button';
import { ThemeToggle } from '../../shared/components/ThemeToggle';
import type { AuraTheme, RoutePath } from '../../types/platform';

interface MobileNavDrawerProps {
  readonly isOpen: boolean;
  readonly currentRoute: RoutePath;
  readonly isUnknownRoute: boolean;
  readonly theme: AuraTheme;
  readonly onThemeChange: (theme: AuraTheme) => void;
  readonly onNavigate: (route: RoutePath) => void;
  readonly onClose: () => void;
}

export function MobileNavDrawer({
  isOpen,
  currentRoute,
  isUnknownRoute,
  theme,
  onThemeChange,
  onNavigate,
  onClose,
}: MobileNavDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const tools = toolRegistry.listMetadata();
  const handleSelect = (route: RoutePath) => {
    onNavigate(route);
    onClose();
  };
  const isActive = (route: RoutePath) => !isUnknownRoute && currentRoute === route;

  return (
    <div
      id="mobile-nav-drawer"
      role="dialog"
      aria-label="Mobile navigation"
      className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 py-5 space-y-6"
    >
      <nav aria-label="Mobile primary navigation" className="grid gap-1">
        <a
          href="#/"
          aria-current={isActive('/') ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            handleSelect('/');
          }}
          className={`min-h-[42px] flex items-center px-3 py-2.5 rounded-lg text-sm font-medium ${
            isActive('/')
              ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA]'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          Home
        </a>
        {HEADER_NAV_ITEMS.map((item) => (
          <a
            key={item.route}
            href={`#${item.route}`}
            aria-current={isActive(item.route) ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleSelect(item.route);
            }}
            className={`min-h-[42px] flex items-center px-3 py-2.5 rounded-lg text-sm font-medium ${
              isActive(item.route)
                ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA]'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            {item.label}
          </a>
        ))}
        <a
          href="#/privacy"
          aria-current={isActive('/privacy') ? 'page' : undefined}
          onClick={(e) => {
            e.preventDefault();
            handleSelect('/privacy');
          }}
          className={`min-h-[42px] flex items-center px-3 py-2.5 rounded-lg text-sm font-medium ${
            isActive('/privacy')
              ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA]'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          Privacy Policy
        </a>
      </nav>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <p className="px-3 text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
          Tool modules
        </p>
        <div className="grid gap-1">
          {tools.map((tool) => (
            <a
              key={tool.id}
              href={`#${tool.route}`}
              aria-current={isActive(tool.route) ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleSelect(tool.route);
              }}
              className={`min-h-[40px] flex items-center px-3 py-2 rounded-lg text-sm ${
                isActive(tool.route)
                  ? 'text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              {tool.name}
            </a>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-4 px-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Theme</span>
          <ThemeToggle theme={theme} onChange={onThemeChange} />
        </div>
        <Button className="w-full" onClick={() => handleSelect('/tools')}>
          Explore Tools
        </Button>
      </div>
    </div>
  );
}
