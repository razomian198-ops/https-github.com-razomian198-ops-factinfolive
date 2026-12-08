import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Header } from './components/Header.tsx';
import { LeadStory } from './components/LeadStory.tsx';
import { LiveSportsCenter } from './components/LiveSportsCenter.tsx';
import { NewsGrid } from './components/NewsGrid.tsx';
import { AdBanner } from './components/AdBanner.tsx';
import { Footer } from './components/Footer.tsx';
import {
  NewsItem,
  SportsFixture,
  SportsStanding,
  EditorialArticle
} from '../server/services/types.ts';
import { SupportedLanguage } from './i18n/translations.ts';
import { getCategoryById, resolveCategoryId } from './data/categories.ts';
import { Loader2 } from 'lucide-react';
import { NewsCard } from './components/NewsCard.tsx';
import { PageSkeleton, ErrorPanel } from './components/Skeletons.tsx';
import { usePageMeta } from './hooks/usePageMeta.ts';

// Heavy / rarely used parts are code-split and only downloaded when needed
const AskAiPanel = lazy(() => import('./components/AskAiPanel.tsx').then((m) => ({ default: m.AskAiPanel })));
const ArticleModal = lazy(() => import('./components/ArticleModal.tsx').then((m) => ({ default: m.ArticleModal })));
const SearchModal = lazy(() => import('./components/SearchModal.tsx').then((m) => ({ default: m.SearchModal })));
const ProviderStatusModal = lazy(() => import('./components/ProviderStatusModal.tsx').then((m) => ({ default: m.ProviderStatusModal })));
const EditorialPolicyView = lazy(() => import('./components/EditorialPolicyView.tsx').then((m) => ({ default: m.EditorialPolicyView })));
const CategoryView = lazy(() => import('./components/CategoryView.tsx').then((m) => ({ default: m.CategoryView })));
const AllTopicsModal = lazy(() => import('./components/AllTopicsModal.tsx').then((m) => ({ default: m.AllTopicsModal })));
const EditorialSectionView = lazy(() => import('./components/EditorialSectionView.tsx').then((m) => ({ default: m.EditorialSectionView })));
const BlogDetailView = lazy(() => import('./components/BlogDetailView.tsx').then((m) => ({ default: m.BlogDetailView })));
const StructuredSummaryModal = lazy(() => import('./components/StructuredSummaryModal.tsx').then((m) => ({ default: m.StructuredSummaryModal })));
const EditorialAdminModal = lazy(() => import('./components/EditorialAdminModal.tsx').then((m) => ({ default: m.EditorialAdminModal })));
const AdminDashboard = lazy(() => import('./components/AdminDashboard.tsx').then((m) => ({ default: m.AdminDashboard })));
const SupporterModal = lazy(() => import('./components/SupporterModal.tsx').then((m) => ({ default: m.SupporterModal })));
const SponsorshipModal = lazy(() => import('./components/SponsorshipModal.tsx').then((m) => ({ default: m.SponsorshipModal })));

const EDITORIAL_SECTIONS = [
  'latest-news',
  'blogs',
  'quick-summaries',
  'deep-explainers',
  'research-studies',
  'sports-analysis',
  'opinion-editorial',
  'fact-checks',
  'guides-faqs',
];

/** URL path -> category/section id (null = not a category path). */
function categoryFromPath(pathname: string): string | null {
  const seg = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!seg) return 'home';
  if (EDITORIAL_SECTIONS.includes(seg)) return seg;
  const id = resolveCategoryId(seg);
  if (!id) return null;
  return id === 'explainers' ? 'deep-explainers' : id;
}

/** Section/category id -> pretty URL path. */
function pathForCategory(cat: string): string {
  if (cat === 'home') return '/';
  if (EDITORIAL_SECTIONS.includes(cat)) return `/${cat}`;
  return `/${getCategoryById(cat)?.slug || cat}`;
}

export default function App() {
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<string>(() =>
    typeof window !== 'undefined' ? categoryFromPath(window.location.pathname) || 'home' : 'home'
  );
  const [news, setNews] = useState<NewsItem[]>([]);
  const [breakingNews, setBreakingNews] = useState<NewsItem[]>([]);
  const [fixtures, setFixtures] = useState<SportsFixture[]>([]);
  const [standings, setStandings] = useState<SportsStanding[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [newsError, setNewsError] = useState<boolean>(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);

  // Dedicated Route: /admin Full Dashboard State
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname.startsWith('/admin');
    }
    return false;
  });

  // Editorial & CMS state
  const [selectedBlogSlug, setSelectedBlogSlug] = useState<string | null>(null);
  const [activeBlogArticle, setActiveBlogArticle] = useState<EditorialArticle | null>(null);
  const [loadingBlogArticle, setLoadingBlogArticle] = useState(false);
  const [relatedBlogArticles, setRelatedBlogArticles] = useState<EditorialArticle[]>([]);
  const [selectedSummaryStory, setSelectedSummaryStory] = useState<NewsItem | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Monetization Modals state
  const [isSupporterModalOpen, setIsSupporterModalOpen] = useState(false);
  const [isSponsorshipModalOpen, setIsSponsorshipModalOpen] = useState(false);

  // Navigation Modals state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isAllTopicsOpen, setIsAllTopicsOpen] = useState(false);

  // Sync /admin URL path with browser navigation
  useEffect(() => {
    const handlePopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
      const cat = categoryFromPath(window.location.pathname);
      if (cat) {
        setSelectedBlogSlug(null);
        setActiveCategory(cat);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync dark class on root document element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Language + text direction on <html> (RTL for Urdu / Arabic)
  useEffect(() => {
    document.documentElement.lang = currentLanguage;
    document.documentElement.dir = currentLanguage === 'ur' || currentLanguage === 'ar' ? 'rtl' : 'ltr';
  }, [currentLanguage]);

  // Initial Data Fetch
  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      try {
        setLoading(true);
        setNewsError(false);
        const [newsRes, breakingRes, sportsRes, standingsRes] = await Promise.allSettled([
          fetch('/api/news').then((r) => r.json()),
          fetch('/api/news/breaking').then((r) => r.json()),
          fetch('/api/sports/fixtures').then((r) => r.json()),
          fetch('/api/sports/standings').then((r) => r.json()),
        ]);

        if (!isMounted) return;

        if (newsRes.status === 'fulfilled' && newsRes.value?.items) {
          setNews(newsRes.value.items);
        } else {
          setNewsError(true);
        }
        if (breakingRes.status === 'fulfilled' && Array.isArray(breakingRes.value)) {
          setBreakingNews(breakingRes.value);
        }
        if (sportsRes.status === 'fulfilled' && Array.isArray(sportsRes.value)) {
          setFixtures(sportsRes.value);
        }
        if (standingsRes.status === 'fulfilled' && Array.isArray(standingsRes.value)) {
          setStandings(standingsRes.value);
        }
      } catch (err) {
        console.error('Failed to load initial platform data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  // Fetch individual blog/explainer article when selectedBlogSlug changes
  useEffect(() => {
    if (!selectedBlogSlug) {
      setActiveBlogArticle(null);
      return;
    }

    setLoadingBlogArticle(true);
    fetch(`/api/editorial/articles/${selectedBlogSlug}`)
      .then((res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then((data: EditorialArticle) => {
        setActiveBlogArticle(data);
        setLoadingBlogArticle(false);
        // Also fetch related articles in same department
        fetch(`/api/editorial/articles?category=${data.category}&limit=4`)
          .then((r) => r.json())
          .then((relData) => {
            if (relData?.items) {
              setRelatedBlogArticles(relData.items.filter((a: EditorialArticle) => a.id !== data.id));
            }
          })
          .catch(() => {});
      })
      .catch(() => {
        setLoadingBlogArticle(false);
      });
  }, [selectedBlogSlug]);

  // Per-page SEO tags (title, description, canonical, OG)
  const metaDef = getCategoryById(activeCategory);
  const editorialTitle = EDITORIAL_SECTIONS.includes(activeCategory)
    ? activeCategory.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    : undefined;
  usePageMeta(
    isAdminRoute
      ? { title: 'Admin', description: 'Administration', path: '/admin' }
      : selectedBlogSlug && activeBlogArticle
      ? {
          title: activeBlogArticle.title,
          description: activeBlogArticle.subtitle || activeBlogArticle.content?.slice(0, 200),
          path: `/article/${selectedBlogSlug}`,
          type: 'article',
        }
      : activeCategory === 'home'
      ? { path: '/' }
      : { title: metaDef?.name || editorialTitle, description: metaDef?.description, path: pathForCategory(activeCategory) }
  );

  // If user navigated to /admin, render the full Admin Dashboard
  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-stone-50 dark:bg-slate-950 text-slate-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-200">
        <Suspense fallback={<div className="p-10"><PageSkeleton /></div>}>
        <AdminDashboard
          currentLanguage={currentLanguage}
          onBackToHome={() => {
            window.history.pushState({}, '', '/');
            setIsAdminRoute(false);
            setActiveCategory('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenArticleBySlug={(slug) => {
            window.history.pushState({}, '', `/article/${slug}`);
            setSelectedBlogSlug(slug);
            setIsAdminRoute(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
        </Suspense>
      </div>
    );
  }

  // Single navigation entry point for every category link (header, footer, topic directory, empty states)
  const navigateCategory = (cat: string) => {
    setSelectedBlogSlug(null);
    if (cat === 'all-topics') {
      setIsAllTopicsOpen(true);
      return;
    }
    const target = cat === 'explainers' ? 'deep-explainers' : cat === 'all' ? 'home' : cat;
    setActiveCategory(target);
    const path = pathForCategory(target);
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Prefer a lead story that has a real photo from its source; fall back to the newest item.
  const leadStory = news.length > 0 ? news.slice(0, 8).find((n) => n.imageUrl) || news[0] : null;
  const scienceStories = news.filter((n) => n.category === 'science' && n.id !== leadStory?.id).slice(0, 3);

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 text-slate-900 dark:text-stone-100 flex flex-col font-sans transition-colors duration-200">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      {/* Primary Masthead & Navigation */}
      <Header
        currentLanguage={currentLanguage}
        onLanguageChange={setCurrentLanguage}
        isDarkMode={isDarkMode}
        onThemeToggle={() => setIsDarkMode(!isDarkMode)}
        breakingNews={breakingNews}
        activeCategory={activeCategory}
        onSelectCategory={navigateCategory}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenStatusModal={() => setIsStatusModalOpen(true)}
        onOpenArticle={(item) => setSelectedArticle(item)}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
        onOpenAdminDashboard={() => {
          window.history.pushState({}, '', '/admin');
          setIsAdminRoute(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSupporterModal={() => setIsSupporterModalOpen(true)}
      />

      {/* Main Container */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto outline-none px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10 sm:space-y-12">
        {/* Ethical Ad Banner: Header Billboard (Renders only if enabled by admin in Revenue settings) */}
        <AdBanner slot="headerBillboard" className="w-full" />

        <Suspense fallback={<PageSkeleton />}>
        {selectedBlogSlug ? (
          /* View Individual Blog / Deep Explainer / Research Article */
          loadingBlogArticle ? (
            <div className="flex items-center justify-center py-32 text-blue-600">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : activeBlogArticle ? (
            <BlogDetailView
              currentLanguage={currentLanguage}
              article={activeBlogArticle}
              onBack={() => setSelectedBlogSlug(null)}
              onOpenArticleBySlug={(slug) => {
                setSelectedBlogSlug(slug);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              relatedArticles={relatedBlogArticles}
            />
          ) : (
            <div className="text-center py-20 text-slate-500">
              Article not found or pending editorial review.
            </div>
          )
        ) : EDITORIAL_SECTIONS.includes(activeCategory) ? (
          /* Dedicated View for the 9 Editorial Channels (Blogs, Quick Summaries, Deep Explainers, etc.) */
          <EditorialSectionView
            currentLanguage={currentLanguage}
            sectionType={activeCategory}
            onBackToHome={() => navigateCategory('home')}
            onOpenArticleBySlug={(slug) => {
              setSelectedBlogSlug(slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenNewsArticle={(item) => setSelectedArticle(item)}
            onOpenNewsSummary={(item) => setSelectedSummaryStory(item)}
            onOpenSummaryModal={(art) => {
              setSelectedSummaryStory({
                id: art.id,
                title: art.title,
                summary: art.subtitle || art.content.slice(0, 200),
                content: art.content,
                publisher: `FactInfoLive / ${art.author.name}`,
                author: art.author.name,
                url: `${window.location.origin}/article/${art.slug}`,
                publishedAt: art.publishedAt || art.updatedAt,
                retrievedAt: new Date().toISOString(),
                category: art.category,
                language: 'en',
                tags: art.tags,
                sourceType: 'academic',
              });
            }}
          />
        ) : activeCategory === 'about' ? (
          /* Editorial Policy & Standards View */
          <EditorialPolicyView
            currentLanguage={currentLanguage}
            onBackToHome={() => navigateCategory('home')}
          />
        ) : activeCategory !== 'home' ? (
          /* Reusable Category Page for any category */
          <CategoryView
            currentLanguage={currentLanguage}
            categoryId={activeCategory}
            onBackToHome={() => navigateCategory('home')}
            onOpenArticle={(item) => setSelectedArticle(item)}
            onSelectCategory={navigateCategory}
            allFixtures={fixtures}
            allStandings={standings}
          />
        ) : (
          /* Home Page Experience */
          loading ? (
            <PageSkeleton />
          ) : (
          <>
            <h1 className="sr-only">FactInfoLive – global news, live sports and science, with sources on every story</h1>
            {newsError && news.length === 0 && (
              <ErrorPanel
                title="News feed is unavailable right now"
                message="We could not reach the news service. Your connection may be down, or the service is restarting."
                onRetry={() => setReloadKey((k) => k + 1)}
              />
            )}
            {!newsError && news.length === 0 && (
              <ErrorPanel
                title="No stories available yet"
                message="Our source feeds returned nothing just now. We never invent stories, so please try again in a minute."
                onRetry={() => setReloadKey((k) => k + 1)}
              />
            )}
            {/* A. Lead Story */}
            {leadStory && (
              <LeadStory
                story={leadStory}
                onOpenArticle={(story) => setSelectedArticle(story)}
                onOpenSummary={(story) => setSelectedSummaryStory(story)}
              />
            )}

            {/* D. Latest World News Feed Grid */}
            {news.length > 0 && <NewsGrid
              currentLanguage={currentLanguage}
              news={news.filter((n) => n.id !== leadStory?.id)}
              activeCategoryFilter={activeCategoryFilter}
              onFilterChange={setActiveCategoryFilter}
              onOpenArticle={(item) => setSelectedArticle(item)}
              onOpenSummary={(item) => setSelectedSummaryStory(item)}
            />}

            {/* B. Live Sports Center */}
            <LiveSportsCenter
              currentLanguage={currentLanguage}
              fixtures={fixtures}
              standings={standings}
            />

            {/* In-Article Contextual Ad Banner */}
            <AdBanner slot="inArticle" />

            {/* C. Ask FactInfoLive AI Assistant */}
            <AskAiPanel currentLanguage={currentLanguage} />

            {/* E. Science & Space desk: latest real science stories from our feeds (hidden when there are none) */}
            {scienceStories.length > 0 && (
              <section className="space-y-4" aria-labelledby="science-desk-title">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-slate-800">
                  <h2 id="science-desk-title" className="text-xl sm:text-2xl font-bold font-editorial text-slate-950 dark:text-white">
                    Science &amp; Space
                  </h2>
                  <button
                    onClick={() => navigateCategory('science')}
                    className="min-h-11 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
                  >
                    All science stories →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {scienceStories.map((item) => (
                    <NewsCard
                      key={item.id}
                      item={item}
                      onOpenArticle={(it) => setSelectedArticle(it)}
                      onOpenSummary={(it) => setSelectedSummaryStory(it)}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
          )
        )}
        </Suspense>
      </main>

      {/* Broadsheet Footer */}
      <Footer
        currentLanguage={currentLanguage}
        onSelectCategory={navigateCategory}
        onOpenStatusModal={() => setIsStatusModalOpen(true)}
        onOpenAdminDashboard={() => {
          window.history.pushState({}, '', '/admin');
          setIsAdminRoute(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSupporterModal={() => setIsSupporterModalOpen(true)}
        onOpenSponsorshipModal={() => setIsSponsorshipModalOpen(true)}
      />

      {/* Modals: mounted (and downloaded) only when opened */}
      <Suspense fallback={null}>
        {selectedArticle && (
          <ArticleModal currentLanguage={currentLanguage} article={selectedArticle} onClose={() => setSelectedArticle(null)} />
        )}

        {selectedSummaryStory && (
          <StructuredSummaryModal
            currentLanguage={currentLanguage}
            story={selectedSummaryStory}
            onClose={() => setSelectedSummaryStory(null)}
          />
        )}

        {isSearchOpen && (
          <SearchModal
            currentLanguage={currentLanguage}
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            onOpenArticle={(item) => setSelectedArticle(item)}
          />
        )}

        {isStatusModalOpen && (
          <ProviderStatusModal
            currentLanguage={currentLanguage}
            isOpen={isStatusModalOpen}
            onClose={() => setIsStatusModalOpen(false)}
          />
        )}

        {isAllTopicsOpen && (
          <AllTopicsModal
            currentLanguage={currentLanguage}
            isOpen={isAllTopicsOpen}
            onClose={() => setIsAllTopicsOpen(false)}
            onSelectCategory={navigateCategory}
          />
        )}

        {isAdminModalOpen && (
          <EditorialAdminModal
            currentLanguage={currentLanguage}
            isOpen={isAdminModalOpen}
            onClose={() => setIsAdminModalOpen(false)}
            onArticlePublished={(art) => {
              setSelectedBlogSlug(art.slug);
            }}
          />
        )}

        {isSupporterModalOpen && (
          <SupporterModal
            currentLanguage={currentLanguage}
            isOpen={isSupporterModalOpen}
            onClose={() => setIsSupporterModalOpen(false)}
          />
        )}

        {isSponsorshipModalOpen && (
          <SponsorshipModal
            currentLanguage={currentLanguage}
            isOpen={isSponsorshipModalOpen}
            onClose={() => setIsSponsorshipModalOpen(false)}
          />
        )}
      </Suspense>
    </div>
  );
}
