import { useCallback, useEffect, useRef, useState } from 'react';
import type { ImageQueueItem, ProcessedResult } from '../types';
import { detectAnimatedGif, validateInputFile } from '../services/imageConverter';
import { readImageDimensions } from '../services/imageProcessor';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function revokeItemUrls(item: ImageQueueItem): void {
  if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
  if (item.result?.url) URL.revokeObjectURL(item.result.url);
}

export function useImageQueue() {
  const [items, setItems] = useState<ImageQueueItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);

  const itemsRef = useRef<ImageQueueItem[]>([]);
  itemsRef.current = items;

  // Clean up all object URLs when unmounting to prevent memory leaks
  useEffect(() => {
    return () => {
      itemsRef.current.forEach(revokeItemUrls);
    };
  }, []);

  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);

  const addFiles = useCallback(async (fileList: FileList | File[]): Promise<ImageQueueItem[]> => {
    const files = Array.from(fileList);
    if (files.length === 0) return [];

    setIsLoadingFiles(true);
    const nextErrors: string[] = [];
    const added: ImageQueueItem[] = [];

    for (const file of files) {
      const validation = validateInputFile(file);
      if (!validation.valid) {
        if (validation.error) nextErrors.push(validation.error);
        continue;
      }

      try {
        const dims = await readImageDimensions(file);
        const isAnimated = validation.isAnimatedGif ? await detectAnimatedGif(file) : false;
        const previewUrl = URL.createObjectURL(file);

        const warning =
          isAnimated
            ? 'Animated GIF detected. Local Canvas processing exports the first frame as a static image.'
            : validation.warning;

        added.push({
          id: createId(),
          file,
          name: file.name,
          size: file.size,
          mimeType: file.type || 'image/unknown',
          width: dims.width,
          height: dims.height,
          previewUrl,
          status: 'idle',
          progress: 0,
          warning,
          isAnimatedGif: isAnimated,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Failed to load "${file.name}".`;
        nextErrors.push(msg);
      }
    }

    if (nextErrors.length > 0) {
      setErrors((prev) => [...prev, ...nextErrors].slice(-6));
    }

    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
      setSelectedId((prev) => prev ?? added[0].id);
    }

    setIsLoadingFiles(false);
    return added;
  }, []);

  const replaceItem = useCallback(async (id: string, file: File): Promise<boolean> => {
    const validation = validateInputFile(file);
    if (!validation.valid) {
      if (validation.error) {
        setErrors((prev) => [...prev, validation.error!].slice(-6));
      }
      return false;
    }

    try {
      const dims = await readImageDimensions(file);
      const isAnimated = validation.isAnimatedGif ? await detectAnimatedGif(file) : false;
      const previewUrl = URL.createObjectURL(file);

      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          revokeItemUrls(item);
          return {
            ...item,
            file,
            name: file.name,
            size: file.size,
            mimeType: file.type || 'image/unknown',
            width: dims.width,
            height: dims.height,
            previewUrl,
            status: 'idle',
            progress: 0,
            error: undefined,
            warning: isAnimated
              ? 'Animated GIF detected. Local Canvas processing exports the first frame as a static image.'
              : validation.warning,
            result: undefined,
            isAnimatedGif: isAnimated,
          };
        })
      );
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to replace image with "${file.name}".`;
      setErrors((prev) => [...prev, msg].slice(-6));
      return false;
    }
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) revokeItemUrls(target);
      const next = prev.filter((i) => i.id !== id);
      setSelectedId((cur) => {
        if (cur !== id) return cur;
        return next.length > 0 ? next[0].id : null;
      });
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setItems((prev) => {
      prev.forEach(revokeItemUrls);
      return [];
    });
    setSelectedId(null);
    setErrors([]);
  }, []);

  const updateItemState = useCallback(
    (
      id: string,
      patch: Partial<Pick<ImageQueueItem, 'status' | 'progress' | 'error'>> & {
        result?: ProcessedResult | undefined;
      }
    ) => {
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if ('result' in patch && patch.result !== item.result && item.result?.url) {
            URL.revokeObjectURL(item.result.url);
          }
          return { ...item, ...patch };
        })
      );
    },
    []
  );

  const resetAllStatuses = useCallback(() => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.result?.url) {
          URL.revokeObjectURL(item.result.url);
        }
        return {
          ...item,
          status: 'idle',
          progress: 0,
          error: undefined,
          result: undefined,
        };
      })
    );
  }, []);

  const selectedItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  return {
    items,
    selectedItem,
    selectedId: selectedItem?.id ?? null,
    setSelectedId,
    errors,
    clearErrors,
    isLoadingFiles,
    addFiles,
    replaceItem,
    removeItem,
    clearAll,
    updateItemState,
    resetAllStatuses,
  };
}
