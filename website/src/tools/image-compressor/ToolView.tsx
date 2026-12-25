import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  calculateSizeDeltaPercent,
  decodeImageFile,
  resolveFileMimeType,
  triggerBlobDownload,
  type OutputImageMime,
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
import { imageCompressorEngine, type CompressionResult } from './service';

const OUTPUT_FORMATS: readonly { mime: OutputImageMime; label: string }[] = [
  { mime: 'image/jpeg', label: 'JPG' },
  { mime: 'image/webp', label: 'WEBP' },
  { mime: 'image/png', label: 'PNG' },
];

export default function ImageCompressorToolView({
  tool,
  onNavigate,
  relatedTools,
}: ToolViewProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourceDims, setSourceDims] = useState<{ width: number; height: number } | null>(null);
  const [sourceMime, setSourceMime] = useState('');

  const [mode, setMode] = useState<'quality' | 'target-size'>('quality');
  const [quality, setQuality] = useState(78);
  const [targetSizeValue, setTargetSizeValue] = useState('200');
  const [targetUnit, setTargetUnit] = useState<'KB' | 'MB'>('KB');
  const [maxDimensionCap, setMaxDimensionCap] = useState('');
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');

  const [processing, setProcessing] = useState(false);
  const [progressInfo, setProgressInfo] = useState<{
    step: number;
    total: number;
    bytes: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompressionResult | null>(null);
  const [resultPreviewUrl, setResultPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    };
  }, [sourcePreviewUrl]);

  useEffect(() => {
    return () => {
      if (resultPreviewUrl) URL.revokeObjectURL(resultPreviewUrl);
    };
  }, [resultPreviewUrl]);

  const handleFileSelected = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult(null);
    if (resultPreviewUrl) {
      URL.revokeObjectURL(resultPreviewUrl);
      setResultPreviewUrl(null);
    }

    const mime = resolveFileMimeType(file);
    const check = validateImageFileInput(
      { name: file.name, mimeType: mime, sizeBytes: file.size },
      tool.config
    );
    if (!check.valid) {
      setError(check.errors.join(' '));
      return;
    }

    try {
      const decoded = await decodeImageFile(file);
      setSourceDims({ width: decoded.width, height: decoded.height });
      decoded.dispose();
      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
      setSourceFile(file);
      setSourcePreviewUrl(URL.createObjectURL(file));
      setSourceMime(mime);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode selected image.');
    }
  };

  const handleReset = () => {
    if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    if (resultPreviewUrl) URL.revokeObjectURL(resultPreviewUrl);
    setSourceFile(null);
    setSourcePreviewUrl(null);
    setSourceDims(null);
    setSourceMime('');
    setResult(null);
    setResultPreviewUrl(null);
    setProgressInfo(null);
    setError(null);
  };

  const handleCompress = async () => {
    if (!sourceFile || !imageCompressorEngine.execute) return;
    setError(null);
    setProgressInfo(null);

    const rawTarget = Number(targetSizeValue);
    const targetKb =
      mode === 'target-size'
        ? targetUnit === 'MB'
          ? Math.round(rawTarget * 1024)
          : Math.round(rawTarget)
        : undefined;

    const parsedCap = maxDimensionCap.trim() ? Number(maxDimensionCap) : undefined;
    if (parsedCap !== undefined && (!Number.isFinite(parsedCap) || parsedCap < 16 || parsedCap > 8192)) {
      setError('Optional max dimension cap must be between 16 px and 8,192 px.');
      return;
    }

    setProcessing(true);
    try {
      const output = await imageCompressorEngine.execute(sourceFile, {
        mode,
        quality,
        targetSizeKb: targetKb,
        maxDimensionPx: parsedCap,
        outputMime,
        maxIterations: 8,
        backgroundColor: '#FFFFFF',
        onProgress: (step, total, bytes) => {
          setProgressInfo({ step, total, bytes });
        },
      });
      if (resultPreviewUrl) URL.revokeObjectURL(resultPreviewUrl);
      setResult(output);
      setResultPreviewUrl(URL.createObjectURL(output.blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setProcessing(false);
    }
  };

  const deltaPercent =
    sourceFile && result ? calculateSizeDeltaPercent(sourceFile.size, result.blob.size) : 0;

  return (
    <ToolWorkspaceLayout
      tool={tool}
      onNavigate={onNavigate}
      relatedTools={relatedTools}
      specNotes={[
        { label: 'Engine', value: imageCompressorEngine.engineId },
        { label: 'Status', value: 'Ready (Canvas)' },
      ]}
    >
      <div className="space-y-6">
        {!sourceFile ? (
          <FileDropZone maxBytes={tool.config.maxInputBytes} onFilesSelected={handleFileSelected} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Surface padding="lg" className="lg:col-span-5 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Compression Settings
                </h2>
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replace
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('quality')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    mode === 'quality'
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  By Quality
                </button>
                <button
                  type="button"
                  onClick={() => setMode('target-size')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    mode === 'target-size'
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Target Size
                </button>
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
                      onClick={() => setOutputMime(fmt.mime)}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        outputMime === fmt.mime
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
                {outputMime === 'image/png' && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    PNG is lossless; use JPG or WEBP for adjustable lossy compression.
                  </p>
                )}
              </div>

              {mode === 'quality' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="compress-quality"
                      className="font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Quality
                    </label>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {quality}%
                    </span>
                  </div>
                  <input
                    id="compress-quality"
                    type="range"
                    min={5}
                    max={100}
                    disabled={outputMime === 'image/png'}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[#2563EB] disabled:opacity-40"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-[1fr_92px] gap-2 items-end">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="compress-target"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Target maximum size
                    </label>
                    <input
                      id="compress-target"
                      type="number"
                      min={targetUnit === 'KB' ? 5 : 0.01}
                      step={targetUnit === 'KB' ? '1' : '0.1'}
                      value={targetSizeValue}
                      onChange={(e) => setTargetSizeValue(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <select
                    aria-label="Target size unit"
                    value={targetUnit}
                    onChange={(e) => setTargetUnit(e.target.value as 'KB' | 'MB')}
                    className="min-h-[42px] px-3 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="KB">KB</option>
                    <option value="MB">MB</option>
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="compress-max-dim"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Optional max dimension cap (px)
                </label>
                <input
                  id="compress-max-dim"
                  type="number"
                  min="16"
                  max="8192"
                  placeholder="Keep original dimensions"
                  value={maxDimensionCap}
                  onChange={(e) => setMaxDimensionCap(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-500 dark:placeholder:text-slate-400"
                />
              </div>

              <Button className="w-full" size="lg" onClick={handleCompress} disabled={processing}>
                {processing ? 'Compressing…' : 'Compress image'}
              </Button>

              {processing && progressInfo && (
                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span>Pass {progressInfo.step} / {progressInfo.total}</span>
                    {progressInfo.bytes > 0 && <span>{formatBytes(progressInfo.bytes)}</span>}
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] transition-all"
                      style={{
                        width: `${Math.round((progressInfo.step / progressInfo.total) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </Surface>

            <div className="lg:col-span-7 space-y-5">
              <Surface padding="md" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-900 dark:text-white truncate max-w-xs">
                    {sourceFile.name}
                  </span>
                  <span className="font-mono tabular-nums">
                    {sourceDims ? `${sourceDims.width} × ${sourceDims.height} px` : ''} ·{' '}
                    {formatMimeLabel(sourceMime)} · {formatBytes(sourceFile.size)}
                  </span>
                </div>
                {sourcePreviewUrl && (
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-center min-h-[200px] max-h-[320px] overflow-hidden">
                    <img
                      src={sourcePreviewUrl}
                      alt={`Original preview of ${sourceFile.name}`}
                      className="max-w-full max-h-[280px] object-contain rounded"
                    />
                  </div>
                )}
              </Surface>

              {result && resultPreviewUrl && (
                <Surface padding="md" className="space-y-4 border-[#60A5FA]/70">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                        Compressed output ({result.iterationsUsed} pass
                        {result.iterationsUsed === 1 ? '' : 'es'} · quality {result.finalQualityPercent}%)
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                        {formatBytes(sourceFile.size)} → {formatBytes(result.blob.size)} (
                        {deltaPercent > 0 ? `+${deltaPercent.toFixed(1)}%` : `${deltaPercent.toFixed(1)}%`}
                        ) · {result.outputWidth} × {result.outputHeight} px ·{' '}
                        {formatMimeLabel(result.actualMime)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => triggerBlobDownload(result.blob, result.filename)}
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </Button>
                  </div>

                  {result.note && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                      {result.note}
                    </p>
                  )}
                  {result.mimeFallbackOccurred && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Note: Browser fell back to {formatMimeLabel(result.actualMime)}.
                    </p>
                  )}
                  {result.animatedNotice && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Note: Animated GIFs are flattened to a static frame during Canvas encoding.
                    </p>
                  )}

                  <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-center min-h-[200px] max-h-[320px] overflow-hidden">
                    <img
                      src={resultPreviewUrl}
                      alt={`Compressed preview of ${result.filename}`}
                      className="max-w-full max-h-[280px] object-contain rounded"
                    />
                  </div>
                </Surface>
              )}
            </div>
          </div>
        )}

        {error && (
          <Surface padding="sm" className="border-red-200 dark:border-red-900">
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {error}
            </p>
          </Surface>
        )}
      </div>
    </ToolWorkspaceLayout>
  );
}
