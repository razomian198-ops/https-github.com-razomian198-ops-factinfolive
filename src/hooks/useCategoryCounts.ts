import { useEffect, useState } from 'react';

/** Real per-category article counts from /api/news/categories (null while unknown or if the API is unavailable). */
export function useCategoryCounts(enabled: boolean): Record<string, number> | null {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetch('/api/news/categories')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d?.counts && (d.counts.home || 0) > 0) setCounts(d.counts);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [enabled]);
  return counts;
}

/** A wire category that has no stories right now should not be advertised (sports, special and editorial entries always stay). */
export function isCategoryHidden(id: string, group: string, counts: Record<string, number> | null): boolean {
  if (!counts) return false;
  if (!['news', 'science', 'society'].includes(group)) return false;
  if (['home', 'explainers', 'about'].includes(id)) return false;
  return (counts[id] ?? 0) === 0;
}
