/**
 * Run from a machine with open internet:  npm run check-feeds
 * Fetches every configured feed once and prints OK / FAIL with item counts and a category histogram.
 */
import { newsService } from '../services/newsService.ts';

const items = await newsService.getAllNews(true);
const health = newsService.getFeedHealth();
for (const f of health.feeds.sort((a, b) => Number(b.ok) - Number(a.ok))) {
  console.log(`${f.ok && f.items > 0 ? 'OK  ' : f.ok ? 'EMPTY' : 'FAIL'}  ${String(f.items).padStart(3)}  ${f.ms}ms  ${f.url}${f.error ? '  -> ' + f.error : ''}`);
}
console.log(`\n${health.working} working, ${health.empty} empty, ${health.failing} failing of ${health.checked}; ${items.length} unique articles`);
const counts = await newsService.getCategoryCounts();
console.log('\nArticles per category:');
for (const [id, n] of Object.entries(counts)) console.log(`  ${id.padEnd(24)} ${n}`);
process.exit(0);
