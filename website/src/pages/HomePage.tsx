import { ArrowRight, Layers, Lock, Plug, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { FUTURE_EXPANSION_DOMAINS, PLATFORM_CONFIG } from '../config/platform.config';
import { toolRegistry } from '../core/registry/toolRegistry';
import { Button } from '../shared/components/Button';
import { SectionHeader } from '../shared/components/SectionHeader';
import { Surface } from '../shared/components/Surface';
import { ToolCard } from '../shared/components/ToolCard';
import type { RoutePath } from '../types/platform';

interface HomePageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

const ARCHITECTURE_PILLARS = [
  {
    title: 'Central Tool Registry',
    body: 'Every tool is discovered dynamically from a single registry so new modules appear in navigation, filters, and routing automatically.',
    icon: Layers,
  },
  {
    title: 'Isolated Modules',
    body: 'Each tool keeps its own config schema, validation logic, engine service contract, and lazy-loaded view bundle under src/tools/.',
    icon: ShieldCheck,
  },
  {
    title: 'Plugin Loader',
    body: 'API-versioned plugin registration validates duplicate IDs and route collisions before mounting any first-party or future module.',
    icon: Plug,
  },
  {
    title: 'Local-First Storage',
    body: 'Preferences and recent tool activity remain inside browser localStorage with zero cloud uploads, accounts, or tracking scripts.',
    icon: Lock,
  },
];

function AspectRatioFrameVisual() {
  return (
    <div
      className="relative rounded-2xl aura-glass border border-slate-200/80 dark:border-slate-800/80 p-6 sm:p-8"
      aria-hidden="true"
    >
      <svg viewBox="0 0 360 280" className="w-full h-auto" fill="none">
        <rect
          x="12"
          y="12"
          width="336"
          height="256"
          rx="14"
          className="stroke-slate-200 dark:stroke-slate-700"
          strokeWidth="1.5"
        />
        <line
          x1="12"
          y1="97"
          x2="348"
          y2="97"
          className="stroke-slate-200/80 dark:stroke-slate-800"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1="12"
          y1="183"
          x2="348"
          y2="183"
          className="stroke-slate-200/80 dark:stroke-slate-800"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1="124"
          y1="12"
          x2="124"
          y2="268"
          className="stroke-slate-200/80 dark:stroke-slate-800"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1="236"
          y1="12"
          x2="236"
          y2="268"
          className="stroke-slate-200/80 dark:stroke-slate-800"
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        <rect
          x="48"
          y="40"
          width="264"
          height="198"
          rx="10"
          className="fill-blue-50/70 dark:fill-blue-950/40 stroke-[#2563EB]"
          strokeWidth="1.75"
        />
        <rect
          x="92"
          y="68"
          width="176"
          height="142"
          rx="8"
          className="fill-white/75 dark:fill-slate-900/60 stroke-[#60A5FA]"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <rect
          x="138"
          y="96"
          width="84"
          height="84"
          rx="6"
          className="fill-[#2563EB]/12 dark:fill-[#60A5FA]/15 stroke-[#2563EB]"
          strokeWidth="1.5"
        />
        <path
          d="M168 138H192M180 126V150"
          className="stroke-[#2563EB] dark:stroke-[#60A5FA]"
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        <circle cx="48" cy="40" r="4" fill="#2563EB" />
        <circle cx="312" cy="40" r="4" fill="#2563EB" />
        <circle cx="48" cy="238" r="4" fill="#2563EB" />
        <circle cx="312" cy="238" r="4" fill="#2563EB" />
      </svg>

      <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
        <span>4:3 · 1:1 · 35×45 mm</span>
        <span>Max 8,192 px · Local</span>
      </div>
    </div>
  );
}

export default function HomePage({ onNavigate }: HomePageProps) {
  const tools = toolRegistry.listMetadata();
  const [iconError, setIconError] = useState(false);

  return (
    <div className="w-full">
      <section className="aura-hero-field border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#2563EB] dark:text-[#60A5FA]">
                Modular web platform · Local browser processing
              </p>
              <h1
                className="font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)' }}
              >
                Built for exact, private image workflows.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Resize, compress, convert, frame passport photos, and process batch queues directly
                in your browser with zero uploads — powered by a modular tool registry and local
                storage alongside our Android companion app.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={() => onNavigate('/tools')}>
                  Explore Tools
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button variant="secondary" size="lg" onClick={() => onNavigate('/android')}>
                  Android App
                </Button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Platform v{PLATFORM_CONFIG.platformVersion} · {tools.length} active browser tools ·
                Zero cloud photo uploads
              </p>
            </div>

            <div className="lg:col-span-5">
              <AspectRatioFrameVisual />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHeader
          indexLabel="01 · Tool Modules"
          title="Registered Studio Tools"
          description="Each tool ships as an isolated, lazy-loaded module with its own configuration schema, validation rules, and engine contract."
          action={
            <Button variant="secondary" size="sm" onClick={() => onNavigate('/tools')}>
              View all tools
            </Button>
          }
        />

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools.map((tool, index) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              onOpen={onNavigate}
              featured={index === 0}
            />
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <SectionHeader
            indexLabel="02 · Architecture"
            title="Designed for long-term expansion"
            description="UI, configuration, registry logic, processing contracts, and browser storage live in clean, independent layers."
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('/about')}>
                Read architecture
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            }
          />

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {ARCHITECTURE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <Icon className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" strokeWidth={1.75} />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pillar.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHeader
          indexLabel="03 · Future Readiness"
          title="Extension points without rewrites"
          description="Feature flags and typed plugin contracts reserve space for future capabilities without shipping unused bloat today."
        />

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FUTURE_EXPANSION_DOMAINS.map((domain) => (
            <Surface key={domain.id} padding="md" className="flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {domain.enabled ? 'Active contract' : 'Planned extension'}
                </p>
                <h3 className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">
                  {domain.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {domain.summary}
                </p>
              </div>
              <p className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-mono text-slate-500 dark:text-slate-400 break-words">
                {domain.extensionPoint}
              </p>
            </Surface>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-24">
        <Surface padding="lg" glass className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {!iconError ? (
              <img
                src="/brand/app-icon-512x512.png"
                alt="NOVA PIXEL STUDIO Android app icon"
                width={80}
                height={80}
                referrerPolicy="no-referrer"
                onError={() => setIconError(true)}
                className="w-20 h-20 rounded-2xl border border-slate-200 dark:border-slate-700 shrink-0 object-cover"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#2563EB] text-white font-bold flex items-center justify-center shrink-0">
                NOVA
              </div>
            )}
            <div className="space-y-1.5 max-w-xl">
              <p className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
                Android companion · Android 8.0+ (API 26)
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                NOVA PIXEL STUDIO for Android
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                On-device image resizing, compression, format conversion, and MediaStore gallery
                saving. Planned Google Play launch target: {PLATFORM_CONFIG.brand.targetPlayLaunch}.
              </p>
            </div>
          </div>
          <Button variant="primary" onClick={() => onNavigate('/android')}>
            Android details
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Surface>
      </section>
    </div>
  );
}
