import { ShieldCheck, Trash2 } from 'lucide-react';
import type { HistoryEntry } from '../types';
import { formatBytes, getLabelForFormat } from '../services/imageConverter';

interface HistoryPanelProps {
  history: HistoryEntry[];
  onClearHistory: () => void;
  onClearTemporaryData: () => void;
}

export function HistoryPanel({
  history,
  onClearHistory,
  onClearTemporaryData,
}: HistoryPanelProps) {
  return (
    <section className="space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Processing History &amp; Privacy
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Only lightweight metadata (filename, dimensions, size, format) is saved in your browser. Original photos are never uploaded or stored permanently.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearTemporaryData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Temp Data</span>
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/35 hover:bg-red-100 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      </div>

      {/* Privacy guarantee strip */}
      <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-100 dark:border-blue-900/50 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed space-y-1">
          <p className="font-semibold text-slate-900 dark:text-white">
            100% Local Browser Processing
          </p>
          <p>
            Every crop, resize, filter, compression pass, and ZIP archive runs inside your browser memory using the HTML5 Canvas API and JSZip. Temporary object URLs are revoked automatically when you remove photos or leave the page.
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 sm:p-10 text-center space-y-1.5">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No processed photos yet
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Completed resize runs will appear here with before/after dimensions and file sizes.
          </p>
        </div>
      ) : (
        <>
          <div className="md:hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((entry) => (
              <div key={entry.id} className="p-3.5 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {entry.outputName}
                  </p>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                    {getLabelForFormat(entry.format)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {entry.presetLabel || 'Custom'} · from {entry.originalName}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span>
                    {entry.finalWidth}×{entry.finalHeight} px · {formatBytes(entry.originalSize)} →{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {formatBytes(entry.finalSize)}
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    {new Date(entry.processedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[660px]">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                <tr>
                  <th className="py-3 px-4">Output File</th>
                  <th className="py-3 px-3">Preset</th>
                  <th className="py-3 px-3">Dimensions</th>
                  <th className="py-3 px-3">Size Change</th>
                  <th className="py-3 px-3">Format</th>
                  <th className="py-3 px-4 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-white truncate max-w-[210px]">
                        {entry.outputName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                        from {entry.originalName}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {entry.presetLabel || 'Custom'}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {entry.originalWidth}×{entry.originalHeight} →{' '}
                      <span className="text-slate-900 dark:text-white font-semibold">
                        {entry.finalWidth}×{entry.finalHeight}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                      {formatBytes(entry.originalSize)} → {formatBytes(entry.finalSize)}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-700 dark:text-slate-200">
                      {getLabelForFormat(entry.format)}
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(entry.processedAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
