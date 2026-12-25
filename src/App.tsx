import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Crop,
  FileType,
  Gauge,
  History,
  Layers,
  LayoutGrid,
  Loader2,
  Moon,
  RotateCcw,
  Ruler,
  Sliders,
  Sun,
  X,
} from 'lucide-react';
import {
  DEFAULT_COMPRESSION_SETTINGS,
  DEFAULT_EDIT_SETTINGS,
  DEFAULT_RESIZE_SETTINGS,
} from './types';
import type {
  AppView,
  CompressionSettings,
  EditSettings,
  IdentityCountry,
  ImageQueueItem,
  OutputFormat,
  ResizeSettings,
  SizePreset,
  StudioTab,
} from './types';
import {
  QUICK_PRESET_IDS,
  SIZE_PRESETS,
  formatPresetSize,
  resolvePresetDimensions,
} from './config/presets';
import {
  ACCEPTED_INPUT_EXTENSIONS,
  ACCEPTED_INPUT_MIME_TYPES,
  formatBytes,
  getLabelForFormat,
} from './services/imageConverter';
import { createZipFromResults, triggerBlobDownload } from './services/zipService';
import { useImageQueue } from './hooks/useImageQueue';
import { useImageProcessor } from './hooks/useImageProcessor';
import { Header } from './components/Header';
import { UploadArea } from './components/UploadArea';
import { ImageGallery } from './components/ImageGallery';
import { PresetSelector } from './components/PresetSelector';
import { DimensionEditor } from './components/DimensionEditor';
import { ImageEditor } from './components/ImageEditor';
import { CompressionPanel } from './components/CompressionPanel';
import { FormatSelector } from './components/FormatSelector';
import { PreviewPanel } from './components/PreviewPanel';
import { BatchProcessor } from './components/BatchProcessor';
import { DownloadPanel } from './components/DownloadPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { ApkDownloadCenter } from './components/ApkDownloadCenter';

const THEME_STORAGE_KEY = 'nova-pixel-studio:theme';
const ACCEPT_ATTR = [...ACCEPTED_INPUT_MIME_TYPES, ...ACCEPTED_INPUT_EXTENSIONS].join(',');

const STUDIO_TABS: Array<{ id: StudioTab; label: string; icon: typeof LayoutGrid }> = [
  { id: 'presets', label: 'Presets', icon: LayoutGrid },
  { id: 'dimensions', label: 'Size', icon: Ruler },
  { id: 'edit', label: 'Edit', icon: Crop },
  { id: 'compress', label: 'Compress', icon: Gauge },
  { id: 'format', label: 'Format', icon: FileType },
];

const WORKFLOW_STEPS = [
  '1. Upload Photos',
  '2. Choose Size',
  '3. Format & Quality',
  '4. Resize Now',
  '5. Preview & Download',
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  });
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [studioTab, setStudioTab] = useState<StudioTab>('presets');
  const [resize, setResize] = useState<ResizeSettings>(DEFAULT_RESIZE_SETTINGS);
  const [edit, setEdit] = useState<EditSettings>(DEFAULT_EDIT_SETTINGS);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [compression, setCompression] = useState<CompressionSettings>(DEFAULT_COMPRESSION_SETTINGS);
  const [customFilename, setCustomFilename] = useState('');
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null);

  const globalUploadRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const queue = useImageQueue();
  const processor = useImageProcessor(queue.updateItemState);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [darkMode]);

  const showToast = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    setToast({ message, kind });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleFilesAdded = useCallback(
    async (files: FileList | File[]) => {
      const added = await queue.addFiles(files);
      if (added.length > 0) {
        showToast(
          added.length === 1 ? `Added ${added[0].name}` : `Added ${added.length} photos`
        );
        if (activeView === 'dashboard') {
          setActiveView(added.length > 1 ? 'batch' : 'studio');
        }
      }
    },
    [activeView, queue, showToast]
  );

  const handleTriggerUpload = useCallback(() => {
    globalUploadRef.current?.click();
  }, []);

  const handleApplyPreset = useCallback(
    (preset: SizePreset, overrideCountry?: IdentityCountry) => {
      const c = overrideCountry ?? resize.country;
      const resolved = resolvePresetDimensions(preset, c);
      setResize((prev) => ({
        ...prev,
        width: resolved.width,
        height: resolved.height,
        unit: resolved.unit,
        dpi: resolved.dpi,
        mode: preset.defaultMode ?? prev.mode,
        presetId: preset.id,
        presetLabel: resolved.label,
        country: c,
      }));
      if (preset.defaultBg) {
        setEdit((prev) => ({
          ...prev,
          backgroundColor: preset.defaultBg!,
          transparentBackground: false,
        }));
      }
      showToast(`Applied ${resolved.label}`);
    },
    [resize.country, showToast]
  );

  const handleCountryChange = useCallback(
    (country: IdentityCountry) => {
      setResize((prev) => {
        if (!prev.presetId) return { ...prev, country };
        const preset = SIZE_PRESETS.find((p) => p.id === prev.presetId);
        if (!preset || !preset.variants) return { ...prev, country };
        const resolved = resolvePresetDimensions(preset, country);
        return {
          ...prev,
          country,
          width: resolved.width,
          height: resolved.height,
          unit: resolved.unit,
          dpi: resolved.dpi,
          presetLabel: resolved.label,
        };
      });
    },
    []
  );

  const handleResizeCurrent = useCallback(async () => {
    if (!queue.selectedItem) {
      showToast('Upload a photo first to resize.', 'error');
      return;
    }
    const result = await processor.processSingle(queue.selectedItem, {
      resize,
      edit,
      format,
      compression,
      customFilename: customFilename || undefined,
    });
    if (result) {
      showToast(`Resized to ${result.width} × ${result.height} px (${formatBytes(result.size)})`);
    } else {
      showToast('Could not process this image. Check format and dimensions.', 'error');
    }
  }, [compression, customFilename, edit, format, processor, queue.selectedItem, resize, showToast]);

  const handleResizeAll = useCallback(async () => {
    if (queue.items.length === 0) {
      showToast('Upload photos before starting a batch resize.', 'error');
      return;
    }
    const { succeeded, failed } = await processor.processBatch(queue.items, {
      resize,
      edit,
      format,
      compression,
      customFilename: customFilename || undefined,
    });
    if (failed === 0) {
      showToast(`Processed all ${succeeded} ${succeeded === 1 ? 'photo' : 'photos'}.`);
    } else {
      showToast(`${succeeded} succeeded, ${failed} failed.`, 'error');
    }
  }, [compression, customFilename, edit, format, processor, queue.items, resize, showToast]);

  const handleRetryItem = useCallback(
    async (item: ImageQueueItem) => {
      const result = await processor.processSingle(item, {
        resize,
        edit,
        format,
        compression,
      });
      if (result) {
        showToast(`Retried ${item.name} successfully.`);
      } else {
        showToast(`Retry failed for ${item.name}.`, 'error');
      }
    },
    [compression, edit, format, processor, resize, showToast]
  );

  const handleDownloadZip = useCallback(async () => {
    setIsZipping(true);
    setZipProgress(0);
    try {
      const outcome = await createZipFromResults(
        queue.items,
        `nova-pixel-studio-${resize.width}x${resize.height}.zip`,
        (p) => setZipProgress(p)
      );
      showToast(`Downloaded ZIP with ${outcome.count} photos (${formatBytes(outcome.size)})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create ZIP archive.';
      showToast(msg, 'error');
    } finally {
      setIsZipping(false);
    }
  }, [queue.items, resize.height, resize.width, showToast]);

  const handleDownloadAllSequential = useCallback(() => {
    const ready = queue.items.filter((i) => i.status === 'done' && i.result);
    if (ready.length === 0) return;
    ready.forEach((item, idx) => {
      window.setTimeout(() => {
        if (item.result) {
          triggerBlobDownload(item.result.blob, item.result.filename);
        }
      }, idx * 180);
    });
    showToast(`Started download for ${ready.length} photos.`);
  }, [queue.items, showToast]);

  const handleResetAll = useCallback(() => {
    queue.clearAll();
    setResize(DEFAULT_RESIZE_SETTINGS);
    setEdit(DEFAULT_EDIT_SETTINGS);
    setFormat('image/jpeg');
    setCompression(DEFAULT_COMPRESSION_SETTINGS);
    setCustomFilename('');
    showToast('Reset workspace and cleared temporary photos.');
  }, [queue, showToast]);

  const handleClearTempData = useCallback(() => {
    queue.clearAll();
    setCustomFilename('');
    showToast('Cleared all temporary in-memory photos and object URLs.');
  }, [queue, showToast]);

  // Keyboard shortcuts: Ctrl/Cmd+O uploads, Ctrl/Cmd+Enter resizes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        handleTriggerUpload();
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        if (activeView === 'batch' && queue.items.length > 0 && !processor.isProcessing) {
          e.preventDefault();
          void handleResizeAll();
        } else if (activeView === 'studio' && queue.selectedItem && !processor.isProcessing) {
          e.preventDefault();
          void handleResizeCurrent();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    handleResizeAll,
    handleResizeCurrent,
    handleTriggerUpload,
    processor.isProcessing,
    queue.items.length,
    queue.selectedItem,
  ]);

  const quickPresets = useMemo(
    () =>
      QUICK_PRESET_IDS.map((id) => SIZE_PRESETS.find((p) => p.id === id)).filter(
        (p): p is SizePreset => Boolean(p)
      ),
    []
  );

  const activeWorkflowStep = useMemo(() => {
    if (queue.items.length === 0) return 0;
    if (queue.items.some((i) => i.status === 'done' && i.result)) return 4;
    if (processor.isProcessing) return 3;
    if (studioTab === 'format' || studioTab === 'compress') return 2;
    return 1;
  }, [processor.isProcessing, queue.items, studioTab]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Hidden global file input triggered by header Upload Photos CTA & Ctrl+O */}
      <input
        ref={globalUploadRef}
        type="file"
        multiple
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleFilesAdded(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        onTriggerUpload={handleTriggerUpload}
      />

      {/* Workspace utility strip (below header to keep Top Bar strictly 3-zone) */}
      <div className="border-b border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/50">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Mobile nav switcher + desktop workflow breadcrumbs */}
          <div className="flex md:hidden items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto">
            {(
              [
                { id: 'dashboard', label: 'Home' },
                { id: 'studio', label: 'Studio' },
                { id: 'batch', label: 'Batch' },
                { id: 'history', label: 'History' },
                { id: 'apk', label: 'APK' },
              ] as Array<{ id: AppView; label: string }>
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveView(nav.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === nav.id
                    ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {WORKFLOW_STEPS.map((label, idx) => (
              <span key={label} className="inline-flex items-center gap-2 whitespace-nowrap">
                <span
                  className={
                    idx === activeWorkflowStep
                      ? 'font-semibold text-[#2563EB] dark:text-[#60A5FA]'
                      : idx < activeWorkflowStep
                        ? 'font-medium text-slate-700 dark:text-slate-200'
                        : 'text-slate-400 dark:text-slate-500'
                  }
                >
                  {label}
                </span>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    →
                  </span>
                )}
              </span>
            ))}
          </div>

          {/* Right workspace controls: theme + reset */}
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeView === 'dashboard' && (
          <div className="space-y-8">
            {/* Hero Upload Section */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-center space-y-4">
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                  Resize, edit, and convert photos directly in your browser.
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  Upload a single image or a full batch, choose a verified reference preset or custom dimensions, apply edits and compression, and download crisp results—with zero server uploads.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveView('studio')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Open Studio</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('batch')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#60A5FA] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                    <span>Batch Processing</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center">
                <UploadArea
                  onFilesSelected={handleFilesAdded}
                  errors={queue.errors}
                  onClearErrors={queue.clearErrors}
                  isLoading={queue.isLoadingFiles}
                />
              </div>
            </section>

            {/* Quick Resize Presets */}
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Quick Resize Presets
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Start with a common size and fine-tune dimensions inside the studio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStudioTab('presets');
                    setActiveView('studio');
                  }}
                  className="text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View all {SIZE_PRESETS.length} presets
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {quickPresets.map((preset) => {
                  const resolved = resolvePresetDimensions(preset, resize.country);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        handleApplyPreset(preset);
                        setStudioTab('presets');
                        setActiveView('studio');
                      }}
                      className="text-left p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#2563EB] transition-all cursor-pointer flex flex-col gap-1.5"
                    >
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">
                        {preset.category}
                      </span>
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        {preset.name}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {formatPresetSize(resolved.width, resolved.height, resolved.unit, resolved.dpi)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Image Tools row */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Image Tools</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    title: 'Custom Dimensions',
                    desc: 'Resize in px, cm, mm, or inches with DPI and aspect ratio lock.',
                    icon: Ruler,
                    action: () => {
                      setStudioTab('dimensions');
                      setActiveView('studio');
                    },
                  },
                  {
                    title: 'Crop & Image Editor',
                    desc: 'Interactive crop box, rotate, flip, zoom, brightness, contrast, blur, and sharpen.',
                    icon: Sliders,
                    action: () => {
                      setStudioTab('edit');
                      setActiveView('studio');
                    },
                  },
                  {
                    title: 'Smart Compression',
                    desc: 'Quality slider from 1%–100% plus iterative KB/MB target sizing for JPG and WEBP.',
                    icon: Gauge,
                    action: () => {
                      setStudioTab('compress');
                      setActiveView('studio');
                    },
                  },
                  {
                    title: 'Batch ZIP Export',
                    desc: 'Apply one preset to multiple photos and export everything in a single ZIP archive.',
                    icon: Layers,
                    action: () => setActiveView('batch'),
                  },
                ].map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.title}
                      type="button"
                      onClick={tool.action}
                      className="text-left p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#2563EB] transition-all cursor-pointer space-y-2"
                    >
                      <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {tool.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {tool.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Recently Processed */}
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Recently Processed
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveView('history')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <History className="w-4 h-4" />
                  <span>Full History ({processor.history.length})</span>
                </button>
              </div>

              {processor.history.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
                  Your recent exports will appear here automatically after you resize a photo. Only lightweight metadata is saved locally.
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                  {processor.history.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-white truncate">
                          {entry.outputName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {entry.presetLabel || 'Custom'} · {getLabelForFormat(entry.format)}
                        </p>
                      </div>
                      <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {entry.finalWidth} × {entry.finalHeight} px · {formatBytes(entry.originalSize)} →{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {formatBytes(entry.finalSize)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activeView === 'studio' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left column: Upload + Queue */}
            <div className="xl:col-span-3 space-y-4">
              <UploadArea
                compact
                onFilesSelected={handleFilesAdded}
                errors={queue.errors}
                onClearErrors={queue.clearErrors}
                isLoading={queue.isLoadingFiles}
              />
              <ImageGallery
                items={queue.items}
                selectedId={queue.selectedId}
                onSelect={queue.setSelectedId}
                onRemove={queue.removeItem}
                onReplace={queue.replaceItem}
                onClearAll={queue.clearAll}
              />
            </div>

            {/* Center column: Live Preview + Primary Action + Download */}
            <div className="xl:col-span-5 space-y-4">
              <PreviewPanel
                item={queue.selectedItem}
                resize={resize}
                edit={edit}
                format={format}
                isProcessing={processor.isProcessing}
              />

              {/* Prominent RESIZE NOW trigger */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleResizeCurrent}
                  disabled={!queue.selectedItem || processor.isProcessing}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-bold tracking-wide text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-all active:scale-[0.99] cursor-pointer"
                >
                  {processor.isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing…</span>
                    </>
                  ) : (
                    <span>RESIZE NOW</span>
                  )}
                </button>
                {queue.items.length > 1 && (
                  <button
                    type="button"
                    onClick={handleResizeAll}
                    disabled={processor.isProcessing}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 border border-blue-200 dark:border-blue-900 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Resize All ({queue.items.length})</span>
                  </button>
                )}
              </div>

              <DownloadPanel
                selectedItem={queue.selectedItem}
                items={queue.items}
                format={format}
                customFilename={customFilename}
                onCustomFilenameChange={setCustomFilename}
                isZipping={isZipping}
                onDownloadZip={handleDownloadZip}
                onDownloadAllSequential={handleDownloadAllSequential}
                onDownloadSuccess={(msg) => showToast(msg)}
              />
            </div>

            {/* Right column: Tabbed Settings */}
            <aside className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="grid grid-cols-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                {STUDIO_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = studioTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStudioTab(tab.id)}
                      className={`flex flex-col items-center gap-1 py-3 px-1 text-[11px] font-semibold transition-colors border-b-2 cursor-pointer ${
                        active
                          ? 'border-[#2563EB] text-[#2563EB] dark:text-[#60A5FA] bg-white dark:bg-slate-900'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate max-w-full">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 sm:p-5">
                {studioTab === 'presets' && (
                  <PresetSelector
                    selectedPresetId={resize.presetId}
                    country={resize.country}
                    onCountryChange={handleCountryChange}
                    onSelectPreset={(preset) => handleApplyPreset(preset)}
                  />
                )}
                {studioTab === 'dimensions' && (
                  <DimensionEditor
                    resize={resize}
                    edit={edit}
                    format={format}
                    sourceWidth={queue.selectedItem?.width}
                    sourceHeight={queue.selectedItem?.height}
                    onResizeChange={setResize}
                    onEditChange={setEdit}
                  />
                )}
                {studioTab === 'edit' && (
                  <ImageEditor
                    item={queue.selectedItem}
                    edit={edit}
                    format={format}
                    onEditChange={setEdit}
                  />
                )}
                {studioTab === 'compress' && (
                  <CompressionPanel
                    compression={compression}
                    format={format}
                    originalSize={queue.selectedItem?.size}
                    finalSize={queue.selectedItem?.result?.size}
                    onChange={setCompression}
                  />
                )}
                {studioTab === 'format' && (
                  <FormatSelector format={format} onFormatChange={setFormat} />
                )}
              </div>
            </aside>
          </div>
        )}

        {activeView === 'batch' && (
          <div className="space-y-5">
            <UploadArea
              compact
              onFilesSelected={handleFilesAdded}
              errors={queue.errors}
              onClearErrors={queue.clearErrors}
              isLoading={queue.isLoadingFiles}
            />
            <BatchProcessor
              items={queue.items}
              resize={resize}
              format={format}
              isProcessing={processor.isProcessing}
              batchProgress={processor.batchProgress}
              isZipping={isZipping}
              zipProgress={zipProgress}
              onRunBatch={handleResizeAll}
              onRetryItem={handleRetryItem}
              onRemoveItem={queue.removeItem}
              onDownloadZip={handleDownloadZip}
              onDownloadSuccess={(msg) => showToast(msg)}
              onOpenPresetTab={() => {
                setStudioTab('presets');
                setActiveView('studio');
              }}
            />
          </div>
        )}

        {activeView === 'history' && (
          <HistoryPanel
            history={processor.history}
            onClearHistory={() => {
              processor.clearHistory();
              showToast('Processing history cleared.');
            }}
            onClearTemporaryData={handleClearTempData}
          />
        )}

        {activeView === 'apk' && (
          <ApkDownloadCenter onNotify={(msg, kind) => showToast(msg, kind)} />
        )}
      </main>

      {/* Quiet footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 mt-auto">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>NOVA PIXEL STUDIO · All images are processed locally in your browser.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView('apk')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              APK Download
            </button>
            <button
              type="button"
              onClick={() => setActiveView('history')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Privacy &amp; History
            </button>
            <button
              type="button"
              onClick={handleClearTempData}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Clear Temp Data
            </button>
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium max-w-sm ${
            toast.kind === 'error'
              ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-100'
              : 'bg-slate-900 dark:bg-white border-slate-800 dark:border-slate-200 text-white dark:text-slate-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="truncate">{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="opacity-70 hover:opacity-100 ml-1 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
