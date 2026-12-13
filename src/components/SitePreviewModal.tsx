import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Flag,
  Monitor,
  Radio,
  X,
} from 'lucide-react';
import { getDisplayDomain, isValidSafeHttpUrl } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import { recordWebsiteVisit, submitWebsiteReport } from '../services/directoryService';
import type { WebsiteListing } from '../types';
import { WebsiteLogo } from './WebsiteLogo';

interface SitePreviewModalProps {
  website: WebsiteListing | null;
  onClose: () => void;
  onRequireLogin: () => void;
}

export function SitePreviewModal({
  website,
  onClose,
  onRequireLogin,
}: SitePreviewModalProps) {
  const { firebaseUser } = useAuth();
  const [showEmbed, setShowEmbed] = useState(false);
  const [embedBlockedHint, setEmbedBlockedHint] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportStatus, setReportStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setShowEmbed(Boolean(website?.frameable));
    setEmbedBlockedHint(false);
    setReportOpen(false);
    setReportReason('');
    setReportStatus(null);
  }, [website]);

  if (!website) return null;

  const safeUrl = isValidSafeHttpUrl(website.websiteUrl) ? website.websiteUrl : '#';

  const handleVisit = () => {
    void recordWebsiteVisit(website.id);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onRequireLogin();
      return;
    }
    if (reportReason.trim().length < 5) {
      setReportStatus({ type: 'error', text: 'Please provide at least 5 characters explaining the issue.' });
      return;
    }

    setReportSubmitting(true);
    setReportStatus(null);
    try {
      await submitWebsiteReport(website, firebaseUser.uid, reportReason);
      setReportStatus({ type: 'success', text: 'Report submitted for administrator review.' });
      setReportReason('');
      setReportOpen(false);
    } catch (err) {
      setReportStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit report.',
      });
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50">
          <div className="flex items-center gap-4 min-w-0">
            <WebsiteLogo logoUrl={website.logoUrl} websiteName={website.websiteName} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  id="preview-modal-title"
                  className="font-display text-xl font-bold text-slate-900 truncate"
                >
                  {website.websiteName}
                </h2>
                {website.status === 'approved' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <Radio className="w-3.5 h-3.5" />
                    LIVE
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                <span className="font-medium text-slate-700">{website.brandName}</span>
                <span aria-hidden="true">·</span>
                <span>{website.category}</span>
                <span aria-hidden="true">·</span>
                <span>{website.language}</span>
                <span aria-hidden="true">·</span>
                <span>{website.country}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close website preview"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 mb-1">Published External URL</p>
              <p className="font-mono text-sm text-blue-700 break-all">
                {website.websiteUrl}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {website.frameable && (
                <button
                  type="button"
                  onClick={() => setShowEmbed((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Monitor className="w-4 h-4" />
                  {showEmbed ? 'Hide Preview' : 'Embedded Preview'}
                </button>
              )}
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleVisit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Visit Website
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            {website.description}
          </p>

          {website.keywords && (
            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-semibold text-slate-500">Keywords & Search Tags:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {(typeof website.keywords === 'string'
                  ? website.keywords.split(',')
                  : Array.isArray(website.keywords)
                    ? website.keywords
                    : []
                )
                  .map((k) => k.trim())
                  .filter(Boolean)
                  .map((tag) => (
                    <span
                      key={tag}
                      className="inline-block px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
              </div>
            </div>
          )}

          {website.isSuspicious && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Security Advisory:</span>
                <span>
                  {website.safetyWarning || 'This website destination was flagged by automated checks. Proceed with standard caution.'}
                </span>
              </div>
            </div>
          )}

          {/* Embedded Preview Area */}
          {showEmbed && website.frameable ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Live Embedded Preview ({getDisplayDomain(website.websiteUrl)})</span>
                <button
                  type="button"
                  onClick={() => setEmbedBlockedHint(true)}
                  className="text-blue-600 hover:underline cursor-pointer"
                >
                  Preview not loading?
                </button>
              </div>
              <div className="relative w-full h-[380px] rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
                <iframe
                  src={safeUrl}
                  title={`Preview of ${website.websiteName}`}
                  className="w-full h-full bg-white"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  referrerPolicy="no-referrer"
                  onError={() => setEmbedBlockedHint(true)}
                />
              </div>
              {embedBlockedHint && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <span>
                    This website may restrict embedded viewing via its security headers. Open the original site directly in a new tab.
                  </span>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleVisit}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-900 text-white font-semibold whitespace-nowrap shrink-0"
                  >
                    Open in New Tab
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Direct External Launch
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {website.frameable
                    ? 'Click "Embedded Preview" above or launch the original website directly in a new browser tab.'
                    : 'Embedding is restricted by this website’s host policy. Use Visit Website to open the original destination in a new tab.'}
                </p>
              </div>
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleVisit}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                Open {getDisplayDomain(website.websiteUrl)}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Report Section */}
          {reportStatus && (
            <div
              className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
                reportStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {reportStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{reportStatus.text}</span>
            </div>
          )}

          {reportOpen && (
            <form onSubmit={handleReportSubmit} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Report an issue with this listing (broken link, spam, unsafe content)
              </label>
              <textarea
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                maxLength={500}
                placeholder="Describe why this website should be reviewed by administrators..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">
            Visits recorded: {website.clicks}
          </span>
          <button
            type="button"
            onClick={() => {
              if (!firebaseUser) {
                onRequireLogin();
              } else {
                setReportOpen((prev) => !prev);
              }
            }}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-rose-700 font-medium cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            Report Website
          </button>
        </div>
      </div>
    </div>
  );
}
