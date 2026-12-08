import { useEffect } from 'react';

const SITE = 'FactInfoLive';

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/** Keeps <title>, description, canonical, Open Graph and Twitter tags in sync with the current view (client-side navigation). */
export function usePageMeta(opts: { title?: string; description?: string; path: string; type?: 'website' | 'article' }) {
  const { title, description, path, type = 'website' } = opts;
  useEffect(() => {
    const fullTitle = title ? `${title} – ${SITE}` : `${SITE} – Global News, Live Sports & Science Intelligence`;
    const desc =
      (description || 'Authentic global news coverage, real-time sports fixtures, scientific discoveries and verified intelligence.').slice(0, 300);
    const url = `${window.location.origin}${path === '/' ? '/' : path}`;
    document.title = fullTitle;
    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', desc);
    setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    setMeta('meta[property="og:type"]', 'property', 'og:type', type);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', desc);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
  }, [title, description, path, type]);
}
