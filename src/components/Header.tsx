import { Upload } from 'lucide-react';
import { IS_PLAY_STORE_BUILD } from '../config/buildConfig';
import type { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onTriggerUpload: () => void;
}

const ALL_NAV_LINKS: Array<{ id: AppView; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'studio', label: 'Studio' },
  { id: 'batch', label: 'Batch' },
  { id: 'history', label: 'History' },
  { id: 'apk', label: 'APK Download' },
];

const NAV_LINKS = IS_PLAY_STORE_BUILD
  ? ALL_NAV_LINKS.filter((link) => link.id !== 'apk')
  : ALL_NAV_LINKS;

export function Header({ activeView, onNavigate, onTriggerUpload }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 glass-surface border-b border-slate-200/80 dark:border-slate-800/80 pt-safe">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2.5 sm:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 sm:gap-2.5 text-sm sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap min-w-0 cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <rect x="9" y="9" width="6" height="6" />
            </svg>
          </span>
          <span className="truncate">NOVA PIXEL STUDIO</span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeView === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#2563EB] dark:text-[#60A5FA]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 min-h-[38px] sm:min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 active:scale-[0.97] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Upload Photos</span>
          <span className="sm:hidden">Upload</span>
        </button>
      </div>
    </header>
  );
}
