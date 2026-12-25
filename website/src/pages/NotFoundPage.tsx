import { Button } from '../shared/components/Button';
import { Surface } from '../shared/components/Surface';
import type { RoutePath } from '../types/platform';

interface NotFoundPageProps {
  readonly onNavigate: (route: RoutePath) => void;
}

export default function NotFoundPage({ onNavigate }: NotFoundPageProps) {
  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-24">
      <Surface padding="lg" className="text-center space-y-5">
        <p className="text-xs font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA]">404</p>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Page not found</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          The route you requested does not exist in the NOVA PIXEL STUDIO platform router.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button onClick={() => onNavigate('/')}>Return home</Button>
          <Button variant="secondary" onClick={() => onNavigate('/tools')}>
            Browse all tools
          </Button>
        </div>
      </Surface>
    </div>
  );
}
