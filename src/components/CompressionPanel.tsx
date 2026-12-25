import { Info } from 'lucide-react';
import type { CompressionProfile, CompressionSettings, OutputFormat, TargetSizeUnit } from '../types';
import { formatBytes, formatSupportsLossyQuality } from '../services/imageConverter';

interface CompressionPanelProps {
  compression: CompressionSettings;
  format: OutputFormat;
  originalSize?: number;
  finalSize?: number;
  onChange: (next: CompressionSettings) => void;
}

const PROFILES: Array<{ id: Exclude<CompressionProfile, 'custom'>; label: string; quality: number; hint: string }> = [
  { id: 'small', label: 'Small File', quality: 55, hint: '55% quality' },
  { id: 'medium', label: 'Medium File', quality: 75, hint: '75% quality' },
  { id: 'high', label: 'High Quality', quality: 90, hint: '90% quality' },
];

export function CompressionPanel({
  compression,
  format,
  originalSize,
  finalSize,
  onChange,
}: CompressionPanelProps) {
  const supportsLossy = formatSupportsLossyQuality(format);

  const deltaPercent =
    originalSize && finalSize && originalSize > 0
      ? Math.round(((originalSize - finalSize) / originalSize) * 100)
      : null;

  return (
    <div className="space-y-4">
      <label className="flex items-center justify-between gap-3 cursor-pointer">
        <div>
          <span className="text-sm font-semibold text-slate-900 dark:text-white block">
            Compress Image
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Adjust output quality or aim for a target size.
          </span>
        </div>
        <input
          type="checkbox"
          checked={compression.enabled}
          onChange={(e) => onChange({ ...compression, enabled: e.target.checked })}
          className="w-4 h-4 accent-[#2563EB] cursor-pointer"
        />
      </label>

      {!supportsLossy && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-3 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            PNG is a lossless format and does not use a quality slider. To compress photos tightly or hit a KB target, switch the output format to JPG or WEBP.
          </span>
        </div>
      )}

      <div className={`space-y-4 transition-opacity ${compression.enabled && supportsLossy ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
        {/* Quick presets */}
        <div className="grid grid-cols-3 gap-2">
          {PROFILES.map((profile) => {
            const active = !compression.useTargetSize && compression.profile === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() =>
                  onChange({
                    ...compression,
                    profile: profile.id,
                    quality: profile.quality,
                    useTargetSize: false,
                  })
                }
                className={`p-2.5 rounded-lg border text-center transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/35 text-[#2563EB] dark:text-[#60A5FA]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-semibold">{profile.label}</div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {profile.hint}
                </div>
              </button>
            );
          })}
        </div>

        {/* Quality slider */}
        <label className="block space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Quality (1% – 100%)</span>
            <span className="font-mono tabular-nums font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {compression.quality}%
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            value={compression.quality}
            onChange={(e) =>
              onChange({
                ...compression,
                quality: Number(e.target.value),
                profile: 'custom',
                useTargetSize: false,
              })
            }
            className="studio-slider"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>Smallest file</span>
            <span>Balanced</span>
            <span>Maximum detail</span>
          </div>
        </label>

        {/* Target file size */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Aim for target file size
            </span>
            <input
              type="checkbox"
              checked={compression.useTargetSize}
              onChange={(e) =>
                onChange({ ...compression, useTargetSize: e.target.checked })
              }
              className="w-4 h-4 accent-[#2563EB] cursor-pointer"
            />
          </label>

          {compression.useTargetSize && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  step={compression.targetUnit === 'MB' ? 0.1 : 5}
                  value={compression.targetSize || ''}
                  onChange={(e) =>
                    onChange({
                      ...compression,
                      targetSize: Math.max(1, parseFloat(e.target.value) || 0),
                    })
                  }
                  aria-label="Target file size value"
                  className="flex-1 min-w-0 min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <select
                  value={compression.targetUnit}
                  onChange={(e) =>
                    onChange({
                      ...compression,
                      targetUnit: e.target.value as TargetSizeUnit,
                    })
                  }
                  aria-label="Target file size unit"
                  className="min-h-[44px] px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white cursor-pointer"
                >
                  <option value="KB">KB</option>
                  <option value="MB">MB</option>
                </select>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Uses iterative quality tuning for JPG and WEBP. An exact target size may not always be achievable without reducing pixel dimensions.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Before / After size comparison */}
      {originalSize !== undefined && finalSize !== undefined && (
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 p-3 flex items-center justify-between gap-2 text-xs">
          <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span>{formatBytes(originalSize)}</span>
            <span className="mx-1.5 text-slate-400">→</span>
            <strong className="text-slate-900 dark:text-white">{formatBytes(finalSize)}</strong>
          </div>
          {deltaPercent !== null && (
            <span
              className={`font-mono tabular-nums font-semibold ${
                deltaPercent >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {deltaPercent >= 0 ? `-${deltaPercent}% smaller` : `+${Math.abs(deltaPercent)}% larger`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
