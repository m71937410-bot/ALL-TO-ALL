import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  FolderPlus,
  KeyRound,
  LogIn,
  Mail,
  Plus,
  Shield,
  ShieldAlert,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { WebsiteLogo } from '../components/WebsiteLogo';
import { isValidSafeHttpUrl } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteCategoryAdmin,
  deleteWebsiteListing,
  fetchAllReportsAdmin,
  fetchAllUsersAdmin,
  fetchAllWebsitesAdmin,
  fetchWebsitePrivateMeta,
  saveCategoryAdmin,
  setWebsiteStatusAdmin,
  toggleWebsiteFeaturedAdmin,
  updateReportStatusAdmin,
  updateUserStandingAdmin,
} from '../services/directoryService';
import type {
  CategoryItem,
  PageRoute,
  ReportStatus,
  UserProfile,
  WebsiteListing,
  WebsitePrivateMeta,
  WebsiteReport,
  WebsiteStatus,
} from '../types';

interface AdminDashboardPageProps {
  categories: CategoryItem[];
  onNavigate: (page: PageRoute) => void;
  onDirectoryChanged: () => void;
}

type AdminTab = 'overview' | 'submissions' | 'categories' | 'reports' | 'users';

function formatTimestamp(ts: any): string {
  if (!ts) return 'Recent';
  try {
    if (typeof ts.toDate === 'function') {
      return ts.toDate().toLocaleString();
    }
    if (ts.seconds) {
      return new Date(ts.seconds * 1000).toLocaleString();
    }
    const d = new Date(ts);
    if (!isNaN(d.getTime())) {
      return d.toLocaleString();
    }
  } catch {
    // fallback
  }
  return 'Recent';
}

export function AdminDashboardPage({
  categories,
  onNavigate,
  onDirectoryChanged,
}: AdminDashboardPageProps) {
  const { firebaseUser, isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [statusFilter, setStatusFilter] = useState<'all' | WebsiteStatus | 'featured' | 'threats'>('pending');

  const [websites, setWebsites] = useState<WebsiteListing[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reports, setReports] = useState<WebsiteReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState<WebsiteListing | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Inspect Private Meta Modal
  const [inspectSite, setInspectSite] = useState<WebsiteListing | null>(null);
  const [inspectMeta, setInspectMeta] = useState<WebsitePrivateMeta | null>(null);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState(categories.length + 1);
  const [savingCat, setSavingCat] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!firebaseUser || !isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const [allSites, allUsers, allReports] = await Promise.all([
        fetchAllWebsitesAdmin(),
        fetchAllUsersAdmin(),
        fetchAllReportsAdmin(),
      ]);
      setWebsites(allSites);
      setUsers(allUsers);
      setReports(allReports);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="bg-slate-50 min-h-[75vh] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4">
          <Shield className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-600">
            This protected panel is restricted to verified administrators.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const pendingCount = websites.filter((w) => w.status === 'pending').length;
  const approvedCount = websites.filter((w) => w.status === 'approved').length;
  const rejectedCount = websites.filter((w) => w.status === 'rejected').length;
  const featuredCount = websites.filter((w) => w.featured).length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const threatsCount = websites.filter((w) => w.isSuspicious).length;

  const filteredSubmissions = websites.filter((w) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'featured') return w.featured;
    if (statusFilter === 'threats') return Boolean(w.isSuspicious);
    return w.status === statusFilter;
  });

  const handleApprove = async (site: WebsiteListing) => {
    setError('');
    setNotice('');
    try {
      await setWebsiteStatusAdmin(site.id, 'approved');
      setNotice(`${site.websiteName} is now APPROVED and LIVE.`);
      await loadAdminData();
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setError('');
    setNotice('');
    try {
      await setWebsiteStatusAdmin(rejectTarget.id, 'rejected', rejectReason);
      setNotice(`${rejectTarget.websiteName} has been rejected.`);
      setRejectTarget(null);
      setRejectReason('');
      await loadAdminData();
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rejection failed.');
    }
  };

  const handleToggleFeatured = async (site: WebsiteListing) => {
    if (site.status !== 'approved') {
      setError('Only approved listings can be featured.');
      return;
    }
    setError('');
    try {
      await toggleWebsiteFeaturedAdmin(site.id, !site.featured);
      setNotice(
        !site.featured
          ? `${site.websiteName} marked as Featured.`
          : `${site.websiteName} removed from Featured.`,
      );
      await loadAdminData();
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update featured status.');
    }
  };

  const handleRemoveListing = async (site: WebsiteListing) => {
    setError('');
    try {
      await deleteWebsiteListing(site);
      setNotice(`${site.websiteName} has been permanently removed.`);
      await loadAdminData();
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete listing.');
    }
  };

  const handleInspectSite = async (site: WebsiteListing) => {
    setInspectSite(site);
    setInspectMeta(null);
    try {
      const meta = await fetchWebsitePrivateMeta(site.id);
      setInspectMeta(meta);
    } catch {
      setInspectMeta(null);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catName.trim().length < 2) return;
    setSavingCat(true);
    setError('');
    try {
      await saveCategoryAdmin(catName, catDesc, Number(catOrder) || 1, true);
      setCatName('');
      setCatDesc('');
      setCatOrder(categories.length + 2);
      setNotice('Category saved.');
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setSavingCat(false);
    }
  };

  const handleToggleCategory = async (cat: CategoryItem) => {
    setError('');
    try {
      await saveCategoryAdmin(cat.name, cat.description, cat.sortOrder, !cat.isActive, cat.id);
      setNotice(`Category "${cat.name}" ${!cat.isActive ? 'activated' : 'hidden'}.`);
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update category.');
    }
  };

  const handleDeleteCategory = async (cat: CategoryItem) => {
    setError('');
    try {
      await deleteCategoryAdmin(cat.id);
      setNotice(`Custom category "${cat.name}" removed.`);
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    }
  };

  const handleReportDecision = async (report: WebsiteReport, status: ReportStatus) => {
    setError('');
    try {
      await updateReportStatusAdmin(
        report.id,
        status,
        `Reviewed by admin on ${new Date().toLocaleDateString()}`,
      );
      setNotice(`Report marked as ${status}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update report.');
    }
  };

  const handleToggleUserRole = async (target: UserProfile) => {
    if (target.uid === firebaseUser.uid) {
      setError('You cannot revoke your own active administrator session.');
      return;
    }
    const nextRole = target.role === 'admin' ? 'user' : 'admin';
    setError('');
    try {
      await updateUserStandingAdmin(target, nextRole, target.status, firebaseUser.uid);
      setNotice(`${target.fullName} role updated to ${nextRole}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user role.');
    }
  };

  const handleToggleUserStatus = async (target: UserProfile) => {
    if (target.uid === firebaseUser.uid) {
      setError('You cannot suspend your own administrator account.');
      return;
    }
    const nextStatus = target.status === 'suspended' ? 'active' : 'suspended';
    setError('');
    try {
      await updateUserStandingAdmin(target, target.role, nextStatus, firebaseUser.uid);
      setNotice(`${target.fullName} account is now ${nextStatus}.`);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user status.');
    }
  };

  return (
    <div className="bg-slate-50 min-h-[80vh]">
      <section className="bg-[#060E1E] text-white py-10 border-b border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider uppercase text-cyan-300">
              Administrator Control
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
              ALL TO ALL WEBSITE — Admin Panel
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              void loadAdminData();
            }}
            className="px-4 py-2 rounded-xl border border-slate-700 hover:border-cyan-400 text-xs font-semibold text-white cursor-pointer self-start sm:self-auto"
          >
            Refresh Data
          </button>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { id: 'overview', label: 'Platform Statistics' },
              { id: 'submissions', label: `Submissions (${pendingCount} Pending)` },
              { id: 'categories', label: `Categories (${categories.length})` },
              { id: 'reports', label: `Reported Sites (${openReportsCount} Open)` },
              { id: 'users', label: `Users (${users.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                tab === item.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Overview & Real Platform Statistics */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Total Submissions</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {websites.length}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Approved / Live</p>
                    <p className="font-display text-3xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                      {approvedCount}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Pending Approval</p>
                    <p className="font-display text-3xl font-extrabold text-amber-700 mt-1 tabular-nums">
                      {pendingCount}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Featured Listings</p>
                    <p className="font-display text-3xl font-extrabold text-blue-700 mt-1 tabular-nums">
                      {featuredCount}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Registered Users</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {users.length}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Open Reports</p>
                    <p className="font-display text-3xl font-extrabold text-rose-700 mt-1 tabular-nums">
                      {openReportsCount}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Flagged Threats</p>
                    <p className="font-display text-3xl font-extrabold text-rose-700 mt-1 tabular-nums">
                      {threatsCount}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs text-slate-500 font-medium">Active Categories</p>
                    <p className="font-display text-3xl font-extrabold text-slate-900 mt-1 tabular-nums">
                      {categories.filter((c) => c.isActive).length}
                    </p>
                  </div>
                </div>

                {pendingCount > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {pendingCount} {pendingCount === 1 ? 'Website' : 'Websites'} Awaiting Moderation
                      </h2>
                      <p className="text-sm text-slate-600">
                        Review pending URLs and approve verified websites to publish them to Site Live.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('pending');
                        setTab('submissions');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer shrink-0"
                    >
                      Review Pending Queue
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Website Submissions Moderation */}
            {tab === 'submissions' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'pending', label: `Pending (${pendingCount})` },
                      { id: 'threats', label: `Flagged Threats (${threatsCount})` },
                      { id: 'approved', label: `Approved (${approvedCount})` },
                      { id: 'featured', label: `Featured (${featuredCount})` },
                      { id: 'rejected', label: `Rejected (${rejectedCount})` },
                      { id: 'all', label: `All (${websites.length})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer tabular-nums ${
                        statusFilter === f.id
                          ? f.id === 'threats'
                            ? 'bg-rose-700 text-white'
                            : 'bg-slate-900 text-white'
                          : f.id === 'threats' && threatsCount > 0
                            ? 'bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {statusFilter === 'threats' && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-amber-950 text-sm">
                        Automated Threat & Danger Filter (Zero-Deletion Policy)
                      </p>
                      <p className="mt-0.5 text-slate-700">
                        Websites with suspicious patterns, unencrypted HTTP, or credential risks are automatically flagged and the owner is notified via an automated email advisory. In accordance with policy, these submissions are preserved for administrator verification rather than deleted.
                      </p>
                    </div>
                  </div>
                )}

                {filteredSubmissions.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600">
                    No website submissions match the selected status filter.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredSubmissions.map((site) => {
                      const safeUrl = isValidSafeHttpUrl(site.websiteUrl) ? site.websiteUrl : '#';
                      return (
                        <div
                          key={site.id}
                          className={`bg-white rounded-2xl border p-5 space-y-4 ${
                            site.isSuspicious
                              ? 'border-rose-300 ring-1 ring-rose-200'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                            <div className="flex items-start gap-4 min-w-0">
                              <WebsiteLogo
                                logoUrl={site.logoUrl}
                                websiteName={site.websiteName}
                                size="md"
                              />
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <h3 className="font-display text-lg font-bold text-slate-900">
                                    {site.websiteName}
                                  </h3>
                                  <span
                                    className={`text-xs font-bold uppercase ${
                                      site.status === 'approved'
                                        ? 'text-emerald-700'
                                        : site.status === 'pending'
                                          ? 'text-amber-700'
                                          : 'text-rose-700'
                                    }`}
                                  >
                                    {site.status}
                                  </span>
                                  {site.featured && (
                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                                      Featured
                                    </span>
                                  )}
                                  {site.isSuspicious && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                                      <AlertTriangle className="w-3 h-3" />
                                      {site.threatLevel || 'Threat'} Flagged
                                    </span>
                                  )}
                                </div>

                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-mono text-xs text-blue-700 hover:underline break-all"
                                >
                                  {site.websiteUrl}
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>

                                <p className="text-xs text-slate-500">
                                  Brand: {site.brandName} · Category: {site.category} · {site.language} · {site.country} · Owner: {site.ownerName}
                                </p>

                                <p className="text-sm text-slate-700 pt-1">
                                  {site.description}
                                </p>

                                {site.keywords && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                    <span className="text-xs text-slate-400 font-medium">Keywords:</span>
                                    {(typeof site.keywords === 'string'
                                      ? site.keywords.split(',')
                                      : Array.isArray(site.keywords)
                                        ? site.keywords
                                        : []
                                    )
                                      .map((k) => k.trim())
                                      .filter(Boolean)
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

                                {site.isSuspicious && (
                                  <div className="mt-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-bold uppercase tracking-wider text-[11px] text-rose-800">
                                        Automated Threat Detected: {site.threatLevel || 'High'}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-800 font-semibold bg-emerald-100 px-2 py-0.5 rounded ml-auto">
                                        <Mail className="w-3 h-3" />
                                        Warning Email Sent to Owner
                                      </span>
                                    </div>
                                    <p className="text-slate-700">
                                      {site.safetyWarning || 'Unencrypted protocol or risky patterns detected during safety audit.'}
                                    </p>
                                    <p className="text-[11px] text-slate-500 font-medium pt-0.5">
                                      🛡️ Preserved for audit. Do not delete unless confirming malicious fraud.
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  void handleInspectSite(site);
                                }}
                                className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                              >
                                Details
                              </button>
                              {site.status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void handleApprove(site);
                                  }}
                                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                              )}
                              {site.status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectTarget(site);
                                    setRejectReason('');
                                  }}
                                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-amber-300 hover:bg-amber-50 text-amber-800 text-xs font-semibold cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              )}
                              {site.status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    void handleToggleFeatured(site);
                                  }}
                                  className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                                    site.featured
                                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <Star className="w-3.5 h-3.5" />
                                  {site.featured ? 'Unfeature' : 'Feature'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  void handleRemoveListing(site);
                                }}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Manage Categories */}
            {tab === 'categories' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleAddCategory}
                  className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 self-start"
                >
                  <div className="flex items-center gap-2 text-slate-900">
                    <FolderPlus className="w-5 h-5 text-blue-600" />
                    <h2 className="font-display text-lg font-bold">
                      Add / Update Category
                    </h2>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="e.g. Developer Tools"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      maxLength={240}
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="Short category summary..."
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Sort Order
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={catOrder}
                      onChange={(e) => setCatOrder(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingCat}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {savingCat ? 'Saving...' : 'Save Category'}
                  </button>
                </form>

                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Directory Categories
                    </h2>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {categories.length} total
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-semibold text-slate-900">{cat.name}</span>
                            <span
                              className={`text-xs font-semibold ${
                                cat.isActive ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {cat.isActive ? 'Active' : 'Hidden'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              void handleToggleCategory(cat);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            {cat.isActive ? 'Hide' : 'Activate'}
                          </button>
                          {!cat.isDefault && (
                            <button
                              type="button"
                              onClick={() => {
                                void handleDeleteCategory(cat);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-xs font-semibold text-rose-700 cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Reported Websites */}
            {tab === 'reports' && (
              <div className="space-y-4">
                {reports.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600">
                    No website reports have been submitted.
                  </div>
                ) : (
                  reports.map((report) => (
                    <div
                      key={report.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <Flag className="w-4 h-4 text-rose-600" />
                          <span className="font-display font-bold text-slate-900">
                            {report.websiteName}
                          </span>
                          <span
                            className={`text-xs font-bold uppercase ${
                              report.status === 'open'
                                ? 'text-rose-700'
                                : report.status === 'resolved'
                                  ? 'text-emerald-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {report.status}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-blue-700 break-all">
                          {report.websiteUrl}
                        </p>
                        <p className="text-sm text-slate-700 pt-1">
                          Reason: {report.reason}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {report.status === 'open' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                void handleReportDecision(report, 'resolved');
                              }}
                              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void handleReportDecision(report, 'dismissed');
                              }}
                              className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Manage Users */}
            {tab === 'users' && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-slate-900 text-base">
                      User Login Activity & Profiles
                    </h2>
                    <p className="text-xs text-slate-500">
                      Live audit log of registered accounts, authentication provider methods, login count, and last active sessions.
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 tabular-nums self-start sm:self-auto">
                    {users.length} registered users
                  </span>
                </div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-5">User</th>
                      <th className="py-3.5 px-5">Email</th>
                      <th className="py-3.5 px-5">Auth Method</th>
                      <th className="py-3.5 px-5">Logins</th>
                      <th className="py-3.5 px-5">Last Active / Login</th>
                      <th className="py-3.5 px-5">Role</th>
                      <th className="py-3.5 px-5">Standing</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {users.map((u) => (
                      <tr key={u.uid} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-5 font-semibold text-slate-900">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="truncate max-w-[150px]">{u.fullName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 font-mono text-xs text-slate-600">
                          {u.email}
                        </td>
                        <td className="py-3.5 px-5 text-xs">
                          {u.authProvider === 'google.com' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 font-medium whitespace-nowrap">
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                              </svg>
                              Google
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium whitespace-nowrap">
                              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                              Email/Password
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-xs font-semibold tabular-nums text-slate-800 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <LogIn className="w-3.5 h-3.5 text-slate-400" />
                            <span>{u.loginCount || 1} logins</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>{formatTimestamp(u.lastLoginAt || u.createdAt)}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-xs font-bold uppercase text-blue-700">
                          {u.role}
                        </td>
                        <td className="py-3.5 px-5 text-xs font-bold uppercase">
                          <span
                            className={
                              u.status === 'active' ? 'text-emerald-700' : 'text-rose-700'
                            }
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                void handleToggleUserRole(u);
                              }}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                            >
                              {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void handleToggleUserStatus(u);
                              }}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                u.status === 'suspended'
                                  ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                  : 'border-rose-200 text-rose-700 hover:bg-rose-50'
                              }`}
                            >
                              {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRejectSubmit}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              Reject {rejectTarget.websiteName}
            </h2>
            <p className="text-xs text-slate-600">
              Provide a clear reason for rejecting this website submission so the owner can fix and resubmit.
            </p>
            <textarea
              required
              rows={3}
              maxLength={300}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Broken link, unreachable destination, or mismatched category..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Private Submission Metadata Modal */}
      {inspectSite && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Submission Details
              </h2>
              <button
                type="button"
                onClick={() => setInspectSite(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div>
                <span className="text-slate-500 text-xs block">Website Name</span>
                <span className="font-semibold text-slate-900">{inspectSite.websiteName}</span>
              </div>
              <div>
                <span className="text-slate-500 text-xs block">Submitted URL</span>
                <span className="font-mono text-xs text-blue-700 break-all">
                  {inspectSite.websiteUrl}
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-xs block">Search Keywords</span>
                <span className="text-xs text-slate-800">
                  {inspectSite.keywords
                    ? (Array.isArray(inspectSite.keywords) ? inspectSite.keywords.join(', ') : inspectSite.keywords)
                    : 'None provided'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-xs block">Private Contact Email</span>
                <span className="font-mono text-xs text-slate-900">
                  {inspectMeta?.contactEmail || 'Loading...'}
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5">
                  Stored securely in private subcollection (never exposed publicly).
                </span>
              </div>
              <div>
                <span className="text-slate-500 text-xs block">Automated Safety Check</span>
                <span className="text-xs text-slate-700">
                  {inspectMeta?.safetySummary || 'Verified public URL'}
                </span>
              </div>
              {inspectSite.isSuspicious ? (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                  <span className="font-bold block uppercase tracking-wider text-[11px] text-rose-800">
                    Flagged Threat: {inspectSite.threatLevel || 'High'}
                  </span>
                  <p>{inspectSite.safetyWarning}</p>
                  <p className="text-[11px] text-slate-600 pt-0.5">
                    An automated warning notice has been logged and sent to {inspectMeta?.contactEmail || 'owner email'}. Submission preserved for manual review.
                  </p>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>Public protocol and security verification passed with no threats.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
