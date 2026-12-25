import { CheckCircle2, Download, FolderArchive, Loader2, Play, RotateCw, Trash2, XCircle } from 'lucide-react';
import type { ImageQueueItem, OutputFormat, ResizeSettings } from '../types';
import { formatPresetSize } from '../config/presets';
import { formatBytes, getLabelForFormat } from '../services/imageConverter';
import { triggerBlobDownload } from '../services/zipService';

interface BatchProcessorProps {
  items: ImageQueueItem[];
  resize: ResizeSettings;
  format: OutputFormat;
  isProcessing: boolean;
  batchProgress: number;
  isZipping: boolean;
  zipProgress: number;
  onRunBatch: () => void;
  onRetryItem: (item: ImageQueueItem) => void;
  onRemoveItem: (id: string) => void;
  onDownloadZip: () => void;
  onDownloadSuccess: (msg: string) => void;
  onOpenPresetTab: () => void;
}

export function BatchProcessor({
  items,
  resize,
  format,
  isProcessing,
  batchProgress,
  isZipping,
  zipProgress,
  onRunBatch,
  onRetryItem,
  onRemoveItem,
  onDownloadZip,
  onDownloadSuccess,
  onOpenPresetTab,
}: BatchProcessorProps) {
  const readyCount = items.filter((i) => i.status === 'done' && i.result).length;
  const failedCount = items.filter((i) => i.status === 'error').length;

  return (
    <section className="space-y-5">
      {/* Control bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Batch Resize &amp; Export
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Active spec:{' '}
            <strong className="text-slate-900 dark:text-white">
              {resize.presetLabel || 'Custom Dimensions'}
            </strong>{' '}
            ·{' '}
            <span className="font-mono tabular-nums">
              {formatPresetSize(resize.width, resize.height, resize.unit, resize.dpi)}
            </span>{' '}
            · {getLabelForFormat(format)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPresetTab}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Change Preset
          </button>

          <button
            type="button"
            onClick={onRunBatch}
            disabled={items.length === 0 || isProcessing}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing {batchProgress}%</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Resize All ({items.length})</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={readyCount === 0 || isZipping}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-950/70 border border-blue-200 dark:border-blue-900 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isZipping ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Zipping {zipProgress}%</span>
              </>
            ) : (
              <>
                <FolderArchive className="w-4 h-4" />
                <span>Download ZIP ({readyCount})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Total progress bar */}
      {(isProcessing || readyCount > 0 || failedCount > 0) && items.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-slate-700 dark:text-slate-300">
              Total Progress · {readyCount} of {items.length} ready
              {failedCount > 0 ? ` · ${failedCount} failed` : ''}
            </span>
            <span className="font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
              {isProcessing ? batchProgress : Math.round((readyCount / items.length) * 100)}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-[#2563EB] transition-all duration-150 rounded-full"
              style={{
                width: `${isProcessing ? batchProgress : Math.round((readyCount / items.length) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Batch table */}
      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Your batch queue is empty
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Upload multiple photos above to resize them together with one click and export as a single ZIP archive.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
              <tr>
                <th className="py-3 px-4">Photo</th>
                <th className="py-3 px-3">Original</th>
                <th className="py-3 px-3">Output</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="w-10 h-10 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                      <span className="font-medium text-slate-900 dark:text-white truncate max-w-[200px]">
                        {item.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                    {item.width} × {item.height} · {formatBytes(item.size)}
                  </td>
                  <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                    {item.result
                      ? `${item.result.width} × ${item.result.height} · ${formatBytes(item.result.size)}`
                      : '—'}
                  </td>
                  <td className="py-3 px-3 text-xs">
                    {item.status === 'idle' && (
                      <span className="text-slate-500 dark:text-slate-400">Queued</span>
                    )}
                    {item.status === 'processing' && (
                      <span className="inline-flex items-center gap-1.5 text-[#2563EB] dark:text-[#60A5FA] font-medium font-mono tabular-nums">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        {item.progress}%
                      </span>
                    )}
                    {item.status === 'done' && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Ready
                      </span>
                    )}
                    {item.status === 'error' && (
                      <span
                        className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium"
                        title={item.error}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Failed
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {item.status === 'error' && (
                        <button
                          type="button"
                          onClick={() => onRetryItem(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-md hover:bg-amber-100 cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>Retry</span>
                        </button>
                      )}
                      {item.status === 'done' && item.result && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerBlobDownload(item.result!.blob, item.result!.filename);
                            onDownloadSuccess(`Downloaded ${item.result!.filename}`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 rounded-md hover:bg-blue-100 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => onRemoveItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
