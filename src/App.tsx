import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SitePreviewModal } from './components/SitePreviewModal';
import { DEFAULT_CATEGORIES } from './constants';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { BrowsePage } from './pages/BrowsePage';
import { HomePage } from './pages/HomePage';
import { SiteLivePage } from './pages/SiteLivePage';
import { SitePublishPage } from './pages/SitePublishPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { fetchApprovedWebsites, fetchCategories } from './services/directoryService';
import type { CategoryItem, PageRoute, WebsiteListing } from './types';

function DirectoryAppShell() {
  const { authReady } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [browseSearch, setBrowseSearch] = useState('');
  const [browseCategory, setBrowseCategory] = useState('All');

  const [approvedSites, setApprovedSites] = useState<WebsiteListing[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [loadingDirectory, setLoadingDirectory] = useState(true);
  const [previewSite, setPreviewSite] = useState<WebsiteListing | null>(null);

  const loadDirectoryData = useCallback(async () => {
    setLoadingDirectory(true);
    try {
      const [sites, cats] = await Promise.all([
        fetchApprovedWebsites(150),
        fetchCategories(),
      ]);
      setApprovedSites(sites);
      setCategories(cats);
    } catch (err) {
      console.error('Directory fetch error:', err);
    } finally {
      setLoadingDirectory(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectoryData();
  }, [loadDirectoryData]);

  const navigate = useCallback((page: PageRoute) => {
    if (page === 'browse') {
      setBrowseSearch('');
      setBrowseCategory('All');
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleHeroSearch = (query: string) => {
    setBrowseSearch(query);
    setBrowseCategory('All');
    setCurrentPage('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (categoryName: string) => {
    setBrowseSearch('');
    setBrowseCategory(categoryName);
    setCurrentPage('browse');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar currentPage={currentPage} onNavigate={navigate} />

      <main className="flex-1">
        {!authReady ? (
          <div className="min-h-[60vh] bg-[#060E1E] flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {currentPage === 'home' && (
              <HomePage
                approvedSites={approvedSites}
                categories={categories}
                loading={loadingDirectory}
                onNavigate={navigate}
                onSearchSubmit={handleHeroSearch}
                onSelectCategory={handleSelectCategory}
                onPreviewSite={setPreviewSite}
              />
            )}

            {(currentPage === 'browse' || currentPage === 'categories') && (
              <BrowsePage
                key={`${currentPage}-${browseSearch}-${browseCategory}`}
                mode={currentPage}
                approvedSites={approvedSites}
                categories={categories}
                loading={loadingDirectory}
                initialSearch={browseSearch}
                initialCategory={browseCategory}
                onNavigate={navigate}
                onPreviewSite={setPreviewSite}
              />
            )}

            {currentPage === 'live' && (
              <SiteLivePage
                approvedSites={approvedSites}
                categories={categories}
                loading={loadingDirectory}
                onNavigate={navigate}
                onPreviewSite={setPreviewSite}
              />
            )}

            {currentPage === 'publish' && (
              <SitePublishPage
                categories={categories}
                onNavigate={navigate}
                onSubmitted={() => {
                  void loadDirectoryData();
                }}
              />
            )}

            {(currentPage === 'login' || currentPage === 'signup') && (
              <AuthPage
                key={currentPage}
                initialMode={currentPage}
                onNavigate={navigate}
                onSuccessRedirect={() => navigate('dashboard')}
              />
            )}

            {currentPage === 'dashboard' && (
              <UserDashboardPage
                categories={categories}
                onNavigate={navigate}
                onDirectoryChanged={() => {
                  void loadDirectoryData();
                }}
              />
            )}

            {currentPage === 'admin' && (
              <AdminDashboardPage
                categories={categories}
                onNavigate={navigate}
                onDirectoryChanged={() => {
                  void loadDirectoryData();
                }}
              />
            )}
          </>
        )}
      </main>

      <Footer onNavigate={navigate} />

      <SitePreviewModal
        website={previewSite}
        onClose={() => setPreviewSite(null)}
        onRequireLogin={() => {
          setPreviewSite(null);
          navigate('login');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DirectoryAppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
