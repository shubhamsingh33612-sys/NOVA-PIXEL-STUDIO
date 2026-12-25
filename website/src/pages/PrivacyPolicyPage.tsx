import { getWorkspaceStorageKey } from '../core/storage/workspaceStorage';
import { Button } from '../shared/components/Button';
import { SectionHeader } from '../shared/components/SectionHeader';
import { Surface } from '../shared/components/Surface';
import type { RoutePath } from '../types/platform';

interface PrivacyPolicyPageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

export default function PrivacyPolicyPage({ onNavigate }: PrivacyPolicyPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <SectionHeader
        indexLabel="Privacy"
        title="Privacy Policy"
        description="Plain-language summary of how the NOVA PIXEL STUDIO website processes images locally and handles browser storage, typography, and optional network checks."
      />

      <div className="space-y-6">
        <Surface padding="lg" className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            1. Local Image Processing & Browser Storage
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Images selected in all five browser tools are decoded, processed via HTML5 Canvas, and
            packaged for download (including batch ZIP archives) strictly inside your browser
            memory—never uploaded to a server. Only your Aura theme choice and recently opened tool
            IDs are stored locally in browser{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
              localStorage
            </code>{' '}
            under the key{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
              {getWorkspaceStorageKey()}
            </code>
            . You can clear this anytime on the My Workspace page.
          </p>
        </Surface>

        <Surface padding="lg" className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            2. No Analytics, Ads, or Tracking Cookies
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            This website includes no advertising SDKs, no third-party analytics scripts, no session
            replays, and no user account system.
          </p>
        </Surface>

        <Surface padding="lg" className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            3. Self-Hosted Fonts
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            DM Sans, Plus Jakarta Sans, and JetBrains Mono are served locally as WOFF2 files bundled
            with the website (under SIL OFL 1.1). Visiting this site makes zero requests to Google
            Fonts servers.
          </p>
        </Surface>

        <Surface padding="lg" className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            4. Optional Network Activity
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            By default, this website makes no external API requests. If a deployment explicitly sets{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
              VITE_APK_MANIFEST_URL
            </code>{' '}
            to an HTTPS endpoint, clicking “Check release manifest” on the Android App page sends a
            direct read-only request to that HTTPS URL.
          </p>
        </Surface>

        <Surface padding="lg" className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            5. Android Companion App
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            The separate NOVA PIXEL STUDIO Android application follows its own privacy policy
            covering Android backup disabled (allowBackup=&quot;false&quot;), cleartext HTTP blocked
            via network security config, MediaStore gallery saving, and separation between the
            regular APK build and the Google Play AAB build. Legal contact and publisher placeholders
            will be finalized prior to Google Play publication.
          </p>
        </Surface>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => onNavigate('/workspace')}>
          Manage local workspace
        </Button>
        <Button variant="ghost" onClick={() => onNavigate('/android')}>
          Android App details
        </Button>
      </div>
    </div>
  );
}
