import React, { useState } from 'react';
import { ExternalLink, Radio, CheckCircle2, ChevronRight, Image as ImageIcon } from 'lucide-react';
import { categoryLabel } from '../data/categories.ts';
import { NewsItem } from '../../server/services/types.ts';

interface LeadStoryProps {
  story: NewsItem;
  onOpenArticle: (story: NewsItem) => void;
  onOpenSummary?: (story: NewsItem) => void;
  leadImageOverride?: string;
}

export const LeadStory: React.FC<LeadStoryProps> = ({ story, onOpenArticle, onOpenSummary, leadImageOverride }) => {
  const [imageFailed, setImageFailed] = useState(false);

  const imageUrl = leadImageOverride || story.imageUrl || '';

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl overflow-hidden transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Column: Editorial Content (7 cols) */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
          <div>
            {/* Unboxed Metadata Header */}
            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4">
              <span className="font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                {categoryLabel(story.category).toUpperCase()}
              </span>
              <span aria-hidden="true">·</span>
              <span>{story.publisher}</span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">{formatTime(story.publishedAt)}</span>
              {story.isDeveloping && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                    <Radio className="w-3 h-3 text-amber-500" /> Developing
                  </span>
                </>
              )}
              {story.factCheckStatus === 'verified' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Sourced
                  </span>
                </>
              )}
            </div>

            {/* Headline */}
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold leading-tight mb-4">
              <button
                type="button"
                onClick={() => onOpenArticle(story)}
                className="text-start text-slate-950 dark:text-white hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer transition-colors"
              >
                {story.title}
              </button>
            </h2>

            {/* Factual Summary */}
            <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed font-sans mb-6">
              {story.summary}
            </p>
          </div>

          {/* Action Row */}
          <div className="pt-4 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-4 text-xs font-medium">
            <div className="flex items-center gap-3">
              <button
                onClick={() => onOpenArticle(story)}
                className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-300 hover:underline cursor-pointer text-sm font-semibold min-h-11"
              >
                <span>Read the story</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>

              {onOpenSummary && (
                <button
                  onClick={() => onOpenSummary(story)}
                  className="px-3 min-h-11 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 font-semibold text-sm flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>30s Summary</span>
                </button>
              )}
            </div>

            <a
              href={story.url}
              target="_blank"
              rel="noreferrer"
              className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 min-h-11 text-sm transition-colors"
            >
              <span>Source: {story.publisher}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Right Column: Visual Presentation (5 cols) */}
        <div className="order-first lg:order-last lg:col-span-5 relative bg-stone-100 dark:bg-slate-950 aspect-[16/9] lg:aspect-auto lg:min-h-[340px] flex items-center justify-center overflow-hidden">
          {imageUrl && !imageFailed ? (
            <img
              src={imageUrl}
              alt=""
              width={800}
              height={450}
              fetchPriority="high"
              decoding="async"
              onError={() => setImageFailed(true)}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover absolute inset-0"
            />
          ) : (
            // Zero-broken-image fallback container
            <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 to-stone-200 dark:from-slate-900 dark:to-slate-950 text-slate-500 dark:text-slate-400">
              <ImageIcon className="w-12 h-12 mb-2 stroke-1" />
              <span className="text-sm font-medium text-center max-w-xs text-slate-600 dark:text-slate-300">
                {story.publisher}
              </span>
            </div>
          )}

          {imageUrl && !imageFailed && (
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 text-xs text-stone-100 pointer-events-none">
              <span className="truncate block">{story.imageAttribution || `Image: ${story.publisher}`}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
