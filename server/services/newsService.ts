import crypto from 'crypto';
import { XMLParser } from 'fast-xml-parser';
import { memoryCache } from './cache.ts';
import { NewsItem } from './types.ts';
import { CATEGORIES, resolveCategoryId } from '../../src/data/categories.ts';
import { classifyArticle, isSportsCategory, sectionToCategory } from './categoryClassifier.ts';
import { NEWS_FEEDS, FeedSpec, GDELT_QUERY } from './newsFeeds.ts';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
});

const MAX_ITEM_AGE_MS = 14 * 24 * 60 * 60 * 1000; // never show stale feed items as "latest"
const DEFAULT_TIMEOUT_MS = 5000;
const FETCH_CONCURRENCY = 16;

/**
 * Backwards compatible helper: map any id / slug / legacy name to a REAL categories.ts id.
 * Unknown input now maps to 'world' only when explicitly asked for a fallback; callers that need to
 * know whether a category exists should use resolveCategoryId() directly.
 */
export function normalizeCategory(cat: string): string {
  return resolveCategoryId(cat) || sectionToCategory(cat) || 'world';
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => safeFromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d) => safeFromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function safeFromCodePoint(cp: number): string {
  try {
    return String.fromCodePoint(cp);
  } catch {
    return '';
  }
}

function cleanHtml(html?: string): string {
  if (!html) return '';
  return decodeEntities(String(html).replace(/<[^>]*>?/gm, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function textOf(v: any): string {
  if (v === undefined || v === null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (Array.isArray(v)) return textOf(v[0]);
  if (typeof v === 'object') return textOf(v['#text'] ?? v['@_term'] ?? '');
  return '';
}

function linkOf(item: any): string {
  const l = item.link;
  if (typeof l === 'string' && l) return l.trim();
  if (Array.isArray(l)) {
    const alt = l.find((x: any) => x?.['@_rel'] === 'alternate') || l.find((x: any) => x?.['@_href']) || l[0];
    if (alt) return typeof alt === 'string' ? alt : alt['@_href'] || textOf(alt);
  } else if (l && typeof l === 'object') {
    return l['@_href'] || textOf(l);
  }
  const orig = textOf(item['feedburner:origLink']);
  if (orig) return orig;
  const guid = textOf(item.guid);
  if (/^https?:\/\//.test(guid)) return guid;
  return '';
}

function tagsOf(item: any): string[] {
  const raw = item.category ?? item['dc:subject'];
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return Array.from(new Set(arr.map((c: any) => cleanHtml(textOf(c))).filter((t: string) => t && t.length < 60))).slice(0, 8);
}

function normalizeImageUrl(raw: string, base: string): string {
  const u = decodeEntities((raw || '').trim());
  if (!u || u.startsWith('data:')) return '';
  try {
    const abs = new URL(u.startsWith('//') ? 'https:' + u : u, base || undefined);
    if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return '';
    if (abs.protocol === 'http:') abs.protocol = 'https:'; // avoid mixed-content blocking
    return abs.toString();
  } catch {
    return '';
  }
}

/** First image found in the item: media:content/thumbnail (single, array or media:group), enclosure, then <img> inside the HTML body. */
function imageOf(item: any, pageUrl: string): string {
  const urlFrom = (v: any): string => {
    if (!v) return '';
    for (const e of Array.isArray(v) ? v : [v]) {
      const type = String(e?.['@_type'] || e?.['@_medium'] || '');
      if (type && !/image/i.test(type) && /video|audio|application/i.test(type)) continue;
      const url = e?.['@_url'] || e?.['@_href'];
      if (url) return url;
    }
    return '';
  };
  const group = item['media:group'];
  const candidates = [
    urlFrom(item['media:content']),
    urlFrom(item['media:thumbnail']),
    group ? urlFrom(group['media:content']) || urlFrom(group['media:thumbnail']) : '',
    urlFrom(item.enclosure),
    urlFrom(item['itunes:image']),
  ];
  for (const c of candidates) {
    const n = normalizeImageUrl(c, pageUrl);
    if (n) return n;
  }
  const html = [item['content:encoded'], item.description, item.content, item.summary].map(textOf).join(' ');
  const m = html.match(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/i);
  return m ? normalizeImageUrl(m[1], pageUrl) : '';
}

function safeDateIso(raw: any): string | null {
  const str = textOf(raw);
  if (!str) return null;
  const d = new Date(str);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}

export interface FeedHealth {
  url: string;
  publisher: string;
  hint: string;
  ok: boolean;
  items: number;
  httpStatus?: number;
  error?: string;
  ms: number;
  checkedAt: string;
}

const STOPWORDS = new Set(
  (
    'about after again against also amid been before being between both could does doing down during each first from have having here into just like made make more most much must only other over said says should since some still such than that their them then there these they this those through under until upon very want well were what when where which while who whom will with would your year years new news live latest today video watch'
  ).split(' ')
);

const BREAKING_RE = /^(?:breaking|just in|urgent|flash)\b|\bbreaking(?: news)?\s*[:\-–]|\blive(?: updates?| blog)?\s*[:\-–]/i;

function titleTokens(title: string): string[] {
  const toks = title.toLowerCase().match(/[a-z][a-z'-]{3,}/g) || [];
  return Array.from(new Set(toks.filter((t) => !STOPWORDS.has(t))));
}

// How "specific" a category assignment is when two copies of the same story are merged.
function specificity(cat: string): number {
  if (cat === 'world') return 0;
  if (cat === 'sports') return 1;
  return 2;
}

function mergeDuplicate(a: NewsItem, b: NewsItem): NewsItem {
  const keep = specificity(b.category) > specificity(a.category) ? b : a;
  const other = keep === a ? b : a;
  const cats = Array.from(new Set([...(keep.categories || [keep.category]), ...(other.categories || [other.category])]));
  return {
    ...keep,
    imageUrl: keep.imageUrl || other.imageUrl,
    categories: [keep.category, ...cats.filter((c) => c !== keep.category)].slice(0, 6),
    tags: Array.from(new Set([...(keep.tags || []), ...(other.tags || [])])).slice(0, 10),
  };
}

export function itemMatchesCategory(item: NewsItem, id: string): boolean {
  if (id === 'sports') return (item.categories || [item.category]).some(isSportsCategory);
  return item.category === id || (item.categories || []).includes(id);
}

export class NewsService {
  private lastFetchTime: number = 0;
  private readonly CACHE_KEY = 'all_normalized_news';
  private readonly CACHE_TTL = 300; // 5 minutes
  private inflight: Promise<NewsItem[]> | null = null;
  private lastGood: NewsItem[] = [];
  private feedHealth: Map<string, FeedHealth> = new Map();

  private record(spec: { url: string; publisher: string; hint: string }, h: Partial<FeedHealth>) {
    this.feedHealth.set(spec.url, {
      url: spec.url,
      publisher: spec.publisher,
      hint: spec.hint,
      ok: false,
      items: 0,
      ms: 0,
      checkedAt: new Date().toISOString(),
      ...h,
    });
  }

  async fetchRssFeed(spec: FeedSpec): Promise<NewsItem[]> {
    const started = Date.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), spec.timeoutMs || DEFAULT_TIMEOUT_MS);

      const response = await fetch(spec.url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'FactInfoLive-IntelligencePlatform/1.0 (https://factinfolive.org; news-bot@factinfolive.org)',
          Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.5',
        },
      });

      if (!response.ok) {
        clearTimeout(timeoutId);
        this.record(spec, { ok: false, httpStatus: response.status, error: `HTTP ${response.status}`, ms: Date.now() - started });
        return [];
      }

      const xmlText = await response.text();
      clearTimeout(timeoutId);
      const parsed = xmlParser.parse(xmlText);
      const items = parsed?.rss?.channel?.item || parsed?.['rdf:RDF']?.item || parsed?.feed?.entry || [];
      const itemArray = Array.isArray(items) ? items : [items];

      const now = Date.now();
      const results: NewsItem[] = [];

      for (let i = 0; i < itemArray.length && results.length < 30; i++) {
        const item = itemArray[i];
        if (!item || !item.title) continue;

        const title = cleanHtml(textOf(item.title));
        if (!title) continue;
        if (spec.filter && !spec.filter.test(title)) continue;

        const rawDesc = item.description ?? item.summary ?? item['content:encoded'] ?? item.content ?? '';
        const summary = cleanHtml(textOf(rawDesc)).slice(0, 320);
        const itemUrl = linkOf(item);
        if (!itemUrl) continue;

        let pubDate = safeDateIso(item.pubDate ?? item.published ?? item.updated ?? item['dc:date']) || new Date().toISOString();
        const ts = new Date(pubDate).getTime();
        if (now - ts > MAX_ITEM_AGE_MS) continue;
        if (ts > now + 6 * 60 * 60 * 1000) pubDate = new Date(now).toISOString();

        const tags = tagsOf(item);
        const section = tags.find((t) => sectionToCategory(t) !== null);
        const { category, categories } = classifyArticle({ hint: spec.hint, section, title, summary, tags });

        const hashInput = `${itemUrl}::${title}::${pubDate}`;
        const id = 'rss-' + crypto.createHash('sha256').update(hashInput).digest('hex').slice(0, 20);
        const author = textOf(item['dc:creator']) || textOf(item.author?.name ?? item.author) || spec.publisher;

        results.push({
          id,
          title,
          summary: summary || title,
          publisher: spec.publisher,
          author,
          url: itemUrl,
          publishedAt: pubDate,
          retrievedAt: new Date().toISOString(),
          category,
          categories,
          subcategory: section || spec.hint,
          language: 'en',
          imageUrl: imageOf(item, itemUrl) || undefined,
          tags: [...tags.slice(0, 5), spec.publisher],
          isBreaking: false,
          isDeveloping: false,
          factCheckStatus: category === 'fact-checks' ? 'analysis' : 'verified',
          verificationDetails: `Retrieved via official ${spec.publisher} RSS syndication.`,
          sourceType: spec.sourceType || 'wire',
        });
      }

      this.record(spec, { ok: true, items: results.length, httpStatus: 200, ms: Date.now() - started });
      return results;
    } catch (err: any) {
      // Graceful fallback on network timeout/offline
      this.record(spec, { ok: false, error: err?.name === 'AbortError' ? 'timeout' : err?.message || 'fetch failed', ms: Date.now() - started });
      return [];
    }
  }

  async fetchGuardianApi(apiKey: string): Promise<NewsItem[]> {
    const spec = { url: 'https://content.guardianapis.com/search', publisher: 'The Guardian (API)', hint: 'world' };
    const started = Date.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

      const url = `https://content.guardianapis.com/search?api-key=${encodeURIComponent(apiKey)}&show-fields=headline,trailText,bodyText,thumbnail,byline&page-size=50&order-by=newest`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) {
        this.record(spec, { ok: false, httpStatus: res.status, error: `HTTP ${res.status}`, ms: Date.now() - started });
        return [];
      }

      const data = await res.json();
      const results = data.response?.results || [];

      const out: NewsItem[] = results.map((item: any) => {
        const title = item.fields?.headline || item.webTitle;
        const summary = cleanHtml(item.fields?.trailText || item.webTitle);
        const section = item.sectionName || item.sectionId;
        const { category, categories } = classifyArticle({
          hint: '',
          section: sectionToCategory(item.sectionName) || sectionToCategory(item.sectionId) ? section : undefined,
          title,
          summary,
          tags: [item.sectionName].filter(Boolean),
        });
        return {
          id: 'gdn-' + item.id.replace(/\//g, '-'),
          title,
          summary,
          content: cleanHtml(item.fields?.bodyText || '').slice(0, 1500),
          publisher: 'The Guardian',
          author: item.fields?.byline || 'The Guardian Staff',
          url: item.webUrl,
          publishedAt: item.webPublicationDate || new Date().toISOString(),
          retrievedAt: new Date().toISOString(),
          category,
          categories,
          subcategory: item.sectionName,
          language: 'en',
          imageUrl: item.fields?.thumbnail,
          imageAttribution: 'The Guardian Media Archive',
          tags: [item.sectionName, 'International'].filter(Boolean),
          isBreaking: false,
          isDeveloping: false,
          factCheckStatus: 'verified',
          verificationDetails: 'Authenticated via The Guardian Open Platform API.',
          sourceType: 'wire',
        } as NewsItem;
      });
      this.record(spec, { ok: true, items: out.length, httpStatus: 200, ms: Date.now() - started });
      return out;
    } catch (err: any) {
      this.record(spec, { ok: false, error: err?.name === 'AbortError' ? 'timeout' : err?.message || 'fetch failed', ms: Date.now() - started });
      return [];
    }
  }

  async fetchGdeltGlobal(): Promise<NewsItem[]> {
    const spec = { url: 'https://api.gdeltproject.org/api/v2/doc/doc', publisher: 'GDELT Global News Monitor', hint: 'world' };
    const started = Date.now();
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      // GDELT 2.0 Doc API (public open research platform)
      const url = `${spec.url}?query=${encodeURIComponent(GDELT_QUERY)}&mode=ArtList&maxrecords=75&sort=DateDesc&format=json`;

      const res = await fetch(url, { signal: controller.signal });
      const bodyText = await res.text();
      clearTimeout(timeoutId);

      if (!res.ok) {
        this.record(spec, { ok: false, httpStatus: res.status, error: `HTTP ${res.status}`, ms: Date.now() - started });
        return [];
      }

      const data = JSON.parse(bodyText);
      const articles: any[] = data.articles || [];
      const out: NewsItem[] = [];

      for (const a of articles) {
        if (!a?.url || !a?.title) continue;
        if (a.language && String(a.language).toLowerCase() !== 'english') continue;
        const title = cleanHtml(a.title);
        if (!title) continue;
        const seen = typeof a.seendate === 'string' ? a.seendate.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, '$1-$2-$3T$4:$5:$6Z') : '';
        const publishedAt = safeDateIso(seen) || new Date().toISOString();
        // GDELT only returns a title, so classify from the title (no feed-level category).
        const { category, categories } = classifyArticle({ hint: 'world', title, summary: '', tags: [] });
        out.push({
          id: 'gdelt-' + crypto.createHash('sha256').update(`${a.url}::${a.title}::${a.seendate || ''}`).digest('hex').slice(0, 20),
          title,
          summary: title,
          publisher: a.domain || 'GDELT Global News Monitor',
          url: a.url,
          publishedAt,
          retrievedAt: new Date().toISOString(),
          category,
          categories,
          language: 'en',
          imageUrl: a.socialimage || undefined,
          tags: ['GDELT Global Monitor', a.sourcecountry || 'International'],
          isBreaking: false,
          isDeveloping: true,
          factCheckStatus: 'developing',
          verificationDetails: 'Indexed through GDELT Project Global Database of Events, Language, and Tone.',
          sourceType: 'wire',
        });
      }
      this.record(spec, { ok: true, items: out.length, httpStatus: 200, ms: Date.now() - started });
      return out;
    } catch (err: any) {
      this.record(spec, { ok: false, error: err?.name === 'AbortError' ? 'timeout' : err?.message || 'fetch failed', ms: Date.now() - started });
      return [];
    }
  }

  /** Run async tasks with a small concurrency limit so ~100 feeds don't open 100 sockets at once. */
  private async runPool<T>(tasks: Array<() => Promise<T>>, limit: number): Promise<PromiseSettledResult<T>[]> {
    const results: PromiseSettledResult<T>[] = new Array(tasks.length);
    let next = 0;
    const worker = async () => {
      while (next < tasks.length) {
        const idx = next++;
        try {
          results[idx] = { status: 'fulfilled', value: await tasks[idx]() };
        } catch (reason) {
          results[idx] = { status: 'rejected', reason };
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
    return results;
  }

  private async refresh(): Promise<NewsItem[]> {
    const tasks: Array<() => Promise<NewsItem[]>> = NEWS_FEEDS.map((spec) => () => this.fetchRssFeed(spec));

    // Optional richer Guardian feed when an API key exists (RSS feeds above are always used too).
    const guardianKey = process.env.GUARDIAN_API_KEY;
    if (guardianKey && guardianKey.trim() !== '') {
      tasks.push(() => this.fetchGuardianApi(guardianKey.trim()));
    }
    tasks.push(() => this.fetchGdeltGlobal());

    const settled = await this.runPool(tasks, FETCH_CONCURRENCY);
    const combined: NewsItem[] = [];
    for (const res of settled) {
      if (res.status === 'fulfilled' && Array.isArray(res.value)) combined.push(...res.value);
    }

    // Newest first
    combined.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    // Deduplicate by URL or normalized title, MERGING category info so a story that is both in a
    // generic "world" feed and in a topical feed keeps the topical (more specific) category.
    const byKey = new Map<string, NewsItem>();
    const order: string[] = [];
    const keyOf = new Map<string, string>(); // alias key -> canonical key
    for (const item of combined) {
      const normTitle = item.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!normTitle) continue;
      const urlKey = item.url ? 'u:' + item.url.replace(/[?#].*$/, '').replace(/\/+$/, '') : '';
      const titleKey = 't:' + normTitle;
      const canonical = (urlKey && keyOf.get(urlKey)) || keyOf.get(titleKey);
      if (canonical) {
        byKey.set(canonical, mergeDuplicate(byKey.get(canonical)!, item));
        if (urlKey) keyOf.set(urlKey, canonical);
        keyOf.set(titleKey, canonical);
      } else {
        const key = urlKey || titleKey;
        byKey.set(key, item);
        order.push(key);
        if (urlKey) keyOf.set(urlKey, key);
        keyOf.set(titleKey, key);
      }
    }
    const deduplicated = order.map((k) => byKey.get(k)!).filter(Boolean);

    this.markBreaking(deduplicated);
    return deduplicated;
  }

  /** Token coverage: how many DISTINCT publishers carry each significant title word. */
  private tokenCoverage(items: NewsItem[], sinceMs: number): Map<string, Set<string>> {
    const cutoff = Date.now() - sinceMs;
    const coverage = new Map<string, Set<string>>();
    for (const item of items) {
      if (new Date(item.publishedAt).getTime() < cutoff) continue;
      for (const tok of titleTokens(item.title)) {
        if (!coverage.has(tok)) coverage.set(tok, new Set());
        coverage.get(tok)!.add(item.publisher);
      }
    }
    return coverage;
  }

  private trendScore(item: NewsItem, coverage: Map<string, Set<string>>): number {
    let score = 0;
    for (const tok of titleTokens(item.title)) {
      const pubs = coverage.get(tok)?.size || 0;
      if (pubs >= 3) score += pubs;
    }
    return score;
  }

  /**
   * Breaking = explicit "BREAKING"/"LIVE" label in the headline, a high-severity (orange/red) hazard alert,
   * or a story covered by 3+ independent publishers within the last 3 hours. Nothing is labelled
   * breaking just because it is new.
   */
  private markBreaking(items: NewsItem[]) {
    const threeHours = Date.now() - 3 * 60 * 60 * 1000;
    const coverage = this.tokenCoverage(items, 3 * 60 * 60 * 1000);
    let count = 0;
    for (const item of items) {
      const ts = new Date(item.publishedAt).getTime();
      if (ts < threeHours) continue;
      const labelled = BREAKING_RE.test(item.title);
      const hazard = item.category === 'weather' && /^(?:orange|red)\b/i.test(item.title);
      const covered = this.trendScore(item, coverage) >= 12;
      if ((labelled || hazard || covered) && count < 8) {
        item.isBreaking = true;
        count++;
      }
    }
  }

  async getAllNews(forceRefresh = false): Promise<NewsItem[]> {
    if (!forceRefresh) {
      const cached = memoryCache.get<NewsItem[]>(this.CACHE_KEY);
      if (cached && cached.length > 0) {
        return cached;
      }
    }

    if (!this.inflight) {
      this.inflight = this.refresh()
        .then((items) => {
          if (items.length > 0) {
            this.lastGood = items;
            this.lastFetchTime = Date.now();
            memoryCache.set(this.CACHE_KEY, items, this.CACHE_TTL);
            return items;
          }
          // Every feed failed (offline / blocked): keep serving the last REAL data instead of blanking the site.
          // Never invent placeholder articles.
          return this.lastGood;
        })
        .catch(() => this.lastGood)
        .finally(() => {
          this.inflight = null;
        });
    }
    return this.inflight;
  }

  async getTrending(limit = 30): Promise<NewsItem[]> {
    const all = await this.getAllNews();
    const window = 36 * 60 * 60 * 1000;
    const coverage = this.tokenCoverage(all, window);
    const cutoff = Date.now() - window;
    return all
      .filter((i) => new Date(i.publishedAt).getTime() >= cutoff)
      .map((item) => ({ item, score: this.trendScore(item, coverage) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || new Date(b.item.publishedAt).getTime() - new Date(a.item.publishedAt).getTime())
      .slice(0, limit)
      .map((x) => x.item);
  }

  /** Items for ANY categories.ts id, slug or legacy alias. Unknown categories return []. */
  async getNewsByCategory(category: string): Promise<NewsItem[]> {
    const all = await this.getAllNews();
    if (!category || category === 'all') return all;
    const id = resolveCategoryId(category);
    if (!id) return [];
    switch (id) {
      case 'home':
        return all;
      case 'breaking':
        return all.filter((i) => i.isBreaking);
      case 'trending':
        return this.getTrending();
      case 'about':
      case 'explainers': // served by the editorial CMS (deep-explainers), not the wire
        return [];
      default:
        return all.filter((item) => itemMatchesCategory(item, id));
    }
  }

  async getCategoryCounts(): Promise<Record<string, number>> {
    const all = await this.getAllNews();
    const counts: Record<string, number> = {};
    for (const c of CATEGORIES) {
      if (c.id === 'home') counts[c.id] = all.length;
      else if (c.id === 'breaking') counts[c.id] = all.filter((i) => i.isBreaking).length;
      else if (c.id === 'trending') counts[c.id] = (await this.getTrending()).length;
      else if (c.id === 'about' || c.id === 'explainers') counts[c.id] = 0;
      else counts[c.id] = all.filter((i) => itemMatchesCategory(i, c.id)).length;
    }
    return counts;
  }

  getFeedHealth() {
    const feeds = Array.from(this.feedHealth.values());
    return {
      lastFetch: this.lastFetchTime ? new Date(this.lastFetchTime).toISOString() : null,
      configured: NEWS_FEEDS.length + 1 + (process.env.GUARDIAN_API_KEY ? 1 : 0),
      checked: feeds.length,
      working: feeds.filter((f) => f.ok && f.items > 0).length,
      failing: feeds.filter((f) => !f.ok).length,
      empty: feeds.filter((f) => f.ok && f.items === 0).length,
      feeds,
    };
  }

  async getBreakingNews(): Promise<NewsItem[]> {
    const all = await this.getAllNews();
    return all.filter((item) => item.isBreaking).slice(0, 5);
  }

  async getNewsById(id: string): Promise<NewsItem | null> {
    const all = await this.getAllNews();
    return all.find((item) => item.id === id) || null;
  }

  async searchNews(query: string, category?: string): Promise<NewsItem[]> {
    const all = await this.getAllNews();
    const q = query.toLowerCase().trim();
    const catId = category && category !== 'all' ? resolveCategoryId(category) : null;
    const catSet =
      catId && !['home', 'breaking', 'trending', 'about', 'explainers'].includes(catId) ? catId : catId === 'breaking' ? 'breaking' : null;

    return all.filter((item) => {
      const matchesQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.publisher.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchesQ) return false;
      if (!catSet) return true;
      if (catSet === 'breaking') return !!item.isBreaking;
      return itemMatchesCategory(item, catSet);
    });
  }

  getLastFetchTime(): number {
    return this.lastFetchTime;
  }
}

export const newsService = new NewsService();
