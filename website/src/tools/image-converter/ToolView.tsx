import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  calculateSizeDeltaPercent,
  decodeImageFile,
  resolveFileMimeType,
  supportsCanvasEncoding,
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
import { imageConverterEngine, type ConversionResult } from './service';

const OUTPUT_FORMATS: readonly { mime: OutputImageMime; label: string; note: string }[] = [
  { mime: 'image/jpeg', label: 'JPG', note: 'Smallest photo output · flattens transparency' },
  { mime: 'image/png', label: 'PNG', note: 'Lossless · preserves alpha transparency' },
  { mime: 'image/webp', label: 'WEBP', note: 'Modern format · preserves transparency' },
];

const BG_SWATCHES = ['#FFFFFF', '#F1F5F9', '#0B1120', '#2563EB'] as const;

export default function ImageConverterToolView({
  tool,
  onNavigate,
  relatedTools,
}: ToolViewProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourceDims, setSourceDims] = useState<{ width: number; height: number } | null>(null);
  const [sourceMime, setSourceMime] = useState('');

  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/webp');
  const [quality, setQuality] = useState(90);
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
  const [filenameSuffix, setFilenameSuffix] = useState('converted');
  const [webpSupported, setWebpSupported] = useState<boolean | null>(null);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [resultPreviewUrl, setResultPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supportsCanvasEncoding('image/webp').then((supported) => {
      if (active) setWebpSupported(supported);
    });
    return () => {
      active = false;
    };
  }, []);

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
      setError(err instanceof Error ? err.message : 'Unable to decode image.');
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
    setError(null);
  };

  const handleConvert = async () => {
    if (!sourceFile || !imageConverterEngine.execute) return;
    setError(null);
    setProcessing(true);
    try {
      const output = await imageConverterEngine.execute(sourceFile, {
        outputMime,
        quality,
        flattenAlphaWithHex: backgroundColor,
        filenameSuffix,
      });
      if (resultPreviewUrl) URL.revokeObjectURL(resultPreviewUrl);
      setResult(output);
      setResultPreviewUrl(URL.createObjectURL(output.blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.');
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
        { label: 'Engine', value: imageConverterEngine.engineId },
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
                  Conversion Settings
                </h2>
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replace
                </Button>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Target format
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {OUTPUT_FORMATS.map((fmt) => (
                    <button
                      key={fmt.mime}
                      type="button"
                      onClick={() => setOutputMime(fmt.mime)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        outputMime === fmt.mime
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {OUTPUT_FORMATS.find((f) => f.mime === outputMime)?.note}
                </p>
                {outputMime === 'image/webp' && webpSupported === false && (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    This browser reported no native WEBP encoder support; Canvas may fall back to
                    PNG.
                  </p>
                )}
              </div>

              {outputMime !== 'image/png' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="converter-quality"
                      className="font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Quality
                    </label>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {quality}%
                    </span>
                  </div>
                  <input
                    id="converter-quality"
                    type="range"
                    min={10}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              {outputMime === 'image/jpeg' && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Background fill for transparent pixels
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {BG_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Select background ${hex}`}
                        onClick={() => setBackgroundColor(hex)}
                        className={`w-8 h-8 rounded-lg border cursor-pointer ${
                          backgroundColor.toLowerCase() === hex.toLowerCase()
                            ? 'ring-2 ring-[#2563EB] ring-offset-2 dark:ring-offset-slate-900'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Custom background hex color"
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

              <div className="space-y-1.5">
                <label
                  htmlFor="converter-suffix"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Output filename suffix
                </label>
                <input
                  id="converter-suffix"
                  type="text"
                  value={filenameSuffix}
                  onChange={(e) => setFilenameSuffix(e.target.value)}
                  placeholder="converted"
                  className="w-full min-h-[40px] px-3 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <Button className="w-full" size="lg" onClick={handleConvert} disabled={processing}>
                {processing ? 'Converting…' : `Convert to ${formatMimeLabel(outputMime)}`}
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
                        Converted to {formatMimeLabel(result.actualMime)}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                        {formatMimeLabel(result.sourceMime)} → {formatMimeLabel(result.actualMime)} ·{' '}
                        {result.width} × {result.height} px · {formatBytes(result.blob.size)} (
                        {deltaPercent > 0 ? `+${deltaPercent.toFixed(1)}%` : `${deltaPercent.toFixed(1)}%`}
                        )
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

                  {result.mimeFallbackOccurred && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Note: Your browser could not encode {formatMimeLabel(outputMime)} natively and
                      output {formatMimeLabel(result.actualMime)} instead.
                    </p>
                  )}
                  {result.animatedNotice && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Note: Animated GIF input is converted as a static single frame via Canvas.
                    </p>
                  )}

                  <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-center min-h-[200px] max-h-[320px] overflow-hidden">
                    <img
                      src={resultPreviewUrl}
                      alt={`Converted preview of ${result.filename}`}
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
