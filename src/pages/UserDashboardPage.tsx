import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { WebsiteLogo } from '../components/WebsiteLogo';
import { COUNTRIES, LANGUAGES, isValidSafeHttpUrl } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteWebsiteListing,
  fetchMyWebsites,
  fetchWebsitePrivateMeta,
  updateOwnedWebsite,
  uploadWebsiteLogoFile,
  validateSiteOnServer,
} from '../services/directoryService';
import {
  FIELD_LIMITS,
  type CategoryItem,
  type PageRoute,
  type WebsiteFormValues,
  type WebsiteListing,
} from '../types';

interface UserDashboardPageProps {
  categories: CategoryItem[];
  onNavigate: (page: PageRoute) => void;
  onDirectoryChanged: () => void;
}

type DashboardTab = 'all' | 'live' | 'pending' | 'approved' | 'settings';

export function UserDashboardPage({
  categories,
  onNavigate,
  onDirectoryChanged,
}: UserDashboardPageProps) {
  const {
    firebaseUser,
    userProfile,
    isAdmin,
    resendVerificationEmail,
    refreshAuthAndProfile,
    updateFullName,
    sendResetEmail,
  } = useAuth();

  const [tab, setTab] = useState<DashboardTab>('all');
  const [websites, setWebsites] = useState<WebsiteListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Edit modal state
  const [editingSite, setEditingSite] = useState<WebsiteListing | null>(null);
  const [editForm, setEditForm] = useState<WebsiteFormValues | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Delete confirmation state
  const [deletingSite, setDeletingSite] = useState<WebsiteListing | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Account settings state
  const [settingsName, setSettingsName] = useState(userProfile?.fullName || '');
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsName(userProfile?.fullName || firebaseUser?.displayName || '');
  }, [userProfile, firebaseUser]);

  const loadMySites = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    setError('');
    try {
      const list = await fetchMyWebsites(firebaseUser.uid);
      setWebsites(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your websites.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadMySites();
  }, [loadMySites]);

  if (!firebaseUser) {
    return (
      <div className="bg-slate-50 min-h-[75vh] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Login Required
          </h1>
          <p className="text-sm text-slate-600">
            Please sign in to access your User Dashboard and manage your website submissions.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const pendingList = websites.filter((w) => w.status === 'pending');
  const approvedList = websites.filter((w) => w.status === 'approved');
  const rejectedList = websites.filter((w) => w.status === 'rejected');

  const visibleList =
    tab === 'pending'
      ? pendingList
      : tab === 'approved' || tab === 'live'
        ? approvedList
        : websites;

  const openEditModal = async (site: WebsiteListing) => {
    setError('');
    setNotice('');
    setEditingSite(site);
    let contactEmail = firebaseUser.email || '';
    try {
      const meta = await fetchWebsitePrivateMeta(site.id);
      if (meta?.contactEmail) {
        contactEmail = meta.contactEmail;
      }
    } catch {
      // Fall back to account email if private meta read fails
    }
    setEditForm({
      websiteName: site.websiteName,
      websiteUrl: site.websiteUrl,
      logoUrl: site.logoUrl,
      brandName: site.brandName,
      category: site.category,
      description: site.description,
      keywords: site.keywords || '',
      language: site.language,
      country: site.country,
      contactEmail,
    });
  };

  const handleEditLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editForm) return;
    setUploadingLogo(true);
    try {
      const url = await uploadWebsiteLogoFile(firebaseUser.uid, file);
      setEditForm({ ...editForm, logoUrl: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSite || !editForm) return;
    setSavingEdit(true);
    setError('');
    try {
      const validation = await validateSiteOnServer(editForm.websiteUrl, editForm.logoUrl);
      await updateOwnedWebsite(editingSite, editForm, validation);
      setEditingSite(null);
      setEditForm(null);
      setNotice('Website updated and queued for administrator review.');
      await loadMySites();
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save website updates.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSite) return;
    setDeletingBusy(true);
    setError('');
    try {
      await deleteWebsiteListing(deletingSite);
      setDeletingSite(null);
      setNotice('Website listing deleted.');
      await loadMySites();
      onDirectoryChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete listing.');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError('');
    setNotice('');
    try {
      await updateFullName(settingsName);
      setNotice('Account profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSavingSettings(false);
    }
  };

  const activeCategories = categories.filter((c) => c.isActive);

  return (
    <div className="bg-slate-50 min-h-[80vh]">
      <section className="bg-[#060E1E] text-white py-10 border-b border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              User Dashboard
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Signed in as {userProfile?.fullName || firebaseUser.email}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="px-4 py-2.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 text-cyan-300 text-sm font-semibold cursor-pointer"
              >
                Open Admin Panel
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('publish')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Site Publish
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Email Verification Notice if unverified */}
        {!firebaseUser.emailVerified && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs sm:text-sm text-amber-950">
              <span className="font-semibold">Email verification pending:</span> Verify{' '}
              <span className="font-mono">{firebaseUser.email}</span> to keep your account fully verified.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await resendVerificationEmail();
                    setNotice('Verification email sent. Check your inbox.');
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Unable to resend verification email.');
                  }
                }}
                className="px-3.5 py-2 rounded-lg bg-amber-900 text-white text-xs font-semibold cursor-pointer"
              >
                Resend Verification
              </button>
              <button
                type="button"
                onClick={() => {
                  void refreshAuthAndProfile();
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-amber-300 bg-white text-amber-950 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>
          </div>
        )}

        {/* Real Summary Counters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500 font-medium">My Websites</p>
            <p className="font-display text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {websites.length}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500 font-medium">Approved & Live</p>
            <p className="font-display text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {approvedList.length}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500 font-medium">Pending Submissions</p>
            <p className="font-display text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">
              {pendingList.length}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500 font-medium">Rejected</p>
            <p className="font-display text-2xl font-extrabold text-rose-700 mt-1 tabular-nums">
              {rejectedList.length}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {(
            [
              { id: 'all', label: `My Websites (${websites.length})` },
              { id: 'live', label: `Site Live Status (${approvedList.length})` },
              { id: 'pending', label: `Pending Submissions (${pendingList.length})` },
              { id: 'approved', label: `Approved Listings (${approvedList.length})` },
              { id: 'settings', label: 'Account Settings' },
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

        {/* Tab Views */}
        {tab === 'settings' ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 max-w-2xl space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                Account Settings
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Manage your directory publisher profile and security options.
              </p>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={settingsName}
                  onChange={(e) => setSettingsName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Account Email
                </label>
                <input
                  type="email"
                  disabled
                  value={firebaseUser.email || ''}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {savingSettings ? 'Saving...' : 'Save Profile'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!firebaseUser.email) return;
                    try {
                      await sendResetEmail(firebaseUser.email);
                      setNotice(`Password reset email sent to ${firebaseUser.email}.`);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Send Password Reset Email
                </button>
              </div>
            </form>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl border border-slate-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : visibleList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <p className="font-display text-lg font-bold text-slate-900">
              No websites in this view yet
            </p>
            <p className="text-sm text-slate-600">
              Submit your existing published website URL using Site Publish to track its approval status here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('publish')}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Site Publish
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleList.map((site) => {
              const safeUrl = isValidSafeHttpUrl(site.websiteUrl) ? site.websiteUrl : '#';
              return (
                <div
                  key={site.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <WebsiteLogo
                      logoUrl={site.logoUrl}
                      websiteName={site.websiteName}
                      size="md"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-display text-lg font-bold text-slate-900 truncate">
                          {site.websiteName}
                        </h3>
                        {site.status === 'approved' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <Radio className="w-3.5 h-3.5" />
                            LIVE · Approved
                          </span>
                        )}
                        {site.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                            <Clock className="w-3.5 h-3.5" />
                            Pending Review
                          </span>
                        )}
                        {site.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                            <XCircle className="w-3.5 h-3.5" />
                            Rejected
                          </span>
                        )}
                      </div>

                      <p className="font-mono text-xs text-blue-700 break-all">
                        {site.websiteUrl}
                      </p>

                      <p className="text-xs text-slate-500">
                        {site.brandName} · {site.category} · {site.language} · {site.country} ·{' '}
                        <span className="tabular-nums">{site.clicks} visits</span>
                      </p>

                      {site.status === 'rejected' && site.rejectionReason && (
                        <p className="text-xs text-rose-700 pt-1">
                          Reason: {site.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {site.status === 'approved' && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        Visit Live
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void openEditModal(site);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Website
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingSite(site)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Website Modal */}
      {editingSite && editForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Edit Website Submission
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingSite(null);
                  setEditForm(null);
                }}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 overflow-y-auto space-y-4">
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                Saving changes to your website returns its status to Pending Review so administrators can verify the updated listing.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Website Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.websiteNameMax}
                    value={editForm.websiteName}
                    onChange={(e) => setEditForm({ ...editForm, websiteName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.brandNameMax}
                    value={editForm.brandName}
                    onChange={(e) => setEditForm({ ...editForm, brandName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Website Share URL *
                </label>
                <input
                  type="url"
                  required
                  maxLength={FIELD_LIMITS.websiteUrlMax}
                  value={editForm.websiteUrl}
                  onChange={(e) => setEditForm({ ...editForm, websiteUrl: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Logo Image URL
                  </label>
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.logoUrlMax}
                    value={editForm.logoUrl}
                    onChange={(e) => setEditForm({ ...editForm, logoUrl: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <label className="inline-flex items-center justify-center px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold cursor-pointer mt-4 sm:mt-5">
                  {uploadingLogo ? 'Uploading...' : 'Upload New Logo'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingLogo}
                    onChange={handleEditLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {activeCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Language *
                  </label>
                  <select
                    value={editForm.language}
                    onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Country *
                  </label>
                  <select
                    value={editForm.country}
                    onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {COUNTRIES.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keywords & Search Tags *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.keywordsMax}
                  value={editForm.keywords}
                  onChange={(e) => setEditForm({ ...editForm, keywords: e.target.value })}
                  placeholder="e.g. portfolio, software, react, bangladesh"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  minLength={FIELD_LIMITS.descriptionMin}
                  maxLength={FIELD_LIMITS.descriptionMax}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Email *
                </label>
                <input
                  type="email"
                  required
                  maxLength={FIELD_LIMITS.contactEmailMax}
                  value={editForm.contactEmail}
                  onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSite(null);
                    setEditForm(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit || uploadingLogo}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingSite && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Delete Website Listing?
            </h2>
            <p className="text-sm text-slate-600">
              Are you sure you want to remove <span className="font-semibold text-slate-900">{deletingSite.websiteName}</span> from the directory? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSite(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {deletingBusy ? 'Deleting...' : 'Delete Listing'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
