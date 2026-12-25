import { useMemo, useState } from 'react';
import { Check, Info, Search } from 'lucide-react';
import {
  IDENTITY_COUNTRIES,
  PRESET_CATEGORIES,
  SIZE_PRESETS,
  formatPresetSize,
  resolvePresetDimensions,
} from '../config/presets';
import type { IdentityCountry, PresetCategory, SizePreset } from '../types';

interface PresetSelectorProps {
  selectedPresetId: string | null;
  country: IdentityCountry;
  onCountryChange: (country: IdentityCountry) => void;
  onSelectPreset: (preset: SizePreset) => void;
}

export function PresetSelector({
  selectedPresetId,
  country,
  onCountryChange,
  onSelectPreset,
}: PresetSelectorProps) {
  const [category, setCategory] = useState<PresetCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SIZE_PRESETS.filter((preset) => {
      if (category !== 'all' && preset.category !== category) return false;
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q) ||
        preset.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const showCountryPicker = category === 'identity' || category === 'all';

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search presets (Passport, Instagram, A4…)"
          aria-label="Search photo size presets"
          className="w-full min-h-[42px] pl-9 pr-4 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white dark:focus:bg-slate-800 transition-colors"
        />
      </div>

      {/* Category filter bar — single scrollable rail on mobile */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto no-scrollbar sm:flex-wrap">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            category === 'all'
              ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          All ({SIZE_PRESETS.length})
        </button>
        {PRESET_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === cat.id
                ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Country selector for Identity Photos */}
      {showCountryPicker && (
        <div className="rounded-lg bg-blue-50/60 dark:bg-blue-950/25 border border-blue-100 dark:border-blue-900/50 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="identity-country-select"
              className="text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Identity Document Region
            </label>
            <select
              id="identity-country-select"
              value={country}
              onChange={(e) => onCountryChange(e.target.value as IdentityCountry)}
              className="text-xs font-medium px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white cursor-pointer"
            >
              {IDENTITY_COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            <Info className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" />
            <span>
              Passport, visa, and ID specs vary by issuing office and online portal. These are editable reference sizes—always confirm official guidelines before submitting.
            </span>
          </p>
        </div>
      )}

      {/* Preset list */}
      {filteredPresets.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No presets match “{query}”.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
          {filteredPresets.map((preset) => {
            const resolved = resolvePresetDimensions(preset, country);
            const isActive = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`text-left p-3 rounded-lg border transition-all cursor-pointer flex flex-col gap-1 ${
                  isActive
                    ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/35'
                    : 'border-slate-200 dark:border-slate-800 hover:border-[#60A5FA] bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {preset.name}
                  </span>
                  {isActive && <Check className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" />}
                </div>
                <span className="text-xs font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                  {formatPresetSize(resolved.width, resolved.height, resolved.unit, resolved.dpi)}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {resolved.note || preset.description}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
