import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { WebsiteLogo } from '../components/WebsiteLogo';
import { COUNTRIES, LANGUAGES } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import {
  checkDuplicateUrlHash,
  submitNewWebsite,
  uploadWebsiteLogoFile,
  validateSiteOnServer,
} from '../services/directoryService';
import { FIELD_LIMITS, type CategoryItem, type PageRoute, type WebsiteFormValues } from '../types';
import { GoogleLogoIcon } from './AuthPage';

interface SitePublishPageProps {
  categories: CategoryItem[];
  onNavigate: (page: PageRoute) => void;
  onSubmitted: () => void;
}

export function SitePublishPage({
  categories,
  onNavigate,
  onSubmitted,
}: SitePublishPageProps) {
  const { firebaseUser, userProfile, loginWithGoogle } = useAuth();
  const activeCategories = categories.filter((c) => c.isActive);

  const [form, setForm] = useState<WebsiteFormValues>({
    websiteName: '',
    websiteUrl: '',
    logoUrl: '',
    brandName: '',
    category: activeCategories[0]?.name || 'Technology',
    description: '',
    keywords: '',
    language: 'English',
    country: 'Global',
    contactEmail: firebaseUser?.email || '',
  });

  const [googleBusy, setGoogleBusy] = useState(false);
  const [testingEmbed, setTestingEmbed] = useState(false);
  const [embedTestResult, setEmbedTestResult] = useState<{ frameable: boolean; message: string; url: string } | null>(null);

  useEffect(() => {
    if (firebaseUser?.email && !form.contactEmail) {
      setForm((prev) => ({ ...prev, contactEmail: firebaseUser.email || '' }));
    }
  }, [firebaseUser?.email, form.contactEmail]);

  const [submitting, setSubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [stepLabel, setStepLabel] = useState('');
  const [error, setError] = useState('');
  const [submissionResult, setSubmissionResult] = useState<{
    websiteId: string;
    websiteName: string;
    canonicalUrl: string;
    safetySummary: string;
    isSuspicious: boolean;
    safetyWarning: string;
    alertNotice: string;
  } | null>(null);

  const updateField = <K extends keyof WebsiteFormValues>(
    key: K,
    value: WebsiteFormValues[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setError('');
    setUploadingLogo(true);
    try {
      const url = await uploadWebsiteLogoFile(firebaseUser.uid, file);
      updateField('logoUrl', url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload logo file.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onNavigate('login');
      return;
    }

    if (userProfile?.status === 'suspended') {
      setError('Your account is currently suspended from submitting new listings.');
      return;
    }

    setError('');
    const websiteName = form.websiteName.trim();
    const websiteUrl = form.websiteUrl.trim();
    const brandName = form.brandName.trim();
    const description = form.description.trim();
    const contactEmail = form.contactEmail.trim();

    if (websiteName.length < FIELD_LIMITS.websiteNameMin) {
      setError('Website Name must be at least 2 characters.');
      return;
    }
    if (websiteUrl.length < FIELD_LIMITS.websiteUrlMin) {
      setError('Please enter a complete Website Share URL starting with https:// or http://.');
      return;
    }
    if (brandName.length < FIELD_LIMITS.brandNameMin) {
      setError('Please enter a Brand Name.');
      return;
    }
    if (description.length < FIELD_LIMITS.descriptionMin) {
      setError('Website Description must be at least 10 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      setError('Please enter a valid Contact Email address.');
      return;
    }

    setSubmitting(true);
    try {
      setStepLabel('Validating URL and running safety checks...');
      const validation = await validateSiteOnServer(websiteUrl, form.logoUrl);

      if (!validation.urlHash || !validation.canonicalUrl) {
        throw new Error('URL verification did not return a valid canonical address.');
      }

      setStepLabel('Checking for duplicate directory listings...');
      const isDuplicate = await checkDuplicateUrlHash(validation.urlHash);
      if (isDuplicate) {
        throw new Error(
          'This website URL has already been submitted to ALL TO ALL WEBSITE.',
        );
      }

      setStepLabel('Saving submission for administrator approval...');
      const ownerName =
        userProfile?.fullName ||
        firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        'Publisher';

      const websiteId = await submitNewWebsite(
        firebaseUser.uid,
        ownerName,
        form,
        validation,
      );

      setSubmissionResult({
        websiteId,
        websiteName,
        canonicalUrl: validation.canonicalUrl,
        safetySummary: validation.safetySummary || 'Verified public URL',
        isSuspicious: Boolean(validation.isSuspicious),
        safetyWarning: validation.safetyWarning || '',
        alertNotice: validation.alertNotice || '',
      });
      onSubmitted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit website.');
    } finally {
      setSubmitting(false);
      setStepLabel('');
    }
  };

  const handleTestEmbed = async () => {
    const raw = form.websiteUrl.trim();
    if (!raw) {
      setError('Please enter a Website Share URL first to test running it.');
      return;
    }
    setError('');
    setTestingEmbed(true);
    setEmbedTestResult(null);
    try {
      const probe = await validateSiteOnServer(raw, form.logoUrl);
      setEmbedTestResult({
        frameable: Boolean(probe.frameable),
        message: probe.frameable
          ? 'Live Run Verified: This website loads and functions inside an embedded directory frame.'
          : 'Host Notice: This website’s hosting security policy restricts embedded frames. When published, visitors will open it directly in a new browser tab.',
        url: probe.canonicalUrl || raw,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'URL validation check failed.');
    } finally {
      setTestingEmbed(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-[80vh]">
      <section className="bg-[#060E1E] text-white py-12 border-b border-slate-800">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            Site Publish
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
            Submit an existing published website URL or publicly accessible share link to our directory. Custom domains are not required.
          </p>
        </div>
      </section>

      <section className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {!firebaseUser ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center space-y-5 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-2">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Sign In to Publish Your Website
              </h2>
              <p className="text-sm text-slate-600">
                Continue with Google or sign in with your email and password to submit your website, track approval status, and manage your listings.
              </p>
            </div>
            {error && (
              <div className="max-w-md mx-auto p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {error}
              </div>
            )}
            <div className="max-w-xs mx-auto space-y-3 pt-2">
              <button
                type="button"
                disabled={googleBusy}
                onClick={async () => {
                  setError('');
                  setGoogleBusy(true);
                  try {
                    await loginWithGoogle();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Google sign-in failed.');
                  } finally {
                    setGoogleBusy(false);
                  }
                }}
                className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                <GoogleLogoIcon className="w-5 h-5 shrink-0" />
                <span>{googleBusy ? 'Connecting...' : 'Continue with Google'}</span>
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            </div>
          </div>
        ) : submissionResult ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 space-y-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  Submission Received
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Your website has passed automated URL validation and duplicate checks and has been sent for administrator approval.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-500">Submission Status</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
                  <Clock className="w-4 h-4" />
                  Pending Admin Approval
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                <span className="text-slate-500">Website Name</span>
                <span className="font-semibold text-slate-900">{submissionResult.websiteName}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                <span className="text-slate-500">Verified URL</span>
                <span className="font-mono text-xs text-blue-700 break-all">
                  {submissionResult.canonicalUrl}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                <span className="text-slate-500">Safety Check</span>
                <span className="text-xs text-slate-700">{submissionResult.safetySummary}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                <span className="text-slate-500">Reference ID</span>
                <span className="font-mono text-xs text-slate-600">{submissionResult.websiteId}</span>
              </div>
            </div>

            {submissionResult.isSuspicious && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Automated Security Advisory Sent</p>
                  <p className="mt-0.5">
                    {submissionResult.alertNotice ||
                      'This submission has been flagged by our safety scanner. A notification email has been queued. Note: The listing is NOT deleted, but preserved for manual review by administrators.'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Go to My Websites
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmissionResult(null);
                  setForm({
                    websiteName: '',
                    websiteUrl: '',
                    logoUrl: '',
                    brandName: '',
                    category: activeCategories[0]?.name || 'Technology',
                    keywords: '',
                    description: '',
                    language: 'English',
                    country: 'Global',
                    contactEmail: firebaseUser.email || '',
                  });
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Submit Another Website
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm"
          >
            <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-xs sm:text-sm text-blue-950">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Existing Website Submission Only</p>
                <p className="text-blue-900/80 mt-0.5">
                  This platform does not build websites. Submit the public URL of your already-published website or supported share link (e.g., custom domain, vercel.app, netlify.app, github.io, notion.site, blogspot.com).
                </p>
              </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Website Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.websiteNameMax}
                  value={form.websiteName}
                  onChange={(e) => updateField('websiteName', e.target.value)}
                  placeholder="e.g. Studio North Portfolio"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Brand Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.brandNameMax}
                  value={form.brandName}
                  onChange={(e) => updateField('brandName', e.target.value)}
                  placeholder="e.g. Studio North"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-semibold text-slate-800">
                  Website Share URL *
                </label>
                <button
                  type="button"
                  onClick={handleTestEmbed}
                  disabled={testingEmbed}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer disabled:opacity-50"
                >
                  {testingEmbed ? 'Testing URL...' : 'Test Website in Frame'}
                </button>
              </div>
              <input
                type="url"
                required
                maxLength={FIELD_LIMITS.websiteUrlMax}
                value={form.websiteUrl}
                onChange={(e) => updateField('websiteUrl', e.target.value)}
                placeholder="https://your-existing-website.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-xs text-slate-500 mt-1.5">
                Must start with https:// or http:// and be publicly reachable. Click "Test Website in Frame" to check if it runs embedded.
              </p>

              {/* Interactive Embed Sandbox Test */}
              {embedTestResult && (
                <div className="mt-3 p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Embed Test Result:
                    </span>
                    <button
                      type="button"
                      onClick={() => setEmbedTestResult(null)}
                      className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Close Test
                    </button>
                  </div>
                  <p className="text-xs text-slate-600">{embedTestResult.message}</p>
                  {embedTestResult.frameable ? (
                    <div className="w-full h-64 rounded-lg border border-slate-300 overflow-hidden bg-white">
                      <iframe
                        src={embedTestResult.url}
                        title="Website Embed Test"
                        className="w-full h-full"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                      />
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      Your site blocks iframe embeds (normal for GitHub/Google/banking domains). In the directory, visitors will launch your original URL directly in a new tab.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Keywords & Search Tags */}
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Keywords & Search Tags *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.keywordsMax}
                value={form.keywords}
                onChange={(e) => updateField('keywords', e.target.value)}
                placeholder="e.g. portfolio, software, bangladesh, agency, react, e-commerce, blog"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-xs text-slate-500 mt-1">
                Enter comma-separated keywords. Visitors can instantly find your website by searching any of these keywords, the website name, brand, or URL.
              </p>
            </div>

            {/* Website Logo URL + Upload */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">
                Website Logo (URL or Upload Image)
              </label>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <WebsiteLogo
                  logoUrl={form.logoUrl}
                  websiteName={form.websiteName || 'Website'}
                  size="md"
                />
                <input
                  type="url"
                  maxLength={FIELD_LIMITS.logoUrlMax}
                  value={form.logoUrl}
                  onChange={(e) => updateField('logoUrl', e.target.value)}
                  placeholder="https://example.com/logo.png (optional)"
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-4 h-4" />
                  {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingLogo}
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="text-xs text-slate-500">
                Optional: paste a direct logo image URL, upload an image (max 2 MB), or leave blank to use an automatic monogram badge.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Website Category *
                </label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {activeCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Language *
                </label>
                <select
                  required
                  value={form.language}
                  onChange={(e) => updateField('language', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Country *
                </label>
                <select
                  required
                  value={form.country}
                  onChange={(e) => updateField('country', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Website Description *
              </label>
              <textarea
                required
                rows={4}
                minLength={FIELD_LIMITS.descriptionMin}
                maxLength={FIELD_LIMITS.descriptionMax}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe what visitors will find on your website..."
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-xs text-slate-500 mt-1 text-right tabular-nums">
                {form.description.length} / {FIELD_LIMITS.descriptionMax}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Contact Email *
              </label>
              <input
                type="email"
                required
                maxLength={FIELD_LIMITS.contactEmailMax}
                value={form.contactEmail}
                onChange={(e) => updateField('contactEmail', e.target.value)}
                placeholder="contact@yourwebsite.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-xs text-slate-500 mt-1">
                Stored privately for administrator verification and never exposed on public directory cards.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                {stepLabel || 'All submissions are checked for duplicates and reviewed by administrators before going live.'}
              </p>
              <button
                type="submit"
                disabled={submitting || uploadingLogo}
                className="px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {submitting ? 'Submitting...' : 'Submit Website'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
