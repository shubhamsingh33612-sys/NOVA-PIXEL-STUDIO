import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PLATFORM_CONFIG } from '../../config/platform.config';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
} from '../../core/storage/workspaceStorage';
import type { AuraTheme, WorkspaceState } from '../../types/platform';

interface PlatformContextValue {
  readonly workspace: WorkspaceState;
  readonly theme: AuraTheme;
  readonly storageError: string | null;
  readonly setTheme: (nextTheme: AuraTheme) => void;
  readonly recordToolVisit: (toolId: string) => void;
  readonly clearWorkspace: () => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { readonly children: ReactNode }) {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => loadWorkspaceState());
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', workspace.theme === 'dark');
  }, [workspace.theme]);

  const setTheme = useCallback(
    (nextTheme: AuraTheme) => {
      setWorkspace((prev) => {
        if (prev.theme === nextTheme) {
          return prev;
        }
        const updated: WorkspaceState = {
          ...prev,
          theme: nextTheme,
          updatedAt: new Date().toISOString(),
        };
        const result = saveWorkspaceState(updated);
        setStorageError(result.ok ? null : (result.error ?? 'Storage unavailable.'));
        return updated;
      });
    },
    []
  );

  const recordToolVisit = useCallback((toolId: string) => {
    setWorkspace((prev) => {
      const now = new Date().toISOString();
      const filtered = prev.recentTools.filter((entry) => entry.toolId !== toolId);
      const nextRecent = [{ toolId, visitedAt: now }, ...filtered].slice(
        0,
        PLATFORM_CONFIG.maxLocalRecentTools
      );
      const updated: WorkspaceState = {
        ...prev,
        recentTools: nextRecent,
        updatedAt: now,
      };
      const result = saveWorkspaceState(updated);
      setStorageError(result.ok ? null : (result.error ?? 'Storage unavailable.'));
      return updated;
    });
  }, []);

  const clearWorkspace = useCallback(() => {
    const resetState = clearWorkspaceState();
    setWorkspace(resetState);
    setStorageError(null);
  }, []);

  const value = useMemo<PlatformContextValue>(
    () => ({
      workspace,
      theme: workspace.theme,
      storageError,
      setTheme,
      recordToolVisit,
      clearWorkspace,
    }),
    [workspace, storageError, setTheme, recordToolVisit, clearWorkspace]
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider.');
  }
  return ctx;
}
