import { useCallback, useEffect, useState } from 'react';

export type AppRoute = '/' | '/solo' | '/brawl' | '/pvp';

const VALID_ROUTES = new Set<string>(['/', '/solo', '/brawl', '/pvp']);

export function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  if (VALID_ROUTES.has(cleaned)) {
    return cleaned as AppRoute;
  }
  return '/';
}

export function getCurrentRoute(): AppRoute {
  if (typeof window === 'undefined') return '/';
  return normalizeRoute(window.location.pathname);
}

/**
 * Lightweight zero-dependency History API router for Chess Maxx.
 * Supports direct URL entry (`/`, `/solo`, `/brawl`, `/pvp`), safe fallback to `/`,
 * preserves query params on `/pvp?room=...`, and handles browser Back/Forward navigation.
 */
export function useAppRoute() {
  const [route, setRoute] = useState<AppRoute>(() => getCurrentRoute());

  // Normalize any unknown path to `/` cleanly on first load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = window.location.pathname;
    const norm = normalizeRoute(raw);
    if (raw !== norm) {
      window.history.replaceState({ route: norm }, '', norm);
    }
  }, []);

  const pushRoute = useCallback((next: AppRoute, replace = false) => {
    if (typeof window !== 'undefined') {
      const targetUrl =
        next === '/pvp' && window.location.pathname === '/pvp' && window.location.search
          ? `${next}${window.location.search}`
          : next;
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (currentFull !== targetUrl) {
        if (replace) {
          window.history.replaceState({ route: next }, '', targetUrl);
        } else {
          window.history.pushState({ route: next }, '', targetUrl);
        }
      }
    }
    setRoute(next);
  }, []);

  return { route, setRoute, pushRoute };
}
