import { Lock, Unlock } from 'lucide-react';
import { DPI_OPTIONS, convertUnit, toPixels } from '../config/presets';
import type { DimensionUnit, EditSettings, OutputFormat, ResizeMode, ResizeSettings } from '../types';
import { formatSupportsTransparency } from '../services/imageConverter';
import { validateResizeDimensions } from '../services/imageProcessor';

interface DimensionEditorProps {
  resize: ResizeSettings;
  edit: EditSettings;
  format: OutputFormat;
  sourceWidth?: number;
  sourceHeight?: number;
  onResizeChange: (next: ResizeSettings) => void;
  onEditChange: (next: EditSettings) => void;
}

const UNITS: Array<{ id: DimensionUnit; label: string }> = [
  { id: 'px', label: 'Pixels (px)' },
  { id: 'cm', label: 'Centimeters (cm)' },
  { id: 'mm', label: 'Millimeters (mm)' },
  { id: 'in', label: 'Inches (in)' },
];

const MODES: Array<{ id: ResizeMode; label: string; help: string }> = [
  { id: 'fill', label: 'Fill', help: 'Fills frame cleanly, trimming edges if ratios differ.' },
  { id: 'fit', label: 'Fit', help: 'Shows entire image inside frame with background.' },
  { id: 'crop', label: 'Crop Exact', help: 'Crops directly to exact target dimensions.' },
  { id: 'stretch', label: 'Stretch', help: 'Forces exact dimensions without preserving ratio.' },
];

export function DimensionEditor({
  resize,
  edit,
  format,
  sourceWidth,
  sourceHeight,
  onResizeChange,
  onEditChange,
}: DimensionEditorProps) {
  const aspectRatio =
    sourceWidth && sourceHeight && sourceHeight > 0
      ? sourceWidth / sourceHeight
      : resize.height > 0
        ? resize.width / resize.height
        : 1;

  const dimensionError = validateResizeDimensions(resize);
  const pxWidth = dimensionError ? null : toPixels(resize.width, resize.unit, resize.dpi);
  const pxHeight = dimensionError ? null : toPixels(resize.height, resize.unit, resize.dpi);
  const canTransparent = formatSupportsTransparency(format);

  const handleWidthChange = (raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isFinite(val) || val <= 0) {
      onResizeChange({ ...resize, width: 0, presetId: null, presetLabel: null });
      return;
    }
    if (resize.lockAspectRatio) {
      const nextHeight =
        resize.unit === 'px'
          ? Math.max(1, Math.round(val / aspectRatio))
          : Number((val / aspectRatio).toFixed(2));
      onResizeChange({
        ...resize,
        width: val,
        height: nextHeight,
        presetId: null,
        presetLabel: null,
      });
    } else {
      onResizeChange({ ...resize, width: val, presetId: null, presetLabel: null });
    }
  };

  const handleHeightChange = (raw: string) => {
    const val = parseFloat(raw);
    if (!Number.isFinite(val) || val <= 0) {
      onResizeChange({ ...resize, height: 0, presetId: null, presetLabel: null });
      return;
    }
    if (resize.lockAspectRatio) {
      const nextWidth =
        resize.unit === 'px'
          ? Math.max(1, Math.round(val * aspectRatio))
          : Number((val * aspectRatio).toFixed(2));
      onResizeChange({
        ...resize,
        width: nextWidth,
        height: val,
        presetId: null,
        presetLabel: null,
      });
    } else {
      onResizeChange({ ...resize, height: val, presetId: null, presetLabel: null });
    }
  };

  const handleUnitChange = (nextUnit: DimensionUnit) => {
    if (nextUnit === resize.unit) return;
    onResizeChange({
      ...resize,
      unit: nextUnit,
      width: convertUnit(resize.width || 100, resize.unit, nextUnit, resize.dpi),
      height: convertUnit(resize.height || 100, resize.unit, nextUnit, resize.dpi),
    });
  };

  const handleSwapDimensions = () => {
    onResizeChange({
      ...resize,
      width: resize.height,
      height: resize.width,
      presetId: null,
      presetLabel: null,
    });
  };

  const handleUseOriginal = () => {
    if (!sourceWidth || !sourceHeight) return;
    onResizeChange({
      ...resize,
      unit: 'px',
      width: sourceWidth,
      height: sourceHeight,
      presetId: null,
      presetLabel: 'Original Size',
    });
  };

  return (
    <div className="space-y-5">
      {/* Unit & DPI row */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Unit</span>
          <select
            value={resize.unit}
            onChange={(e) => handleUnitChange(e.target.value as DimensionUnit)}
            className="w-full min-h-[42px] px-2.5 sm:px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white cursor-pointer"
          >
            {UNITS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">DPI</span>
          <select
            value={resize.dpi}
            onChange={(e) => onResizeChange({ ...resize, dpi: Number(e.target.value) })}
            className="w-full min-h-[42px] px-2.5 sm:px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white cursor-pointer"
          >
            {DPI_OPTIONS.map((dpi) => (
              <option key={dpi} value={dpi}>
                {dpi} DPI
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Width / Lock / Height */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
          <label className="space-y-1 min-w-0">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block truncate">
              Width ({resize.unit})
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={resize.unit === 'px' ? 1 : 0.1}
              step={resize.unit === 'px' ? 1 : 0.1}
              value={resize.width || ''}
              onChange={(e) => handleWidthChange(e.target.value)}
              className="w-full min-h-[44px] px-2.5 sm:px-3 py-2 text-base sm:text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </label>

          <button
            type="button"
            onClick={() => onResizeChange({ ...resize, lockAspectRatio: !resize.lockAspectRatio })}
            title={resize.lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
            aria-label={resize.lockAspectRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              resize.lockAspectRatio
                ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-[#60A5FA]'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {resize.lockAspectRatio ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>

          <label className="space-y-1 min-w-0">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 block truncate">
              Height ({resize.unit})
            </span>
            <input
              type="number"
              inputMode="decimal"
              min={resize.unit === 'px' ? 1 : 0.1}
              step={resize.unit === 'px' ? 1 : 0.1}
              value={resize.height || ''}
              onChange={(e) => handleHeightChange(e.target.value)}
              className="w-full min-h-[44px] px-2.5 sm:px-3 py-2 text-base sm:text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </label>
        </div>

        {dimensionError && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400"
          >
            {dimensionError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            Output:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {pxWidth !== null && pxHeight !== null ? `${pxWidth} × ${pxHeight} px` : 'Invalid dimensions'}
            </strong>
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSwapDimensions}
              className="font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Swap W/H
            </button>
            {sourceWidth && sourceHeight && (
              <button
                type="button"
                onClick={handleUseOriginal}
                className="font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                Use Original
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Aspect ratio lock explanation */}
      <label className="flex items-center justify-between gap-3 py-2.5 border-y border-slate-200 dark:border-slate-800 cursor-pointer">
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
          Maintain aspect ratio
        </span>
        <input
          type="checkbox"
          checked={resize.lockAspectRatio}
          onChange={(e) => onResizeChange({ ...resize, lockAspectRatio: e.target.checked })}
          className="w-4 h-4 accent-[#2563EB] rounded cursor-pointer"
        />
      </label>

      {/* Resize mode */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Resize mode</span>
        <div className="grid grid-cols-2 gap-2">
          {MODES.map((m) => {
            const active = resize.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onResizeChange({ ...resize, mode: m.id })}
                className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/35 text-[#2563EB] dark:text-[#60A5FA]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-semibold">{m.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {m.help}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Background color */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Canvas background
          </span>
          {canTransparent && (
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={edit.transparentBackground}
                onChange={(e) =>
                  onEditChange({ ...edit, transparentBackground: e.target.checked })
                }
                className="w-3.5 h-3.5 accent-[#2563EB] cursor-pointer"
              />
              <span>Transparent</span>
            </label>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={edit.backgroundColor}
            disabled={canTransparent && edit.transparentBackground}
            onChange={(e) =>
              onEditChange({
                ...edit,
                backgroundColor: e.target.value,
                transparentBackground: false,
              })
            }
            aria-label="Pick background color"
            className="w-10 h-9 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-40"
          />
          {['#FFFFFF', '#F1F5F9', '#E0F2FE', '#0F172A', '#DC2626'].map((swatch) => (
            <button
              key={swatch}
              type="button"
              title={`Set background ${swatch}`}
              aria-label={`Set background color ${swatch}`}
              onClick={() =>
                onEditChange({
                  ...edit,
                  backgroundColor: swatch,
                  transparentBackground: false,
                })
              }
              className={`w-7 h-7 rounded-md border transition-transform cursor-pointer ${
                !edit.transparentBackground && edit.backgroundColor.toUpperCase() === swatch
                  ? 'border-[#2563EB] ring-2 ring-[#60A5FA]/50 scale-105'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
