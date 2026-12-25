import { useCallback, useEffect, useState } from 'react';
import type {
  CompressionSettings,
  EditSettings,
  HistoryEntry,
  ImageQueueItem,
  OutputFormat,
  ProcessedResult,
  ResizeSettings,
} from '../types';
import { processImage } from '../services/imageProcessor';

const HISTORY_STORAGE_KEY = 'nova-pixel-studio:history-v1';
const MAX_HISTORY_ITEMS = 40;

function loadHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Ignore storage quota issues
  }
}

export interface ProcessParams {
  resize: ResizeSettings;
  edit: EditSettings;
  format: OutputFormat;
  compression: CompressionSettings;
  customFilename?: string;
  filenamePrefix?: string;
}

export function useImageProcessor(
  updateItemState: (
    id: string,
    patch: Partial<Pick<ImageQueueItem, 'status' | 'progress' | 'error'>> & {
      result?: ProcessedResult | undefined;
    }
  ) => void
) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const appendHistory = useCallback((entries: HistoryEntry[]) => {
    if (entries.length === 0) return;
    setHistory((prev) => [...entries, ...prev].slice(0, MAX_HISTORY_ITEMS));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(HISTORY_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  }, []);

  const processSingle = useCallback(
    async (item: ImageQueueItem, params: ProcessParams): Promise<ProcessedResult | null> => {
      setIsProcessing(true);
      updateItemState(item.id, { status: 'processing', progress: 10, error: undefined });
      try {
        const result = await processImage({
          file: item.file,
          resize: params.resize,
          edit: params.edit,
          format: params.format,
          compression: params.compression,
          customFilename: params.customFilename,
          filenamePrefix: params.filenamePrefix,
          onProgress: (p) => updateItemState(item.id, { progress: p }),
        });

        updateItemState(item.id, { status: 'done', progress: 100, result, error: undefined });
        appendHistory([
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            originalName: item.name,
            outputName: result.filename,
            originalWidth: item.width,
            originalHeight: item.height,
            finalWidth: result.width,
            finalHeight: result.height,
            originalSize: item.size,
            finalSize: result.size,
            format: result.format,
            presetLabel: params.resize.presetLabel,
            processedAt: result.processedAt,
          },
        ]);
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Processing failed.';
        updateItemState(item.id, { status: 'error', progress: 0, error: message });
        return null;
      } finally {
        setIsProcessing(false);
      }
    },
    [appendHistory, updateItemState]
  );

  const processBatch = useCallback(
    async (
      targets: ImageQueueItem[],
      params: ProcessParams
    ): Promise<{ succeeded: number; failed: number }> => {
      if (targets.length === 0) return { succeeded: 0, failed: 0 };

      setIsProcessing(true);
      setBatchProgress(0);
      const existingNames = new Set<string>();
      const historyEntries: HistoryEntry[] = [];
      let succeeded = 0;
      let failed = 0;

      for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        updateItemState(item.id, { status: 'processing', progress: 5, error: undefined });
        try {
          const result = await processImage({
            file: item.file,
            resize: params.resize,
            edit: params.edit,
            format: params.format,
            compression: params.compression,
            customFilename:
              targets.length === 1 ? params.customFilename : params.customFilename || undefined,
            filenamePrefix: params.filenamePrefix,
            index: targets.length > 1 && params.customFilename ? i : undefined,
            existingNames,
            onProgress: (p) => {
              updateItemState(item.id, { progress: p });
              const overall = Math.round(((i + p / 100) / targets.length) * 100);
              setBatchProgress(overall);
            },
          });

          updateItemState(item.id, { status: 'done', progress: 100, result, error: undefined });
          succeeded++;
          historyEntries.push({
            id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
            originalName: item.name,
            outputName: result.filename,
            originalWidth: item.width,
            originalHeight: item.height,
            finalWidth: result.width,
            finalHeight: result.height,
            originalSize: item.size,
            finalSize: result.size,
            format: result.format,
            presetLabel: params.resize.presetLabel,
            processedAt: result.processedAt,
            batchCount: targets.length > 1 ? targets.length : undefined,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Processing failed.';
          updateItemState(item.id, { status: 'error', progress: 0, error: message });
          failed++;
        }

        // Yield briefly to keep UI responsive on Android Chrome
        await new Promise((r) => window.setTimeout(r, 12));
        setBatchProgress(Math.round(((i + 1) / targets.length) * 100));
      }

      appendHistory(historyEntries);
      setIsProcessing(false);
      return { succeeded, failed };
    },
    [appendHistory, updateItemState]
  );

  return {
    isProcessing,
    batchProgress,
    history,
    clearHistory,
    processSingle,
    processBatch,
  };
}
