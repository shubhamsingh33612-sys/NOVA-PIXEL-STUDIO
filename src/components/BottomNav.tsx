import { History, Home, Layers, SlidersHorizontal, Smartphone } from 'lucide-react';
import { IS_PLAY_STORE_BUILD } from '../config/buildConfig';
import type { AppView } from '../types';

interface BottomNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  batchCount?: number;
}

const ALL_ITEMS: Array<{ id: AppView; label: string; icon: typeof Home }> = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'studio', label: 'Studio', icon: SlidersHorizontal },
  { id: 'batch', label: 'Batch', icon: Layers },
  { id: 'history', label: 'History', icon: History },
  { id: 'apk', label: 'APK', icon: Smartphone },
];

const ITEMS = IS_PLAY_STORE_BUILD
  ? ALL_ITEMS.filter((item) => item.id !== 'apk')
  : ALL_ITEMS;

export function BottomNav({ activeView, onNavigate, batchCount = 0 }: BottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 glass-surface border-t border-slate-200/85 dark:border-slate-800/90 pb-safe"
    >
      <div className={`grid ${ITEMS.length === 4 ? 'grid-cols-4' : 'grid-cols-5'} h-16`}>
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 transition-colors cursor-pointer active:scale-[0.96] ${
                active
                  ? 'text-[#2563EB] dark:text-[#60A5FA]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]"
                />
              )}
              <span className="relative inline-flex items-center justify-center">
                <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.9} />
                {item.id === 'batch' && batchCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#2563EB] text-white text-[9px] font-bold flex items-center justify-center font-mono tabular-nums leading-none">
                    {batchCount > 99 ? '99+' : batchCount}
                  </span>
                )}
              </span>
              <span className={`text-[11px] leading-tight whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
