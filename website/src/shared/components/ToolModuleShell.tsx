import { ArrowLeft, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { LOCALE_CATALOG } from '../../config/locales';
import { formatBytes, formatMimeLabel } from '../../core/processing/processingPipeline';
import type { RoutePath } from '../../types/platform';
import type { ToolMetadata } from '../../types/tool';
import { Button } from './Button';
import { Surface } from './Surface';
import { ToolCard } from './ToolCard';

interface ToolModuleShellProps {
  readonly tool: ToolMetadata;
  readonly onNavigate: (route: RoutePath) => void;
  readonly relatedTools: readonly ToolMetadata[];
  readonly specNotes: readonly { label: string; value: string }[];
  readonly engineNote: string;
}

export function ToolModuleShell({
  tool,
  onNavigate,
  relatedTools,
  specNotes,
  engineNote,
}: ToolModuleShellProps) {
  const messages = LOCALE_CATALOG.en;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
      <div>
        <button
          type="button"
          onClick={() => onNavigate('/tools')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          {messages.backToAllTools}
        </button>

        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{tool.categoryLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">Module v{tool.version}</span>
          <span aria-hidden="true">·</span>
          <span>Local-first architecture</span>
        </div>

        <h1 className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white max-w-3xl">
          {tool.name}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
          {tool.description}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <Surface glass padding="lg" className="lg:col-span-2 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
              {messages.foundationNoticeTitle}
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white">
              Isolated tool module registered
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {messages.foundationNoticeBody}
            </p>
            <p className="mt-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {engineNote}
            </p>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Scheduled module capabilities
            </h3>
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              {tool.plannedCapabilities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA] shrink-0"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <Button onClick={() => onNavigate('/android')}>
              View Android Companion App
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </Button>
            <Button variant="secondary" onClick={() => onNavigate('/workspace')}>
              Open My Workspace
            </Button>
          </div>
        </Surface>

        <div className="space-y-6">
          <Surface padding="md">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Module configuration
            </h3>
            <dl className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Schema</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  v{tool.config.schemaVersion}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Max input</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {formatBytes(tool.config.maxInputBytes)}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Max dimension</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {tool.config.maxDimensionPx.toLocaleString()} px
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Batch queue</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {tool.supportsBatch ? `Up to ${tool.config.maxBatchCount}` : 'Single file'}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Input formats</dt>
                <dd className="mt-1 font-mono text-xs text-slate-900 dark:text-slate-100">
                  {tool.config.acceptedInputMimes.map(formatMimeLabel).join(', ')}
                </dd>
              </div>
              <div className="py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Output formats</dt>
                <dd className="mt-1 font-mono text-xs text-slate-900 dark:text-slate-100">
                  {tool.config.supportedOutputMimes.map(formatMimeLabel).join(', ')}
                </dd>
              </div>
              {specNotes.map((note) => (
                <div key={note.label} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">{note.label}</dt>
                  <dd className="font-mono text-xs text-slate-900 dark:text-slate-100 text-right">
                    {note.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Surface>

          <Surface padding="md">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Local-first design
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Network required: {tool.config.requiresNetwork ? 'Yes' : 'No'}. Processing is
                  architected to stay inside your browser memory without uploading photos.
                </p>
              </div>
            </div>
          </Surface>
        </div>
      </div>

      {relatedTools.length > 0 && (
        <section className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-6">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Related modules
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
