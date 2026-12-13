import type { PageRoute } from '../types';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#060E1E] text-slate-300 border-t border-slate-800/80">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8 pb-8 border-b border-slate-800/80">
          <div>
            <p className="font-display text-lg font-extrabold tracking-tight text-white">
              ALL TO ALL WEBSITE
            </p>
            <p className="text-sm text-slate-400 mt-1">
              Discover Every Website in One Place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Browse
            </button>
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => onNavigate('publish')}
              className="text-blue-400 hover:text-blue-300 font-medium transition-colors cursor-pointer"
            >
              Site Publish
            </button>
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="text-cyan-400 hover:text-cyan-300 font-medium transition-colors cursor-pointer"
            >
              Site Live
            </button>
          </div>
        </div>
        <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-slate-500">
          <p>
            Public website directory for existing live websites and supported share links.
          </p>
          <p className="tabular-nums">
            &copy; {new Date().getFullYear()} ALL TO ALL WEBSITE. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
