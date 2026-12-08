import React, { useState } from 'react';
import { Newspaper, ArrowRight } from 'lucide-react';
import { NewsCard } from './NewsCard.tsx';
import { NewsItem } from '../../server/services/types.ts';
import { categoryLabel, SPORT_CATEGORY_IDS } from '../data/categories.ts';
import { SupportedLanguage, TRANSLATIONS } from '../i18n/translations.ts';

function itemMatchesFilter(item: NewsItem, id: string): boolean {
  const cats = item.categories && item.categories.length ? item.categories : [item.category];
  if (id === 'sports') return cats.some((c) => c === 'sports' || SPORT_CATEGORY_IDS.includes(c));
  return cats.includes(id);
}

interface NewsGridProps {
  currentLanguage: SupportedLanguage;
  news: NewsItem[];
  activeCategoryFilter: string;
  onFilterChange: (cat: string) => void;
  onOpenArticle: (item: NewsItem) => void;
  onOpenSummary?: (item: NewsItem) => void;
}

export const NewsGrid: React.FC<NewsGridProps> = ({
  currentLanguage,
  news,
  activeCategoryFilter,
  onFilterChange,
  onOpenArticle,
  onOpenSummary,
}) => {
  const t = TRANSLATIONS[currentLanguage];
  const [displayCount, setDisplayCount] = useState(9);

  const filterOptions = [
    { id: 'all', label: 'All News' },
    { id: 'world', label: 'World' },
    { id: 'politics', label: 'Politics' },
    { id: 'sports', label: 'Sports' },
    { id: 'business', label: 'Economy' },
    { id: 'tech', label: 'Tech & AI' },
    { id: 'science', label: 'Science & Space' },
    { id: 'health', label: 'Health' },
    { id: 'climate', label: 'Climate' },
    { id: 'fact-checks', label: 'Fact Checks' },
  ];

  const filteredNews = news.filter((item) => activeCategoryFilter === 'all' || itemMatchesFilter(item, activeCategoryFilter));
  const visibleNews = filteredNews.slice(0, displayCount);

  return (
    <section className="space-y-6" aria-labelledby="latest-feed-title">
      <div className="flex flex-col gap-3 pb-3 border-b border-stone-200 dark:border-slate-800">
        <div>
          <h2 id="latest-feed-title" className="text-xl sm:text-2xl font-bold font-editorial text-slate-950 dark:text-white">
            {t.latestWorldNews}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Newest first · from named public news feeds</p>
        </div>

        {/* Filters: wrap on mobile instead of forcing a sideways scroll */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter stories by topic">
          {filterOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                onFilterChange(opt.id);
                setDisplayCount(9);
              }}
              aria-pressed={activeCategoryFilter === opt.id}
              className={`px-3.5 min-h-11 text-sm rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeCategoryFilter === opt.id
                  ? 'bg-slate-900 dark:bg-stone-100 text-white dark:text-slate-900 font-semibold'
                  : 'text-slate-700 dark:text-slate-300 bg-stone-100 dark:bg-slate-800/60 hover:bg-stone-200 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {visibleNews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {visibleNews.map((item) => (
            <NewsCard key={item.id} item={item} onOpenArticle={onOpenArticle} onOpenSummary={onOpenSummary} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-stone-300 dark:border-slate-700 p-8">
          <Newspaper className="w-10 h-10 text-slate-500 mx-auto mb-3" aria-hidden="true" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">{t.noData}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto">{t.noDataDesc}</p>
          {activeCategoryFilter !== 'all' && (
            <button
              onClick={() => onFilterChange('all')}
              className="mt-4 px-5 min-h-11 rounded-lg bg-slate-900 dark:bg-stone-100 text-white dark:text-slate-900 text-sm font-semibold cursor-pointer"
            >
              Show all news
            </button>
          )}
        </div>
      )}

      {visibleNews.length < filteredNews.length && (
        <div className="text-center pt-2">
          <button
            onClick={() => setDisplayCount((prev) => prev + 9)}
            className="px-6 min-h-11 bg-white dark:bg-slate-900 border border-stone-300 dark:border-slate-700 text-slate-900 dark:text-stone-200 text-sm font-semibold rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <span>Load more ({filteredNews.length - visibleNews.length} remaining)</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
};
