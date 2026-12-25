import { Archive, Download, Play, Square, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateSizeDeltaPercent,
  resolveFileMimeType,
  triggerBlobDownload,
  type OutputImageMime,
  type ResizeFitMode,
} from '../../core/processing/imageCodec';
import {
  formatBytes,
  formatMimeLabel,
  validateImageFileInput,
} from '../../core/processing/processingPipeline';
import { Button } from '../../shared/components/Button';
import { FileDropZone } from '../../shared/components/FileDropZone';
import { Surface } from '../../shared/components/Surface';
import { ToolWorkspaceLayout } from '../../shared/components/ToolWorkspaceLayout';
import type { ToolViewProps } from '../../types/tool';
import {
  batchProcessingEngine,
  buildBatchZipArchive,
  processSingleBatchFile,
  type BatchProcessedItem,
} from './service';

type QueueStatus = 'queued' | 'processing' | 'done' | 'failed';

interface QueueRow {
  readonly id: string;
  readonly file: File;
  readonly status: QueueStatus;
  readonly error?: string;
  readonly output?: BatchProcessedItem;
}

const OUTPUT_FORMATS: readonly { mime: OutputImageMime; label: string }[] = [
  { mime: 'image/jpeg', label: 'JPG' },
  { mime: 'image/png', label: 'PNG' },
  { mime: 'image/webp', label: 'WEBP' },
];

export default function BatchProcessingToolView({
  tool,
  onNavigate,
  relatedTools,
}: ToolViewProps) {
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [operation, setOperation] = useState<'resize' | 'compress' | 'convert'>('compress');
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');
  const [quality, setQuality] = useState(82);
  const [targetWidth, setTargetWidth] = useState('1200');
  const [targetHeight, setTargetHeight] = useState('800');
  const [maxSideCap, setMaxSideCap] = useState('');
  const [fitMode, setFitMode] = useState<ResizeFitMode>('fit');
  const [filenameSuffix, setFilenameSuffix] = useState('nova');

  const [isRunning, setIsRunning] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const cancelRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
    };
  }, []);

  const completedOutputs = useMemo(
    () => rows.map((row) => row.output).filter((item): item is BatchProcessedItem => Boolean(item)),
    [rows]
  );

  const failedCount = useMemo(
    () => rows.filter((row) => row.status === 'failed').length,
    [rows]
  );

  const processedCount = completedOutputs.length + failedCount;
  const progressPercent =
    rows.length > 0 ? Math.round((processedCount / rows.length) * 100) : 0;

  const totalInputBytes = useMemo(
    () => completedOutputs.reduce((sum, item) => sum + item.sourceBytes, 0),
    [completedOutputs]
  );
  const totalOutputBytes = useMemo(
    () => completedOutputs.reduce((sum, item) => sum + item.blob.size, 0),
    [completedOutputs]
  );

  const handleFilesSelected = (incoming: File[]) => {
    setGlobalError(null);
    const maxBatch = tool.config.maxBatchCount;
    const remainingSlots = maxBatch - rows.length;
    if (remainingSlots <= 0) {
      setGlobalError(`Queue limit reached (${maxBatch} files). Clear some items to add more.`);
      return;
    }

    const accepted = incoming.slice(0, remainingSlots);
    if (incoming.length > remainingSlots) {
      setGlobalError(
        `Added ${accepted.length} file(s). Queue limit is ${maxBatch} files per run.`
      );
    }

    const nextRows: QueueRow[] = accepted.map((file, idx) => {
      const mime = resolveFileMimeType(file);
      const check = validateImageFileInput(
        { name: file.name, mimeType: mime, sizeBytes: file.size },
        tool.config
      );
      return {
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        status: check.valid ? 'queued' : 'failed',
        error: check.valid ? undefined : check.errors.join(' '),
      };
    });

    setRows((prev) => [...prev, ...nextRows]);
  };

  const handleRemoveRow = (id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleClearQueue = () => {
    if (isRunning) return;
    setRows([]);
    setGlobalError(null);
  };

  const handleProcessQueue = async () => {
    if (isRunning || rows.length === 0) return;
    setGlobalError(null);

    const parsedW = targetWidth.trim() ? Number(targetWidth) : undefined;
    const parsedH = targetHeight.trim() ? Number(targetHeight) : undefined;
    const parsedCap = maxSideCap.trim() ? Number(maxSideCap) : undefined;

    if (operation === 'resize') {
      if (
        !parsedW ||
        !parsedH ||
        !Number.isFinite(parsedW) ||
        !Number.isFinite(parsedH) ||
        parsedW <= 0 ||
        parsedH <= 0 ||
        parsedW > tool.config.maxDimensionPx ||
        parsedH > tool.config.maxDimensionPx
      ) {
        setGlobalError(
          `Resize dimensions must be between 1 px and ${tool.config.maxDimensionPx.toLocaleString()} px.`
        );
        return;
      }
    }

    if (
      operation === 'compress' &&
      parsedCap !== undefined &&
      (!Number.isFinite(parsedCap) || parsedCap < 16 || parsedCap > tool.config.maxDimensionPx)
    ) {
      setGlobalError(
        `Optional max side cap must be between 16 px and ${tool.config.maxDimensionPx.toLocaleString()} px.`
      );
      return;
    }

    cancelRef.current = false;
    setIsRunning(true);

    const queueSnapshot = [...rows];
    for (const row of queueSnapshot) {
      if (cancelRef.current) {
        break;
      }
      const mime = resolveFileMimeType(row.file);
      const validation = validateImageFileInput(
        { name: row.file.name, mimeType: mime, sizeBytes: row.file.size },
        tool.config
      );
      if (!validation.valid) {
        setRows((prev) =>
          prev.map((item) =>
            item.id === row.id
              ? { ...item, status: 'failed', error: validation.errors.join(' '), output: undefined }
              : item
          )
        );
        continue;
      }

      setRows((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: 'processing', error: undefined } : item
        )
      );

      try {
        const result = await processSingleBatchFile(row.id, row.file, {
          operation,
          outputMime,
          quality,
          maxWidthPx: operation === 'compress' ? parsedCap : parsedW,
          maxHeightPx: operation === 'resize' ? parsedH : undefined,
          fitMode,
          backgroundColor: '#FFFFFF',
          filenameSuffix,
        });
        setRows((prev) =>
          prev.map((item) =>
            item.id === row.id ? { ...item, status: 'done', output: result, error: undefined } : item
          )
        );
      } catch (err) {
        setRows((prev) =>
          prev.map((item) =>
            item.id === row.id
              ? {
                  ...item,
                  status: 'failed',
                  error: err instanceof Error ? err.message : 'Processing failed.',
                  output: undefined,
                }
              : item
          )
        );
      }
    }

    setIsRunning(false);
  };

  const handleDownloadZip = async () => {
    if (completedOutputs.length === 0 || isZipping) return;
    setGlobalError(null);
    setIsZipping(true);
    try {
      const zipBlob = await buildBatchZipArchive(completedOutputs);
      const timestamp = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(zipBlob, `nova-pixel-batch-${timestamp}.zip`);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Failed to build ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      onNavigate={onNavigate}
      relatedTools={relatedTools}
      specNotes={[
        { label: 'Engine', value: batchProcessingEngine.engineId },
        { label: 'Status', value: 'Ready (Canvas + ZIP)' },
      ]}
    >
      <div className="space-y-6">
        <FileDropZone
          multiple
          maxBytes={tool.config.maxInputBytes}
          maxFiles={tool.config.maxBatchCount}
          disabled={isRunning}
          onFilesSelected={handleFilesSelected}
        />

        {globalError && (
          <Surface padding="sm" className="border-red-200 dark:border-red-900">
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {globalError}
            </p>
          </Surface>
        )}

        {rows.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Surface padding="lg" className="lg:col-span-4 space-y-5">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Batch Rules</h2>

              <div className="grid grid-cols-3 gap-2">
                {(['compress', 'resize', 'convert'] as const).map((op) => (
                  <button
                    key={op}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setOperation(op)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize border cursor-pointer disabled:opacity-50 ${
                      operation === op
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {op}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Output format
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {OUTPUT_FORMATS.map((fmt) => (
                    <button
                      key={fmt.mime}
                      type="button"
                      disabled={isRunning}
                      onClick={() => setOutputMime(fmt.mime)}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                        outputMime === fmt.mime
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>

              {outputMime !== 'image/png' && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="batch-quality" className="font-semibold text-slate-700 dark:text-slate-300">
                      Quality
                    </label>
                    <span className="font-mono tabular-nums text-slate-500">{quality}%</span>
                  </div>
                  <input
                    id="batch-quality"
                    type="range"
                    min={10}
                    max={100}
                    disabled={isRunning}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              {operation === 'resize' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label htmlFor="batch-w" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Width (px)
                      </label>
                      <input
                        id="batch-w"
                        type="number"
                        min={1}
                        max={8192}
                        disabled={isRunning}
                        value={targetWidth}
                        onChange={(e) => setTargetWidth(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="batch-h" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Height (px)
                      </label>
                      <input
                        id="batch-h"
                        type="number"
                        min={1}
                        max={8192}
                        disabled={isRunning}
                        value={targetHeight}
                        onChange={(e) => setTargetHeight(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <select
                    aria-label="Resize fit mode"
                    disabled={isRunning}
                    value={fitMode}
                    onChange={(e) => setFitMode(e.target.value as ResizeFitMode)}
                    className="w-full min-h-[40px] px-3 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="fit">Fit (pad)</option>
                    <option value="fill">Fill (crop)</option>
                    <option value="stretch">Stretch</option>
                  </select>
                </div>
              )}

              {operation === 'compress' && (
                <div className="space-y-1">
                  <label htmlFor="batch-cap" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Optional max side cap (px)
                  </label>
                  <input
                    id="batch-cap"
                    type="number"
                    min={16}
                    max={8192}
                    disabled={isRunning}
                    value={maxSideCap}
                    onChange={(e) => setMaxSideCap(e.target.value)}
                    placeholder="Keep original size"
                    className="w-full min-h-[40px] px-3 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-500 dark:placeholder:text-slate-400"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="batch-suffix" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Filename suffix
                </label>
                <input
                  id="batch-suffix"
                  type="text"
                  disabled={isRunning}
                  value={filenameSuffix}
                  onChange={(e) => setFilenameSuffix(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                {!isRunning ? (
                  <Button size="lg" className="w-full" onClick={handleProcessQueue}>
                    <Play className="w-4 h-4" />
                    Process {rows.length} file{rows.length === 1 ? '' : 's'}
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      cancelRef.current = true;
                    }}
                  >
                    <Square className="w-3.5 h-3.5" />
                    Stop after current file
                  </Button>
                )}

                <Button
                  variant="secondary"
                  disabled={completedOutputs.length === 0 || isZipping || isRunning}
                  onClick={handleDownloadZip}
                  className="w-full"
                >
                  <Archive className="w-4 h-4" />
                  {isZipping
                    ? 'Building ZIP…'
                    : `Download ZIP (${completedOutputs.length})`}
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isRunning}
                  onClick={handleClearQueue}
                  className="w-full"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear queue
                </Button>
              </div>
            </Surface>

            <Surface padding="md" className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Queue ({rows.length} / {tool.config.maxBatchCount})
                </h2>
                <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {completedOutputs.length} done · {failedCount} failed · {progressPercent}%
                </p>
              </div>

              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {completedOutputs.length > 0 && (
                <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  Total processed: {formatBytes(totalInputBytes)} → {formatBytes(totalOutputBytes)} (
                  {(() => {
                    const d = calculateSizeDeltaPercent(totalInputBytes, totalOutputBytes);
                    return d > 0 ? `+${d.toFixed(1)}%` : `${d.toFixed(1)}%`;
                  })()}
                  )
                </p>
              )}

              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((row) => (
                  <li key={row.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {row.file.name}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatBytes(row.file.size)}
                        {row.status === 'processing' && ' · Processing…'}
                        {row.status === 'queued' && ' · Queued'}
                        {row.output &&
                          ` → ${formatBytes(row.output.blob.size)} · ${row.output.width}×${row.output.height} px · ${formatMimeLabel(row.output.actualMime)}`}
                      </p>
                      {row.error && (
                        <p className="text-xs text-red-600 dark:text-red-400">{row.error}</p>
                      )}
                      {row.output?.mimeFallbackOccurred && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                          Browser encoded as {formatMimeLabel(row.output.actualMime)}.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {row.output && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            if (row.output) {
                              triggerBlobDownload(row.output.blob, row.output.filename);
                            }
                          }}
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </Button>
                      )}
                      <button
                        type="button"
                        disabled={isRunning}
                        aria-label={`Remove ${row.file.name}`}
                        onClick={() => handleRemoveRow(row.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-40 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </Surface>
          </div>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}
