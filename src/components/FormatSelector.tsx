import { Check, Info } from 'lucide-react';
import { useMemo } from 'react';
import type { OutputFormat } from '../types';
import { OUTPUT_FORMATS, isOutputFormatSupported } from '../services/imageConverter';

interface FormatSelectorProps {
  format: OutputFormat;
  onFormatChange: (format: OutputFormat) => void;
}

export function FormatSelector({ format, onFormatChange }: FormatSelectorProps) {
  const supportMap = useMemo(() => {
    const map: Record<OutputFormat, boolean> = {
      'image/jpeg': true,
      'image/png': true,
      'image/webp': isOutputFormatSupported('image/webp'),
    };
    return map;
  }, []);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {OUTPUT_FORMATS.map((option) => {
          const supported = supportMap[option.mime];
          const active = format === option.mime;
          return (
            <button
              key={option.mime}
              type="button"
              disabled={!supported}
              onClick={() => onFormatChange(option.mime)}
              className={`w-full text-left p-3.5 rounded-lg border transition-all flex items-start justify-between gap-3 ${
                !supported
                  ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                  : active
                    ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/35 cursor-pointer'
                    : 'border-slate-200 dark:border-slate-800 hover:border-[#60A5FA] bg-white dark:bg-slate-900 cursor-pointer'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {option.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    · {option.supportsTransparency ? 'Supports transparency' : 'Opaque background'}
                    {option.supportsLossyQuality ? ' · Quality adjustable' : ' · Lossless'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {option.description}
                </p>
                {!supported && (
                  <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                    Your browser does not support encoding {option.label} via Canvas.
                  </p>
                )}
              </div>
              {active && supported && (
                <Check className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 p-3 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>
          Exports run purely in the browser as JPG, PNG, or WEBP. Formats requiring heavy external codecs such as HEIC, TIFF, or rasterized SVG are not converted locally here so results stay accurate and uncorrupted.
        </span>
      </div>
    </div>
  );
}
