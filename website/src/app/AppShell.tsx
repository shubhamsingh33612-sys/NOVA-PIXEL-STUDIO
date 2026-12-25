import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { toolRegistry } from '../core/registry/toolRegistry';
import { ErrorBoundary } from '../shared/components/ErrorBoundary';
import { LoadingFallback } from '../shared/components/LoadingFallback';
import type { RoutePath } from '../types/platform';
import { useHashRouter } from './hooks/useHashRouter';
import { Footer } from './layout/Footer';
import { Header } from './layout/Header';
import { MobileNavDrawer } from './layout/MobileNavDrawer';
import { usePlatform } from './providers/PlatformProvider';

const HomePage = lazy(() => import('../pages/HomePage'));
const AllToolsPage = lazy(() => import('../pages/AllToolsPage'));
const WorkspacePage = lazy(() => import('../pages/WorkspacePage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const HelpSupportPage = lazy(() => import('../pages/HelpSupportPage'));
const PrivacyPolicyPage = lazy(() => import('../pages/PrivacyPolicyPage'));
const AndroidAppPage = lazy(() => import('../pages/AndroidAppPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

export function AppShell() {
  const { route, isUnknown, navigate } = useHashRouter();
  const { theme, setTheme, recordToolVisit } = usePlatform();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const activeToolModule = isUnknown ? undefined : toolRegistry.getDefinitionByRoute(route);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [route]);

  useEffect(() => {
    if (activeToolModule) {
      recordToolVisit(activeToolModule.metadata.id);
    }
  }, [activeToolModule, recordToolVisit]);

  const handleNavigate = (nextRoute: RoutePath) => {
    setIsMobileMenuOpen(false);
    navigate(nextRoute);
  };

  let view: ReactNode;
  if (isUnknown) {
    view = <NotFoundPage onNavigate={handleNavigate} />;
  } else if (activeToolModule) {
    const ToolComponent = activeToolModule.component;
    const relatedTools = toolRegistry.getRelatedTools(activeToolModule.metadata);
    view = (
      <ToolComponent
        tool={activeToolModule.metadata}
        relatedTools={relatedTools}
        onNavigate={handleNavigate}
      />
    );
  } else {
    switch (route) {
      case '/':
        view = <HomePage onNavigate={handleNavigate} />;
        break;
      case '/tools':
        view = <AllToolsPage onNavigate={handleNavigate} />;
        break;
      case '/workspace':
        view = <WorkspacePage onNavigate={handleNavigate} />;
        break;
      case '/about':
        view = <AboutPage onNavigate={handleNavigate} />;
        break;
      case '/help':
        view = <HelpSupportPage onNavigate={handleNavigate} />;
        break;
      case '/privacy':
        view = <PrivacyPolicyPage onNavigate={handleNavigate} />;
        break;
      case '/android':
        view = <AndroidAppPage onNavigate={handleNavigate} />;
        break;
      default:
        view = <NotFoundPage onNavigate={handleNavigate} />;
        break;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#2563EB] focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>
      <Header
        currentRoute={route}
        isUnknownRoute={isUnknown}
        isMobileMenuOpen={isMobileMenuOpen}
        onNavigate={handleNavigate}
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
      />
      <MobileNavDrawer
        isOpen={isMobileMenuOpen}
        currentRoute={route}
        isUnknownRoute={isUnknown}
        theme={theme}
        onThemeChange={setTheme}
        onNavigate={handleNavigate}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 w-full focus:outline-none">
        <ErrorBoundary resetKey={`${route}:${String(isUnknown)}`}>
          <Suspense fallback={<LoadingFallback />}>{view}</Suspense>
        </ErrorBoundary>
      </main>

      <Footer theme={theme} onThemeChange={setTheme} onNavigate={handleNavigate} />
    </div>
  );
}
