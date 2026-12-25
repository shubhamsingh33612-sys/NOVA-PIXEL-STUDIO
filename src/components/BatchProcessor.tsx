import {
  CheckCircle2,
  Download,
  FolderArchive,
  Loader2,
  Play,
  RotateCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { ImageQueueItem, OutputFormat, ResizeSettings } from '../types';
import { formatPresetSize } from '../config/presets';
import { formatBytes, getLabelForFormat } from '../services/imageConverter';
import type { BatchSaveProgress, ItemSaveState } from '../services/gallerySaveService';

interface BatchProcessorProps {
  items: ImageQueueItem[];
  resize: ResizeSettings;
  format: OutputFormat;
  isProcessing: boolean;
  batchProgress: number;
  isZipping: boolean;
  zipProgress: number;
  isBatchSaving: boolean;
  batchSaveProgress: BatchSaveProgress | null;
  saveStates: Record<string, ItemSaveState>;
  useAndroidGalleryLabels: boolean;
  onRunBatch: () => void;
  onRetryItem: (item: ImageQueueItem) => void;
  onSaveItem: (item: ImageQueueItem) => void;
  onSaveAll: () => void;
  onRemoveItem: (id: string) => void;
  onDownloadZip: () => void;
  onOpenPresetTab: () => void;
}

function SaveStatusBadge({ saveState }: { saveState?: ItemSaveState }) {
  if (!saveState || saveState.status === 'idle') return null;
  if (saveState.status === 'saving') {
    return (
      <span className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#60A5FA] font-medium">
        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
        <span>Saving…</span>
      </span>
    );
  }
  if (saveState.status === 'saved-gallery') {
    return (
      <span className="inline-flex items-center gap-1 text-[#16A34A] dark:text-green-400 font-semibold">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Saved to Gallery</span>
      </span>
    );
  }
  if (saveState.status === 'saved-downloads') {
    return (
      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Saved to Downloads</span>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium truncate max-w-[200px]"
      title={saveState.error || 'Failed to save'}
    >
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span className="truncate">Save failed</span>
    </span>
  );
}

export function BatchProcessor({
  items,
  resize,
  format,
  isProcessing,
  batchProgress,
  isZipping,
  zipProgress,
  isBatchSaving,
  batchSaveProgress,
  saveStates,
  useAndroidGalleryLabels,
  onRunBatch,
  onRetryItem,
  onSaveItem,
  onSaveAll,
  onRemoveItem,
  onDownloadZip,
  onOpenPresetTab,
}: BatchProcessorProps) {
  const readyCount = items.filter((i) => i.status === 'done' && i.result).length;
  const failedCount = items.filter((i) => i.status === 'error').length;

  return (
    <section className="space-y-4 sm:space-y-5">
      {/* Control bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1 min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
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

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onRunBatch}
            disabled={items.length === 0 || isProcessing}
            className="col-span-2 sm:order-2 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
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
            onClick={onSaveAll}
            disabled={readyCount === 0 || isBatchSaving}
            className="col-span-2 sm:order-3 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
          >
            {isBatchSaving && batchSaveProgress ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  Saving {batchSaveProgress.current}/{batchSaveProgress.total}…
                </span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {useAndroidGalleryLabels
                    ? `Save All to Gallery (${readyCount})`
                    : `Save All (${readyCount})`}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPresetTab}
            className="sm:order-1 inline-flex items-center justify-center min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Change Preset
          </button>

          <button
            type="button"
            onClick={onDownloadZip}
            disabled={readyCount === 0 || isZipping}
            className="sm:order-4 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-950/70 border border-blue-200 dark:border-blue-900 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isZipping ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Zipping {zipProgress}%</span>
              </>
            ) : (
              <>
                <FolderArchive className="w-4 h-4 shrink-0" />
                <span>ZIP ({readyCount})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Total resize progress bar */}
      {(isProcessing || readyCount > 0 || failedCount > 0) && items.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-slate-700 dark:text-slate-300">
              Resize Progress · {readyCount} of {items.length} ready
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

      {/* Batch save progress bar */}
      {batchSaveProgress && batchSaveProgress.total > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
            <span className="text-slate-700 dark:text-slate-300">
              {isBatchSaving ? 'Saving Photos' : 'Save Summary'} · {batchSaveProgress.succeeded} saved
              {batchSaveProgress.failed > 0 ? ` · ${batchSaveProgress.failed} failed` : ''} of{' '}
              {batchSaveProgress.total}
            </span>
            <span className="font-mono tabular-nums text-[#16A34A] dark:text-green-400">
              {Math.round((batchSaveProgress.current / batchSaveProgress.total) * 100)}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 rounded-full ${
                batchSaveProgress.failed > 0 && !isBatchSaving ? 'bg-amber-500' : 'bg-[#16A34A]'
              }`}
              style={{
                width: `${Math.round((batchSaveProgress.current / batchSaveProgress.total) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Batch items — native cards on mobile, table on desktop */}
      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 sm:p-10 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Your batch queue is empty
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tap above to add multiple photos, resize together, and save to Gallery or export as a ZIP archive.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="md:hidden space-y-2.5">
            {items.map((item) => {
              const saveState = saveStates[item.id];
              const isItemSaving = saveState?.status === 'saving';
              return (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                        {item.width}×{item.height} · {formatBytes(item.size)}
                        {item.result
                          ? ` → ${item.result.width}×${item.result.height} · ${formatBytes(item.result.size)}`
                          : ''}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs pt-0.5">
                        {item.status === 'idle' && (
                          <span className="text-slate-500 dark:text-slate-400">Queued</span>
                        )}
                        {item.status === 'processing' && (
                          <span className="inline-flex items-center gap-1.5 text-[#2563EB] dark:text-[#60A5FA] font-medium font-mono tabular-nums">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            {item.progress}%
                          </span>
                        )}
                        {item.status === 'done' && !saveState?.status && (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Ready
                          </span>
                        )}
                        {item.status === 'done' && saveState?.status && saveState.status === 'idle' && (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Ready
                          </span>
                        )}
                        {item.status === 'error' && (
                          <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
                            <XCircle className="w-3.5 h-3.5" />
                            Failed
                          </span>
                        )}
                        <SaveStatusBadge saveState={saveState} />
                      </div>
                      {saveState?.status === 'error' && saveState.error && (
                        <p className="text-[11px] text-red-600 dark:text-red-400 leading-snug pt-0.5">
                          {saveState.error}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => onRemoveItem(item.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {(item.status === 'error' || (item.status === 'done' && item.result)) && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      {item.status === 'error' && (
                        <button
                          type="button"
                          onClick={() => onRetryItem(item)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-xl cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Retry</span>
                        </button>
                      )}
                      {item.status === 'done' && item.result && (
                        <button
                          type="button"
                          disabled={isItemSaving}
                          onClick={() => onSaveItem(item)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-60 ${
                            saveState?.status === 'error'
                              ? 'text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40'
                              : saveState?.status === 'saved-gallery'
                                ? 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-950/40'
                                : 'text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40'
                          }`}
                        >
                          {isItemSaving ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Saving…</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>
                                {saveState?.status === 'error'
                                  ? 'Retry Save'
                                  : saveState?.status === 'saved-gallery'
                                    ? 'Save Again'
                                    : useAndroidGalleryLabels
                                      ? 'Save to Gallery'
                                      : 'Save Photo'}
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[700px]">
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
                {items.map((item) => {
                  const saveState = saveStates[item.id];
                  const isItemSaving = saveState?.status === 'saving';
                  return (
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
                        <div className="flex flex-col gap-0.5">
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
                          <SaveStatusBadge saveState={saveState} />
                        </div>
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
                              disabled={isItemSaving}
                              onClick={() => onSaveItem(item)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer disabled:opacity-60 ${
                                saveState?.status === 'saved-gallery'
                                  ? 'text-[#16A34A] dark:text-green-400 bg-green-50 dark:bg-green-950/40 hover:bg-green-100'
                                  : 'text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100'
                              }`}
                            >
                              {isItemSaving ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Download className="w-3 h-3" />
                              )}
                              <span>
                                {isItemSaving
                                  ? 'Saving…'
                                  : saveState?.status === 'error'
                                    ? 'Retry'
                                    : saveState?.status === 'saved-gallery'
                                      ? 'Saved'
                                      : 'Save'}
                              </span>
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
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
