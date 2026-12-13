import { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Monitor, Radio, Search } from 'lucide-react';
import { WebsiteLogo } from '../components/WebsiteLogo';
import { getDisplayDomain, isValidSafeHttpUrl } from '../constants';
import { recordWebsiteVisit } from '../services/directoryService';
import type { CategoryItem, PageRoute, WebsiteListing } from '../types';

interface SiteLivePageProps {
  approvedSites: WebsiteListing[];
  categories: CategoryItem[];
  loading: boolean;
  onNavigate: (page: PageRoute) => void;
  onPreviewSite: (site: WebsiteListing) => void;
}

export function SiteLivePage({
  approvedSites,
  categories,
  loading,
  onNavigate,
  onPreviewSite,
}: SiteLivePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories],
  );

  const liveSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvedSites.filter((site) => {
      if (
        selectedCategory !== 'All' &&
        site.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const cleanQuery = q.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
        const keywordsStr = Array.isArray(site.keywords)
          ? site.keywords.join(' ')
          : (site.keywords || '');
        const hay = `${site.websiteName} ${site.brandName} ${site.websiteUrl} ${site.normalizedUrl || ''} ${keywordsStr} ${site.description} ${site.category}`.toLowerCase();
        
        // Match exact phrase or individual words/tokens
        const tokens = cleanQuery.split(/[\s,]+/).filter(Boolean);
        const matchesAllTokens = tokens.length > 0 && tokens.every((t) => hay.includes(t));
        const matchesAnyToken = tokens.some((t) => hay.includes(t));
        
        if (!hay.includes(cleanQuery) && !matchesAllTokens && !matchesAnyToken) {
          return false;
        }
      }
      return true;
    });
  }, [approvedSites, searchQuery, selectedCategory]);

  return (
    <div className="bg-slate-50 min-h-[75vh]">
      <section className="bg-[#060E1E] text-white py-12 border-b border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-cyan-300 mb-2">
              <Radio className="w-4 h-4" />
              SITE LIVE DIRECTORY
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              Published & Live Websites
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
              Explore all approved websites currently live in the directory. Open any original website directly or launch an embedded preview where supported.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('publish')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 self-start lg:self-auto"
          >
            Publish Your Website
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search live websites by keywords, name, brand, or URL..."
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter live sites by category"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Categories</option>
            {activeCategories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Listings */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-60 rounded-2xl border border-slate-200 bg-white animate-pulse p-6"
              />
            ))}
          </div>
        ) : liveSites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveSites.map((site) => {
              const safeUrl = isValidSafeHttpUrl(site.websiteUrl) ? site.websiteUrl : '#';
              const keywordTags = (
                typeof site.keywords === 'string'
                  ? site.keywords.split(',')
                  : Array.isArray(site.keywords)
                    ? site.keywords
                    : []
              )
                .map((k) => k.trim())
                .filter(Boolean);

              return (
                <article
                  key={site.id}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-cyan-400 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <WebsiteLogo
                          logoUrl={site.logoUrl}
                          websiteName={site.websiteName}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h2 className="font-display text-lg font-bold text-slate-900 truncate">
                            {site.websiteName}
                          </h2>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {site.brandName} · {getDisplayDomain(site.websiteUrl)}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                        <Radio className="w-3.5 h-3.5" />
                        LIVE
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {site.description}
                    </p>

                    {keywordTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {keywordTags.slice(0, 4).map((tag) => (
                          <span
                            key={tag}
                            className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-medium"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-blue-700">{site.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{site.language}</span>
                      <span aria-hidden="true">·</span>
                      <span>{site.country}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => onPreviewSite(site)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      {site.frameable ? 'Live Preview' : 'Site Details'}
                    </button>

                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        void recordWebsiteVisit(site.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Visit Website
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center max-w-xl mx-auto">
            <p className="font-display text-lg font-bold text-slate-900">
              No live websites match this view yet
            </p>
            <p className="text-sm text-slate-600 mt-2">
              Approved websites appear here immediately once an administrator approves a submission.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('publish')}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              Submit a Website on Site Publish
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
