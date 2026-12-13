import { useMemo, useState } from 'react';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { WebsiteCard } from '../components/WebsiteCard';
import { COUNTRIES, LANGUAGES } from '../constants';
import type { CategoryItem, PageRoute, WebsiteListing } from '../types';

interface BrowsePageProps {
  mode: 'browse' | 'categories';
  approvedSites: WebsiteListing[];
  categories: CategoryItem[];
  loading: boolean;
  initialSearch: string;
  initialCategory: string;
  onNavigate: (page: PageRoute) => void;
  onPreviewSite: (site: WebsiteListing) => void;
}

export function BrowsePage({
  mode,
  approvedSites,
  categories,
  loading,
  initialSearch,
  initialCategory,
  onNavigate,
  onPreviewSite,
}: BrowsePageProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [selectedCountry, setSelectedCountry] = useState('All');
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'visits' | 'az'>('featured');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories],
  );

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = approvedSites.filter((site) => {
      if (
        selectedCategory !== 'All' &&
        site.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (selectedLanguage !== 'All' && site.language !== selectedLanguage) {
        return false;
      }
      if (selectedCountry !== 'All' && site.country !== selectedCountry) {
        return false;
      }
      if (q) {
        const cleanQuery = q.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
        const hay = `${site.websiteName} ${site.brandName} ${site.websiteUrl} ${site.normalizedUrl || ''} ${site.keywords || ''} ${site.description} ${site.category}`.toLowerCase();
        const tokens = cleanQuery.split(/[\s,]+/).filter(Boolean);
        const matchesAnyToken = tokens.some((t) => hay.includes(t));
        if (!hay.includes(cleanQuery) && !matchesAnyToken) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'az') {
        return a.websiteName.localeCompare(b.websiteName);
      }
      if (sortBy === 'visits') {
        return (b.clicks || 0) - (a.clicks || 0);
      }
      if (sortBy === 'newest') {
        const aMs = a.createdAt?.toMillis?.() ?? 0;
        const bMs = b.createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      }
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      const aMs = a.createdAt?.toMillis?.() ?? 0;
      const bMs = b.createdAt?.toMillis?.() ?? 0;
      return bMs - aMs;
    });
  }, [approvedSites, searchQuery, selectedCategory, selectedLanguage, selectedCountry, sortBy]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLanguage('All');
    setSelectedCountry('All');
    setSortBy('featured');
  };

  return (
    <div className="bg-slate-50 min-h-[75vh]">
      {/* Dark Navy Page Header */}
      <section className="bg-[#060E1E] text-white py-12 border-b border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            {mode === 'categories' ? 'Website Categories' : 'Browse Website Directory'}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
            {mode === 'categories'
              ? 'Select any category to discover verified, administrator-approved live websites.'
              : 'Search and filter approved listings by website name, brand name, URL, category, language, or country.'}
          </p>

          {/* Search Bar */}
          <div className="mt-6 max-w-2xl relative flex items-center bg-[#0D1A33] rounded-xl border border-slate-700/80">
            <Search className="w-5 h-5 text-cyan-400 absolute left-4 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by website name, brand name, or URL..."
              aria-label="Filter directory websites"
              className="w-full bg-transparent pl-12 pr-10 py-3 text-sm text-white placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-2 mr-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {mode === 'categories' && selectedCategory === 'All' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeCategories.map((cat) => {
              const count = approvedSites.filter(
                (s) => s.category.toLowerCase() === cat.name.toLowerCase(),
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className="text-left bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-sm p-5 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {cat.name}
                    </span>
                    <span className="font-mono text-xs font-medium text-blue-700 tabular-nums">
                      {count} {count === 1 ? 'site' : 'sites'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === 'All'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All ({approvedSites.length})
            </button>
            {activeCategories.map((cat) => {
              const count = approvedSites.filter(
                (s) => s.category.toLowerCase() === cat.name.toLowerCase(),
              ).length;
              const active = selectedCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Secondary Filters */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters:
              </div>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                aria-label="Filter by language"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Languages</option>
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <select
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                aria-label="Filter by country"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Countries</option>
                {COUNTRIES.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort listings"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="featured">Featured First</option>
                <option value="newest">Newest Published</option>
                <option value="visits">Most Visited</option>
                <option value="az">Alphabetical (A–Z)</option>
              </select>
            </div>

            {(searchQuery || selectedCategory !== 'All' || selectedLanguage !== 'All' || selectedCountry !== 'All') && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Showing {filteredSites.length} approved {filteredSites.length === 1 ? 'website' : 'websites'}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-56 rounded-2xl border border-slate-200 bg-white animate-pulse p-6"
              />
            ))}
          </div>
        ) : filteredSites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSites.map((site) => (
              <WebsiteCard
                key={site.id}
                website={site}
                onPreview={onPreviewSite}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-xl mx-auto">
            <p className="font-display text-lg font-bold text-slate-900">
              No matching websites found
            </p>
            <p className="text-sm text-slate-600 mt-2">
              {approvedSites.length === 0
                ? 'There are no approved listings yet. Submit your existing website on Site Publish to add it to the directory.'
                : 'Try adjusting your search query or clearing active category and region filters.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {approvedSites.length > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('publish')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Site Publish
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
