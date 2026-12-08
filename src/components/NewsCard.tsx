import React, { useState } from 'react';
import { ExternalLink, ChevronRight, Newspaper } from 'lucide-react';
import { NewsItem } from '../../server/services/types.ts';
import { categoryLabel } from '../data/categories.ts';
import { timeAgo, fullDate } from '../utils/time.ts';

interface NewsCardProps {
  item: NewsItem;
  onOpenArticle: (item: NewsItem) => void;
  onOpenSummary?: (item: NewsItem) => void;
}

/** Shared story card: fixed 16:10 image slot (no layout shift), lazy image with neutral fallback, source + time. */
export const NewsCard: React.FC<NewsCardProps> = ({ item, onOpenArticle, onOpenSummary }) => {
  const [broken, setBroken] = useState(false);
  const showImage = !!item.imageUrl && !broken;

  return (
    <article className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 dark:hover:border-slate-700 transition-colors group">
      <button
        type="button"
        onClick={() => onOpenArticle(item)}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block w-full aspect-[16/10] bg-stone-100 dark:bg-slate-950 overflow-hidden cursor-pointer"
      >
        {showImage ? (
          <img
            src={item.imageUrl}
            alt=""
            width={640}
            height={400}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setBroken(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-500 dark:text-slate-400">
            <Newspaper className="w-8 h-8 mb-2 stroke-1" />
            <span className="text-xs font-medium text-center line-clamp-1">{item.publisher}</span>
          </span>
        )}
        <span className="absolute top-3 start-3 bg-slate-900/90 text-white text-[11px] font-semibold px-2 py-0.5 rounded uppercase tracking-wider">
          {categoryLabel(item.category)}
        </span>
      </button>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400 mb-2">
          <span className="font-semibold text-slate-800 dark:text-slate-200">{item.publisher}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={item.publishedAt} title={fullDate(item.publishedAt)} className="font-tabular">
            {timeAgo(item.publishedAt)}
          </time>
        </div>

        <h3 className="text-base sm:text-lg font-bold font-editorial leading-snug mb-2 line-clamp-3">
          <button
            type="button"
            onClick={() => onOpenArticle(item)}
            className="text-start text-slate-950 dark:text-white hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer transition-colors"
          >
            {item.title}
          </button>
        </h3>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3">{item.summary}</p>
      </div>

      <div className="px-4 sm:px-5 border-t border-stone-100 dark:border-slate-800 flex items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenArticle(item)}
            className="inline-flex items-center gap-1 min-h-11 pe-2 text-blue-700 dark:text-blue-300 hover:underline font-semibold cursor-pointer"
          >
            <span>Read</span>
            <ChevronRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
          </button>
          {onOpenSummary && (
            <button
              type="button"
              onClick={() => onOpenSummary(item)}
              className="inline-flex items-center min-h-11 px-2 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-medium cursor-pointer"
              title="10-point, 30-second summary"
            >
              30s summary
            </button>
          )}
        </div>
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 min-h-11 ps-2 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white"
          aria-label={`Open original on ${item.publisher} (new tab)`}
        >
          <span>Source</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
};
