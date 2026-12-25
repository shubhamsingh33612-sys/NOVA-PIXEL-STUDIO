import { useRef } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Trash2, XCircle } from 'lucide-react';
import type { ImageQueueItem } from '../types';
import { ACCEPTED_INPUT_EXTENSIONS, ACCEPTED_INPUT_MIME_TYPES, formatBytes } from '../services/imageConverter';

interface ImageGalleryProps {
  items: ImageQueueItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onReplace: (id: string, file: File) => void;
  onClearAll: () => void;
}

const ACCEPT_ATTR = [...ACCEPTED_INPUT_MIME_TYPES, ...ACCEPTED_INPUT_EXTENSIONS].join(',');

export function ImageGallery({
  items,
  selectedId,
  onSelect,
  onRemove,
  onReplace,
  onClearAll,
}: ImageGalleryProps) {
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = useRef<string | null>(null);

  if (items.length === 0) return null;

  const triggerReplace = (id: string) => {
    replaceTargetIdRef.current = id;
    replaceInputRef.current?.click();
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const targetId = replaceTargetIdRef.current;
          if (file && targetId) {
            onReplace(targetId, file);
          }
          e.target.value = '';
          replaceTargetIdRef.current = null;
        }}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            Uploaded Photos
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            · {items.length} {items.length === 1 ? 'file' : 'files'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear All</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
        {items.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <div
              key={item.id}
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item.id);
                }
              }}
              role="button"
              tabIndex={0}
              className={`group flex items-center gap-3 p-2.5 rounded-lg border transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#2563EB] bg-blue-50/60 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
              }`}
            >
              <div className="w-14 h-14 rounded-md overflow-hidden shrink-0 checkerboard border border-slate-200/80 dark:border-slate-700">
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                  {item.name}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                  {item.width} × {item.height} px · {formatBytes(item.size)}
                </p>

                {item.status === 'processing' && (
                  <p className="inline-flex items-center gap-1 text-xs text-[#2563EB] dark:text-[#60A5FA] font-medium">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Processing {item.progress}%</span>
                  </p>
                )}
                {item.status === 'done' && item.result && (
                  <p className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 font-medium font-mono tabular-nums">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>
                      Ready · {item.result.width}×{item.result.height} · {formatBytes(item.result.size)}
                    </span>
                  </p>
                )}
                {item.status === 'error' && (
                  <p className="inline-flex items-center gap-1 text-xs text-red-600 dark:text-red-400 font-medium truncate">
                    <XCircle className="w-3 h-3 shrink-0" />
                    <span className="truncate">{item.error || 'Error'}</span>
                  </p>
                )}
                {item.status === 'idle' && item.warning && (
                  <p className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 truncate">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span className="truncate">{item.isAnimatedGif ? 'Static first frame only' : item.warning}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  title="Replace image"
                  aria-label={`Replace ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerReplace(item.id);
                  }}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-[#2563EB] hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  title="Remove image"
                  aria-label={`Remove ${item.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(item.id);
                  }}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-red-600 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
