import { useCallback, useEffect, useState } from 'react';
import { ROUTES, isKnownRoute } from '../../config/routes';
import type { RoutePath } from '../../types/platform';

function readHashRoute(): { route: RoutePath; isUnknown: boolean } {
  if (typeof window === 'undefined') {
    return { route: '/', isUnknown: false };
  }
  const rawHash = window.location.hash.replace(/^#/, '');
  if (!rawHash || rawHash === '/') {
    return { route: '/', isUnknown: false };
  }
  const cleaned = rawHash.split('?')[0].replace(/\/+$/, '') || '/';
  if (isKnownRoute(cleaned)) {
    return { route: cleaned, isUnknown: false };
  }
  return { route: '/', isUnknown: true };
}

export function useHashRouter() {
  const [state, setState] = useState<{ route: RoutePath; isUnknown: boolean }>(() =>
    readHashRoute()
  );

  useEffect(() => {
    const handleHashChange = () => {
      setState(readHashRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (state.isUnknown) {
      document.title = 'Page not found — NOVA PIXEL STUDIO';
      return;
    }
    const meta = ROUTES[state.route];
    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute('content', meta.description);
    }
  }, [state]);

  const navigate = useCallback((nextRoute: RoutePath) => {
    const targetHash = `#${nextRoute}`;
    if (window.location.hash === targetHash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setState({ route: nextRoute, isUnknown: false });
      return;
    }
    window.location.hash = targetHash;
  }, []);

  return {
    route: state.route,
    isUnknown: state.isUnknown,
    navigate,
  };
}
