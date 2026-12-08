import { CATEGORIES, resolveCategoryId } from '../src/data/categories.ts';

const SITE = 'FactInfoLive';
const DEFAULT_DESC =
  'Authentic global news coverage, real-time sports fixtures, scientific discoveries and verified intelligence.';

const EDITORIAL: Record<string, { title: string; description: string }> = {
  'latest-news': { title: 'Latest News', description: 'Chronological wire reporting from named public news feeds, with a link to the original source on every story.' },
  blogs: { title: 'Blogs & Essays', description: 'Original essays and analyses from the FactInfoLive editorial desk.' },
  'quick-summaries': { title: 'Quick Summaries', description: '30-second verified summaries with key takeaways and what remains uncertain.' },
  'deep-explainers': { title: 'Deep Explainers', description: 'In-depth explainers on complex geopolitical, scientific and economic subjects.' },
  'research-studies': { title: 'Research & Studies', description: 'Plain-language coverage of peer-reviewed research and studies.' },
  'sports-analysis': { title: 'Sports Analysis', description: 'Match analysis and sports commentary based on confirmed results.' },
  'opinion-editorial': { title: 'Opinion & Editorial', description: 'Clearly labelled opinion and editorial pieces.' },
  'fact-checks': { title: 'Fact Checks', description: 'Independent verification of viral claims, policy statements and misconceptions.' },
  'guides-faqs': { title: 'Guides & FAQs', description: 'Practical guides and answers to common questions.' },
};

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  type: 'website' | 'article';
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function pageMetaFor(
  pathname: string,
  getArticle?: (slug: string) => { title: string; subtitle?: string; content?: string } | undefined | null
): PageMeta {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const seg = clean.replace(/^\//, '').toLowerCase();
  const home: PageMeta = {
    title: `${SITE} – Global News, Live Sports & Science Intelligence`,
    description: DEFAULT_DESC,
    path: '/',
    type: 'website',
  };
  if (!seg) return home;
  if (EDITORIAL[seg]) {
    return { title: `${EDITORIAL[seg].title} – ${SITE}`, description: EDITORIAL[seg].description, path: `/${seg}`, type: 'website' };
  }
  const id = resolveCategoryId(seg);
  if (id && id !== 'home') {
    const def = CATEGORIES.find((c) => c.id === id)!;
    return { title: `${def.name} – ${SITE}`, description: def.description, path: `/${def.slug}`, type: 'website' };
  }
  const m = seg.match(/^article\/([^/]+)$/);
  if (m && getArticle) {
    const art = getArticle(m[1]);
    if (art) {
      const desc = (art.subtitle || art.content || DEFAULT_DESC).replace(/\s+/g, ' ').slice(0, 200);
      return { title: `${art.title} – ${SITE}`, description: desc, path: `/article/${m[1]}`, type: 'article' };
    }
  }
  return home;
}

/** Rewrites the static <head> of index.html with page specific title / description / canonical / OG tags. */
export function injectHead(html: string, meta: PageMeta, baseUrl: string): string {
  const url = `${baseUrl}${meta.path === '/' ? '/' : meta.path}`;
  const t = esc(meta.title);
  const d = esc(meta.description);
  let out = html
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:type" content=")[^"]*(")/, `$1${meta.type}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${d}$2`);
  out = out.replace(
    '</head>',
    `    <link rel="canonical" href="${esc(url)}" />\n    <meta property="og:url" content="${esc(url)}" />\n  </head>`
  );
  return out;
}
