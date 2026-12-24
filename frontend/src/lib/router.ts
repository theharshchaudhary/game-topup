import { useEffect, useSyncExternalStore } from 'react';

/** The path the server rendered, before any old-style link was upgraded. */
export const servedPath = window.location.pathname.replace(/\/+$/, '') || '/';

/** Links from before the store had real URLs (`/#/game/x`) keep working. */
function upgradeHashUrl(): void {
  if (window.location.hash.startsWith('#/')) {
    window.history.replaceState(null, '', window.location.hash.slice(1));
  }
}
upgradeHashUrl();

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Current path without a trailing slash; the homepage is '/'. */
function currentPath(): string {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

export function usePath(): string {
  return useSyncExternalStore(subscribe, currentPath);
}

export function navigate(to: string): void {
  if (to !== window.location.pathname + window.location.search) window.history.pushState(null, '', to);
  notify();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/**
 * Handles clicks on ordinary <a href="/..."> links without a page load. Works for
 * links written by the admin in settings and content pages too.
 */
export function useLinkNavigation(): void {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element).closest?.('a');
      if (!link || link.target || link.hasAttribute('download') || link.origin !== window.location.origin) return;
      // Files such as /sitemap.xml come from the server.
      if (/\.\w+$/.test(link.pathname) || (link.hash && link.pathname === window.location.pathname)) return;
      e.preventDefault();
      navigate(link.pathname + link.search);
    };
    const onPop = () => {
      upgradeHashUrl();
      notify();
    };
    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPop);
    };
  }, []);
}
