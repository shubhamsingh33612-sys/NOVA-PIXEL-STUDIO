import { ArrowUpRight } from 'lucide-react';
import type { RoutePath } from '../../types/platform';
import type { ToolMetadata } from '../../types/tool';

interface ToolCardProps {
  readonly tool: ToolMetadata;
  readonly onOpen: (route: RoutePath) => void;
  readonly featured?: boolean;
}

const AVAILABILITY_LABEL: Record<ToolMetadata['availability'], string> = {
  available: 'Available',
  foundation: 'Foundation ready',
  planned: 'Planned',
};

export function ToolCard({ tool, onOpen, featured = false }: ToolCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(tool.route)}
      className={`group text-left w-full flex flex-col justify-between rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-[#60A5FA] dark:hover:border-[#60A5FA] transition-colors cursor-pointer ${
        featured ? 'p-6 sm:p-8 md:col-span-2' : 'p-5 sm:p-6'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate">{tool.categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">{AVAILABILITY_LABEL[tool.availability]}</span>
          </div>
          <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
            v{tool.version}
          </span>
        </div>

        <h3
          className={`mt-4 font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition-colors ${
            featured ? 'text-xl sm:text-2xl' : 'text-lg'
          }`}
        >
          {tool.name}
        </h3>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
          {tool.tagline}
        </p>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
          {tool.config.supportedOutputMimes
            .map((m) => m.replace('image/', '').replace('jpeg', 'jpg').toUpperCase())
            .join(' / ')}
          {tool.localOnly ? ' · Local-first' : ''}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap shrink-0">
          Open module
          <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </button>
  );
}
