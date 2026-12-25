import { ArrowRight } from 'lucide-react';
import { FUTURE_EXPANSION_DOMAINS, PLATFORM_CONFIG } from '../config/platform.config';
import { toolRegistry } from '../core/registry/toolRegistry';
import { Button } from '../shared/components/Button';
import { SectionHeader } from '../shared/components/SectionHeader';
import { Surface } from '../shared/components/Surface';
import type { RoutePath } from '../types/platform';

interface AboutPageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

const ARCHITECTURE_LAYERS = [
  {
    layer: 'UI & Layout Shell',
    path: 'src/app/ · src/pages/ · src/shared/components/',
    role: 'Responsive navigation, Aura theme surfaces, accessible controls, error boundaries, and lazy route loading.',
  },
  {
    layer: 'Versioned Configuration',
    path: 'src/config/ · src/types/',
    role: 'Central platform metadata, feature flags, route map, navigation links, and future locale catalogs.',
  },
  {
    layer: 'Registry & Plugin Core',
    path: 'src/core/registry/ · src/core/plugins/',
    role: 'Single tool registry with duplicate ID and route collision checks plus API-versioned plugin loading.',
  },
  {
    layer: 'Isolated Tool Modules',
    path: 'src/tools/<tool-slug>/',
    role: 'Each module separates config, validation, engine contract, lazy view, and module entry export.',
  },
  {
    layer: 'Processing & Storage Adapters',
    path: 'src/core/processing/ · src/core/storage/',
    role: 'Shared file validation, unit formatting, worker-ready engine interfaces, and schema-checked browser storage.',
  },
];

export default function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
      <SectionHeader
        indexLabel="About NOVA"
        title="A modular platform built for privacy and clarity"
        description="NOVA PIXEL STUDIO pairs a focused, on-device Android app with a modular web platform where every image tool runs locally inside your browser."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Platform v{PLATFORM_CONFIG.platformVersion}
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Real local tools</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            All five core modules perform real browser-side Canvas resizing, compression, conversion,
            passport framing, and batch ZIP export without simulated processing or uploads.
          </p>
        </div>
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {toolRegistry.size()} active tools
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Plugin-ready</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            New utilities register through registerToolPlugin() under Plugin API v
            {PLATFORM_CONFIG.pluginApiVersion} without rewriting the shell.
          </p>
        </div>
        <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Local-first</p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Private by default</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Self-hosted WOFF2 typography, zero analytics trackers, zero cloud photo uploads, and
            strict browser-local workspace state.
          </p>
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Layered Architecture
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {ARCHITECTURE_LAYERS.map((item) => (
            <div
              key={item.layer}
              className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start"
            >
              <div className="md:col-span-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.layer}</h3>
                <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                  {item.path}
                </p>
              </div>
              <p className="md:col-span-8 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.role}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          Planned Extension Areas
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FUTURE_EXPANSION_DOMAINS.map((domain) => (
            <Surface key={domain.id} padding="md" className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{domain.title}</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {domain.enabled ? 'Enabled' : 'Planned'}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {domain.summary}
              </p>
            </Surface>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => onNavigate('/tools')}>
          Explore Tools
          <ArrowRight className="w-4 h-4" />
        </Button>
        <Button variant="secondary" onClick={() => onNavigate('/android')}>
          Android App
        </Button>
      </div>
    </div>
  );
}
