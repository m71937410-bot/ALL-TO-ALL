import { useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { FIREBASE_CONSOLE_AUTH_URL } from '../firebase';
import type { PageRoute } from '../types';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  onNavigate: (page: PageRoute) => void;
  onSuccessRedirect: () => void;
}

export function GoogleLogoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthPage({
  initialMode,
  onNavigate,
  onSuccessRedirect,
}: AuthPageProps) {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, sendResetEmail } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [providerDisabledNotice, setProviderDisabledNotice] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleAuthError = (err: unknown) => {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : 'Authentication failed.';

    if (code === 'auth/operation-not-allowed' || msg.includes('operation-not-allowed')) {
      setProviderDisabledNotice(true);
      setError('Email/Password sign-in is not enabled yet in Firebase Console. You can use Continue with Google immediately, or enable Email/Password below.');
      return;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      setError('Google sign-in window was closed before completing.');
      return;
    }
    if (code === 'auth/popup-blocked') {
      setError('Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.');
      return;
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      setError('Invalid email or password. Please check your credentials and try again.');
      return;
    }
    if (code === 'auth/email-already-in-use') {
      setError('An account with this email already exists. Please log in instead.');
      return;
    }
    if (code === 'auth/weak-password') {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError(msg);
  };

  const handleGoogleContinue = async () => {
    setError('');
    setProviderDisabledNotice(false);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      onSuccessRedirect();
    } catch (err) {
      handleAuthError(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setProviderDisabledNotice(false);
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      onSuccessRedirect();
    } catch (err) {
      handleAuthError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setProviderDisabledNotice(false);

    if (fullName.trim().length < 2) {
      setError('Please enter your Full Name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await registerWithEmail(fullName, email, password);
      onSuccessRedirect();
    } catch (err) {
      handleAuthError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSent(false);
    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }
    setLoading(true);
    try {
      await sendResetEmail(email);
      setResetSent(true);
    } catch (err) {
      handleAuthError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#060E1E] min-h-[82vh] flex items-center justify-center px-4 py-14 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(6,182,212,0.14),_transparent_50%)]"
      />

      <div className="relative max-w-md w-full bg-white rounded-2xl border border-slate-200/90 shadow-2xl p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-bold tracking-wider uppercase text-blue-600">
            ALL TO ALL WEBSITE
          </p>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            {mode === 'login'
              ? 'Sign In to Your Account'
              : mode === 'signup'
                ? 'Create Your Account'
                : 'Reset Your Password'}
          </h1>
          <p className="text-sm text-slate-600">
            {mode === 'login'
              ? 'Continue with Google or sign in with your email and password.'
              : mode === 'signup'
                ? 'Sign up instantly with Google or create an email and password account.'
                : 'Enter your registered email to receive a password reset link.'}
          </p>
        </div>

        {/* Mode Switcher Tabs (Login / Sign Up) */}
        {mode !== 'forgot' && (
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setProviderDisabledNotice(false);
                onNavigate('login');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
                setProviderDisabledNotice(false);
                onNavigate('signup');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Primary Google Authentication Button (works for both Login & Sign Up) */}
        {mode !== 'forgot' && (
          <div className="space-y-4">
            <button
              type="button"
              disabled={googleLoading || loading}
              onClick={handleGoogleContinue}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60 text-slate-800 font-display font-semibold text-sm shadow-xs transition-all cursor-pointer"
            >
              <GoogleLogoIcon className="w-5 h-5 shrink-0" />
              <span>
                {googleLoading
                  ? 'Connecting to Google...'
                  : mode === 'signup'
                    ? 'Sign up with Google'
                    : 'Continue with Google'}
              </span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-xs font-medium text-slate-400 whitespace-nowrap">
                or use email & password
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {providerDisabledNotice && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
            <p className="font-semibold">
              To enable Email/Password login in Firebase Console:
            </p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>Open Authentication Sign-in Providers.</li>
              <li>Enable Email/Password and click Save.</li>
            </ol>
            <a
              href={FIREBASE_CONSOLE_AUTH_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline pt-1"
            >
              Open Firebase Auth Providers
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {resetSent && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Password reset link sent to {email}. Check your inbox and return to Login.
            </span>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-semibold text-slate-800">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setError('');
                    setResetSent(false);
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-display font-bold text-sm transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>
        )}

        {mode === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-display font-bold text-sm transition-colors cursor-pointer"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-display font-bold text-sm transition-colors cursor-pointer"
            >
              {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setResetSent(false);
              }}
              className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Back to Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
