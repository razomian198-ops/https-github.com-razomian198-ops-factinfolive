import React, { useEffect, useRef, useState } from 'react';
import {
  Globe,
  Search,
  Sun,
  Moon,
  ShieldCheck,
  Radio,
  ExternalLink,
  ChevronDown,
  Menu,
  X,
  Lock,
  Heart,
  Check,
} from 'lucide-react';
import { SupportedLanguage, TRANSLATIONS } from '../i18n/translations.ts';
import { CATEGORIES, CATEGORY_GROUPS, NAV_STRIP } from '../data/categories.ts';
import { useCategoryCounts, isCategoryHidden } from '../hooks/useCategoryCounts.ts';
import { NewsItem } from '../../server/services/types.ts';

interface HeaderProps {
  currentLanguage: SupportedLanguage;
  onLanguageChange: (lang: SupportedLanguage) => void;
  isDarkMode: boolean;
  onThemeToggle: () => void;
  breakingNews: NewsItem[];
  activeCategory: string;
  onSelectCategory: (catId: string) => void;
  onOpenSearch: () => void;
  onOpenStatusModal: () => void;
  onOpenArticle: (item: NewsItem) => void;
  onOpenAdminModal: () => void;
  onOpenAdminDashboard: () => void;
  onOpenSupporterModal?: () => void;
}

const LANGUAGES: { code: SupportedLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'it', label: 'Italiano' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ur', label: 'اردو' },
  { code: 'ar', label: 'العربية' },
];

// 44px minimum touch target (WCAG 2.5.5 / mobile guidelines)
const ICON_BTN =
  'inline-flex items-center justify-center min-w-11 min-h-11 rounded-md text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer';

export const Header: React.FC<HeaderProps> = ({
  currentLanguage,
  onLanguageChange,
  isDarkMode,
  onThemeToggle,
  breakingNews,
  activeCategory,
  onSelectCategory,
  onOpenSearch,
  onOpenStatusModal,
  onOpenArticle,
  onOpenAdminModal,
  onOpenAdminDashboard,
  onOpenSupporterModal,
}) => {
  const t = TRANSLATIONS[currentLanguage];
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const counts = useCategoryCounts(isMobileMenuOpen);

  // 9 editorial publications (translated)
  const editorialSections = [
    { id: 'latest-news', label: t.latestNews },
    { id: 'blogs', label: t.blogs },
    { id: 'quick-summaries', label: t.quickSummaries },
    { id: 'deep-explainers', label: t.deepExplainers },
    { id: 'research-studies', label: t.researchStudies },
    { id: 'sports-analysis', label: t.sportsAnalysis },
    { id: 'opinion-editorial', label: t.opinionEditorial },
    { id: 'fact-checks', label: t.factChecksNav },
    { id: 'guides-faqs', label: t.guidesFaqs },
  ];
  const desktopNav = editorialSections.filter((s) =>
    ['latest-news', 'blogs', 'deep-explainers', 'quick-summaries', 'fact-checks'].includes(s.id)
  );

  const currentBreaking = breakingNews.length > 0 ? breakingNews[0] : null;

  // Close menus on outside click / Escape; lock scroll behind the mobile drawer
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setIsLangMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLangMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  // Close the drawer whenever the route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [activeCategory]);

  const go = (id: string) => {
    setIsMobileMenuOpen(false);
    onSelectCategory(id);
  };

  const linkClass = (active: boolean) =>
    `inline-flex items-center min-h-11 whitespace-nowrap shrink-0 transition-colors hover:text-blue-700 dark:hover:text-blue-300 ${
      active ? 'text-blue-700 dark:text-blue-300 font-semibold' : ''
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-stone-200 dark:border-slate-800 transition-colors">
      {/* 1. Breaking ribbon (only when a story is genuinely labelled breaking) */}
      {currentBreaking && (
        <div className="bg-slate-900 text-stone-100 text-xs px-4 flex items-center justify-between gap-3 border-b border-slate-800">
          <div className="flex items-center gap-2 overflow-hidden min-w-0">
            <span className="font-semibold tracking-wider uppercase text-blue-300 shrink-0 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              {t.breakingNews}
            </span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <button
              onClick={() => onOpenArticle(currentBreaking)}
              className="text-stone-100 hover:text-white truncate font-medium text-start cursor-pointer transition-colors min-h-9 py-1.5"
            >
              {currentBreaking.title}
            </button>
            <span className="text-slate-400 text-[11px] shrink-0 hidden md:inline">
              ({currentBreaking.publisher} ·{' '}
              {new Date(currentBreaking.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
            </span>
          </div>
          <a
            href={currentBreaking.url}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1 text-slate-300 hover:text-white text-[11px] shrink-0 transition-colors"
          >
            <span>{t.sourceOriginal}</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      )}

      {/* 2. Top bar: brand — editorial links — controls */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-3">
        <button
          onClick={() => go('home')}
          className="flex items-center gap-2.5 text-start cursor-pointer min-h-11 shrink-0"
          aria-label="FactInfoLive – home"
        >
          <span
            className="w-8 h-8 rounded-md bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center font-bold text-lg shadow-sm"
            aria-hidden="true"
          >
            F
          </span>
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white font-editorial">
            FactInfo<span className="text-blue-600 dark:text-blue-400">Live</span>
          </span>
        </button>

        <nav
          aria-label="Editorial sections"
          className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {desktopNav.map((s) => (
            <button
              key={s.id}
              onClick={() => go(s.id)}
              aria-current={activeCategory === s.id ? 'page' : undefined}
              className={linkClass(activeCategory === s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button onClick={onOpenSearch} className={ICON_BTN} aria-label="Search articles and sports" title="Search">
            <Search className="w-5 h-5" aria-hidden="true" />
          </button>

          {onOpenSupporterModal && (
            <button
              onClick={onOpenSupporterModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 min-h-11 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 rounded-md transition-colors cursor-pointer"
            >
              <Heart className="w-4 h-4" aria-hidden="true" />
              <span>Support</span>
            </button>
          )}

          <button
            onClick={onOpenStatusModal}
            className={`${ICON_BTN} hidden lg:inline-flex`}
            aria-label={t.providerStatus}
            title={t.providerStatus}
          >
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          </button>

          {/* Language */}
          <div className="relative hidden sm:block" ref={langRef}>
            <button
              onClick={() => setIsLangMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2.5 min-h-11 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
              aria-label="Select language"
              aria-haspopup="listbox"
              aria-expanded={isLangMenuOpen}
            >
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span className="uppercase">{currentLanguage}</span>
              <ChevronDown className="w-3 h-3 opacity-60" aria-hidden="true" />
            </button>
            {isLangMenuOpen && (
              <ul
                role="listbox"
                aria-label="Language"
                className="absolute end-0 mt-1 w-40 bg-white dark:bg-slate-900 rounded-lg shadow-lg border border-stone-200 dark:border-slate-800 py-1 z-50"
              >
                {LANGUAGES.map((lang) => (
                  <li key={lang.code} role="option" aria-selected={currentLanguage === lang.code}>
                    <button
                      onClick={() => {
                        onLanguageChange(lang.code);
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full text-start px-3 min-h-11 text-sm flex items-center justify-between hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors ${
                        currentLanguage === lang.code
                          ? 'font-semibold text-blue-700 dark:text-blue-300'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span>{lang.label}</span>
                      {currentLanguage === lang.code && <Check className="w-4 h-4" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            onClick={onThemeToggle}
            className={`${ICON_BTN} hidden sm:inline-flex`}
            title={t.themeToggle}
            aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDarkMode ? <Sun className="w-5 h-5 text-amber-400" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
          </button>

          <button
            onClick={() => setIsMobileMenuOpen((o) => !o)}
            className={`${ICON_BTN} lg:hidden`}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* 3. Topic strip: the main news desks + full directory (scrolls inside itself, never the page) */}
      <nav
        aria-label="Topics"
        className="border-t border-stone-200 dark:border-slate-800 bg-stone-50/80 dark:bg-slate-950/80 px-3 sm:px-6 lg:px-8 overflow-x-auto scrollbar-none"
      >
        <div className="max-w-7xl mx-auto flex items-center gap-4 text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
          {NAV_STRIP.map((c) => (
            <button
              key={c.id}
              onClick={() => go(c.id)}
              aria-current={activeCategory === c.id ? 'page' : undefined}
              className={`${linkClass(activeCategory === c.id)} border-b-2 ${
                activeCategory === c.id ? 'border-blue-600 dark:border-blue-400' : 'border-transparent'
              }`}
            >
              {c.label}
            </button>
          ))}
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
          <button
            onClick={() => go('all-topics')}
            className="inline-flex items-center min-h-11 shrink-0 text-blue-700 dark:text-blue-300 hover:underline font-semibold cursor-pointer"
          >
            {t.allCategories}
          </button>
        </div>
      </nav>

      {/* 4. Mobile / tablet drawer: every category, grouped, plus settings */}
      {isMobileMenuOpen && (
        <div
          id="mobile-menu"
          className="lg:hidden border-t border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-y-auto overscroll-contain max-h-[calc(100dvh-7.5rem)] p-4 space-y-5"
        >
          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              onOpenSearch();
            }}
            className="w-full flex items-center gap-2 px-4 min-h-11 rounded-lg border border-stone-300 dark:border-slate-700 text-sm text-slate-600 dark:text-slate-300"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{t.searchPlaceholder}</span>
          </button>

          <section aria-labelledby="drawer-editorial">
            <h2 id="drawer-editorial" className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 mb-2 font-sans">
              Editorial Publications
            </h2>
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              {editorialSections.map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => go(sec.id)}
                  aria-current={activeCategory === sec.id ? 'page' : undefined}
                  className={`text-start px-3 min-h-11 rounded-md transition-colors ${
                    activeCategory === sec.id
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-800 dark:text-slate-200 bg-stone-50 dark:bg-slate-900'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="drawer-topics" className="space-y-2">
            <h2 id="drawer-topics" className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 font-sans">
              Topics
            </h2>
            {CATEGORY_GROUPS.map((group) => {
              const items = CATEGORIES.filter(
                (c) => c.group === group.id && c.id !== 'home' && !isCategoryHidden(c.id, c.group, counts)
              );
              if (items.length === 0) return null;
              const open = group.id === 'news' || items.some((c) => c.id === activeCategory);
              return (
                <details key={group.id} open={open} className="group rounded-lg border border-stone-200 dark:border-slate-800">
                  <summary className="flex items-center justify-between px-3 min-h-11 cursor-pointer text-sm font-semibold text-slate-900 dark:text-white list-none">
                    <span>{group.label}</span>
                    <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="grid grid-cols-2 gap-1.5 p-2 pt-0">
                    {items.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => go(c.id)}
                        aria-current={activeCategory === c.id ? 'page' : undefined}
                        className={`text-start px-3 py-2 min-h-11 rounded-md text-sm transition-colors ${
                          activeCategory === c.id
                            ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'text-slate-800 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-900'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </details>
              );
            })}
          </section>

          <section aria-labelledby="drawer-settings" className="space-y-3">
            <h2 id="drawer-settings" className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 font-sans">
              Settings
            </h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Language">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => onLanguageChange(lang.code)}
                  aria-pressed={currentLanguage === lang.code}
                  className={`px-3 min-h-11 rounded-md text-sm border transition-colors ${
                    currentLanguage === lang.code
                      ? 'border-blue-600 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 font-semibold'
                      : 'border-stone-300 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <button onClick={onThemeToggle} className="inline-flex items-center gap-2 px-3 min-h-11 rounded-md border border-stone-300 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                {isDarkMode ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
                <span>{isDarkMode ? 'Light theme' : 'Dark theme'}</span>
              </button>
              {onOpenSupporterModal && (
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenSupporterModal();
                  }}
                  className="sm:hidden inline-flex items-center gap-2 px-3 min-h-11 rounded-md text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40"
                >
                  <Heart className="w-4 h-4" aria-hidden="true" />
                  <span>Support</span>
                </button>
              )}
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenStatusModal();
                }}
                className="inline-flex items-center gap-2 px-3 min-h-11 rounded-md border border-stone-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{t.providerStatus}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAdminModal();
                }}
                className="inline-flex items-center gap-1.5 min-h-11"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editorial CMS Studio</span>
              </button>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onOpenAdminDashboard();
                }}
                className="inline-flex items-center gap-1.5 min-h-11"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </header>
  );
};
