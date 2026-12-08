export interface CategoryDef {
  id: string;
  name: string;
  slug: string;
  group: 'news' | 'sports' | 'science' | 'society' | 'special';
  description: string;
  sportKey?: string;
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'home', name: 'Home', slug: 'home', group: 'news', description: 'Real-time global news, live sports scoreboard, and science intelligence.' },
  { id: 'breaking', name: 'Breaking News', slug: 'breaking-news', group: 'news', description: 'Verified rapid-developing international events and breaking dispatches.' },
  { id: 'world', name: 'World', slug: 'world', group: 'news', description: 'International diplomacy, cross-border affairs, and geopolitical updates.' },
  { id: 'politics', name: 'Politics & Government', slug: 'politics-government', group: 'news', description: 'State governance, legislative agendas, and official policy developments.' },
  { id: 'elections', name: 'Elections & Public Policy', slug: 'elections-public-policy', group: 'news', description: 'Democratic processes, electoral telemetry, and policy analysis.' },
  { id: 'business', name: 'Business & Economy', slug: 'business-economy', group: 'news', description: 'Macroeconomic trends, corporate reporting, and central banking.' },
  { id: 'finance', name: 'Finance & Markets', slug: 'finance-markets', group: 'news', description: 'Sovereign bonds, commodities, currency markets, and equities.' },
  { id: 'tech', name: 'Technology & AI', slug: 'technology-ai', group: 'science', description: 'Artificial intelligence, cybersecurity, silicon manufacturing, and software.' },
  { id: 'science', name: 'Science & Space', slug: 'science-space', group: 'science', description: 'Astrophysics, planetary science, quantum physics, and space exploration.' },
  { id: 'health', name: 'Health & Medicine', slug: 'health-medicine', group: 'science', description: 'Peer-reviewed clinical research, epidemiology, and public health guidance.' },
  { id: 'climate', name: 'Environment & Climate', slug: 'environment-climate', group: 'science', description: 'Atmospheric telemetry, clean energy transitions, and conservation science.' },
  
  // Sports
  { id: 'sports', name: 'Live Sports Center', slug: 'live-sports', group: 'sports', description: 'Confirmed live scores, schedules, and standings across 20+ sports.' },
  { id: 'football', name: 'Football / Soccer', slug: 'football', group: 'sports', description: 'Premier League, Champions League, La Liga, Serie A, and international tournaments.', sportKey: 'football' },
  { id: 'cricket', name: 'Cricket', slug: 'cricket', group: 'sports', description: 'ICC Test Championships, ODI, T20 leagues, and bilateral series.', sportKey: 'cricket' },
  { id: 'basketball', name: 'Basketball', slug: 'basketball', group: 'sports', description: 'NBA, EuroLeague, FIBA World Cup, and college basketball.', sportKey: 'basketball' },
  { id: 'tennis', name: 'Tennis', slug: 'tennis', group: 'sports', description: 'ATP, WTA Tour, Grand Slam tournaments, and live game telemetry.', sportKey: 'tennis' },
  { id: 'f1', name: 'Formula 1 & Motorsport', slug: 'formula-1', group: 'sports', description: 'Grand Prix schedule, driver standings, telemetry, and qualifying results.', sportKey: 'f1' },
  { id: 'rugby', name: 'Rugby', slug: 'rugby', group: 'sports', description: 'Six Nations, Rugby Championship, and club leagues.', sportKey: 'rugby' },
  { id: 'baseball', name: 'Baseball', slug: 'baseball', group: 'sports', description: 'MLB schedules, team records, and standings.', sportKey: 'baseball' },
  { id: 'american-football', name: 'American Football', slug: 'american-football', group: 'sports', description: 'NFL games, playoffs, and college football results.', sportKey: 'american-football' },
  { id: 'ice-hockey', name: 'Ice Hockey', slug: 'ice-hockey', group: 'sports', description: 'NHL scores, Stanley Cup playoffs, and international hockey.', sportKey: 'ice-hockey' },
  { id: 'golf', name: 'Golf', slug: 'golf', group: 'sports', description: 'PGA Tour, European Tour, Major Championships, and leaderboards.', sportKey: 'golf' },
  { id: 'athletics', name: 'Athletics & Olympics', slug: 'athletics-olympics', group: 'sports', description: 'World Athletics championships, track and field, and Olympic telemetry.', sportKey: 'athletics' },
  { id: 'boxing-mma', name: 'Boxing & MMA', slug: 'boxing-mma', group: 'sports', description: 'Title fight cards, UFC events, and boxing records.', sportKey: 'boxing-mma' },
  { id: 'volleyball', name: 'Volleyball', slug: 'volleyball', group: 'sports', description: 'FIVB World Tour, Nations League, and Olympic qualifications.', sportKey: 'volleyball' },
  { id: 'badminton', name: 'Badminton', slug: 'badminton', group: 'sports', description: 'BWF World Tour, All England, and Thomas Cup.', sportKey: 'badminton' },
  { id: 'table-tennis', name: 'Table Tennis', slug: 'table-tennis', group: 'sports', description: 'ITTF World Championships and WTT Contender series.', sportKey: 'table-tennis' },
  { id: 'cycling', name: 'Cycling', slug: 'cycling', group: 'sports', description: 'Tour de France, Giro d’Italia, Vuelta a España, and UCI Classics.', sportKey: 'cycling' },
  { id: 'swimming', name: 'Swimming', slug: 'swimming', group: 'sports', description: 'World Aquatics championships and Olympic trials.', sportKey: 'swimming' },
  { id: 'esports', name: 'Esports', slug: 'esports', group: 'sports', description: 'League of Legends Worlds, CS2 Majors, Dota 2 The International, and Valorant.', sportKey: 'esports' },
  { id: 'other-sports', name: 'Other Sports', slug: 'other-sports', group: 'sports', description: 'Sailing, equestrian, archery, handball, and winter disciplines.', sportKey: 'other' },

  // Society & Culture
  { id: 'society', name: 'Society & Social Issues', slug: 'society-social-issues', group: 'society', description: 'Demographic shifts, human rights, labor markets, and community developments.' },
  { id: 'education', name: 'Education', slug: 'education', group: 'society', description: 'Higher education research, educational technology, and literacy trends.' },
  { id: 'crime', name: 'Crime & Public Safety', slug: 'crime-public-safety', group: 'society', description: 'Justice system statistics, law enforcement policy, and community safety.' },
  { id: 'international-relations', name: 'International Relations', slug: 'international-relations', group: 'society', description: 'Treaties, multilateral organizations, and global diplomatic summits.' },
  { id: 'culture', name: 'Culture & Entertainment', slug: 'culture-entertainment', group: 'society', description: 'Cinema, literature, architecture, cultural heritage, and music.' },
  { id: 'travel', name: 'Travel & Lifestyle', slug: 'travel-lifestyle', group: 'society', description: 'Sustainable travel, geography, urban design, and global architecture.' },
  { id: 'weather', name: 'Weather & Natural Disasters', slug: 'weather-natural-disasters', group: 'science', description: 'Severe weather alerts, meteorological tracking, seismic activity, and safety notices.' },

  // Special Intelligence
  { id: 'fact-checks', name: 'Fact Checks', slug: 'fact-checks', group: 'special', description: 'Independent verification of viral claims, policy statements, and scientific misconceptions.' },
  { id: 'explainers', name: 'Explainers & Research', slug: 'explainers-research', group: 'special', description: 'In-depth contextual breakdowns of complex geopolitical and scientific subjects.' },
  { id: 'trending', name: 'Trending Topics', slug: 'trending-topics', group: 'special', description: 'Statistically calculated trending themes across verified wire feeds.' },
  { id: 'about', name: 'About & Editorial Policy', slug: 'about-editorial-policy', group: 'special', description: 'Our transparent verification charter, source standards, and AI methodology.' },
];

// ---------------------------------------------------------------------------
// Single source of truth helpers.
// Every article produced by the server (item.category) is ALWAYS one of the ids
// above. Client and server both resolve ids / slugs / legacy names through
// resolveCategoryId() so they can never drift apart again.
// ---------------------------------------------------------------------------

export const CATEGORY_IDS: string[] = CATEGORIES.map((c) => c.id);

/** Ids of the individual sport pages (football, cricket, ...). */
export const SPORT_CATEGORY_IDS: string[] = CATEGORIES.filter((c) => c.sportKey).map((c) => c.id);

/** Ids that are computed / composed by the server and are not stored on articles. */
export const VIRTUAL_CATEGORY_IDS = ['home', 'breaking', 'trending', 'sports', 'about', 'explainers'];

/** Legacy / alternative names that older code, feeds or URLs may use -> real category id. */
const CATEGORY_ALIASES: Record<string, string> = {
  all: 'home',
  technology: 'tech',
  'technology-ai': 'tech',
  ai: 'tech',
  environment: 'climate',
  'environment-climate': 'climate',
  'breaking-news': 'breaking',
  'live-sports': 'sports',
  sport: 'sports',
  soccer: 'football',
  'formula-1': 'f1',
  formula1: 'f1',
  motorsport: 'f1',
  'american-football': 'american-football',
  nfl: 'american-football',
  hockey: 'ice-hockey',
  mma: 'boxing-mma',
  boxing: 'boxing-mma',
  olympics: 'athletics',
  'politics-government': 'politics',
  government: 'politics',
  'elections-public-policy': 'elections',
  'business-economy': 'business',
  economy: 'business',
  'finance-markets': 'finance',
  markets: 'finance',
  'science-space': 'science',
  space: 'science',
  'health-medicine': 'health',
  'society-social-issues': 'society',
  'crime-public-safety': 'crime',
  'culture-entertainment': 'culture',
  entertainment: 'culture',
  'travel-lifestyle': 'travel',
  'weather-natural-disasters': 'weather',
  'explainers-research': 'explainers',
  'trending-topics': 'trending',
  'about-editorial-policy': 'about',
  'factchecks': 'fact-checks',
};

const SLUG_TO_ID: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.id]));

/**
 * Resolve an id, slug or legacy alias to a real categories.ts id.
 * Returns null for anything unknown (callers must NOT silently fall back to "world").
 */
export function resolveCategoryId(input?: string | null): string | null {
  if (!input) return null;
  const key = String(input).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!key) return null;
  if (CATEGORY_IDS.includes(key)) return key;
  if (SLUG_TO_ID[key]) return SLUG_TO_ID[key];
  const alias = CATEGORY_ALIASES[key];
  if (alias && CATEGORY_IDS.includes(alias)) return alias;
  return null;
}

export function getCategoryById(id?: string | null): CategoryDef | undefined {
  const resolved = resolveCategoryId(id);
  return resolved ? CATEGORIES.find((c) => c.id === resolved) : undefined;
}

/** Human readable label for any category id/alias (falls back to a prettified id). */
export function categoryLabel(id?: string | null): string {
  const def = getCategoryById(id);
  if (def) return def.name;
  return (id || '').replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

/** Explicit "you may also like" links for the empty-state of a category. */
const RELATED: Record<string, string[]> = {
  politics: ['elections', 'international-relations', 'world'],
  elections: ['politics', 'international-relations', 'world'],
  business: ['finance', 'tech', 'world'],
  finance: ['business', 'world'],
  tech: ['science', 'business'],
  science: ['tech', 'health', 'climate'],
  health: ['science', 'society'],
  climate: ['weather', 'science', 'world'],
  weather: ['climate', 'world'],
  society: ['education', 'crime', 'world'],
  education: ['society', 'science'],
  crime: ['society', 'world'],
  'international-relations': ['world', 'politics'],
  culture: ['travel', 'society'],
  travel: ['culture', 'weather'],
  esports: ['tech', 'culture', 'other-sports'],
  badminton: ['table-tennis', 'tennis', 'other-sports'],
  'table-tennis': ['badminton', 'tennis', 'other-sports'],
  volleyball: ['basketball', 'other-sports'],
  swimming: ['athletics', 'other-sports'],
};

export function getRelatedCategories(id: string, max = 6): CategoryDef[] {
  const def = getCategoryById(id);
  const wanted: string[] = [...(RELATED[def?.id || id] || [])];
  if (def) {
    for (const c of CATEGORIES) {
      if (c.group === def.group && c.id !== def.id && !['home', 'about'].includes(c.id)) wanted.push(c.id);
    }
  }
  wanted.push('world');
  const out: CategoryDef[] = [];
  for (const w of wanted) {
    const c = CATEGORIES.find((x) => x.id === w);
    if (c && c.id !== def?.id && !out.includes(c)) out.push(c);
    if (out.length >= max) break;
  }
  return out;
}

/** Display groups for menus / topic directory. */
export const CATEGORY_GROUPS: { id: CategoryDef['group']; label: string }[] = [
  { id: 'news', label: 'Global News & Geopolitics' },
  { id: 'sports', label: 'Live Sports & Leagues' },
  { id: 'science', label: 'Science, Space & Health' },
  { id: 'society', label: 'Society & Culture' },
  { id: 'special', label: 'Special Intelligence & Verification' },
];

/** Short labels for the compact navigation strip. */
export const NAV_STRIP: { id: string; label: string }[] = [
  { id: 'world', label: 'World' },
  { id: 'politics', label: 'Politics' },
  { id: 'business', label: 'Business' },
  { id: 'finance', label: 'Markets' },
  { id: 'tech', label: 'Tech & AI' },
  { id: 'science', label: 'Science' },
  { id: 'health', label: 'Health' },
  { id: 'climate', label: 'Climate' },
  { id: 'sports', label: 'Sports' },
  { id: 'culture', label: 'Culture' },
  { id: 'trending', label: 'Trending' },
];
