import { Download, FolderArchive, Loader2 } from 'lucide-react';
import type { ImageQueueItem, OutputFormat } from '../types';
import { formatBytes, getExtensionForFormat, getLabelForFormat } from '../services/imageConverter';
import { triggerBlobDownload } from '../services/zipService';

interface DownloadPanelProps {
  selectedItem: ImageQueueItem | null;
  items: ImageQueueItem[];
  format: OutputFormat;
  customFilename: string;
  onCustomFilenameChange: (name: string) => void;
  isZipping: boolean;
  onDownloadZip: () => void;
  onDownloadAllSequential: () => void;
  onDownloadSuccess: (msg: string) => void;
}

export function DownloadPanel({
  selectedItem,
  items,
  format,
  customFilename,
  onCustomFilenameChange,
  isZipping,
  onDownloadZip,
  onDownloadAllSequential,
  onDownloadSuccess,
}: DownloadPanelProps) {
  const readyItems = items.filter((i) => i.status === 'done' && i.result);
  const activeResult = selectedItem?.result ?? null;
  const ext = getExtensionForFormat(activeResult?.format ?? format);

  const handleDownloadCurrent = () => {
    if (!activeResult) return;
    const downloadName = customFilename.trim()
      ? `${customFilename.trim().replace(/\.[a-z0-9]+$/i, '')}.${ext}`
      : activeResult.filename;
    triggerBlobDownload(activeResult.blob, downloadName);
    onDownloadSuccess(`Downloaded ${downloadName}`);
  };

  const sizeSavedPercent =
    selectedItem && activeResult && selectedItem.size > 0
      ? Math.round(((selectedItem.size - activeResult.size) / selectedItem.size) * 100)
      : null;

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Download Output
        </h3>
        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {readyItems.length} of {items.length} processed
        </span>
      </div>

      {/* Custom filename */}
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Custom filename (optional — auto-generated if blank)
        </span>
        <div className="flex items-center">
          <input
            type="text"
            value={customFilename}
            onChange={(e) => onCustomFilenameChange(e.target.value)}
            placeholder={
              activeResult
                ? activeResult.filename.replace(/\.[a-z0-9]+$/i, '')
                : 'e.g. passport-photo-final'
            }
            className="flex-1 min-w-0 px-3 py-2 text-sm rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
          />
          <span className="px-3 py-2 text-sm font-mono bg-slate-100 dark:bg-slate-700/70 border border-slate-200 dark:border-slate-700 rounded-r-lg text-slate-600 dark:text-slate-300">
            .{ext}
          </span>
        </div>
      </label>

      {/* Active result stats */}
      {selectedItem && activeResult && (
        <div className="rounded-lg bg-blue-50/60 dark:bg-blue-950/25 border border-blue-100 dark:border-blue-900/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
            <span>{getLabelForFormat(activeResult.format)}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>{activeResult.width} × {activeResult.height} px</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span>{formatBytes(selectedItem.size)} → {formatBytes(activeResult.size)}</span>
          </div>
          {sizeSavedPercent !== null && (
            <span
              className={`font-mono tabular-nums font-semibold ${
                sizeSavedPercent >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {sizeSavedPercent >= 0 ? `Saved ${sizeSavedPercent}%` : `+${Math.abs(sizeSavedPercent)}%`}
            </span>
          )}
        </div>
      )}

      {/* Action buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadCurrent}
          disabled={!activeResult}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Photo</span>
        </button>

        <button
          type="button"
          onClick={onDownloadAllSequential}
          disabled={readyItems.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download All ({readyItems.length})</span>
        </button>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={readyItems.length === 0 || isZipping}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-950/70 border border-blue-200 dark:border-blue-900 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          {isZipping ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderArchive className="w-4 h-4" />}
          <span>Download ZIP</span>
        </button>
      </div>
    </section>
  );
}
