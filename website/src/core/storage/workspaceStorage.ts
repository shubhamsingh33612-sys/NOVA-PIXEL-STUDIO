import { PLATFORM_CONFIG } from '../../config/platform.config';
import type { AuraTheme, RecentToolRecord, SupportedLocale, WorkspaceState } from '../../types/platform';

const STORAGE_KEY = 'nova-pixel-website:workspace-v1';
const CURRENT_SCHEMA_VERSION = 1;

export function createDefaultWorkspaceState(): WorkspaceState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    theme: resolveInitialTheme(),
    locale: PLATFORM_CONFIG.defaultLocale,
    recentTools: [],
    updatedAt: new Date().toISOString(),
  };
}

function resolveInitialTheme(): AuraTheme {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return PLATFORM_CONFIG.defaultTheme;
}

export function loadWorkspaceState(): WorkspaceState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultWorkspaceState();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultWorkspaceState();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return createDefaultWorkspaceState();
    }
    const candidate = parsed as Partial<WorkspaceState>;
    if (candidate.schemaVersion !== CURRENT_SCHEMA_VERSION) {
      return createDefaultWorkspaceState();
    }
    const theme: AuraTheme = candidate.theme === 'dark' ? 'dark' : 'light';
    const locale: SupportedLocale = candidate.locale === 'en' ? 'en' : 'en';
    const recentTools: RecentToolRecord[] = Array.isArray(candidate.recentTools)
      ? candidate.recentTools
          .filter(
            (item): item is RecentToolRecord =>
              Boolean(item) &&
              typeof item.toolId === 'string' &&
              typeof item.visitedAt === 'string'
          )
          .slice(0, PLATFORM_CONFIG.maxLocalRecentTools)
      : [];

    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      theme,
      locale,
      recentTools,
      updatedAt:
        typeof candidate.updatedAt === 'string' ? candidate.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createDefaultWorkspaceState();
  }
}

export function saveWorkspaceState(state: WorkspaceState): { ok: boolean; error?: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Local storage is unavailable in this browser context.' };
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unable to save workspace preferences.',
    };
  }
}

export function clearWorkspaceState(): WorkspaceState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors in restricted environments
  }
  return createDefaultWorkspaceState();
}

export function getWorkspaceStorageKey(): string {
  return STORAGE_KEY;
}
