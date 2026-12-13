import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  FolderOpen,
  Radio,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { WebsiteCard } from '../components/WebsiteCard';
import type { CategoryItem, PageRoute, WebsiteListing } from '../types';

interface HomePageProps {
  approvedSites: WebsiteListing[];
  categories: CategoryItem[];
  loading: boolean;
  onNavigate: (page: PageRoute) => void;
  onSearchSubmit: (query: string) => void;
  onSelectCategory: (categoryName: string) => void;
  onPreviewSite: (site: WebsiteListing) => void;
}

export function HomePage({
  approvedSites,
  categories,
  loading,
  onNavigate,
  onSearchSubmit,
  onSelectCategory,
  onPreviewSite,
}: HomePageProps) {
  const [searchInput, setSearchInput] = useState('');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchInput.trim());
  };

  const activeCategories = categories.filter((c) => c.isActive);
  const featuredOrRecent = approvedSites.slice(0, 6);

  const countByCategory = (categoryName: string) =>
    approvedSites.filter(
      (site) => site.category.toLowerCase() === categoryName.toLowerCase(),
    ).length;

  return (
    <div>
      {/* Hero Section (Dark Navy Blue + Electric Blue & Cyan Accents) */}
      <section className="relative bg-[#060E1E] text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.24),_transparent_58%),radial-gradient(ellipse_at_bottom_right,_rgba(6,182,212,0.16),_transparent_50%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25 bg-[linear-gradient(to_right,rgba(56,189,248,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(56,189,248,0.12)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,#000_55%,transparent_100%)]"
        />

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl mx-auto space-y-6"
          >
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              ALL TO ALL WEBSITE
            </h1>

            <p className="text-lg sm:text-xl text-cyan-200/90 font-medium max-w-2xl mx-auto">
              Discover Every Website in One Place.
            </p>

            {/* Primary Search Box */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch gap-3 bg-[#0D1A33] p-2 rounded-2xl border border-slate-700/80 shadow-2xl shadow-blue-950/60"
            >
              <div className="relative flex-1 flex items-center">
                <Search className="w-5 h-5 text-cyan-400 absolute left-4 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search your favorite website by keywords, name, or URL..."
                  aria-label="Search websites by keywords, name, brand, or URL"
                  className="w-full bg-transparent pl-12 pr-4 py-3.5 text-base text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display font-bold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                SEARCH
              </button>
            </form>

            {/* Clear Real Directory Context & Primary Action Shortcuts */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-4 text-sm">
              <button
                type="button"
                onClick={() => onNavigate('publish')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Publish Existing Website
              </button>
              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700 hover:border-cyan-400/60 bg-slate-900/60 text-white font-medium transition-colors cursor-pointer"
              >
                <Radio className="w-4 h-4 text-cyan-400" />
                Explore Site Live ({approvedSites.length})
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Directory Showcase (White Content Section) */}
      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Live Directory Listings
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">
                Verified and administrator-approved websites ready to visit directly.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer shrink-0"
            >
              View all in Site Live
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-56 rounded-2xl border border-slate-200 bg-slate-50 animate-pulse p-6"
                />
              ))}
            </div>
          ) : featuredOrRecent.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredOrRecent.map((site) => (
                <WebsiteCard
                  key={site.id}
                  website={site}
                  onPreview={onPreviewSite}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center max-w-2xl mx-auto">
              <p className="font-display text-lg font-bold text-slate-900">
                No approved websites are live in the directory yet
              </p>
              <p className="text-sm text-slate-600 mt-2">
                Have an already-published website or share link? Submit it via Site Publish to enter administrator review.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('publish')}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Submit Your Website
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Categories Directory Section */}
      <section className="bg-slate-50 py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Browse by Category
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">
                Filter approved websites across {activeCategories.length} curated directory categories.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer shrink-0"
            >
              Explore all categories
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeCategories.map((cat) => {
              const count = countByCategory(cat.name);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.name)}
                  className="text-left bg-white rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-sm p-5 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {cat.name}
                    </span>
                    <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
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
        </div>
      </section>

      {/* How Directory Publishing Works */}
      <section className="bg-[#0A1628] text-white py-16 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Publish Your Existing Website in Three Steps
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              ALL TO ALL WEBSITE is a curated directory for live websites and supported public share links — no custom domain required.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#0F203D] border border-slate-700/70 p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
                <FolderOpen className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                01. Submit Existing URL
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Enter your published website or public share URL, logo, brand name, category, language, and country on Site Publish.
              </p>
            </div>

            <div className="rounded-2xl bg-[#0F203D] border border-slate-700/70 p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                02. Safety & Duplicate Check
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Every submission undergoes automated URL validation, duplicate detection, and host header inspection before queuing.
              </p>
            </div>

            <div className="rounded-2xl bg-[#0F203D] border border-slate-700/70 p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                03. Admin Review & Go Live
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Once approved by our directory administrators, your listing goes LIVE across Browse, Categories, and Site Live.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
