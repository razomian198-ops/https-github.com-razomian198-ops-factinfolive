import React, { useEffect, useState } from 'react';
import { ArrowLeft, Newspaper, Trophy, ExternalLink, ChevronRight, AlertCircle, Loader2 } from 'lucide-react';
import { CATEGORIES, CategoryDef, getCategoryById, getRelatedCategories } from '../data/categories.ts';
import { NewsItem, SportsFixture, SportsStanding } from '../../server/services/types.ts';
import { NewsCard } from './NewsCard.tsx';
import { NewsGridSkeleton } from './Skeletons.tsx';
import { SupportedLanguage, TRANSLATIONS } from '../i18n/translations.ts';

interface CategoryViewProps {
  currentLanguage: SupportedLanguage;
  categoryId: string;
  onBackToHome: () => void;
  onOpenArticle: (item: NewsItem) => void;
  onSelectCategory?: (catId: string) => void;
  allFixtures: SportsFixture[];
  allStandings: SportsStanding[];
}

export const CategoryView: React.FC<CategoryViewProps> = ({
  currentLanguage,
  categoryId,
  onBackToHome,
  onOpenArticle,
  onSelectCategory,
  allFixtures,
  allStandings,
}) => {
  const t = TRANSLATIONS[currentLanguage];
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sort, setSort] = useState<'newest' | 'source'>('newest');
  const [visibleCount, setVisibleCount] = useState(12);
  const [reloadKey, setReloadKey] = useState(0);

  const categoryDef: CategoryDef =
    getCategoryById(categoryId) || {
      id: categoryId,
      name: categoryId.replace(/-/g, ' ').toUpperCase(),
      slug: categoryId,
      group: 'news',
      description: 'Departmental reporting and verified intelligence stream.',
    };

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setLoadError(false);
    setNews([]);
    setVisibleCount(12);
    setSort('newest');

    fetch(`/api/news?category=${encodeURIComponent(categoryDef.id)}&limit=60`)
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setNews(data.items || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoadError(true);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [categoryId, reloadKey]);

  // If this is a sports category, filter relevant fixtures and standings
  const isSportsHub = categoryDef.id === 'sports';
  const relevantFixtures = isSportsHub
    ? allFixtures
    : categoryDef.sportKey
    ? allFixtures.filter((f) => f.sport === categoryDef.sportKey)
    : [];

  const relevantStandings = isSportsHub
    ? allStandings
    : categoryDef.sportKey
    ? allStandings.filter((s) => s.sport === categoryDef.sportKey)
    : [];
  const related = getRelatedCategories(categoryDef.id, 6);
  const sortedNews =
    sort === 'source'
      ? [...news].sort((a, b) => a.publisher.localeCompare(b.publisher) || +new Date(b.publishedAt) - +new Date(a.publishedAt))
      : categoryDef.id === 'trending'
      ? news
      : [...news].sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 animate-fade-in">
      {/* Back to Home */}
      <div>
        <button
          onClick={onBackToHome}
          className="inline-flex items-center gap-1.5 min-h-11 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Front Page</span>
        </button>
      </div>

      {/* Category Header */}
      <div className="border-b border-stone-200 dark:border-slate-800 pb-6">
        <div className="text-xs uppercase font-semibold text-blue-700 dark:text-blue-300 tracking-wider mb-2">
          Departmental Intelligence · {categoryDef.group.toUpperCase()}
        </div>
        <h1 className="text-2xl sm:text-4xl font-bold font-editorial text-slate-950 dark:text-white mb-3">
          {categoryDef.name}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-3xl font-sans leading-relaxed">
          {categoryDef.description}
        </p>
      </div>

      {/* Relevant Sports Center Integration for Sports Categories */}
      {(categoryDef.sportKey || isSportsHub) && (relevantFixtures.length > 0 || relevantStandings.length > 0) && (
        <div className="p-6 bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold font-editorial text-slate-900 dark:text-white">
              Official {categoryDef.name} Fixtures & Standings Telemetry
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {relevantFixtures.map((fix) => (
              <div
                key={fix.id}
                className="p-4 rounded-lg bg-white dark:bg-slate-950 border border-stone-200 dark:border-slate-800 text-xs flex justify-between items-center"
              >
                <div>
                  <div className="text-slate-500 dark:text-slate-400 mb-1 text-[11px] uppercase tracking-wide">
                    {fix.competition} · {fix.status.toUpperCase()}
                  </div>
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">
                    {fix.homeTeam.name} {fix.homeTeam.score !== undefined ? `(${fix.homeTeam.score})` : ''} vs{' '}
                    {fix.awayTeam.name} {fix.awayTeam.score !== undefined ? `(${fix.awayTeam.score})` : ''}
                  </div>
                  <div className="text-slate-500 text-[11px] mt-1">{fix.venue}</div>
                </div>
                {fix.officialSourceUrl && (
                  <a
                    href={fix.officialSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 text-[11px] shrink-0"
                  >
                    <span>Match Center</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dispatches Feed */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold font-editorial text-slate-950 dark:text-white">
            Latest Verified Coverage
            {!loading && news.length > 0 && (
              <span className="ms-2 text-sm font-normal text-slate-600 dark:text-slate-400">({news.length})</span>
            )}
          </h2>
          {!loading && news.length > 1 && categoryDef.id !== 'trending' && (
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <span>Sort</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'newest' | 'source')}
                className="min-h-11 px-3 rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-stone-100 text-sm"
              >
                <option value="newest">Newest first</option>
                <option value="source">Source A–Z</option>
              </select>
            </label>
          )}
        </div>

        {loading ? (
          <NewsGridSkeleton count={6} />
        ) : news.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {sortedNews.slice(0, visibleCount).map((item) => (
                <NewsCard key={item.id} item={item} onOpenArticle={onOpenArticle} />
              ))}
            </div>
            {visibleCount < sortedNews.length && (
              <div className="text-center pt-6">
                <button
                  onClick={() => setVisibleCount((c) => c + 12)}
                  className="px-6 min-h-11 bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 text-slate-900 dark:text-stone-200 text-sm font-semibold rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Load more ({sortedNews.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        ) : (
          /* Empty / limitation explanation */
          <div className="p-8 rounded-xl bg-stone-50 dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-slate-500 dark:text-slate-400 mx-auto opacity-60" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {loadError ? 'The news service could not be reached' : `No verified dispatches in ${categoryDef.name} right now`}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
              {loadError
                ? 'Please try again in a moment.'
                : 'In accordance with our anti-fabrication editorial policy, FactInfoLive does not generate synthetic reports when none of our source feeds currently carry a story for this department. Try a related department or the latest world news.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => (onSelectCategory ? onSelectCategory('world') : onBackToHome())}
                className="px-4 min-h-11 bg-slate-900 dark:bg-stone-100 text-white dark:text-slate-900 rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Latest World News
              </button>
              {loadError && (
                <button
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="px-4 min-h-11 border border-stone-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg text-sm font-semibold cursor-pointer"
                >
                  Try again
                </button>
              )}
              {onSelectCategory &&
                related
                  .filter((r) => r.id !== 'world')
                  .map((r) => (
                    <button
                      key={r.id}
                      onClick={() => onSelectCategory(r.id)}
                      className="px-3 min-h-11 border border-stone-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-medium hover:border-blue-500 transition-colors cursor-pointer"
                    >
                      {r.name}
                    </button>
                  ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
