import { ArrowUpRight, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { usePlatform } from '../app/providers/PlatformProvider';
import { LOCALE_CATALOG } from '../config/locales';
import { toolRegistry } from '../core/registry/toolRegistry';
import { getWorkspaceStorageKey } from '../core/storage/workspaceStorage';
import { Button } from '../shared/components/Button';
import { SectionHeader } from '../shared/components/SectionHeader';
import { Surface } from '../shared/components/Surface';
import { ThemeToggle } from '../shared/components/ThemeToggle';
import type { RoutePath } from '../types/platform';

interface WorkspacePageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

export default function WorkspacePage({ onNavigate }: WorkspacePageProps) {
  const { workspace, theme, setTheme, clearWorkspace, storageError } = usePlatform();
  const [confirmReset, setConfirmReset] = useState(false);

  const localeLabel = LOCALE_CATALOG[workspace.locale].localeLabel;
  const recentResolved = workspace.recentTools
    .map((entry) => {
      const meta = toolRegistry.getMetadataById(entry.toolId);
      return meta ? { meta, visitedAt: entry.visitedAt } : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const handleConfirmClear = () => {
    clearWorkspace();
    setConfirmReset(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <SectionHeader
        indexLabel="Local Storage"
        title="My Workspace"
        description="Preferences and recent tool visits stored strictly in this browser. No accounts or cloud sync are enabled."
      />

      {storageError && (
        <Surface padding="sm" className="border-red-200 dark:border-red-900">
          <p className="text-sm text-red-700 dark:text-red-300">{storageError}</p>
        </Surface>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Surface padding="lg" className="space-y-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Preferences</h2>
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Interface theme</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between Aura Light and Aura Dark.
                </p>
              </div>
              <ThemeToggle theme={theme} onChange={setTheme} />
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Language</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Additional locales will plug into src/config/locales.ts.
                </p>
              </div>
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {localeLabel}
              </span>
            </div>
          </div>
        </Surface>

        <Surface padding="lg" className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Storage Metadata</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <dt className="text-slate-500 dark:text-slate-400">Storage key</dt>
              <dd className="font-mono text-xs text-slate-900 dark:text-slate-100 break-all">
                {getWorkspaceStorageKey()}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400">Schema version</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                v{workspace.schemaVersion}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <dt className="text-slate-500 dark:text-slate-400">Cloud sync</dt>
              <dd className="text-slate-700 dark:text-slate-300">Not enabled</dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            {!confirmReset ? (
              <Button variant="secondary" size="sm" onClick={() => setConfirmReset(true)}>
                <Trash2 className="w-3.5 h-3.5" />
                Clear local workspace
              </Button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Reset theme preference and clear all recent tool history stored in this browser?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={handleConfirmClear}>
                    Confirm clear
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Surface>
      </div>

      <Surface padding="lg" className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recently Opened Tools</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {recentResolved.length} recorded
          </span>
        </div>

        {recentResolved.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentResolved.map(({ meta, visitedAt }) => (
              <li key={meta.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {meta.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {meta.categoryLabel} · {new Date(visitedAt).toLocaleString()}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => onNavigate(meta.route)}>
                  Open
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>You have not opened any tool modules in this browser yet.</p>
            <Button variant="secondary" size="sm" onClick={() => onNavigate('/tools')}>
              Browse all tools
            </Button>
          </div>
        )}
      </Surface>
    </div>
  );
}
