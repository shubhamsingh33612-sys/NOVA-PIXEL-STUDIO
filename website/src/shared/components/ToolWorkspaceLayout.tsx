import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { LOCALE_CATALOG } from '../../config/locales';
import { formatBytes, formatMimeLabel } from '../../core/processing/processingPipeline';
import type { RoutePath } from '../../types/platform';
import type { ToolMetadata } from '../../types/tool';
import { Surface } from './Surface';
import { ToolCard } from './ToolCard';

interface ToolWorkspaceLayoutProps {
  readonly tool: ToolMetadata;
  readonly onNavigate: (route: RoutePath) => void;
  readonly relatedTools: readonly ToolMetadata[];
  readonly specNotes: readonly { label: string; value: string }[];
  readonly children: ReactNode;
}

export function ToolWorkspaceLayout({
  tool,
  onNavigate,
  relatedTools,
  specNotes,
  children,
}: ToolWorkspaceLayoutProps) {
  const messages = LOCALE_CATALOG.en;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => onNavigate('/tools')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          {messages.backToAllTools}
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{tool.categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">v{tool.version}</span>
          <span aria-hidden="true">·</span>
          <span>Local browser processing</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              {tool.name}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {tool.tagline}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
            <span>Files stay in your browser</span>
          </div>
        </div>
      </div>

      <div>{children}</div>

      <Surface padding="md" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
        <div>
          <p className="text-slate-500 dark:text-slate-400">Accepted inputs</p>
          <p className="mt-1 font-mono text-slate-900 dark:text-slate-100">
            {tool.config.acceptedInputMimes.map(formatMimeLabel).join(', ')}
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Output formats</p>
          <p className="mt-1 font-mono text-slate-900 dark:text-slate-100">
            {tool.config.supportedOutputMimes.map(formatMimeLabel).join(', ')}
          </p>
        </div>
        <div>
          <p className="text-slate-500 dark:text-slate-400">Safety limits</p>
          <p className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatBytes(tool.config.maxInputBytes)} · {tool.config.maxDimensionPx.toLocaleString()} px max
          </p>
        </div>
        <div className="space-y-1">
          {specNotes.map((note) => (
            <div key={note.label} className="flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">{note.label}</span>
              <span className="font-mono text-slate-900 dark:text-slate-100 truncate">
                {note.value}
              </span>
            </div>
          ))}
        </div>
      </Surface>

      {relatedTools.length > 0 && (
        <section className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Related tools
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {relatedTools.map((rel) => (
              <ToolCard key={rel.id} tool={rel} onOpen={onNavigate} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
