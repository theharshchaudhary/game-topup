import { useEffect, useRef } from 'react';
import { api } from './api';
import { servedPath } from './router';
import type { SeoData } from './types';

function setTag(selector: string, create: () => HTMLElement, attr: string, value: string): void {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!value) {
    el?.remove();
    return;
  }
  if (!el) {
    el = create();
    document.head.append(el);
  }
  el.setAttribute(attr, value);
}

function setMeta(kind: 'name' | 'property', key: string, value: string): void {
  setTag(
    `meta[${kind}="${key}"]`,
    () => {
      const meta = document.createElement('meta');
      meta.setAttribute(kind, key);
      return meta;
    },
    'content',
    value
  );
}

function apply(seo: SeoData): void {
  document.title = seo.title;
  setMeta('name', 'description', seo.description);
  setMeta('name', 'robots', seo.robots);
  setMeta('property', 'og:title', seo.title);
  setMeta('property', 'og:description', seo.description);
  setMeta('property', 'og:type', seo.type);
  setMeta('property', 'og:url', seo.canonical);
  setMeta('property', 'og:image', seo.image);
  setTag(
    'link[rel="canonical"]',
    () => {
      const link = document.createElement('link');
      link.rel = 'canonical';
      return link;
    },
    'href',
    seo.canonical
  );
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach((s) => s.remove());
  for (const data of seo.jsonLd) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.append(script);
  }
}

/** Keeps the page metadata in step with navigation. The server already filled in the first page. */
export function useSeo(path: string): void {
  const served = useRef(document.getElementById('boot') ? servedPath : null);
  useEffect(() => {
    if (served.current === path) return;
    served.current = null;
    let current = true;
    api.seo(path).then(
      (seo) => current && apply(seo),
      () => undefined // Metadata is not worth interrupting the visitor for.
    );
    return () => {
      current = false;
    };
  }, [path]);
}
