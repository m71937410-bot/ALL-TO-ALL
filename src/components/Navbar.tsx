import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { PageRoute } from '../types';

interface NavbarProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const { firebaseUser, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: PageRoute) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    onNavigate('home');
  };

  const linkClass = (page: PageRoute) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
      currentPage === page
        ? 'text-cyan-300 border-cyan-400'
        : 'text-slate-200 border-transparent hover:text-white hover:border-slate-500'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#060E1E]/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Clean Text-Based Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
        >
          ALL TO ALL WEBSITE
        </button>

        {/* Zone 2: Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-6">
          <button type="button" onClick={() => handleNav('home')} className={linkClass('home')}>
            Home
          </button>
          <button type="button" onClick={() => handleNav('browse')} className={linkClass('browse')}>
            Browse
          </button>
          <button type="button" onClick={() => handleNav('categories')} className={linkClass('categories')}>
            Categories
          </button>

          {/* Prominent Site Publish & Site Live */}
          <button
            type="button"
            onClick={() => handleNav('publish')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
              currentPage === 'publish'
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-600/30 ring-2 ring-cyan-300/60'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20'
            }`}
          >
            Site Publish
          </button>
          <button
            type="button"
            onClick={() => handleNav('live')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
              currentPage === 'live'
                ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-lg shadow-cyan-500/25'
                : 'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-400/50'
            }`}
          >
            Site Live
          </button>
        </nav>

        {/* Zone 3: Auth Actions (Login / Sign Up when signed out; Dashboard / Admin / Logout when signed in) */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {!firebaseUser ? (
            <>
              <button
                type="button"
                onClick={() => handleNav('login')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  currentPage === 'login'
                    ? 'text-white bg-slate-800'
                    : 'text-slate-200 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleNav('signup')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  currentPage === 'signup'
                    ? 'bg-white text-slate-950'
                    : 'bg-slate-100 hover:bg-white text-slate-950'
                }`}
              >
                Sign Up
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  currentPage === 'dashboard'
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-200 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                Dashboard
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                    currentPage === 'admin'
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                      : 'text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/15'
                  }`}
                >
                  Admin Panel
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Logout
              </button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden p-2 rounded-lg text-slate-200 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#0A1628] border-t border-slate-800 px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2 pb-2">
            <button
              type="button"
              onClick={() => handleNav('publish')}
              className="px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold text-center cursor-pointer"
            >
              Site Publish
            </button>
            <button
              type="button"
              onClick={() => handleNav('live')}
              className="px-4 py-2.5 rounded-lg bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 text-sm font-semibold text-center cursor-pointer"
            >
              Site Live
            </button>
          </div>
          <div className="flex flex-col space-y-1 border-t border-slate-800 pt-2">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNav('browse')}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
            >
              Browse
            </button>
            <button
              type="button"
              onClick={() => handleNav('categories')}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
            >
              Categories
            </button>
          </div>
          <div className="border-t border-slate-800 pt-3 flex flex-col gap-2">
            {!firebaseUser ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  className="px-4 py-2.5 rounded-lg border border-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('signup')}
                  className="px-4 py-2.5 rounded-lg bg-white text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('dashboard')}
                  className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
                >
                  Dashboard
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className="text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-cyan-300 hover:bg-slate-800/70 cursor-pointer"
                  >
                    Admin Panel
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-rose-300 hover:bg-slate-800/70 cursor-pointer"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
