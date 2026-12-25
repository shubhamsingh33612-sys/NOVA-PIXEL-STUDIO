import { Download, Link2, Link2Off, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  calculateSizeDeltaPercent,
  decodeImageFile,
  pixelsToUnit,
  resolveFileMimeType,
  triggerBlobDownload,
  unitToPixels,
  type OutputImageMime,
  type ResizeFitMode,
  type ResizeUnit,
} from '../../core/processing/imageCodec';
import {
  formatBytes,
  formatMimeLabel,
  validateImageFileInput,
  validateOutputDimensions,
} from '../../core/processing/processingPipeline';
import { Button } from '../../shared/components/Button';
import { FileDropZone } from '../../shared/components/FileDropZone';
import { Surface } from '../../shared/components/Surface';
import { ToolWorkspaceLayout } from '../../shared/components/ToolWorkspaceLayout';
import type { ToolViewProps } from '../../types/tool';
import { imageResizerEngine, type ResizeResult } from './service';

const DPI_PRESETS = [72, 96, 150, 200, 300, 600] as const;
const UNIT_OPTIONS: readonly ResizeUnit[] = ['px', 'mm', 'cm', 'in'];
const FIT_MODES: readonly { id: ResizeFitMode; label: string }[] = [
  { id: 'fill', label: 'Fill (crop)' },
  { id: 'fit', label: 'Fit (pad)' },
  { id: 'stretch', label: 'Stretch' },
];
const OUTPUT_FORMATS: readonly { mime: OutputImageMime; label: string }[] = [
  { mime: 'image/jpeg', label: 'JPG' },
  { mime: 'image/png', label: 'PNG' },
  { mime: 'image/webp', label: 'WEBP' },
];

export default function ImageResizerToolView({
  tool,
  onNavigate,
  relatedTools,
}: ToolViewProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourceDims, setSourceDims] = useState<{ width: number; height: number } | null>(null);
  const [sourceMime, setSourceMime] = useState<string>('');

  const [unit, setUnit] = useState<ResizeUnit>('px');
  const [dpi, setDpi] = useState<number>(300);
  const [widthInput, setWidthInput] = useState<string>('1200');
  const [heightInput, setHeightInput] = useState<string>('800');
  const [lockRatio, setLockRatio] = useState<boolean>(true);
  const [mode, setMode] = useState<ResizeFitMode>('fit');
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');
  const [quality, setQuality] = useState<number>(90);
  const [backgroundColor, setBackgroundColor] = useState<string>('#FFFFFF');

  const [processing, setProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResizeResult | null>(null);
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

  const targetPixels = useMemo(() => {
    const w = unitToPixels(Number(widthInput), unit, dpi);
    const h = unitToPixels(Number(heightInput), unit, dpi);
    return { width: w, height: h };
  }, [widthInput, heightInput, unit, dpi]);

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
    const fileCheck = validateImageFileInput(
      { name: file.name, mimeType: mime, sizeBytes: file.size },
      tool.config
    );
    if (!fileCheck.valid) {
      setError(fileCheck.errors.join(' '));
      return;
    }

    try {
      const decoded = await decodeImageFile(file);
      const dims = { width: decoded.width, height: decoded.height };
      decoded.dispose();

      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
      const nextUrl = URL.createObjectURL(file);

      setSourceFile(file);
      setSourcePreviewUrl(nextUrl);
      setSourceDims(dims);
      setSourceMime(mime);
      setWidthInput(String(pixelsToUnit(dims.width, unit, dpi)));
      setHeightInput(String(pixelsToUnit(dims.height, unit, dpi)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode selected image.');
    }
  };

  const handleUnitChange = (nextUnit: ResizeUnit) => {
    if (nextUnit === unit) return;
    const currentWpx = unitToPixels(Number(widthInput), unit, dpi);
    const currentHpx = unitToPixels(Number(heightInput), unit, dpi);
    setUnit(nextUnit);
    if (currentWpx > 0) setWidthInput(String(pixelsToUnit(currentWpx, nextUnit, dpi)));
    if (currentHpx > 0) setHeightInput(String(pixelsToUnit(currentHpx, nextUnit, dpi)));
  };

  const handleDpiChange = (nextDpi: number) => {
    setDpi(nextDpi);
  };

  const handleWidthChange = (raw: string) => {
    setWidthInput(raw);
    if (!lockRatio || !sourceDims) return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const ratio = sourceDims.height / sourceDims.width;
    const wPx = unitToPixels(parsed, unit, dpi);
    const hPx = Math.max(1, Math.round(wPx * ratio));
    setHeightInput(String(pixelsToUnit(hPx, unit, dpi)));
  };

  const handleHeightChange = (raw: string) => {
    setHeightInput(raw);
    if (!lockRatio || !sourceDims) return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const ratio = sourceDims.width / sourceDims.height;
    const hPx = unitToPixels(parsed, unit, dpi);
    const wPx = Math.max(1, Math.round(hPx * ratio));
    setWidthInput(String(pixelsToUnit(wPx, unit, dpi)));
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
    setError(null);
  };

  const handleProcess = async () => {
    if (!sourceFile || !imageResizerEngine.execute) return;
    setError(null);

    const dimCheck = validateOutputDimensions(targetPixels, tool.config.maxDimensionPx);
    if (!dimCheck.valid) {
      setError(dimCheck.errors.join(' '));
      return;
    }

    setProcessing(true);
    try {
      const output = await imageResizerEngine.execute(sourceFile, {
        widthPx: targetPixels.width,
        heightPx: targetPixels.height,
        mode,
        outputMime,
        quality,
        backgroundColor,
      });
      if (resultPreviewUrl) URL.revokeObjectURL(resultPreviewUrl);
      setResult(output);
      setResultPreviewUrl(URL.createObjectURL(output.blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resize image.');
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
        { label: 'Engine', value: imageResizerEngine.engineId },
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
                  Resize Settings
                </h2>
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replace
                </Button>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Measurement unit
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {UNIT_OPTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleUnitChange(item)}
                      className={`min-h-[38px] rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        unit === item
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#60A5FA]'
                      }`}
                    >
                      {item.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {unit !== 'px' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="resizer-dpi"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Print density (DPI)
                  </label>
                  <select
                    id="resizer-dpi"
                    value={dpi}
                    onChange={(e) => handleDpiChange(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {DPI_PRESETS.map((preset) => (
                      <option key={preset} value={preset}>
                        {preset} DPI
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="resizer-width"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Width ({unit})
                  </label>
                  <input
                    id="resizer-width"
                    type="number"
                    min="0.1"
                    step={unit === 'px' ? '1' : '0.1'}
                    value={widthInput}
                    onChange={(e) => handleWidthChange(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setLockRatio((prev) => !prev)}
                  aria-label={lockRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                  aria-pressed={lockRatio}
                  className={`min-h-[42px] w-10 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                    lockRatio
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-[#60A5FA]'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {lockRatio ? <Link2 className="w-4 h-4" /> : <Link2Off className="w-4 h-4" />}
                </button>
                <div className="space-y-1.5">
                  <label
                    htmlFor="resizer-height"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Height ({unit})
                  </label>
                  <input
                    id="resizer-height"
                    type="number"
                    min="0.1"
                    step={unit === 'px' ? '1' : '0.1'}
                    value={heightInput}
                    onChange={(e) => handleHeightChange(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Computed output: {targetPixels.width.toLocaleString()} ×{' '}
                {targetPixels.height.toLocaleString()} px
              </p>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Fit mode
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {FIT_MODES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMode(item.id)}
                      className={`min-h-[40px] px-1.5 py-1.5 leading-tight rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        mode === item.id
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#60A5FA]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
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
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#60A5FA]'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>

              {outputMime !== 'image/png' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="resizer-quality"
                      className="font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Encoding quality
                    </label>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {quality}%
                    </span>
                  </div>
                  <input
                    id="resizer-quality"
                    type="range"
                    min={10}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              {(mode === 'fit' || outputMime === 'image/jpeg') && (
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="resizer-bg"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Background fill
                  </label>
                  <div className="inline-flex items-center gap-2">
                    <input
                      id="resizer-bg"
                      type="color"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                      {backgroundColor.toUpperCase()}
                    </span>
                  </div>
                </div>
              )}

              <Button className="w-full" size="lg" onClick={handleProcess} disabled={processing}>
                {processing ? 'Resizing image…' : 'Resize image'}
              </Button>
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
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-center min-h-[220px] max-h-[340px] overflow-hidden">
                    <img
                      src={sourcePreviewUrl}
                      alt={`Original preview of ${sourceFile.name}`}
                      className="max-w-full max-h-[300px] object-contain rounded"
                    />
                  </div>
                )}
              </Surface>

              {result && resultPreviewUrl && (
                <Surface padding="md" className="space-y-4 border-[#60A5FA]/70">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                        Resized output ready
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                        {result.outputWidth} × {result.outputHeight} px ·{' '}
                        {formatMimeLabel(result.actualMime)} · {formatBytes(result.blob.size)} (
                        {deltaPercent > 0 ? `+${deltaPercent.toFixed(1)}%` : `${deltaPercent.toFixed(1)}%`}
                        )
                      </p>
                    </div>
                    <Button
                      onClick={() => triggerBlobDownload(result.blob, result.filename)}
                      size="sm"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </Button>
                  </div>

                  {result.mimeFallbackOccurred && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Note: Your browser could not encode {formatMimeLabel(outputMime)} and returned{' '}
                      {formatMimeLabel(result.actualMime)} instead.
                    </p>
                  )}
                  {result.animatedNotice && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Note: Canvas processing renders a single static frame from GIF files.
                    </p>
                  )}

                  <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-center min-h-[200px] max-h-[340px] overflow-hidden">
                    <img
                      src={resultPreviewUrl}
                      alt={`Resized preview of ${result.filename}`}
                      className="max-w-full max-h-[300px] object-contain rounded"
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
