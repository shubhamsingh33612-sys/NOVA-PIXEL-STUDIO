import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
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
import { PASSPORT_COUNTRY_PRESETS, type IdentityCountryCode } from './config';
import {
  getPassportPresetPixels,
  passportPhotoEngine,
  type PassportPhotoResult,
} from './service';

const DPI_CHOICES = [200, 300, 600] as const;
const OUTPUT_FORMATS: readonly { mime: OutputImageMime; label: string }[] = [
  { mime: 'image/jpeg', label: 'JPG' },
  { mime: 'image/png', label: 'PNG' },
  { mime: 'image/webp', label: 'WEBP' },
];
const BG_SWATCHES = ['#FFFFFF', '#F8FAFC', '#EFF6FF', '#E2E8F0'] as const;

export default function PassportPhotoToolView({
  tool,
  onNavigate,
  relatedTools,
}: ToolViewProps) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourceDims, setSourceDims] = useState<{ width: number; height: number } | null>(null);

  const [countryCode, setCountryCode] = useState<IdentityCountryCode>('india');
  const [dpi, setDpi] = useState<200 | 300 | 600>(300);
  const [outputMime, setOutputMime] = useState<OutputImageMime>('image/jpeg');
  const [quality, setQuality] = useState(95);
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const [includePrintSheet, setIncludePrintSheet] = useState(true);
  const [includeCutGuides, setIncludeCutGuides] = useState(true);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PassportPhotoResult | null>(null);
  const [singlePreviewUrl, setSinglePreviewUrl] = useState<string | null>(null);
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    };
  }, [sourcePreviewUrl]);

  useEffect(() => {
    return () => {
      if (singlePreviewUrl) URL.revokeObjectURL(singlePreviewUrl);
    };
  }, [singlePreviewUrl]);

  useEffect(() => {
    return () => {
      if (sheetPreviewUrl) URL.revokeObjectURL(sheetPreviewUrl);
    };
  }, [sheetPreviewUrl]);

  const { preset, widthPx, heightPx } = useMemo(
    () => getPassportPresetPixels(countryCode, dpi),
    [countryCode, dpi]
  );

  const previewPlacement = useMemo(() => {
    if (!sourceDims) return undefined;
    const scale = Math.max(widthPx / sourceDims.width, heightPx / sourceDims.height) * zoom;
    const drawW = sourceDims.width * scale;
    const drawH = sourceDims.height * scale;
    const maxShiftX = Math.max(0, (drawW - widthPx) / 2);
    const maxShiftY = Math.max(0, (drawH - heightPx) / 2);
    const dx = (widthPx - drawW) / 2 - maxShiftX * (offsetX / 100);
    const dy = (heightPx - drawH) / 2 - maxShiftY * (offsetY / 100);
    return {
      width: `${(drawW / widthPx) * 100}%`,
      height: `${(drawH / heightPx) * 100}%`,
      left: `${(dx / widthPx) * 100}%`,
      top: `${(dy / heightPx) * 100}%`,
    };
  }, [sourceDims, widthPx, heightPx, zoom, offsetX, offsetY]);

  const handleFileSelected = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResult(null);
    if (singlePreviewUrl) {
      URL.revokeObjectURL(singlePreviewUrl);
      setSinglePreviewUrl(null);
    }
    if (sheetPreviewUrl) {
      URL.revokeObjectURL(sheetPreviewUrl);
      setSheetPreviewUrl(null);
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
      const dims = { width: decoded.width, height: decoded.height };
      decoded.dispose();
      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
      setSourceFile(file);
      setSourcePreviewUrl(URL.createObjectURL(file));
      setSourceDims(dims);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode selected portrait.');
    }
  };

  const handleReset = () => {
    if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    if (singlePreviewUrl) URL.revokeObjectURL(singlePreviewUrl);
    if (sheetPreviewUrl) URL.revokeObjectURL(sheetPreviewUrl);
    setSourceFile(null);
    setSourcePreviewUrl(null);
    setSourceDims(null);
    setResult(null);
    setSinglePreviewUrl(null);
    setSheetPreviewUrl(null);
    setError(null);
  };

  const handleGenerate = async () => {
    if (!sourceFile || !passportPhotoEngine.execute) return;
    setError(null);
    setProcessing(true);
    try {
      const output = await passportPhotoEngine.execute(sourceFile, {
        countryCode,
        dpi,
        outputMime,
        quality,
        backgroundColor,
        zoom,
        offsetXPercent: offsetX,
        offsetYPercent: offsetY,
        includePrintSheet,
        includeCutGuides,
      });

      if (singlePreviewUrl) URL.revokeObjectURL(singlePreviewUrl);
      if (sheetPreviewUrl) URL.revokeObjectURL(sheetPreviewUrl);

      setResult(output);
      setSinglePreviewUrl(URL.createObjectURL(output.singleBlob));
      setSheetPreviewUrl(output.printSheet ? URL.createObjectURL(output.printSheet.blob) : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate passport photo.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolWorkspaceLayout
      tool={tool}
      onNavigate={onNavigate}
      relatedTools={relatedTools}
      specNotes={[
        { label: 'Engine', value: passportPhotoEngine.engineId },
        { label: 'Status', value: 'Ready (Canvas)' },
      ]}
    >
      <div className="space-y-6">
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Reference sizes are starting guidance only. Official passport, visa, and ID photo
          requirements vary by portal and change over time — always confirm dimensions and
          background rules with the issuing authority before submitting.
        </p>

        {!sourceFile ? (
          <FileDropZone
            maxBytes={tool.config.maxInputBytes}
            label="Choose a portrait photo or drag it here"
            onFilesSelected={handleFileSelected}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Surface padding="lg" className="lg:col-span-5 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Photo Specification
                </h2>
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replace
                </Button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="passport-country"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Country reference
                </label>
                <select
                  id="passport-country"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value as IdentityCountryCode)}
                  className="w-full min-h-[42px] px-3 rounded-lg text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {PASSPORT_COUNTRY_PRESETS.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {preset.note}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="passport-dpi"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Print DPI
                  </label>
                  <select
                    id="passport-dpi"
                    value={dpi}
                    onChange={(e) => setDpi(Number(e.target.value) as 200 | 300 | 600)}
                    className="w-full min-h-[42px] px-3 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {DPI_CHOICES.map((d) => (
                      <option key={d} value={d}>
                        {d} DPI
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Pixel output
                  </span>
                  <div className="min-h-[42px] px-3 rounded-lg flex items-center text-xs font-mono tabular-nums bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200">
                    {widthPx} × {heightPx} px
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="passport-zoom" className="font-semibold text-slate-700 dark:text-slate-300">
                      Zoom
                    </label>
                    <span className="font-mono tabular-nums text-slate-500">{zoom.toFixed(2)}×</span>
                  </div>
                  <input
                    id="passport-zoom"
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="passport-x" className="font-semibold text-slate-700 dark:text-slate-300">
                        Horizontal
                      </label>
                      <span className="font-mono tabular-nums text-slate-500">{offsetX}%</span>
                    </div>
                    <input
                      id="passport-x"
                      type="range"
                      min={-100}
                      max={100}
                      value={offsetX}
                      onChange={(e) => setOffsetX(Number(e.target.value))}
                      className="w-full accent-[#2563EB]"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="passport-y" className="font-semibold text-slate-700 dark:text-slate-300">
                        Vertical
                      </label>
                      <span className="font-mono tabular-nums text-slate-500">{offsetY}%</span>
                    </div>
                    <input
                      id="passport-y"
                      type="range"
                      min={-100}
                      max={100}
                      value={offsetY}
                      onChange={(e) => setOffsetY(Number(e.target.value))}
                      className="w-full accent-[#2563EB]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Background fill (transparent inputs)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {BG_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select fill ${hex}`}
                      onClick={() => setBackgroundColor(hex)}
                      className={`w-7 h-7 rounded-md border cursor-pointer ${
                        backgroundColor.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-[#2563EB] ring-offset-2 dark:ring-offset-slate-900'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={backgroundColor}
                    aria-label="Custom background fill"
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="w-7 h-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {OUTPUT_FORMATS.map((fmt) => (
                  <button
                    key={fmt.mime}
                    type="button"
                    onClick={() => setOutputMime(fmt.mime)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold border cursor-pointer ${
                      outputMime === fmt.mime
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              {outputMime !== 'image/png' && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="passport-quality" className="font-semibold text-slate-700 dark:text-slate-300">
                      Quality
                    </label>
                    <span className="font-mono tabular-nums text-slate-500">{quality}%</span>
                  </div>
                  <input
                    id="passport-quality"
                    type="range"
                    min={50}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showGuide}
                    onChange={(e) => setShowGuide(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  Show head alignment guide (preview only)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePrintSheet}
                    onChange={(e) => setIncludePrintSheet(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  Generate printable 6×4 inch sheet
                </label>
                {includePrintSheet && (
                  <label className="flex items-center gap-2 cursor-pointer pl-5">
                    <input
                      type="checkbox"
                      checked={includeCutGuides}
                      onChange={(e) => setIncludeCutGuides(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    Include subtle cut border on sheet
                  </label>
                )}
              </div>

              <Button className="w-full" size="lg" onClick={handleGenerate} disabled={processing}>
                {processing ? 'Generating…' : 'Generate passport photo'}
              </Button>
            </Surface>

            <div className="lg:col-span-7 space-y-5">
              <Surface padding="md" className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Live crop preview
                  </span>
                  <span className="font-mono tabular-nums">
                    {preset.width} × {preset.height} {preset.unit}
                  </span>
                </div>
                {sourcePreviewUrl && (
                  <div className="flex items-center justify-center py-4 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div
                      className="relative overflow-hidden border border-slate-300 dark:border-slate-600 shadow-sm max-w-full"
                      style={{
                        width: `${Math.min(260, Math.round(260 * (widthPx / Math.max(widthPx, heightPx))))}px`,
                        aspectRatio: `${widthPx} / ${heightPx}`,
                        backgroundColor,
                      }}
                    >
                      <img
                        src={sourcePreviewUrl}
                        alt="Live passport crop preview"
                        className="absolute max-w-none select-none pointer-events-none"
                        style={previewPlacement}
                      />
                      {showGuide && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 pointer-events-none flex items-center justify-center"
                        >
                          <div className="w-[62%] h-[68%] -mt-[6%] rounded-full border border-dashed border-[#2563EB]/80" />
                          <div className="absolute inset-x-0 top-[42%] border-t border-dashed border-[#2563EB]/45" />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Surface>

              {result && singlePreviewUrl && (
                <Surface padding="md" className="space-y-5 border-[#60A5FA]/70">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                        Single photo ready
                      </p>
                      <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                        {result.singleWidth} × {result.singleHeight} px · {dpi} DPI ·{' '}
                        {formatMimeLabel(result.actualMime)} · {formatBytes(result.singleBlob.size)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => triggerBlobDownload(result.singleBlob, result.singleFilename)}
                    >
                      <Download className="w-4 h-4" />
                      Download photo
                    </Button>
                  </div>

                  {result.mimeFallbackOccurred && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Note: Browser encoded output as {formatMimeLabel(result.actualMime)}.
                    </p>
                  )}

                  <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 flex justify-center">
                    <img
                      src={singlePreviewUrl}
                      alt={`Generated passport photo ${result.singleFilename}`}
                      className="max-h-[240px] object-contain border border-slate-300 dark:border-slate-700"
                    />
                  </div>

                  {result.printSheet && sheetPreviewUrl && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            6×4 inch print sheet ({result.printSheet.copiesCount} copies)
                          </p>
                          <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                            {result.printSheet.width} × {result.printSheet.height} px ·{' '}
                            {formatBytes(result.printSheet.blob.size)}
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            if (result.printSheet) {
                              triggerBlobDownload(
                                result.printSheet.blob,
                                result.printSheet.filename
                              );
                            }
                          }}
                        >
                          <Download className="w-4 h-4" />
                          Download sheet
                        </Button>
                      </div>
                      <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 flex justify-center">
                        <img
                          src={sheetPreviewUrl}
                          alt="Generated 6x4 inch printable sheet"
                          className="max-w-full max-h-[260px] object-contain border border-slate-300 dark:border-slate-700"
                        />
                      </div>
                    </div>
                  )}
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
