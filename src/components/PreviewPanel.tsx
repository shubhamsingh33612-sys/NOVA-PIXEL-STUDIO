import { useEffect, useState } from 'react';
import { Columns2, Eye, Loader2, SlidersHorizontal } from 'lucide-react';
import type { EditSettings, ImageQueueItem, OutputFormat, ResizeSettings } from '../types';
import { formatBytes, getLabelForFormat, isOutputFormatSupported } from '../services/imageConverter';
import { getTargetPixelSize, renderProcessedCanvas, validateResizeDimensions } from '../services/imageProcessor';

interface PreviewPanelProps {
  item: ImageQueueItem | null;
  resize: ResizeSettings;
  edit: EditSettings;
  format: OutputFormat;
  isProcessing: boolean;
}

type ViewMode = 'compare' | 'side-by-side' | 'result';

export function PreviewPanel({ item, resize, edit, format, isProcessing }: PreviewPanelProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('compare');
  const [splitPos, setSplitPos] = useState(50);
  const [livePreviewUrl, setLivePreviewUrl] = useState<string | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);

  const dimensionError = validateResizeDimensions(resize);
  const target = dimensionError ? null : getTargetPixelSize(resize);

  // Render a lightweight live preview whenever settings change
  useEffect(() => {
    if (!item || dimensionError) {
      setLivePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsRenderingPreview(true);
      try {
        const { canvas } = await renderProcessedCanvas(item.file, resize, edit, format, 960);
        if (cancelled) {
          canvas.width = 0;
          canvas.height = 0;
          return;
        }
        const previewMime: OutputFormat =
          format === 'image/png'
            ? 'image/png'
            : format === 'image/webp'
              ? isOutputFormatSupported('image/webp')
                ? 'image/webp'
                : edit.transparentBackground
                  ? 'image/png'
                  : 'image/jpeg'
              : 'image/jpeg';
        canvas.toBlob(
          (blob) => {
            canvas.width = 0;
            canvas.height = 0;
            if (!blob || cancelled) return;
            const nextUrl = URL.createObjectURL(blob);
            setLivePreviewUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return nextUrl;
            });
          },
          previewMime,
          previewMime === 'image/png' ? undefined : 0.86
        );
      } catch {
        // Ignore transient preview errors while typing dimensions
      } finally {
        if (!cancelled) setIsRenderingPreview(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [item, resize, edit, format, dimensionError]);

  useEffect(() => {
    return () => {
      setLivePreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  if (!item) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 flex flex-col items-center justify-center text-center min-h-[380px] space-y-2">
        <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
          <Eye className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">Live Preview</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Upload a photo to preview dimensions, crop framing, filters, and before/after comparison in real time.
        </p>
      </div>
    );
  }

  const displayAfterUrl = item.result?.url || livePreviewUrl || item.previewUrl;
  const finalWidth = item.result?.width ?? target?.width ?? null;
  const finalHeight = item.result?.height ?? target?.height ?? null;

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
      {/* Header bar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            Live Preview
          </h3>
          {(isRenderingPreview || isProcessing) && (
            <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin shrink-0" />
          )}
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
            · {item.result ? 'Processed output' : 'Live estimate'}
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('compare')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'compare'
                ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Compare</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('side-by-side')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'side-by-side'
                ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Columns2 className="w-3 h-3" />
            <span>Split</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('result')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'result'
                ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Eye className="w-3 h-3" />
            <span>Result</span>
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div className="p-3 sm:p-4 bg-slate-100/70 dark:bg-[#0F172A]/80">
        {viewMode === 'side-by-side' ? (
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <div className="space-y-1">
              <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Original · {item.width}×{item.height}
              </div>
              <div className="h-[190px] sm:h-[300px] lg:h-[340px] rounded-lg checkerboard border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden p-1.5 sm:p-2">
                <img
                  src={item.previewUrl}
                  alt={`Original ${item.name}`}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[10px] sm:text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA] truncate">
                Resized · {finalWidth !== null && finalHeight !== null ? `${finalWidth}×${finalHeight}` : 'Invalid'}
              </div>
              <div className="h-[190px] sm:h-[300px] lg:h-[340px] rounded-lg checkerboard border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden p-1.5 sm:p-2">
                <img
                  src={displayAfterUrl}
                  alt={`Resized preview of ${item.name}`}
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            </div>
          </div>
        ) : viewMode === 'result' ? (
          <div className="h-[240px] sm:h-[340px] lg:h-[400px] rounded-lg checkerboard border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden p-2 sm:p-3">
            <img
              src={displayAfterUrl}
              alt={`Processed result for ${item.name}`}
              className="max-w-full max-h-full object-contain"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative h-[240px] sm:h-[340px] lg:h-[400px] rounded-lg checkerboard border border-slate-200 dark:border-slate-700 overflow-hidden select-none">
              {/* After layer */}
              <img
                src={displayAfterUrl}
                alt={`Resized ${item.name}`}
                className="absolute inset-0 w-full h-full object-contain p-3 pointer-events-none"
              />
              {/* Before clipped layer */}
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
              >
                <img
                  src={item.previewUrl}
                  alt={`Original ${item.name}`}
                  className="absolute inset-0 w-full h-full object-contain p-3"
                />
              </div>
              {/* Divider line */}
              <div
                aria-hidden="true"
                className="absolute inset-y-0 w-0.5 bg-[#2563EB] pointer-events-none"
                style={{ left: `${splitPos}%` }}
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#2563EB] text-white border-2 border-white shadow flex items-center justify-center text-[10px] font-bold">
                  ⇆
                </div>
              </div>
              {/* Clean corner labels */}
              <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[11px] font-medium pointer-events-none">
                Original
              </div>
              <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-[#2563EB]/90 text-white text-[11px] font-medium pointer-events-none">
                Resized
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                aria-label="Drag to compare original and resized image"
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
              />
            </div>
          </div>
        )}
      </div>

      {/* Summary metrics strip */}
      <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">Original Size</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
            {item.width} × {item.height} px
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">Target / Final</span>
          <span className="font-mono tabular-nums font-semibold text-[#2563EB] dark:text-[#60A5FA]">
            {finalWidth !== null && finalHeight !== null ? `${finalWidth} × ${finalHeight} px` : 'Invalid'}
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">File Weight</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
            {formatBytes(item.size)}
            {item.result ? ` → ${formatBytes(item.result.size)}` : ''}
          </span>
        </div>
        <div>
          <span className="text-slate-500 dark:text-slate-400 block">Output Format</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-white">
            {getLabelForFormat(item.result?.format ?? format)}
            {item.result && item.result.format !== 'image/png' ? ` · ${item.result.qualityUsed}%` : ''}
          </span>
        </div>
      </div>

      {item.result?.note && (
        <div className="px-4 py-2.5 bg-amber-50/80 dark:bg-amber-950/30 border-t border-amber-200/70 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-200">
          {item.result.note}
        </div>
      )}
    </section>
  );
}
