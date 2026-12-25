import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CropRect, EditSettings, ImageQueueItem, OutputFormat } from '../types';
import { DEFAULT_EDIT_SETTINGS } from '../types';
import { formatSupportsTransparency } from '../services/imageConverter';

interface ImageEditorProps {
  item: ImageQueueItem | null;
  edit: EditSettings;
  format: OutputFormat;
  onEditChange: (next: EditSettings) => void;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

export function ImageEditor({ item, edit, format, onEditChange }: ImageEditorProps) {
  const [cropMode, setCropMode] = useState(false);
  const cropStageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    initial: CropRect;
  } | null>(null);

  const canTransparent = formatSupportsTransparency(format);
  const activeCrop: CropRect = edit.crop ?? { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };

  const startCropDrag = (handle: DragHandle, e: ReactPointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      initial: { ...activeCrop },
    };
  };

  const onCropPointerMove = (e: ReactPointerEvent) => {
    const drag = dragStateRef.current;
    const stage = cropStageRef.current;
    if (!drag || !stage) return;

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (e.clientX - drag.startX) / rect.width;
    const dy = (e.clientY - drag.startY) / rect.height;
    const init = drag.initial;
    const minSize = 0.12;

    let x = init.x;
    let y = init.y;
    let width = init.width;
    let height = init.height;

    if (drag.handle === 'move') {
      x = Math.max(0, Math.min(1 - init.width, init.x + dx));
      y = Math.max(0, Math.min(1 - init.height, init.y + dy));
    } else if (drag.handle === 'nw') {
      const nextX = Math.max(0, Math.min(init.x + init.width - minSize, init.x + dx));
      const nextY = Math.max(0, Math.min(init.y + init.height - minSize, init.y + dy));
      width = init.width + (init.x - nextX);
      height = init.height + (init.y - nextY);
      x = nextX;
      y = nextY;
    } else if (drag.handle === 'ne') {
      const nextY = Math.max(0, Math.min(init.y + init.height - minSize, init.y + dy));
      width = Math.max(minSize, Math.min(1 - init.x, init.width + dx));
      height = init.height + (init.y - nextY);
      y = nextY;
    } else if (drag.handle === 'sw') {
      const nextX = Math.max(0, Math.min(init.x + init.width - minSize, init.x + dx));
      width = init.width + (init.x - nextX);
      height = Math.max(minSize, Math.min(1 - init.y, init.height + dy));
      x = nextX;
    } else if (drag.handle === 'se') {
      width = Math.max(minSize, Math.min(1 - init.x, init.width + dx));
      height = Math.max(minSize, Math.min(1 - init.y, init.height + dy));
    }

    onEditChange({
      ...edit,
      crop: {
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        width: Number(width.toFixed(4)),
        height: Number(height.toFixed(4)),
      },
    });
  };

  const endCropDrag = () => {
    dragStateRef.current = null;
  };

  const toggleCropMode = () => {
    if (!cropMode && !edit.crop) {
      onEditChange({ ...edit, crop: { x: 0.1, y: 0.1, width: 0.8, height: 0.8 } });
    }
    setCropMode((prev) => !prev);
  };

  return (
    <div className="space-y-5">
      {/* Transform & crop buttons */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Transform &amp; Crop
          </span>
          <button
            type="button"
            onClick={() => {
              setCropMode(false);
              onEditChange({ ...DEFAULT_EDIT_SETTINGS });
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Reset Editing</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-label="Rotate Left 90 degrees"
            onClick={() => onEditChange({ ...edit, rotation: (edit.rotation - 90) % 360 })}
            className="flex flex-col items-center justify-center gap-1 min-h-[52px] py-2 px-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#2563EB] text-slate-700 dark:text-slate-200 active:scale-[0.97] transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">
              <span className="sm:hidden">Left</span>
              <span className="hidden sm:inline">Rotate Left</span>
            </span>
          </button>

          <button
            type="button"
            aria-label="Rotate Right 90 degrees"
            onClick={() => onEditChange({ ...edit, rotation: (edit.rotation + 90) % 360 })}
            className="flex flex-col items-center justify-center gap-1 min-h-[52px] py-2 px-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#2563EB] text-slate-700 dark:text-slate-200 active:scale-[0.97] transition-all cursor-pointer"
          >
            <RotateCw className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">
              <span className="sm:hidden">Right</span>
              <span className="hidden sm:inline">Rotate Right</span>
            </span>
          </button>

          <button
            type="button"
            aria-label="Flip Horizontal"
            onClick={() => onEditChange({ ...edit, flipHorizontal: !edit.flipHorizontal })}
            className={`flex flex-col items-center justify-center gap-1 min-h-[52px] py-2 px-1 rounded-xl border active:scale-[0.97] transition-all cursor-pointer ${
              edit.flipHorizontal
                ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-[#60A5FA]'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#2563EB] text-slate-700 dark:text-slate-200'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">Flip H</span>
          </button>

          <button
            type="button"
            aria-label="Flip Vertical"
            onClick={() => onEditChange({ ...edit, flipVertical: !edit.flipVertical })}
            className={`flex flex-col items-center justify-center gap-1 min-h-[52px] py-2 px-1 rounded-xl border active:scale-[0.97] transition-all cursor-pointer ${
              edit.flipVertical
                ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-[#60A5FA]'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#2563EB] text-slate-700 dark:text-slate-200'
            }`}
          >
            <FlipVertical2 className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">Flip V</span>
          </button>

          <button
            type="button"
            aria-label="Zoom In"
            onClick={() =>
              onEditChange({ ...edit, zoom: Math.min(3, Number((edit.zoom + 0.15).toFixed(2))) })
            }
            className="flex flex-col items-center justify-center gap-1 min-h-[52px] py-2 px-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#2563EB] text-slate-700 dark:text-slate-200 active:scale-[0.97] transition-all cursor-pointer"
          >
            <ZoomIn className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">
              <span className="sm:hidden">Zoom +</span>
              <span className="hidden sm:inline">Zoom In</span>
            </span>
          </button>

          <button
            type="button"
            aria-label="Zoom Out"
            onClick={() =>
              onEditChange({ ...edit, zoom: Math.max(1, Number((edit.zoom - 0.15).toFixed(2))) })
            }
            className="flex flex-col items-center justify-center gap-1 min-h-[52px] py-2 px-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#2563EB] text-slate-700 dark:text-slate-200 active:scale-[0.97] transition-all cursor-pointer"
          >
            <ZoomOut className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">
              <span className="sm:hidden">Zoom −</span>
              <span className="hidden sm:inline">Zoom Out</span>
            </span>
          </button>

          <button
            type="button"
            onClick={toggleCropMode}
            disabled={!item}
            className={`col-span-2 flex flex-col items-center justify-center gap-1 min-h-[52px] py-2 px-2 rounded-xl border active:scale-[0.97] transition-all ${
              !item
                ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-700'
                : cropMode || edit.crop
                  ? 'border-[#2563EB] bg-blue-50 dark:bg-blue-950/40 text-[#2563EB] dark:text-[#60A5FA] cursor-pointer'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#2563EB] text-slate-700 dark:text-slate-200 cursor-pointer'
            }`}
          >
            <Crop className="w-4 h-4 shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">
              {cropMode ? 'Close Crop Box' : edit.crop ? 'Adjust Crop Box' : 'Crop Tool'}
            </span>
          </button>
        </div>
      </div>

      {/* Interactive crop stage */}
      {cropMode && item && (
        <div className="space-y-2 p-3 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Drag corners or box to crop
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onEditChange({ ...edit, crop: null })}
                className="text-slate-600 dark:text-slate-400 hover:text-red-600 font-medium cursor-pointer"
              >
                Clear Crop
              </button>
              <button
                type="button"
                onClick={() => setCropMode(false)}
                className="text-[#2563EB] dark:text-[#60A5FA] font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>

          <div
            ref={cropStageRef}
            onPointerMove={onCropPointerMove}
            onPointerUp={endCropDrag}
            onPointerCancel={endCropDrag}
            className="relative mx-auto w-full max-w-[340px] aspect-[4/3] bg-slate-900 rounded-md overflow-hidden select-none touch-none"
          >
            <img
              src={item.previewUrl}
              alt="Crop source preview"
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
              style={{
                transform: `rotate(${edit.rotation}deg) scale(${edit.flipHorizontal ? -1 : 1}, ${edit.flipVertical ? -1 : 1})`,
              }}
            />

            {/* Crop overlay frame */}
            <div
              onPointerDown={(e) => startCropDrag('move', e)}
              className="absolute border-2 border-[#60A5FA] shadow-[0_0_0_9999px_rgba(15,23,42,0.55)] cursor-move"
              style={{
                left: `${activeCrop.x * 100}%`,
                top: `${activeCrop.y * 100}%`,
                width: `${activeCrop.width * 100}%`,
                height: `${activeCrop.height * 100}%`,
              }}
            >
              {/* Rule-of-thirds guides */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-r border-b border-white/25" />
                <div className="border-b border-white/25" />
                <div className="border-r border-white/25" />
                <div className="border-r border-white/25" />
                <div />
              </div>

              {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                <button
                  key={corner}
                  type="button"
                  aria-label={`Resize crop ${corner}`}
                  onPointerDown={(e) => startCropDrag(corner, e)}
                  className={`absolute w-6 h-6 sm:w-4 sm:h-4 bg-white border-2 border-[#2563EB] rounded-full shadow ${
                    corner === 'nw'
                      ? '-left-3 -top-3 sm:-left-2 sm:-top-2 cursor-nwse-resize'
                      : corner === 'ne'
                        ? '-right-3 -top-3 sm:-right-2 sm:-top-2 cursor-nesw-resize'
                        : corner === 'sw'
                          ? '-left-3 -bottom-3 sm:-left-2 sm:-bottom-2 cursor-nesw-resize'
                          : '-right-3 -bottom-3 sm:-right-2 sm:-bottom-2 cursor-nwse-resize'
                  }`}
                />
              ))}
            </div>
          </div>
          <p className="text-[11px] font-mono tabular-nums text-center text-slate-500 dark:text-slate-400">
            Crop region: {Math.round(activeCrop.width * 100)}% × {Math.round(activeCrop.height * 100)}%
          </p>
        </div>
      )}

      {/* Sliders */}
      <div className="space-y-3.5 pt-1">
        <SliderRow
          label="Zoom"
          value={Math.round(edit.zoom * 100)}
          min={100}
          max={300}
          unit="%"
          onChange={(v) => onEditChange({ ...edit, zoom: Number((v / 100).toFixed(2)) })}
        />
        <SliderRow
          label="Brightness"
          value={edit.brightness}
          min={20}
          max={200}
          unit="%"
          onChange={(v) => onEditChange({ ...edit, brightness: v })}
        />
        <SliderRow
          label="Contrast"
          value={edit.contrast}
          min={20}
          max={200}
          unit="%"
          onChange={(v) => onEditChange({ ...edit, contrast: v })}
        />
        <SliderRow
          label="Saturation"
          value={edit.saturation}
          min={0}
          max={200}
          unit="%"
          onChange={(v) => onEditChange({ ...edit, saturation: v })}
        />
        <SliderRow
          label="Blur"
          value={edit.blur}
          min={0}
          max={12}
          step={0.5}
          unit="px"
          onChange={(v) => onEditChange({ ...edit, blur: v })}
        />
        <SliderRow
          label="Sharpen"
          value={edit.sharpen}
          min={0}
          max={100}
          unit="%"
          onChange={(v) => onEditChange({ ...edit, sharpen: v })}
        />
      </div>

      {/* Grayscale toggle & Background color */}
      <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Grayscale (Black &amp; White)
          </span>
          <input
            type="checkbox"
            checked={edit.grayscale}
            onChange={(e) => onEditChange({ ...edit, grayscale: e.target.checked })}
            className="w-4 h-4 accent-[#2563EB] cursor-pointer"
          />
        </label>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Background Color
          </span>
          <div className="flex items-center gap-2">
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
                <span>Clear</span>
              </label>
            )}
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
              aria-label="Choose image background color"
              className="w-9 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer disabled:opacity-40"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
}

function SliderRow({ label, value, min, max, step = 1, unit, onChange }: SliderRowProps) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300">{label}</span>
        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider"
      />
    </label>
  );
}
