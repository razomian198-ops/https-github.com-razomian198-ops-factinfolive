import { CATEGORIES, resolveCategoryId, SPORT_CATEGORY_IDS } from '../../src/data/categories.ts';

/**
 * Article -> category classification.
 *
 * Source of truth for the category ids is src/data/categories.ts. Everything this
 * module returns is guaranteed to be one of those ids.
 *
 * Signals (strongest first):
 *   1. the feed the article came from ("hint", e.g. a BBC Sport Tennis feed -> tennis)
 *   2. the section / RSS <category> tags
 *   3. word-boundary keyword rules applied to title (x3), tags/section (x2) and summary (x1)
 *
 * Unlike the old substring checks, every keyword is matched on WORD BOUNDARIES, so
 * "Ukraine" no longer matches "ai", "party" no longer matches "art", etc.
 */

export interface ClassifyInput {
  /** Category id (or alias) implied by the feed. 'world' / undefined = general feed. */
  hint?: string;
  /** Section name from the source (Guardian sectionName, RSS <category>, ...). */
  section?: string;
  title: string;
  summary?: string;
  tags?: string[];
}

export interface ClassifyResult {
  /** Single real categories.ts id. */
  category: string;
  /** Every real category id this article legitimately belongs to (primary first). */
  categories: string[];
}

interface Rule {
  /** Case-insensitive patterns (regex source, applied with word boundaries). */
  words: string[];
  /** Extra patterns only used when the feed is already known to be a sports feed (ambiguous team names etc). */
  ctx?: string[];
  /** Case-sensitive patterns (acronyms such as AI, EU, UN). */
  exact?: string[];
  /** If this matches title+summary the rule is skipped (disambiguation). */
  not?: RegExp;
}

const RULES: Record<string, Rule> = {
  politics: {
    words: [
      'government', 'governments', 'parliament(?:ary)?', 'congress(?:ional)?', 'senate', 'senators?', 'prime ministers?',
      'president', 'presidents', 'white house', 'downing street', 'ministers?', 'cabinet', 'legislation', 'legislat(?:ure|ors?)',
      'lawmakers?', 'mps', 'democrats?', 'republicans?', 'tories', 'labour party', 'conservative party', 'lib dems?',
      'supreme court', 'impeach\\w*', 'house of commons', 'house of lords', 'house of representatives', 'politic(?:s|al|ian|ians)',
      'governors?', 'trump', 'starmer', 'biden', 'reform uk', 'policy', 'policies', 'chancellor', 'budget (?:deficit|cuts?|bill|statement|plan)',
    ],
  },
  elections: {
    words: [
      'elections?', 'by-elections?', 'votes?', 'voters?', 'voting', 'voted', 'ballots?', 'polling', 'polls', 'primaries', 'primary race',
      'referendum', 'campaign trail', 'electoral', 'candidates?', 'run-?off', 'exit polls?', 'electorate', 'midterms?',
      'swing states?', 'gerrymander\\w*', 'electoral college', 'voter turnout', 'manifesto', 'running for (?:office|president|mayor)',
    ],
  },
  business: {
    words: [
      'economy', 'economic', 'economists?', 'inflation', 'gdp', 'recession', 'tariffs?', 'trade war', 'unemployment', 'jobs report',
      'companies', 'company', 'ceo', 'profits?', 'revenues?', 'earnings', 'mergers?', 'acquisitions?', 'takeovers?', 'retail(?:ers)?',
      'supply chains?', 'start-?ups?', 'layoffs?', 'job cuts', 'manufactur\\w+', 'consumers?', 'billionaires?', 'businesses', 'business',
      'industry', 'bankruptcy', 'exports?', 'imports?', 'wages?', 'cost of living',
    ],
  },
  finance: {
    words: [
      'stocks?', 'shares (?:fall|fell|rise|rose|slump\\w*|surge\\w*|jump\\w*|drop\\w*|tumble\\w*|climb\\w*|plunge\\w*|in|of)', 'stock markets?',
      'financial markets?', 'wall street', 'ftse(?: 100)?', 'dow jones', 'nasdaq', 'nikkei', 'dax', 'bonds', 'bond yields?', 'treasur(?:y|ies)',
      'central banks?', 'federal reserve', 'the fed', 'interest rates?', 'rate cuts?', 'rate hikes?', 'bank of england', 'ecb', 'currency',
      'currencies', 'dollar', 'eurozone', 'euro zone', 'sterling', 'forex', 'bitcoin', 'crypto\\w*', 'ethereum', 'oil prices?', 'crude',
      'brent', 'gold prices?', 'commodit(?:y|ies)', 'investors?', 'hedge funds?', 'ipo', 'mortgages?', 'traders?',
      'market (?:rally|sell-?off|crash|value)', 'equities', 'investment bank\\w*', 'pension funds?',
    ],
    exact: ['S&P 500', 'S&P'],
  },
  tech: {
    words: [
      'artificial intelligence', 'chatgpt', 'openai', 'anthropic', 'gemini', 'chatbots?', 'machine learning', 'algorithms?', 'software',
      'apps?', 'smartphones?', 'iphone', 'android', 'google', 'microsoft', 'nvidia', 'semiconductors?', 'microchips?', 'chipmakers?',
      'cyber\\w*', 'hack(?:ers?|ed|ing)', 'data breach(?:es)?', 'ransomware', 'robots?', 'robotics', 'internet', 'online safety',
      'social media', 'tiktok', 'quantum comput\\w+', 'cloud computing', 'big tech', 'tech', 'technology', 'digital (?:id|services?|platforms?|currency|rights|tax)',
      'drones?', 'self-driving', 'autonomous vehicles?', 'large language models?', 'generative', 'deepfakes?', 'silicon valley', 'broadband', '5g',
    ],
    exact: ['AI', 'GPU', 'LLM', 'LLMs', 'AGI'],
  },
  science: {
    words: [
      'scientists?', 'scientific', 'physics', 'physicists?', 'astronom\\w+', 'astronauts?', 'nasa', 'outer space',
      'space (?:station|agency|exploration|mission|telescope|force|flight)', 'spacex', 'spacecraft', 'telescopes?', 'planets?',
      'exoplanets?', 'asteroids?', 'comets?', 'galax(?:y|ies)', 'cosmic', 'cosmology', 'black holes?',
      'mars (?:rover|mission|orbiter|samples?|landing|surface)', 'lunar', 'moon landing', 'solar system', 'fossils?', 'dinosaurs?',
      'species', 'dna', 'genes?', 'genetic\\w*', 'biolog\\w+', 'chemistry', 'particle physics', 'cern', 'mathematic\\w+', 'neuroscience',
      'archaeolog\\w+', 'evolution', 'study finds', 'peer-reviewed', 'webb telescope', 'hubble', 'jwst', 'nobel prize',
    ],
    exact: ['ESA'],
  },
  health: {
    words: [
      'health', 'healthcare', 'nhs', 'hospitals?', 'doctors?', 'patients?', 'diseases?', 'cancer', 'diabetes', 'dementia', 'alzheimer\\w*',
      'vaccin\\w+', 'virus(?:es)?', 'outbreaks?', 'epidemics?', 'pandemics?', 'covid(?:-19)?', 'flu', 'measles', 'mpox', 'ebola', 'malaria',
      'tuberculosis', 'hiv', 'medic(?:al|ine|ines|ation|ations)', 'obesity', 'mental health', 'surgery', 'surgeons?', 'clinical trials?',
      'symptoms?', 'antibiotics?', 'nurses?', 'pharma\\w*', 'fda', 'cdc', 'public health', 'world health organi[sz]ation', 'infections?',
      'cholera', 'dengue', 'bird flu', 'h5n1', 'cardiac', 'heart attack',
    ],
    exact: ['WHO'],
  },
  climate: {
    words: [
      'climate', 'global warming', 'carbon', 'emissions?', 'greenhouse', 'fossil fuels?', 'renewables?', 'renewable (?:energy|power)',
      'solar (?:power|energy|panels?|farms?)', 'wind (?:power|farms?|turbines?|energy)', 'net[- ]zero', 'cop\\d{2}', 'biodiversity',
      'deforestation', 'wildlife', 'conservation', 'pollution', 'plastics?', 'ecosystems?', 'endangered', 'coral', 'glaciers?',
      'sea levels?', 'ice sheets?', 'environment(?:al)?', 'clean energy', 'electric vehicles?', 'recycling', 'rainforest',
      'oceans?', 'extinction', 'sustainab\\w+', 'energy transition',
    ],
  },
  weather: {
    words: [
      'weather', 'storms?', 'hurricanes?', 'typhoons?', 'cyclones?', 'tornado(?:es|s)?', 'floods?', 'flooding', 'flooded', 'earthquakes?',
      'tsunamis?', 'volcan\\w+', 'eruption', 'wildfires?', 'bushfires?', 'heat ?waves?', 'blizzards?', 'snowstorms?', 'droughts?',
      'landslides?', 'avalanches?', 'monsoon', 'met office', 'natural disasters?', 'seismic', 'magnitude \\d',
      'tropical (?:storm|cyclone|depression)', 'cold snap', 'gales?', 'rainfall', 'heavy rain', 'snowfall', 'aftershocks?',
    ],
  },
  society: {
    words: [
      'human rights', 'inequality', 'poverty', 'homeless\\w*', 'immigra\\w+', 'migrants?', 'migration', 'refugees?', 'asylum', 'racism',
      'racist', 'discriminat\\w+', 'gender', 'lgbt\\w*', 'transgender', 'abortion', 'welfare', 'housing', 'rent (?:rises?|prices?|caps?|controls?)',
      'tenants?', 'trade unions?', 'labou?r unions?', 'protest(?:s|ers?|ing)?', 'activists?', 'charity', 'charities', 'disabilit\\w+', 'ageing',
      'social care', 'religio\\w+', 'minimum wage', 'gambling', 'civil rights',
    ],
  },
  education: {
    words: [
      'schools?', 'students?', 'universit(?:y|ies)', 'colleges?', 'teachers?', 'pupils?', 'education', 'tuition', 'exams?', 'a-levels?',
      'gcses?', 'curriculum', 'classrooms?', 'student loans?', 'academics?', 'literacy', 'ofsted', 'campus', 'headteachers?', 'school meals?',
      'lecturers?', 'scholarships?',
    ],
  },
  crime: {
    words: [
      'police', 'arrested', 'arrests?', 'murder\\w*', 'stabbing', 'stabbed', 'shot dead', 'gunmen', 'gunman', 'robbery', 'burglar\\w*',
      'theft', 'fraud\\w*', 'on trial', 'murder trial', 'jury', 'sentenced', 'jailed', 'prison', 'convicted', 'convictions?', 'charged with',
      'suspects?', 'detectives?', 'homicide', 'kidnap\\w*', 'trafficking', 'cartels?', 'gangs?', 'terror(?:ism|ist|ists)?', 'extradit\\w+',
      'crimes?', 'criminals?', 'prosecutors?', 'verdict', 'inmates?', 'offenders?', 'manslaughter', 'rape', 'sexual assault', 'knife crime',
      'public safety', 'indicted', 'indictment', 'high court', 'crown court', 'in court', 'court (?:hears|rules|case|appearance)',
    ],
  },
  'international-relations': {
    words: [
      'united nations', 'security council', 'nato', 'treat(?:y|ies)', 'diplomat\\w*', 'sanctions', 'summit', 'g7', 'g20', 'brics',
      'european union', 'ambassadors?', 'embass(?:y|ies)', 'foreign (?:minister|secretary|policy|affairs|ministry)', 'secretary of state',
      'ceasefire', 'peace (?:talks|deal|plan|agreement|process)', 'negotiat\\w+', 'bilateral', 'multilateral', 'geopolitic\\w*',
      'general assembly', 'world bank', 'wto', 'imf', 'opec', 'international court', 'arms control',
      'nuclear (?:deal|talks|programme|program)', 'trade (?:deal|talks|agreement)', 'envoy', 'asean', 'african union',
      'un (?:chief|secretary-general|agency|envoy|report)',
    ],
    exact: ['UN', 'EU'],
  },
  culture: {
    words: [
      'films?', 'movies?', 'cinema', 'box office', 'oscars?', 'bafta', 'grammys?', 'emmys?', 'actors?', 'actress(?:es)?', 'albums?',
      'singers?', 'musicians?', 'concerts?', 'festivals?', 'theatre', 'theater', 'novels?', 'authors?', 'books?', 'poets?', 'poetry',
      'museums?', 'exhibitions?', 'galler(?:y|ies)', 'artists?', 'art', 'tv series', 'netflix', 'streaming', 'celebrit(?:y|ies)', 'music',
      'fashion', 'architect\\w*', 'heritage', 'opera', 'ballet', 'dance', 'comedian', 'comedy', 'video games?', 'gaming', 'sitcom',
      'documentary', 'bestsellers?', 'pop stars?', 'unesco',
    ],
  },
  travel: {
    words: [
      'travel\\w*', 'tourism', 'tourists?', 'holidays?', 'hotels?', 'airports?', 'flights?', 'resorts?', 'beach(?:es)?', 'cruises?',
      'destinations?', 'road trip', 'backpack\\w*', 'hiking', 'city break', 'visa-free', 'passports?', 'train journeys?', 'ski resorts?',
      'where to (?:go|stay|eat)', 'itinerary', 'getaway', 'sightseeing',
    ],
  },

  // ---- sports ---- (`ctx` words are only used when the feed is already known to be a sports feed)
  football: {
    words: [
      'football', 'soccer', 'premier league', 'champions league', 'europa league', 'conference league', 'la liga', 'serie a', 'bundesliga',
      'ligue 1', 'fa cup', 'efl', 'striker', 'goalkeeper', 'midfielder', 'transfer (?:window|fee|target|news)', 'uefa', 'fifa', 'mls',
      'messi', 'ronaldo', 'haaland', 'mbapp[eé]', 'penalty shootout', 'hat-trick', 'euro 20\\d\\d', 'women\'s super league',
    ],
    ctx: [
      'arsenal', 'chelsea', 'liverpool', 'manchester (?:united|city)', 'tottenham', 'real madrid', 'barcelona', 'bayern(?: munich)?',
      'juventus', 'psg', 'celtic', 'rangers', 'relegation', 'newcastle', 'everton', 'west ham', 'aston villa', 'leicester',
    ],
    not: /\b(?:american football|nfl|college football|super bowl|quarterbacks?|touchdowns?)\b/i,
  },
  cricket: {
    words: [
      'cricket\\w*', 'test match(?:es)?', 't20(?:i| world cup)?', 'ipl', 'wickets?', 'batsman', 'batsmen', 'the ashes', 'bcci', 'innings',
      'test series', 'county championship', 'the hundred',
    ],
    ctx: ['odis?', 'batters?', 'bowlers?', 'psl', 'icc'],
  },
  basketball: {
    words: ['basketball', 'nba', 'wnba', 'euroleague', 'lebron', 'march madness', 'slam dunk', 'fiba', 'ncaa tournament'],
    ctx: ['lakers', 'celtics', 'knicks', 'point guard', 'warriors', 'bucks', 'nuggets'],
  },
  tennis: {
    words: [
      'tennis', 'wimbledon', 'roland garros', 'french open', 'australian open', 'atp', 'wta', 'djokovic', 'alcaraz', 'sinner', 'nadal',
      'federer', 'sabalenka', 'swiatek', 'davis cup', 'billie jean king cup', 'atp finals', 'wta finals',
    ],
    ctx: ['us open', 'grand slam'],
    not: /\btable tennis\b/i,
  },
  f1: {
    words: [
      'formula (?:1|one)', 'f1', 'grand prix', 'verstappen', 'lewis hamilton', 'motogp', 'nascar', 'indycar', 'motorsport',
      'lando norris', 'oscar piastri', 'charles leclerc', 'formula e',
    ],
    ctx: ['ferrari', 'mclaren', 'red bull', 'mercedes', 'fia', 'pit stop', 'pole position', 'qualifying', 'hamilton'],
  },
  rugby: {
    words: [
      'rugby', 'six nations', 'rugby championship', 'all blacks', 'springboks', 'british (?:and|&) irish lions', 'lions tour',
      'wallabies', 'super rugby', 'premiership rugby', 'rugby league',
    ],
    ctx: ['scrum', 'super league', 'lions'],
  },
  baseball: {
    words: ['baseball', 'mlb', 'world series', 'major league baseball', 'ohtani'],
    ctx: ['yankees', 'dodgers', 'red sox', 'home runs?', 'pitchers?', 'blue jays', 'cubs', 'mets', 'braves', 'astros'],
  },
  'american-football': {
    words: ['nfl', 'american football', 'super bowl', 'quarterbacks?', 'touchdowns?', 'college football', 'ncaa football', 'nfl draft'],
    ctx: ['running backs?', 'wide receivers?', 'patriots', 'chiefs', 'cowboys', 'eagles', 'packers'],
  },
  'ice-hockey': {
    words: ['nhl', 'ice hockey', 'stanley cup', 'hockey', 'maple leafs', 'ovechkin', 'mcdavid', 'khl'],
    ctx: ['puck', 'bruins', 'oilers', 'rangers', 'bruins'],
    not: /\bfield hockey\b/i,
  },
  golf: {
    words: [
      'golf\\w*', 'pga', 'the masters', 'augusta national', 'ryder cup', 'open championship', 'liv golf', 'birdies', 'birdie',
      'mcilroy', 'scheffler', 'tiger woods', 'dp world tour', 'lpga', 'solheim cup',
    ],
    ctx: ['bogeys?', 'fairway', 'putt\\w*', 'us open'],
  },
  athletics: {
    words: [
      'athletics', 'olympics?', 'olympic', 'paralympics?', 'paralympic', 'sprinters?', 'marathons?', 'track and field', 'world athletics',
      'diamond league', 'long jump', 'high jump', 'javelin', 'decathlon', 'heptathlon', 'pole vault', 'usain bolt', 'gold medal',
    ],
    ctx: ['sprint', 'relay'],
  },
  'boxing-mma': {
    words: [
      'boxing', 'boxers?', 'ufc', 'mma', 'mixed martial arts', 'heavyweight (?:title|champion|bout)', 'wbc', 'wba', 'ibf', 'wbo',
      'bellator', 'title fight', 'tyson fury', 'usyk', 'canelo', 'anthony joshua',
    ],
    ctx: ['knockout', 'pfl', 'bout', 'fury', 'joshua'],
  },
  volleyball: { words: ['volleyball', 'fivb', 'beach volleyball', 'volleyball nations league'] },
  badminton: { words: ['badminton', 'bwf', 'all england', 'thomas cup', 'uber cup', 'shuttlers?'] },
  'table-tennis': { words: ['table tennis', 'ittf', 'ping[- ]pong'], ctx: ['wtt'] },
  cycling: {
    words: ['cycling', 'cyclists?', 'tour de france', 'giro d\'italia', 'vuelta', 'tadej pogacar', 'pogačar'],
    ctx: ['uci', 'time trial', 'peloton', 'stage \\d+'],
  },
  swimming: {
    words: ['swimming', 'swimmers?', 'world aquatics', 'ledecky', 'phelps', 'marchand'],
    ctx: ['freestyle', 'butterfly', 'backstroke', 'breaststroke', 'relay', 'olympic pool'],
  },
  esports: {
    words: [
      'esports?', 'e-sports', 'league of legends', 'counter-strike', 'cs2', 'dota(?: 2)?', 'valorant', 'overwatch league',
      'gaming tournament', 'professional gamers?',
    ],
    ctx: ['twitch'],
  },
  'other-sports': {
    words: [
      'winter olympics', 'cheltenham', 'grand national', 'equestrian', 'biathlon', 'bobsleigh', 'america\'s cup', 'wwe', 'sumo',
      'ski jumping', 'figure skating', 'horse racing',
    ],
    ctx: [
      'sailing', 'yacht\\w*', 'archery', 'handball', 'curling', 'skiing', 'snowboard\\w*', 'darts', 'snooker', 'netball', 'gymnastics',
      'rowing', 'fencing', 'judo', 'taekwondo', 'wrestling', 'weightlifting', 'surfing', 'skateboard\\w*', 'chess', 'squash', 'lacrosse',
    ],
  },
  'fact-checks': {
    words: ['fact[- ]?check\\w*', 'debunk\\w*', 'false claims?', 'fake news', 'misleading claims?'],
  },
};

// Compile
interface CompiledRule {
  ci: RegExp;
  ciCtx?: RegExp;
  cs?: RegExp;
  not?: RegExp;
}
const COMPILED: Record<string, CompiledRule> = {};
for (const [id, rule] of Object.entries(RULES)) {
  COMPILED[id] = {
    ci: new RegExp(`(?<![\\w])(?:${rule.words.join('|')})(?![\\w])`, 'gi'),
    ciCtx: rule.ctx && rule.ctx.length ? new RegExp(`(?<![\\w])(?:${[...rule.words, ...rule.ctx].join('|')})(?![\\w])`, 'gi') : undefined,
    cs: rule.exact && rule.exact.length ? new RegExp(`(?<![\\w])(?:${rule.exact.map(escapeRegex).join('|')})(?![\\w])`, 'g') : undefined,
    not: rule.not,
  };
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Number of DISTINCT keyword hits of a rule inside text. */
function countHits(rule: CompiledRule, text: string, withCtx = false): number {
  if (!text) return 0;
  const found = new Set<string>();
  const ci = text.match(withCtx && rule.ciCtx ? rule.ciCtx : rule.ci);
  if (ci) ci.forEach((m) => found.add(m.toLowerCase()));
  if (rule.cs) {
    const cs = text.match(rule.cs);
    if (cs) cs.forEach((m) => found.add(m));
  }
  return found.size;
}

/** Maps a section name / RSS <category> value to a category id. */
const SECTION_PATTERNS: Array<[RegExp, string]> = [
  [/^(?:uk )?politics$|^us politics$|^politics\b/i, 'politics'],
  [/election/i, 'elections'],
  [/^(?:world(?: news)?|europe|middle east|africa|asia|americas|australia news|us news|uk news|ukraine)$/i, 'world'],
  [/^(?:business|economy|companies)$/i, 'business'],
  [/^(?:money|markets|stock markets|investing|finance)$/i, 'finance'],
  [/^(?:technology|tech|ai|artificial intelligence|games|innovation)$/i, 'tech'],
  [/^(?:science|space|astronomy|physics)$/i, 'science'],
  [/^(?:health|medicine|health & medicine)$/i, 'health'],
  [/^(?:environment|climate|climate crisis|energy)$/i, 'climate'],
  [/^(?:weather|natural disasters?|earthquakes?)$/i, 'weather'],
  [/^(?:society|global development|social care|inequality)$/i, 'society'],
  [/^education$/i, 'education'],
  [/^(?:law|crime|uk crime)$/i, 'crime'],
  [/^(?:culture|film|music|books|stage|art and design|television (?:&|and) radio|tv (?:&|and) radio|entertainment(?: (?:&|and) arts)?)$/i, 'culture'],
  [/^travel$/i, 'travel'],
  [/^(?:football|soccer)$/i, 'football'],
  [/^cricket$/i, 'cricket'],
  [/^(?:tennis)$/i, 'tennis'],
  [/^(?:formula 1|formula one|motorsport)$/i, 'f1'],
  [/^(?:rugby union|rugby league|rugby)$/i, 'rugby'],
  [/^golf$/i, 'golf'],
  [/^cycling$/i, 'cycling'],
  [/^(?:nfl|american football)$/i, 'american-football'],
  [/^(?:sport|sports|us sport)$/i, 'sports'],
  [/^fact[- ]?checks?$/i, 'fact-checks'],
];

export function sectionToCategory(section?: string): string | null {
  if (!section) return null;
  const s = section.trim();
  for (const [re, id] of SECTION_PATTERNS) {
    if (re.test(s)) return id;
  }
  return resolveCategoryId(s);
}

// Which more specific categories a topical feed is allowed to refine into
// (only on a strong, title-level match).
const REFINE: Record<string, string[]> = {
  politics: ['elections', 'international-relations', 'crime'],
  business: ['finance', 'tech'],
  finance: ['business'],
  science: ['climate', 'weather', 'health', 'tech'],
  climate: ['weather', 'science'],
  society: ['crime', 'education', 'health'],
  tech: ['science', 'business'],
  health: ['science'],
  crime: ['society'],
  culture: ['esports', 'travel'],
  education: ['society'],
  'international-relations': ['elections', 'politics'],
  elections: ['politics'],
};

// Tie-break order for general feeds (earlier wins on equal score).
const PRIORITY: string[] = [
  'fact-checks', 'weather', 'health', 'elections', 'finance', 'tech', 'science', 'climate', 'crime', 'education',
  'international-relations', 'business', 'politics', 'society', 'travel', 'culture',
  ...SPORT_CATEGORY_IDS,
];

const GENERAL_HINTS = new Set(['world', 'home', 'breaking', '']);
const TITLE_W = 3;
const TAG_W = 2;
const BODY_W = 1;
const MIN_STRONG = 3; // at least one title keyword, or tag+body agreement

function scoreAll(title: string, tags: string, body: string, candidates: string[], withCtx = false): Record<string, number> {
  const scores: Record<string, number> = {};
  const full = `${title} ${body}`;
  for (const id of candidates) {
    const rule = COMPILED[id];
    if (!rule) continue;
    if (rule.not && rule.not.test(full)) continue;
    const t = countHits(rule, title, withCtx);
    const g = countHits(rule, tags, withCtx);
    const b = countHits(rule, body, withCtx);
    scores[id] = Math.min(t, 2) * TITLE_W + Math.min(g, 2) * TAG_W + Math.min(b, 3) * BODY_W;
  }
  return scores;
}

function best(scores: Record<string, number>, order: string[], min: number): string | null {
  let bestId: string | null = null;
  let bestScore = 0;
  for (const id of order) {
    const s = scores[id] || 0;
    if (s >= min && s > bestScore) {
      bestId = id;
      bestScore = s;
    }
  }
  return bestId;
}

const RULE_IDS = Object.keys(RULES);

export function classifyArticle(input: ClassifyInput): ClassifyResult {
  const title = input.title || '';
  const body = input.summary || '';
  const tagText = [input.section || '', ...(input.tags || [])].join(' | ');

  const hintId = resolveCategoryId(input.hint) || sectionToCategory(input.hint) || '';
  const sectionId = sectionToCategory(input.section);
  const isSportsGroup = (id: string) => id === 'sports' || SPORT_CATEGORY_IDS.includes(id);

  const scores = scoreAll(title, tagText, body, RULE_IDS);
  const inSportsFeed = hintId === 'sports' || (!hintId && !!sectionId && isSportsGroup(sectionId));
  if (inSportsFeed) {
    // Sports feed: ambiguous team / discipline names are safe to use.
    Object.assign(scores, scoreAll(title, tagText, body, SPORT_CATEGORY_IDS, true));
  }
  const strong = (id: string) => (scores[id] || 0) >= MIN_STRONG;

  let primary: string;

  if (hintId && SPORT_CATEGORY_IDS.includes(hintId)) {
    // Dedicated sport feed: trust it.
    primary = hintId;
  } else if (inSportsFeed) {
    // Generic sports feed: find the specific sport, otherwise keep the generic "sports" bucket.
    const sportOrder = SPORT_CATEGORY_IDS.filter((s) => s !== 'other-sports');
    primary = best(scores, sportOrder, 2) || (strong('other-sports') ? 'other-sports' : 'sports');
  } else if (hintId && !GENERAL_HINTS.has(hintId) && hintId !== 'home') {
    // Topical feed (politics, science, ...): trust the feed, allow strong refinement only.
    primary = hintId;
    const allowed = REFINE[hintId] || [];
    const refined = best(scores, PRIORITY.filter((p) => allowed.includes(p)), MIN_STRONG);
    if (refined) primary = refined;
  } else {
    // General feed (world / top stories / GDELT): classify from the text.
    const sectionPick = sectionId && !isSportsGroup(sectionId) && sectionId !== 'world' ? sectionId : null;
    const textPick = best(scores, PRIORITY, MIN_STRONG);
    if (textPick && isSportsGroup(textPick)) {
      primary = textPick;
    } else {
      primary = sectionPick || textPick || 'world';
      // A text hit with a clearly stronger score beats the section.
      if (sectionPick && textPick && textPick !== sectionPick && (scores[textPick] || 0) >= (scores[sectionPick] || 0) + 3) {
        primary = textPick;
      }
    }
  }

  if (!CATEGORIES.some((c) => c.id === primary)) primary = 'world';

  // Secondary memberships (strong matches only)
  const cats: string[] = [primary];
  const addCat = (id: string | null | undefined) => {
    if (id && CATEGORIES.some((c) => c.id === id) && !cats.includes(id)) cats.push(id);
  };
  if (hintId === 'world') addCat('world');
  for (const id of PRIORITY) {
    if (strong(id) && !(isSportsGroup(primary) && !isSportsGroup(id))) {
      // keep sports articles out of non-sport buckets and vice versa unless the title says so
      addCat(id);
    }
  }
  if (primary === 'elections') addCat('politics');
  if (primary === 'finance') addCat('business');

  return { category: primary, categories: cats.slice(0, 5) };
}

export function isSportsCategory(id: string): boolean {
  return id === 'sports' || SPORT_CATEGORY_IDS.includes(id);
}
