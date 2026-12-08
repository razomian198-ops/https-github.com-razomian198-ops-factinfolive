/**
 * Free, key-less RSS / Atom feeds used by newsService.
 *
 * `hint` is a categories.ts id (or 'world' = general feed that must be classified from the text).
 * Only publicly documented official feeds are listed. Every fetch is fail-safe: a dead or blocked
 * feed returns [] and shows up in /api/news/feeds (health) instead of breaking the site.
 *
 * To verify the list from a machine with open internet access run:  npm run check-feeds
 */

export interface FeedSpec {
  url: string;
  publisher: string;
  hint: string;
  sourceType?: 'wire' | 'press_release' | 'academic' | 'broadcast' | 'institutional';
  /** per-feed timeout override (ms) */
  timeoutMs?: number;
  /** only keep items whose title matches (used for noisy feeds) */
  filter?: RegExp;
}

const G = (path: string, hint: string): FeedSpec => ({
  url: `https://www.theguardian.com/${path}/rss`,
  publisher: 'The Guardian',
  hint,
});
const BBC = (path: string, hint: string): FeedSpec => ({
  url: `https://feeds.bbci.co.uk/news/${path ? path + '/' : ''}rss.xml`,
  publisher: 'BBC News',
  hint,
  sourceType: 'broadcast',
});
const BBCS = (path: string, hint: string): FeedSpec => ({
  url: `https://feeds.bbci.co.uk/sport/${path ? path + '/' : ''}rss.xml`,
  publisher: 'BBC Sport',
  hint,
  sourceType: 'broadcast',
});
const NPR = (id: number, hint: string): FeedSpec => ({
  url: `https://feeds.npr.org/${id}/rss.xml`,
  publisher: 'NPR',
  hint,
  sourceType: 'broadcast',
});
const ESPN = (path: string, hint: string): FeedSpec => ({
  url: `https://www.espn.com/espn/rss/${path}/news`,
  publisher: 'ESPN',
  hint,
  sourceType: 'broadcast',
});
const UN = (path: string, hint: string): FeedSpec => ({
  url: `https://news.un.org/feed/subscribe/en/news/${path}/feed/rss.xml`,
  publisher: 'UN News',
  hint,
  sourceType: 'institutional',
});
const DW = (slug: string, hint: string): FeedSpec => ({
  url: `https://rss.dw.com/rdf/rss-en-${slug}`,
  publisher: 'Deutsche Welle',
  hint,
  sourceType: 'broadcast',
});
const CNBC = (id: number, hint: string): FeedSpec => ({
  url: `https://www.cnbc.com/id/${id}/device/rss/rss.html`,
  publisher: 'CNBC',
  hint,
  sourceType: 'broadcast',
});

export const NEWS_FEEDS: FeedSpec[] = [
  // ---- World / general (classified from the text) ----
  G('world', 'world'),
  BBC('world', 'world'),
  BBC('', 'world'),
  BBC('uk', 'world'),
  BBC('world/us_and_canada', 'world'),
  BBC('world/middle_east', 'world'),
  BBC('world/europe', 'world'),
  BBC('world/asia', 'world'),
  BBC('world/africa', 'world'),
  BBC('world/latin_america', 'world'),
  NPR(1002, 'world'),
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', publisher: 'Al Jazeera', hint: 'world', sourceType: 'broadcast' },
  DW('all', 'world'),
  NPR(1004, 'world'),
  NPR(1009, 'world'),
  NPR(1124, 'world'),

  // ---- Politics / elections / international relations ----
  G('politics', 'politics'),
  G('us-news/us-politics', 'politics'),
  BBC('politics', 'politics'),
  NPR(1014, 'politics'),
  NPR(1122, 'international-relations'),
  NPR(139482413, 'elections'),
  CNBC(10000113, 'politics'),
  UN('topic/peace-and-security', 'international-relations'),
  UN('topic/un-affairs', 'international-relations'),

  // ---- Business / finance ----
  G('business', 'business'),
  BBC('business', 'business'),
  BBC('business/economy', 'business'),
  NPR(1006, 'business'),
  NPR(1017, 'business'),
  DW('bus', 'business'),
  CNBC(10000664, 'finance'),
  CNBC(15839069, 'finance'),
  CNBC(20910258, 'business'),
  UN('topic/economic-development', 'business'),

  // ---- Technology / science / health / climate ----
  G('technology', 'tech'),
  G('technology/artificialintelligenceai', 'tech'),
  BBC('technology', 'tech'),
  NPR(1019, 'tech'),
  CNBC(19854910, 'tech'),
  G('science', 'science'),
  BBC('science_and_environment', 'science'),
  NPR(1007, 'science'),
  NPR(1026, 'science'),
  { url: 'https://rss.dw.com/xml/rss_en_science', publisher: 'Deutsche Welle', hint: 'science', sourceType: 'broadcast' },
  { url: 'https://www.nasa.gov/news-release/feed/', publisher: 'NASA Space & Science', hint: 'science', sourceType: 'institutional' },
  BBC('health', 'health'),
  NPR(1128, 'health'),
  UN('topic/health', 'health'),
  { url: 'https://www.who.int/rss-feeds/news-english.xml', publisher: 'World Health Organization', hint: 'health', sourceType: 'institutional' },
  G('uk/environment', 'climate'),
  G('environment/climate-crisis', 'climate'),
  NPR(1167, 'climate'),
  NPR(1131, 'climate'),
  UN('topic/climate-change', 'climate'),
  { url: 'https://rss.dw.com/xml/rss_en_environment', publisher: 'Deutsche Welle', hint: 'climate', sourceType: 'broadcast' },

  // ---- Weather & natural disasters (official hazard feeds) ----
  { url: 'https://www.gdacs.org/xml/rss_7d.xml', publisher: 'GDACS (UN / EU disaster alerts)', hint: 'weather', sourceType: 'institutional', timeoutMs: 9000 },
  { url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_week.atom', publisher: 'USGS Earthquake Hazards', hint: 'weather', sourceType: 'institutional' },

  // ---- Society / education / crime ----
  G('society', 'society'),
  G('global-development', 'society'),
  NPR(173754155, 'society'),
  UN('topic/human-rights', 'society'),
  UN('topic/migrants-and-refugees', 'society'),
  G('education', 'education'),
  BBC('education', 'education'),
  NPR(1013, 'education'),
  UN('topic/culture-and-education', 'education'),
  G('law', 'crime'),
  NPR(1070, 'crime'),
  UN('topic/law-and-crime-prevention', 'crime'),

  // ---- Culture / travel ----
  G('uk/culture', 'culture'),
  G('uk/film', 'culture'),
  G('music', 'culture'),
  G('books', 'culture'),
  G('uk/tv-and-radio', 'culture'),
  G('games', 'culture'),
  BBC('entertainment_and_arts', 'culture'),
  NPR(1032, 'culture'),
  NPR(1045, 'culture'),
  NPR(1048, 'culture'),
  NPR(1047, 'culture'),
  { url: 'https://rss.dw.com/rdf/rss-en-cul', publisher: 'Deutsche Welle', hint: 'culture', sourceType: 'broadcast' },
  G('uk/travel', 'travel'),

  // ---- Fact checks ----
  { url: 'https://www.factcheck.org/feed/', publisher: 'FactCheck.org', hint: 'fact-checks', sourceType: 'institutional' },
  { url: 'https://www.snopes.com/fact-check/feed/', publisher: 'Snopes', hint: 'fact-checks', sourceType: 'institutional' },

  // ---- Sports: generic feeds (sub-sport detected from the text) ----
  BBCS('', 'sports'),
  G('uk/sport', 'sports'),
  G('us/sport', 'sports'),
  DW('sports', 'sports'),
  { url: 'https://www.skysports.com/rss/12040', publisher: 'Sky Sports', hint: 'sports', sourceType: 'broadcast' },

  // ---- Sports: dedicated feeds -> exact sport id ----
  BBCS('football', 'football'),
  G('football', 'football'),
  BBCS('cricket', 'cricket'),
  G('sport/cricket', 'cricket'),
  BBCS('tennis', 'tennis'),
  G('sport/tennis', 'tennis'),
  ESPN('tennis', 'tennis'),
  BBCS('formula1', 'f1'),
  BBCS('motorsport', 'f1'),
  G('sport/formulaone', 'f1'),
  ESPN('f1', 'f1'),
  BBCS('rugby-union', 'rugby'),
  BBCS('rugby-league', 'rugby'),
  G('sport/rugby-union', 'rugby'),
  ESPN('rugby', 'rugby'),
  BBCS('basketball', 'basketball'),
  ESPN('nba', 'basketball'),
  ESPN('mlb', 'baseball'),
  BBCS('american-football', 'american-football'),
  G('sport/nfl', 'american-football'),
  ESPN('nfl', 'american-football'),
  ESPN('nhl', 'ice-hockey'),
  BBCS('golf', 'golf'),
  G('sport/golf', 'golf'),
  ESPN('golf', 'golf'),
  BBCS('athletics', 'athletics'),
  ESPN('oly', 'athletics'),
  BBCS('boxing', 'boxing-mma'),
  BBCS('mixed-martial-arts', 'boxing-mma'),
  ESPN('mma', 'boxing-mma'),
  ESPN('boxing', 'boxing-mma'),
  BBCS('cycling', 'cycling'),
  G('sport/cycling', 'cycling'),
  BBCS('swimming', 'swimming'),
  BBCS('winter-sports', 'other-sports'),
  BBCS('snooker', 'other-sports'),
  BBCS('darts', 'other-sports'),
  BBCS('horse-racing', 'other-sports'),
];

/**
 * GDELT 2.0 DOC API (free, no key). It rate-limits to ~1 request / 5 s, so we send ONE broad query and let the
 * classifier sort the English-language results into categories from their titles.
 */
export const GDELT_QUERY =
  '(politics OR election OR economy OR markets OR science OR health OR climate OR education OR crime OR earthquake OR flood) sourcelang:english';
