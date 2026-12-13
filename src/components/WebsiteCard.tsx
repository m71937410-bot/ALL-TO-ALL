import { ExternalLink, Eye, Radio, Star } from 'lucide-react';
import { getDisplayDomain, isValidSafeHttpUrl } from '../constants';
import { recordWebsiteVisit } from '../services/directoryService';
import type { WebsiteListing } from '../types';
import { WebsiteLogo } from './WebsiteLogo';

interface WebsiteCardProps {
  website: WebsiteListing;
  onPreview: (website: WebsiteListing) => void;
  showLiveBadge?: boolean;
}

export function WebsiteCard({
  website,
  onPreview,
  showLiveBadge = true,
}: WebsiteCardProps) {
  const safeUrl = isValidSafeHttpUrl(website.websiteUrl) ? website.websiteUrl : '#';

  const handleVisit = () => {
    void recordWebsiteVisit(website.id);
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-200 hover:border-blue-300 shadow-sm hover:shadow-md transition-all p-6 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <WebsiteLogo logoUrl={website.logoUrl} websiteName={website.websiteName} size="md" />
            <div className="min-w-0">
              <h3 className="font-display text-lg font-bold text-slate-900 truncate group-hover:text-blue-700 transition-colors">
                {website.websiteName}
              </h3>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {website.brandName} · {getDisplayDomain(website.websiteUrl)}
              </p>
            </div>
          </div>

          {showLiveBadge && website.status === 'approved' && (
            <span className="inline-flex items-center gap-1 text-xs font-bold tracking-wide text-emerald-700 shrink-0">
              <Radio className="w-3.5 h-3.5" />
              LIVE
            </span>
          )}
        </div>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
          {website.description}
        </p>

        {website.keywords && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {(typeof website.keywords === 'string'
              ? website.keywords.split(',')
              : Array.isArray(website.keywords)
                ? website.keywords
                : []
            )
              .map((k) => k.trim())
              .filter(Boolean)
              .slice(0, 3)
              .map((tag) => (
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
          <span className="font-semibold text-blue-700">{website.category}</span>
          <span aria-hidden="true">·</span>
          <span>{website.language}</span>
          <span aria-hidden="true">·</span>
          <span>{website.country}</span>
          {website.featured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                Featured
              </span>
            </>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onPreview(website)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5" />
          Preview
        </button>

        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleVisit}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
        >
          Visit Website
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </article>
  );
}
