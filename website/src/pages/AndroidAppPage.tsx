import { Download, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { PLATFORM_CONFIG } from '../config/platform.config';
import { formatBytes } from '../core/processing/processingPipeline';
import {
  fetchConfiguredAndroidRelease,
  type ReleaseFetchResult,
} from '../services/androidReleaseService';
import { Button } from '../shared/components/Button';
import { SectionHeader } from '../shared/components/SectionHeader';
import { Surface } from '../shared/components/Surface';
import type { RoutePath } from '../types/platform';

interface AndroidAppPageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

const VERIFIED_FACTS = [
  { label: 'Package ID', value: PLATFORM_CONFIG.brand.packageId },
  { label: 'Minimum Android', value: 'Android 8.0 (API 26)+' },
  { label: 'Storage integration', value: 'Scoped Storage · MediaStore' },
  { label: 'App backup', value: 'Disabled (allowBackup=false)' },
  { label: 'Network policy', value: 'Cleartext HTTP blocked (HTTPS only)' },
  { label: 'Google Play target', value: PLATFORM_CONFIG.brand.targetPlayLaunch },
];

export default function AndroidAppPage({ onNavigate }: AndroidAppPageProps) {
  const [iconError, setIconError] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const [checking, setChecking] = useState(false);
  const [releaseResult, setReleaseResult] = useState<ReleaseFetchResult | null>(null);

  const handleCheckManifest = async () => {
    setChecking(true);
    try {
      const result = await fetchConfiguredAndroidRelease();
      setReleaseResult(result);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
        {!iconError ? (
          <img
            src="/brand/app-icon-512x512.png"
            alt="NOVA PIXEL STUDIO Android app icon"
            width={88}
            height={88}
            referrerPolicy="no-referrer"
            onError={() => setIconError(true)}
            className="w-22 h-22 rounded-2xl border border-slate-200 dark:border-slate-700 shrink-0 object-cover"
          />
        ) : (
          <div className="w-20 h-20 rounded-2xl bg-[#2563EB] text-white font-bold flex items-center justify-center shrink-0">
            NOVA
          </div>
        )}
        <SectionHeader
          indexLabel="Android Companion"
          title="NOVA PIXEL STUDIO for Android"
          description="Dedicated mobile image studio with on-device resizing, compression, conversion, and clean separation between the Google Play release and direct APK builds."
        />
      </div>

      {!bannerError && (
        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <img
            src="/brand/feature-graphic-1024x500.png"
            alt="NOVA PIXEL STUDIO Android feature graphic"
            width={1024}
            height={500}
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="w-full h-auto block"
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Surface padding="lg" className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Verified Technical Profile
          </h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {VERIFIED_FACTS.map((fact) => (
              <div key={fact.label} className="py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <dt className="text-slate-500 dark:text-slate-400">{fact.label}</dt>
                <dd className="font-mono text-xs text-slate-900 dark:text-slate-100 text-right">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </Surface>

        <Surface padding="lg" className="space-y-5 flex flex-col justify-between">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Release Manifest Check
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              This website does not hardcode or fabricate APK download links. When{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                VITE_APK_MANIFEST_URL
              </code>{' '}
              is configured over HTTPS, you can inspect the live release manifest below.
            </p>
          </div>

          <div className="space-y-4">
            <Button onClick={handleCheckManifest} disabled={checking}>
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Checking manifest…' : 'Check release manifest'}
            </Button>

            {releaseResult?.status === 'unconfigured' && (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                No manifest endpoint is configured for this deployment yet
                (VITE_APK_MANIFEST_URL is empty). Direct downloads are intentionally disabled rather
                than showing placeholder links.
              </p>
            )}

            {releaseResult?.status === 'error' && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400 leading-relaxed">
                {releaseResult.message}
              </p>
            )}

            {releaseResult?.status === 'ready' && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 dark:text-slate-400">Latest version</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    v{releaseResult.data.latestVersion}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 dark:text-slate-400">Size</span>
                  <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                    {formatBytes(releaseResult.data.fileSizeBytes)}
                  </span>
                </div>
                {releaseResult.data.downloadUrl && (
                  <a
                    href={releaseResult.data.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[38px] px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Open HTTPS download
                  </a>
                )}
              </div>
            )}
          </div>
        </Surface>
      </div>

      <Surface padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Google Play builds strictly exclude the in-app APK updater and download center.
        </p>
        <Button variant="ghost" size="sm" onClick={() => onNavigate('/privacy')}>
          View privacy summary
        </Button>
      </Surface>
    </div>
  );
}
