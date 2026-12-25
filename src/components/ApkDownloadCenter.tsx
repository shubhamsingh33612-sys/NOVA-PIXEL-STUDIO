import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Terminal,
} from 'lucide-react';
import type { ApkReleaseManifest, ApkVersionRecord } from '../types';
import {
  APK_UNAVAILABLE_MESSAGE,
  CONFIGURED_MANIFEST_URL,
  CURRENT_APP_VERSION,
  FALLBACK_APK_MANIFEST,
  isValidApkUrl,
} from '../config/apkConfig';
import {
  checkForApkUpdates,
  downloadApkFile,
  fetchApkManifest,
} from '../services/apkService';
import type { ApkDownloadProgress, UpdateCheckResult } from '../services/apkService';
import { formatBytes } from '../services/imageConverter';

type ApkSubTab = 'download' | 'app-info' | 'build-info';

interface ApkDownloadCenterProps {
  onNotify: (message: string, kind?: 'success' | 'error') => void;
}

function formatBuildDate(dateIso: string | null): string {
  if (!dateIso) return 'Not built yet';
  const parsed = new Date(dateIso);
  if (Number.isNaN(parsed.getTime())) return dateIso;
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getStatusLabel(
  status: ApkReleaseManifest['status'],
  isAvailable: boolean,
  buildType?: ApkReleaseManifest['buildType']
): string {
  if (isAvailable) {
    return buildType === 'debug' ? 'Ready (Debug-signed)' : 'Ready (Signed Release)';
  }
  switch (status) {
    case 'building':
      return 'Build in progress';
    case 'failed':
      return 'Last build failed';
    default:
      return 'Not built yet';
  }
}

export function ApkDownloadCenter({ onNotify }: ApkDownloadCenterProps) {
  const [subTab, setSubTab] = useState<ApkSubTab>('download');
  const [manifest, setManifest] = useState<ApkReleaseManifest>(FALLBACK_APK_MANIFEST);
  const [isLoadingManifest, setIsLoadingManifest] = useState(true);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [downloadingVersion, setDownloadingVersion] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<ApkDownloadProgress | null>(null);
  const [downloadFeedback, setDownloadFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadManifest = useCallback(async () => {
    setIsLoadingManifest(true);
    const { manifest: loaded } = await fetchApkManifest();
    setManifest(loaded);
    setIsLoadingManifest(false);
  }, []);

  useEffect(() => {
    void loadManifest();
  }, [loadManifest]);

  const isApkAvailable = isValidApkUrl(manifest.downloadUrl);
  const previousVersions = manifest.previousVersions.filter((v) => isValidApkUrl(v.downloadUrl));
  const latestPrevious: ApkVersionRecord | null = previousVersions[0] ?? null;

  const handleCheckUpdates = async () => {
    setIsCheckingUpdates(true);
    setDownloadFeedback(null);
    const result = await checkForApkUpdates();
    setManifest(result.manifest);
    setUpdateResult(result);
    setIsCheckingUpdates(false);
    onNotify(result.message, result.hasUpdate ? 'success' : 'success');
  };

  const handleDownload = async (url: string | null, version: string) => {
    setDownloadFeedback(null);
    if (!isValidApkUrl(url)) {
      setDownloadFeedback({ kind: 'error', message: APK_UNAVAILABLE_MESSAGE });
      onNotify(APK_UNAVAILABLE_MESSAGE, 'error');
      return;
    }

    setDownloadingVersion(version);
    setDownloadProgress({ receivedBytes: 0, totalBytes: manifest.fileSizeBytes, percent: 0 });

    const outcome = await downloadApkFile(url, version, (progress) => {
      setDownloadProgress(progress);
    });

    setDownloadingVersion(null);
    setDownloadFeedback({
      kind: outcome.ok ? 'success' : 'error',
      message: outcome.message,
    });
    onNotify(outcome.message, outcome.ok ? 'success' : 'error');
  };

  return (
    <section className="space-y-4 sm:space-y-6">
      {/* Sub-section segmented bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-0.5 sm:space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            APK Download Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Android package info, update checker, and release build details.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="APK center sections"
          className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-full sm:w-auto"
        >
          {(
            [
              { id: 'download', label: 'Download' },
              { id: 'app-info', label: 'App Info' },
              { id: 'build-info', label: 'Build Info' },
            ] as Array<{ id: ApkSubTab; label: string }>
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-[#60A5FA] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: APK DOWNLOAD */}
      {subTab === 'download' && (
        <div className="space-y-4 sm:space-y-5">
          {/* Primary Release Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-7 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                {/* App Logo */}
                <div className="w-16 h-16 rounded-2xl bg-[#2563EB] flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-9 h-9 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                    <rect x="9" y="9" width="6" height="6" />
                  </svg>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {manifest.appName}
                  </h2>
                  <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 font-mono break-all sm:break-normal">
                    {manifest.packageId} · v{manifest.latestVersion} ·{' '}
                    {getStatusLabel(manifest.status, isApkAvailable, manifest.buildType)}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    Offline-capable photo resizer, cropper, compressor, converter, and batch ZIP processor.
                  </p>
                </div>
              </div>

              {/* Primary CTA & Check Updates */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDownload(manifest.downloadUrl, manifest.latestVersion)}
                  disabled={downloadingVersion !== null || isLoadingManifest}
                  className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 text-sm font-bold tracking-wide rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    isApkAvailable
                      ? 'bg-[#2563EB] hover:bg-blue-700 text-white active:scale-[0.98]'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                  } disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  {downloadingVersion === manifest.latestVersion ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        Downloading
                        {downloadProgress?.percent !== null && downloadProgress?.percent !== undefined
                          ? ` ${downloadProgress.percent}%`
                          : '…'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>DOWNLOAD ANDROID APK</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCheckUpdates()}
                  disabled={isCheckingUpdates}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#2563EB] rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
                  <span>Check for Updates</span>
                </button>
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-slate-200 dark:border-slate-800 text-sm">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">App Version</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  v{manifest.latestVersion}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">Android Compatibility</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {manifest.minAndroidVersion}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">APK File Size</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  {manifest.fileSizeBytes ? formatBytes(manifest.fileSizeBytes) : 'Pending build'}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">Build Date</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                  {formatBuildDate(manifest.buildDate)}
                </span>
              </div>
            </div>

            {/* Download Progress Bar */}
            {downloadingVersion && downloadProgress && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span>Downloading nova-pixel-studio-{downloadingVersion}.apk</span>
                  <span>
                    {formatBytes(downloadProgress.receivedBytes)}
                    {downloadProgress.totalBytes ? ` / ${formatBytes(downloadProgress.totalBytes)}` : ''}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#2563EB] transition-all duration-150 rounded-full"
                    style={{ width: `${downloadProgress.percent ?? 40}%` }}
                  />
                </div>
              </div>
            )}

            {/* Honest Unavailable Banner */}
            {!isLoadingManifest && !isApkAvailable && (
              <div
                role="status"
                className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-100"
              >
                <Info className="w-5 h-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                <div className="space-y-1">
                  <p className="font-semibold">{APK_UNAVAILABLE_MESSAGE}</p>
                  <p className="text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
                    No fake APK file or placeholder link is served. Run the included Android build workflow or Android Studio release build and update{' '}
                    <code className="font-mono">public/apk-manifest.json</code> to enable direct downloads here.
                  </p>
                </div>
              </div>
            )}

            {/* Update Check Result */}
            {updateResult && (
              <div
                className={`rounded-lg border p-3.5 flex items-start gap-2.5 text-xs sm:text-sm ${
                  updateResult.hasUpdate
                    ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/80 dark:bg-blue-950/35 text-blue-900 dark:text-blue-100'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                }`}
              >
                {updateResult.hasUpdate ? (
                  <Download className="w-4 h-4 shrink-0 mt-0.5 text-[#2563EB] dark:text-[#60A5FA]" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
                )}
                <div className="space-y-0.5">
                  <p className="font-medium">{updateResult.message}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Checked {new Date(updateResult.checkedAt).toLocaleTimeString()} · Updates are never installed silently; you choose when to download and install.
                  </p>
                </div>
              </div>
            )}

            {/* Download Result Feedback */}
            {downloadFeedback && (
              <div
                role="alert"
                className={`rounded-lg border p-3.5 flex items-start gap-2.5 text-xs sm:text-sm ${
                  downloadFeedback.kind === 'success'
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100'
                    : 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-100'
                }`}
              >
                {downloadFeedback.kind === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{downloadFeedback.message}</span>
              </div>
            )}

            {/* Secondary action: Download Previous Version (only shown when available) */}
            {latestPrevious && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm">
                <span className="text-slate-600 dark:text-slate-400">
                  Previous release available: <strong className="font-mono text-slate-900 dark:text-white">v{latestPrevious.version}</strong>
                  {latestPrevious.fileSizeBytes ? ` · ${formatBytes(latestPrevious.fileSizeBytes)}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => void handleDownload(latestPrevious.downloadUrl, latestPrevious.version)}
                  disabled={downloadingVersion !== null}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Previous Version (v{latestPrevious.version})</span>
                </button>
              </div>
            )}
          </div>

          {/* Release Notes & Version History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Release Notes · v{manifest.latestVersion}
              </h3>
              {manifest.releaseNotes.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No release notes published yet for this build.
                </p>
              ) : (
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                  {manifest.releaseNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              )}
              {manifest.sha256 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 block">SHA-256 Checksum</span>
                  <code className="font-mono text-[11px] break-all text-slate-700 dark:text-slate-300">
                    {manifest.sha256}
                  </code>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                APK Version History
              </h3>
              {previousVersions.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No archived APK releases yet. Previous builds will be listed automatically once new versions are published through the release pipeline.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {previousVersions.map((ver) => (
                    <div key={ver.version} className="py-3 flex items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-sm font-mono font-semibold text-slate-900 dark:text-white">
                          v{ver.version}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatBuildDate(ver.buildDate)}
                          {ver.fileSizeBytes ? ` · ${formatBytes(ver.fileSizeBytes)}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDownload(ver.downloadUrl, ver.version)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/40 rounded-lg hover:bg-blue-100 cursor-pointer shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: APP INFORMATION */}
      {subTab === 'app-info' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                App Information
              </h2>
            </div>

            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <InfoRow label="Application Name" value="NOVA PIXEL STUDIO" />
              <InfoRow label="Package ID" value={manifest.packageId} mono />
              <InfoRow label="Installed Web Version" value={`v${CURRENT_APP_VERSION}`} mono />
              <InfoRow label="Latest Release Listed" value={`v${manifest.latestVersion}`} mono />
              <InfoRow label="Android Requirement" value={manifest.minAndroidVersion} />
              <InfoRow label="Processing Engine" value="Local HTML5 Canvas + JSZip" />
              <InfoRow label="Update Policy" value="Manual user download & install only" />
            </dl>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Privacy &amp; Update Safety
              </h2>
            </div>
            <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>
                All image resizing, cropping, filtering, compression, format conversion, and ZIP archiving happen locally on your device. Private photos are never uploaded to external servers.
              </li>
              <li>
                The Update Checker reads only the release manifest JSON (<code className="font-mono text-xs">{CONFIGURED_MANIFEST_URL}</code>) and never sends personal files or browsing data.
              </li>
              <li>
                Updates are never installed silently. You review the release notes, verify the checksum if desired, download the signed APK, and confirm installation in Android.
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: BUILD INFORMATION */}
      {subTab === 'build-info' && (
        <div className="space-y-4 sm:space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Terminal className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Android APK Build Management
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              A running web or Android app cannot compile its own APK file directly. Instead, this repository includes a real CI/CD build workflow and Capacitor configuration so APKs are compiled cleanly in GitHub Actions or Android Studio, uploaded to a release host, and published to this Download Center via <code className="font-mono text-xs">public/apk-manifest.json</code>.
            </p>

            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <InfoRow
                label="Current APK Status"
                value={getStatusLabel(manifest.status, isApkAvailable, manifest.buildType)}
              />
              <InfoRow label="Manifest Endpoint" value={CONFIGURED_MANIFEST_URL} mono />
              <InfoRow
                label="Configured APK URL"
                value={isApkAvailable ? manifest.downloadUrl! : 'None published yet'}
                mono
              />
              <InfoRow label="CI/CD Workflow" value=".github/workflows/build-android-apk.yml" mono />
              <InfoRow label="Capacitor Config" value="capacitor.config.json" mono />
              <InfoRow label="Build Guide" value="ANDROID_BUILD.md" mono />
              {manifest.buildRunUrl && (
                <div className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">Build Run Log</dt>
                  <dd>
                    <a
                      href={manifest.buildRunUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline"
                    >
                      <span>View GitHub Actions Run</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                How to Publish a New APK Release
              </h3>
            </div>
            <ol className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5 leading-relaxed">
              <li>
                Run the <strong className="text-slate-900 dark:text-white">Build and Publish Android APK</strong> workflow in GitHub Actions (or push a version tag like <code className="font-mono text-xs">v1.1.0</code>).
              </li>
              <li>
                The pipeline executes <code className="font-mono text-xs">npm run build</code>, syncs Capacitor Android, compiles the release APK with Gradle, and computes its exact byte size and SHA-256 checksum.
              </li>
              <li>
                It uploads the real <code className="font-mono text-xs">.apk</code> file to GitHub Releases and automatically updates <code className="font-mono text-xs">public/apk-manifest.json</code> with the valid HTTPS download URL while moving the prior build into <code className="font-mono text-xs">previousVersions</code>.
              </li>
              <li>
                Optionally set <code className="font-mono text-xs">VITE_APK_MANIFEST_URL</code> or <code className="font-mono text-xs">VITE_APK_DOWNLOAD_URL</code> in your web host environment variables to point directly to another CDN or bucket.
              </li>
            </ol>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-3 overflow-x-auto">
              <span className="font-mono min-w-0 break-all sm:break-normal">
                npx cap add android &amp;&amp; npm run build &amp;&amp; npx cap sync android
              </span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function InfoRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="py-2.5 flex flex-wrap items-center justify-between gap-2">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd
        className={`text-slate-900 dark:text-white font-medium break-all text-right ${
          mono ? 'font-mono text-xs' : ''
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
