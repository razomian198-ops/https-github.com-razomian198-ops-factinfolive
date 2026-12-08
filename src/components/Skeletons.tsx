import React from 'react';

const bar = 'rounded bg-stone-200 dark:bg-slate-800 animate-pulse motion-reduce:animate-none';

export const CardSkeleton: React.FC = () => (
  <div className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl overflow-hidden" aria-hidden="true">
    <div className={`aspect-[16/10] w-full ${bar} rounded-none`} />
    <div className="p-5 space-y-3">
      <div className={`h-3 w-1/2 ${bar}`} />
      <div className={`h-5 w-full ${bar}`} />
      <div className={`h-5 w-4/5 ${bar}`} />
      <div className={`h-3 w-full ${bar}`} />
      <div className={`h-3 w-2/3 ${bar}`} />
    </div>
  </div>
);

export const NewsGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div role="status" aria-live="polite" aria-label="Loading stories" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

export const LeadSkeleton: React.FC = () => (
  <div
    className="bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
    aria-hidden="true"
  >
    <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
      <div className={`h-3 w-1/3 ${bar}`} />
      <div className={`h-8 w-full ${bar}`} />
      <div className={`h-8 w-3/4 ${bar}`} />
      <div className={`h-4 w-full ${bar}`} />
      <div className={`h-4 w-5/6 ${bar}`} />
    </div>
    <div className={`lg:col-span-5 min-h-[220px] ${bar} rounded-none`} />
  </div>
);

export const PageSkeleton: React.FC = () => (
  <div role="status" aria-live="polite" aria-label="Loading" className="space-y-8">
    <LeadSkeleton />
    <NewsGridSkeleton count={3} />
  </div>
);

export const ErrorPanel: React.FC<{ title?: string; message?: string; onRetry?: () => void }> = ({
  title = 'We could not load this right now',
  message = 'Please check your connection and try again.',
  onRetry,
}) => (
  <div role="alert" className="text-center py-12 px-6 bg-white dark:bg-slate-900 rounded-xl border border-stone-200 dark:border-slate-800">
    <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-4 inline-flex items-center justify-center px-5 min-h-11 rounded-lg bg-slate-900 dark:bg-stone-100 text-white dark:text-slate-900 text-sm font-semibold cursor-pointer"
      >
        Try again
      </button>
    )}
  </div>
);
