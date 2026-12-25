import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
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
import { createZipFromResults } from './services/zipService';
import { validateResizeDimensions } from './services/imageProcessor';
import {
  isAndroidGallerySaveAvailable,
  saveImageFile,
} from './services/gallerySaveService';
import type { BatchSaveProgress, ItemSaveState } from './services/gallerySaveService';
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
import { BottomNav } from './components/BottomNav';
import { IS_PLAY_STORE_BUILD } from './config/buildConfig';

const LazyApkDownloadCenter = !IS_PLAY_STORE_BUILD
  ? lazy(() =>
      import('./components/ApkDownloadCenter').then((mod) => ({ default: mod.ApkDownloadCenter }))
    )
  : null;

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
  const [saveStates, setSaveStates] = useState<Record<string, ItemSaveState>>({});
  const [isBatchSaving, setIsBatchSaving] = useState(false);
  const [batchSaveProgress, setBatchSaveProgress] = useState<BatchSaveProgress | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    subtitle?: string;
    kind: 'success' | 'info' | 'warning' | 'error';
  } | null>(null);

  const globalUploadRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const queue = useImageQueue();
  const processor = useImageProcessor(queue.updateItemState);
  const useAndroidGalleryLabels = useMemo(() => isAndroidGallerySaveAvailable(), []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', darkMode ? '#0B1120' : '#2563EB');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [darkMode]);

  const showToast = useCallback(
    (
      message: string,
      kind: 'success' | 'info' | 'warning' | 'error' = 'success',
      subtitle?: string
    ) => {
      setToast({ message, kind, subtitle });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
    },
    []
  );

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
    const dimError = validateResizeDimensions(resize);
    if (dimError) {
      showToast(dimError, 'error');
      setStudioTab('dimensions');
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
      setSaveStates((prev) => {
        const next = { ...prev };
        delete next[queue.selectedItem!.id];
        return next;
      });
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
    const dimError = validateResizeDimensions(resize);
    if (dimError) {
      showToast(dimError, 'error');
      return;
    }
    const { succeeded, failed } = await processor.processBatch(queue.items, {
      resize,
      edit,
      format,
      compression,
      customFilename: customFilename || undefined,
    });
    setSaveStates({});
    setBatchSaveProgress(null);
    if (failed === 0) {
      showToast(`Processed all ${succeeded} ${succeeded === 1 ? 'photo' : 'photos'}.`);
    } else {
      showToast(`${succeeded} succeeded, ${failed} failed.`, 'error');
    }
  }, [compression, customFilename, edit, format, processor, queue.items, resize, showToast]);

  const handleRetryItem = useCallback(
    async (item: ImageQueueItem) => {
      const dimError = validateResizeDimensions(resize);
      if (dimError) {
        showToast(dimError, 'error');
        return;
      }
      const result = await processor.processSingle(item, {
        resize,
        edit,
        format,
        compression,
      });
      if (result) {
        setSaveStates((prev) => {
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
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
      showToast(
        `ZIP saved to Downloads (${outcome.count} ${outcome.count === 1 ? 'photo' : 'photos'})`,
        'info',
        `${outcome.filename} · ${formatBytes(outcome.size)}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create ZIP archive.';
      showToast(msg, 'error');
    } finally {
      setIsZipping(false);
    }
  }, [queue.items, resize.height, resize.width, showToast]);

  const handleSaveSingleItem = useCallback(
    async (item: ImageQueueItem, overrideFilename?: string) => {
      if (!item.result) return;
      const targetFilename = overrideFilename || item.result.filename;
      setSaveStates((prev) => ({
        ...prev,
        [item.id]: { status: 'saving', filename: targetFilename },
      }));

      const outcome = await saveImageFile(item.result.blob, targetFilename, item.result.format);

      if (outcome.ok && outcome.destination === 'gallery') {
        setSaveStates((prev) => ({
          ...prev,
          [item.id]: {
            status: 'saved-gallery',
            filename: outcome.filename,
            relativePath: outcome.relativePath,
          },
        }));
        showToast(
          'Photo saved to Gallery successfully!',
          'success',
          `${outcome.relativePath || 'Pictures/NOVA PIXEL STUDIO'} · ${outcome.filename}`
        );
      } else if (outcome.ok && outcome.destination === 'downloads') {
        setSaveStates((prev) => ({
          ...prev,
          [item.id]: {
            status: 'saved-downloads',
            filename: outcome.filename,
          },
        }));
        showToast(outcome.message, 'info', outcome.filename);
      } else {
        setSaveStates((prev) => ({
          ...prev,
          [item.id]: {
            status: 'error',
            filename: targetFilename,
            error: outcome.error || outcome.message,
          },
        }));
        showToast(outcome.message, 'error');
      }
    },
    [showToast]
  );

  const handleSaveAll = useCallback(async () => {
    const ready = queue.items.filter((i) => i.status === 'done' && i.result);
    if (ready.length === 0 || isBatchSaving) return;

    const nativeGallery = isAndroidGallerySaveAvailable();
    setIsBatchSaving(true);
    setBatchSaveProgress({ current: 0, total: ready.length, succeeded: 0, failed: 0 });

    let succeeded = 0;
    let failed = 0;
    let galleryCount = 0;
    let downloadsCount = 0;

    for (let i = 0; i < ready.length; i++) {
      const item = ready[i];
      const result = item.result!;
      setSaveStates((prev) => ({
        ...prev,
        [item.id]: { status: 'saving', filename: result.filename },
      }));

      const outcome = await saveImageFile(result.blob, result.filename, result.format);

      if (outcome.ok) {
        succeeded++;
        if (outcome.destination === 'gallery') {
          galleryCount++;
          setSaveStates((prev) => ({
            ...prev,
            [item.id]: {
              status: 'saved-gallery',
              filename: outcome.filename,
              relativePath: outcome.relativePath,
            },
          }));
        } else {
          downloadsCount++;
          setSaveStates((prev) => ({
            ...prev,
            [item.id]: {
              status: 'saved-downloads',
              filename: outcome.filename,
            },
          }));
        }
      } else {
        failed++;
        setSaveStates((prev) => ({
          ...prev,
          [item.id]: {
            status: 'error',
            filename: result.filename,
            error: outcome.error || outcome.message,
          },
        }));
      }

      setBatchSaveProgress({ current: i + 1, total: ready.length, succeeded, failed });

      // Brief yield on web browsers so multiple <a download> triggers don't collide
      if (!nativeGallery && i < ready.length - 1) {
        await new Promise((r) => window.setTimeout(r, 180));
      }
    }

    setIsBatchSaving(false);

    if (failed === 0) {
      if (galleryCount > 0 && downloadsCount === 0) {
        showToast(
          galleryCount === 1
            ? 'Photo saved to Gallery successfully!'
            : `${galleryCount} photos saved to Gallery successfully!`,
          'success',
          'Pictures/NOVA PIXEL STUDIO'
        );
      } else {
        showToast(
          `${succeeded} ${succeeded === 1 ? 'photo' : 'photos'} saved to Downloads.`,
          'info',
          nativeGallery ? undefined : 'Browser downloads'
        );
      }
    } else if (succeeded > 0) {
      showToast(
        `${succeeded} saved, ${failed} failed.`,
        'warning',
        'Check failed items to retry.'
      );
    } else {
      showToast(
        `Failed to save ${failed} ${failed === 1 ? 'photo' : 'photos'}.`,
        'error',
        'Check storage availability and retry.'
      );
    }
  }, [isBatchSaving, queue.items, showToast]);

  const handleResetAll = useCallback(() => {
    queue.clearAll();
    setSaveStates({});
    setBatchSaveProgress(null);
    setResize(DEFAULT_RESIZE_SETTINGS);
    setEdit(DEFAULT_EDIT_SETTINGS);
    setFormat('image/jpeg');
    setCompression(DEFAULT_COMPRESSION_SETTINGS);
    setCustomFilename('');
    showToast('Reset workspace and cleared temporary photos.', 'info');
  }, [queue, showToast]);

  const handleClearTempData = useCallback(() => {
    queue.clearAll();
    setSaveStates({});
    setBatchSaveProgress(null);
    setCustomFilename('');
    showToast('Cleared all temporary in-memory photos and object URLs.', 'info');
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
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors pb-mobile-nav">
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

      {/* Compact workspace utility strip (desktop workflow steps + theme/reset) */}
      <div className="border-b border-slate-200/70 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/50">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2">
          <div className="md:hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
            {activeView === 'dashboard'
              ? 'Local Photo Studio'
              : activeView === 'studio'
                ? WORKFLOW_STEPS[activeWorkflowStep]
                : activeView === 'batch'
                  ? `Batch · ${queue.items.length} queued`
                  : activeView === 'history' || IS_PLAY_STORE_BUILD
                    ? `History · ${processor.history.length} exports`
                    : 'Android App Center'}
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
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-7">
        {activeView === 'dashboard' && (
          <div className="space-y-5 sm:space-y-8">
            {/* Hero Upload Section */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-center space-y-2.5 sm:space-y-4">
                <h1 className="text-[22px] sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.18]">
                  Resize, edit, and convert photos directly on your device.
                </h1>
                <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  Pick a preset or custom size, compress, edit, and download crisp results—no server uploads.
                </p>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveView('studio')}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 sm:px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-blue-700 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
                  >
                    <span>Open Studio</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('batch')}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 sm:px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#60A5FA] active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                    <span>Batch Resize</span>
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
            <section className="space-y-2.5 sm:space-y-4">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
                    Quick Resize Presets
                  </h2>
                  <p className="hidden sm:block text-sm text-slate-500 dark:text-slate-400">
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

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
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
                      className="text-left p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#2563EB] active:scale-[0.98] transition-all cursor-pointer flex flex-col gap-1 min-w-0"
                    >
                      <span className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 capitalize truncate">
                        {preset.category}
                      </span>
                      <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {preset.name}
                      </span>
                      <span className="text-[11px] sm:text-xs font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA] truncate">
                        {formatPresetSize(resolved.width, resolved.height, resolved.unit, resolved.dpi)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Image Tools row */}
            <section className="space-y-2.5 sm:space-y-4">
              <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">Image Tools</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
                {[
                  {
                    title: 'Custom Dimensions',
                    desc: 'Resize in px, cm, mm, or inches with DPI & ratio lock.',
                    icon: Ruler,
                    action: () => {
                      setStudioTab('dimensions');
                      setActiveView('studio');
                    },
                  },
                  {
                    title: 'Crop & Editor',
                    desc: 'Crop, rotate, flip, zoom, brightness, contrast, blur & sharpen.',
                    icon: Sliders,
                    action: () => {
                      setStudioTab('edit');
                      setActiveView('studio');
                    },
                  },
                  {
                    title: 'Compression',
                    desc: 'Quality 1%–100% plus KB/MB target sizing for JPG & WEBP.',
                    icon: Gauge,
                    action: () => {
                      setStudioTab('compress');
                      setActiveView('studio');
                    },
                  },
                  {
                    title: 'Batch ZIP Export',
                    desc: 'Apply one preset to multiple photos and export a ZIP.',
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
                      className="text-left p-3.5 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#2563EB] active:scale-[0.98] transition-all cursor-pointer space-y-1.5 sm:space-y-2 min-w-0"
                    >
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {tool.title}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                        {tool.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Recently Processed */}
            <section className="space-y-2.5 sm:space-y-4">
              <div className="flex items-end justify-between gap-2">
                <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white">
                  Recently Processed
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveView('history')}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>History ({processor.history.length})</span>
                </button>
              </div>

              {processor.history.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Your recent exports will appear here automatically after you resize a photo. Only lightweight metadata is saved locally.
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                  {processor.history.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 dark:text-white truncate text-xs sm:text-sm">
                          {entry.outputName}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                          {entry.presetLabel || 'Custom'} · {getLabelForFormat(entry.format)}
                        </p>
                      </div>
                      <div className="text-[11px] sm:text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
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
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Left column on desktop, below controls on mobile */}
            <div className="order-3 xl:order-1 xl:col-span-3 space-y-3.5 sm:space-y-4">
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

            {/* Center column: Live Preview + Primary Action + Download (first on mobile for one-hand reach) */}
            <div className="order-1 xl:order-2 xl:col-span-5 space-y-3.5 sm:space-y-4">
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
                  disabled={!queue.selectedItem || processor.isProcessing || validateResizeDimensions(resize) !== null}
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 text-sm font-bold tracking-wide text-white bg-[#2563EB] hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-all active:scale-[0.98] cursor-pointer"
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
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 border border-blue-200 dark:border-blue-900 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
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
                isSavingCurrent={
                  queue.selectedItem ? saveStates[queue.selectedItem.id]?.status === 'saving' : false
                }
                isBatchSaving={isBatchSaving}
                useAndroidGalleryLabels={useAndroidGalleryLabels}
                selectedSaveState={
                  queue.selectedItem ? saveStates[queue.selectedItem.id] : undefined
                }
                onSaveCurrent={(item, filename) => void handleSaveSingleItem(item, filename)}
                onDownloadZip={handleDownloadZip}
                onDownloadAllSequential={() => void handleSaveAll()}
              />
            </div>

            {/* Right column on desktop, directly below Preview+Actions on mobile */}
            <aside className="order-2 xl:order-3 xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="grid grid-cols-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                {STUDIO_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = studioTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStudioTab(tab.id)}
                      className={`flex flex-col items-center justify-center gap-1 min-h-[52px] py-2.5 px-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors border-b-2 cursor-pointer ${
                        active
                          ? 'border-[#2563EB] text-[#2563EB] dark:text-[#60A5FA] bg-white dark:bg-slate-900'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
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
              isBatchSaving={isBatchSaving}
              batchSaveProgress={batchSaveProgress}
              saveStates={saveStates}
              useAndroidGalleryLabels={useAndroidGalleryLabels}
              onRunBatch={handleResizeAll}
              onRetryItem={handleRetryItem}
              onSaveItem={(item) => void handleSaveSingleItem(item)}
              onSaveAll={() => void handleSaveAll()}
              onRemoveItem={(id) => {
                queue.removeItem(id);
                setSaveStates((prev) => {
                  const next = { ...prev };
                  delete next[id];
                  return next;
                });
              }}
              onDownloadZip={handleDownloadZip}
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

        {!IS_PLAY_STORE_BUILD && activeView === 'apk' && LazyApkDownloadCenter && (
          <Suspense
            fallback={
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Loading APK Download Center…
              </div>
            }
          >
            <LazyApkDownloadCenter onNotify={(msg, kind) => showToast(msg, kind)} />
          </Suspense>
        )}
      </main>

      {/* Quiet desktop footer */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 mt-auto">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>NOVA PIXEL STUDIO · All images are processed locally in your browser.</span>
          <div className="flex items-center gap-4">
            {!IS_PLAY_STORE_BUILD && (
              <button
                type="button"
                onClick={() => setActiveView('apk')}
                className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                APK Download
              </button>
            )}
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

      {/* Fixed Android-style Bottom Navigation Bar */}
      <BottomNav
        activeView={activeView}
        onNavigate={setActiveView}
        batchCount={queue.items.length}
      />

      {/* Toast Notification (positioned cleanly above BottomNav on mobile) */}
      {toast && (
        <div
          key={`${toast.kind}-${toast.message}-${toast.subtitle ?? ''}`}
          role={toast.kind === 'error' ? 'alert' : 'status'}
          aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}
          className={`toast-enter fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm sm:max-w-sm ${
            toast.kind === 'success'
              ? 'bg-[#16A34A] border-[#15803D] text-white shadow-[0_12px_28px_-6px_rgba(22,163,74,0.45)]'
              : toast.kind === 'error'
                ? 'bg-red-600 border-red-700 text-white shadow-[0_12px_28px_-6px_rgba(220,38,38,0.4)]'
                : toast.kind === 'warning'
                  ? 'bg-amber-600 border-amber-700 text-white shadow-[0_12px_28px_-6px_rgba(217,119,6,0.4)]'
                  : 'bg-slate-900 dark:bg-white border-slate-800 dark:border-slate-200 text-white dark:text-slate-900 shadow-lg'
          }`}
        >
          <span className="shrink-0 flex items-center justify-center">
            {toast.kind === 'error' ? (
              <AlertCircle className="w-5 h-5 check-pop" />
            ) : toast.kind === 'warning' ? (
              <AlertTriangle className="w-5 h-5 check-pop" />
            ) : (
              <CheckCircle2 className="w-5 h-5 check-pop" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug">{toast.message}</p>
            {toast.subtitle && (
              <p
                className={`text-xs truncate mt-0.5 ${
                  toast.kind === 'info'
                    ? 'text-slate-300 dark:text-slate-600'
                    : 'text-white/85'
                }`}
              >
                {toast.subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="opacity-80 hover:opacity-100 p-1 -mr-1 rounded-lg cursor-pointer shrink-0 transition-opacity"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
