/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  NewsArticle,
  Category,
  BreakingNewsItem,
  UserAccount,
  Reporter,
  AdsterraConfig,
  WebsiteSettings,
  AuditLog,
  NewsComment,
  MediaItem,
} from './types/news';
import { StorageService } from './services/storage';
import { FirebaseSync } from './services/firebaseSync';
import { touchAdminSessionActivity } from './utils/security';
import { formatReadingTime } from './utils/readingTime';
import { BookOpen } from 'lucide-react';

// Public Layout Components
import { HeaderTop } from './components/layout/HeaderTop';
import { HeaderMain } from './components/layout/HeaderMain';
import { Navbar } from './components/layout/Navbar';
import { BreakingNewsTicker } from './components/layout/BreakingNewsTicker';
import { Footer } from './components/layout/Footer';
import { AdsterraSlot } from './components/ads/AdsterraSlot';

// Public Editorial Components
import { HeroNewsSection } from './components/news/HeroNewsSection';
import { LatestAndPopularTabs } from './components/news/LatestAndPopularTabs';
import { CategoryGridSection } from './components/news/CategoryGridSection';
import { OpinionSection } from './components/news/OpinionSection';
import { VideoSection } from './components/news/VideoSection';
import { PhotoGallerySection } from './components/news/PhotoGallerySection';
import { NewsDetailsView } from './components/news/NewsDetailsView';
import { SearchAndArchiveView } from './components/news/SearchAndArchiveView';
import { PhotocardVerificationView } from './components/news/PhotocardVerificationView';

// Admin Components
import { AdminLayout, AdminSection } from './components/admin/AdminLayout';
import { DashboardOverview } from './components/admin/DashboardOverview';
import { NewsManager } from './components/admin/NewsManager';
import { NewsEditor } from './components/admin/NewsEditor';
import { AiNewsroom } from './components/admin/AiNewsroom';
import { AiGeneratedNewsData } from './components/admin/AiNewsWriterModal';
import { PhotocardStudio } from './components/photocard/PhotocardStudio';
import { VideoThumbnailStudio } from './components/admin/VideoThumbnailStudio';
import { BreakingNewsManager } from './components/admin/BreakingNewsManager';
import { FeaturedNewsManager } from './components/admin/FeaturedNewsManager';
import { CategoryManager } from './components/admin/CategoryManager';
import { ReportersManager } from './components/admin/ReportersManager';
import { UserRolesManager } from './components/admin/UserRolesManager';
import { AdsterraManager } from './components/admin/AdsterraManager';
import { MediaLibrary } from './components/admin/MediaLibrary';
import { CommentsManager } from './components/admin/CommentsManager';
import { AnalyticsView } from './components/admin/AnalyticsView';
import { WebsiteSettingsManager } from './components/admin/WebsiteSettingsManager';
import { SeoSettingsManager } from './components/admin/SeoSettingsManager';
import { BackupDeploymentManager } from './components/admin/BackupDeploymentManager';
import { AuditLogsView } from './components/admin/AuditLogsView';
import { LoginModal } from './components/auth/LoginModal';
import { ShieldAlert } from 'lucide-react';

export default function App() {
  // Navigation & View States
  const [viewMode, setViewMode] = useState<'portal' | 'admin'>('portal');
  const [portalSubView, setPortalSubView] = useState<'home' | 'details' | 'search' | 'verify'>('home');
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<Category | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(StorageService.isAuthenticated());
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [passwordResetToken, setPasswordResetToken] = useState<string | null>(null);

  // Admin Section State
  const [adminSection, setAdminSection] = useState<AdminSection>('dashboard');
  const [articleToEditInAdmin, setArticleToEditInAdmin] = useState<NewsArticle | null>(null);
  const [aiInitialDataForEditor, setAiInitialDataForEditor] = useState<Partial<AiGeneratedNewsData> | null>(null);
  const [articleForPhotocardStudio, setArticleForPhotocardStudio] = useState<Partial<NewsArticle> | null>(null);

  // Synchronized Data States
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [breakingNews, setBreakingNews] = useState<BreakingNewsItem[]>([]);
  const [reporters, setReporters] = useState<Reporter[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount>(StorageService.getCurrentUser());
  const [adsterraConfig, setAdsterraConfig] = useState<AdsterraConfig>(StorageService.getAdsterraConfig());
  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings>(StorageService.getWebsiteSettings());
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [comments, setComments] = useState<NewsComment[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);

  // Initial Load & Refresh
  const reloadAllData = () => {
    setNews(StorageService.getNews());
    setCategories(StorageService.getCategories());
    setBreakingNews(StorageService.getBreakingNews());
    setReporters(StorageService.getReporters());
    setUsers(StorageService.getUsers());
    setCurrentUser(StorageService.getCurrentUser());
    setAdsterraConfig(StorageService.getAdsterraConfig());
    setWebsiteSettings(StorageService.getWebsiteSettings());
    setAuditLogs(StorageService.getAuditLogs());
    setComments(StorageService.getComments());
    setMedia(StorageService.getMedia());
  };

  useEffect(() => {
    reloadAllData();

    const unsubFirestore = FirebaseSync.init(
      () => reloadAllData(),
      () => StorageService.getCloudSeedSnapshot()
    );

    // Routing handler: Supports #/news/:slug, #/article/:id, #/search or ?q=..., and protected #/admin
    const handleHash = () => {
      const hash = window.location.hash;
      const searchParams = new URLSearchParams(window.location.search);
      const hasSearchQuery = Boolean(
        searchParams.get('q') ||
        searchParams.get('cat') ||
        searchParams.get('from') ||
        searchParams.get('to') ||
        searchParams.get('sort')
      );

      if (hash.startsWith('#/reset-password')) {
        const queryStr = hash.includes('?') ? hash.split('?')[1] : '';
        const params = new URLSearchParams(queryStr);
        const token = params.get('token');
        setViewMode('portal');
        if (token) {
          setPasswordResetToken(token);
        }
        setIsLoginModalOpen(true);
      } else if (hash.startsWith('#/admin')) {
        if (StorageService.isAuthenticated()) {
          setViewMode('admin');
        } else {
          // Non-logged-in visitors remain in viewer portal, never full admin view
          setViewMode('portal');
          setIsLoginModalOpen(true);
        }
      } else if (hash.startsWith('#/news/') || hash.startsWith('#/article/')) {
        const idOrSlug = hash.replace(/^#\/(news|article)\//, '');
        const allNewsList = StorageService.getNews();
        const found = allNewsList.find((n) => n.slug === idOrSlug || n.id === idOrSlug);
        if (found) {
          setSelectedArticle(found);
          setPortalSubView('details');
          setViewMode('portal');
        }
      } else if (hash.startsWith('#/verify')) {
        setPortalSubView('verify');
        setViewMode('portal');
      } else if (hash === '#/search' || hasSearchQuery) {
        setPortalSubView('search');
        setViewMode('portal');
      } else {
        setViewMode('portal');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    window.addEventListener('popstate', handleHash);
    return () => {
      unsubFirestore();
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('popstate', handleHash);
    };
  }, []);

  // Update HTML title & OpenGraph when selected article changes
  useEffect(() => {
    if (viewMode === 'portal' && portalSubView === 'details' && selectedArticle) {
      document.title = `${selectedArticle.title} | ${websiteSettings.siteName}`;
    } else if (viewMode === 'portal' && portalSubView === 'verify') {
      document.title = `ফটোকার্ড সত্যতা যাচাই | ${websiteSettings.siteName} (Official Fact Check)`;
    } else if (viewMode === 'admin') {
      document.title = `Admin Panel | ${websiteSettings.siteName} (SHOTTOBARTA24)`;
    } else {
      document.title = `${websiteSettings.siteName} | ${websiteSettings.tagline} | ${websiteSettings.englishName}`;
    }
  }, [viewMode, portalSubView, selectedArticle, websiteSettings]);

  // Article selection handler with shareable permalink
  const handleSelectArticle = (article: NewsArticle) => {
    setSelectedArticle(article);
    setPortalSubView('details');
    window.location.hash = `#/news/${article.slug || article.id}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Breaking news ticker selection handler
  const handleSelectBreakingNews = (newsIdOrLink: string) => {
    const found = news.find((n) => n.id === newsIdOrLink || n.slug === newsIdOrLink);
    if (found) {
      handleSelectArticle(found);
    } else {
      const match = news.find((n) => n.title.includes(newsIdOrLink));
      if (match) handleSelectArticle(match);
      else {
        setSelectedCategoryFilter('all');
        setPortalSubView('home');
        window.location.hash = '';
      }
    }
  };

  const handleOpenAdmin = () => {
    if (StorageService.isAuthenticated()) {
      setAdminSection('dashboard');
      setViewMode('admin');
      window.location.hash = '#/admin';
    } else {
      setIsLoginModalOpen(true);
    }
  };

  const handleLogout = (reason?: string) => {
    StorageService.logout(typeof reason === 'string' ? reason : undefined);
    setIsAuthenticated(false);
    setViewMode('portal');
    setPortalSubView('home');
    setAdminSection('dashboard');
    window.location.hash = '';
    reloadAllData();
  };

  // Security: Activity tracker & 30-minute idle auto-logout enforcement
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleActivity = () => {
      touchAdminSessionActivity();
    };

    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity, { passive: true });
    window.addEventListener('click', handleActivity, { passive: true });
    window.addEventListener('touchstart', handleActivity, { passive: true });

    const interval = window.setInterval(() => {
      if (!StorageService.isAuthenticated()) {
        handleLogout('নিষ্ক্রিয়তা বা মেয়াদ শেষ হওয়ার কারণে সেশন স্বয়ংক্রিয়ভাবে লগআউট হয়েছে।');
      }
    }, 30000);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      window.clearInterval(interval);
    };
  }, [isAuthenticated]);

  const handleLoginSuccess = (user: UserAccount) => {
    setIsAuthenticated(true);
    setCurrentUser(user);
    setAdminSection('dashboard');
    setViewMode('admin');
    setIsLoginModalOpen(false);
    reloadAllData();
  };

  // Handlers for Admin changes
  const handleSaveArticle = (saved: NewsArticle) => {
    StorageService.saveNews(saved, currentUser);
    reloadAllData();
    setArticleToEditInAdmin(null);
    setAdminSection('all_news');
  };

  const handleDeleteArticle = (id: string) => {
    StorageService.deleteNews(id, currentUser);
    reloadAllData();
  };

  const handleDuplicateArticle = (article: NewsArticle) => {
    const duplicated: NewsArticle = {
      ...article,
      id: `news-${Date.now()}`,
      title: `(কপি) ${article.title}`,
      slug: `${article.slug}-copy-${Math.floor(Math.random() * 1000)}`,
      status: 'draft',
      publishDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
      viewsCount: 0,
    };
    StorageService.saveNews(duplicated, currentUser);
    reloadAllData();
  };

  const handleToggleArticleStatus = (article: NewsArticle) => {
    const nextStatus: 'published' | 'draft' = article.status === 'published' ? 'draft' : 'published';
    const updated: NewsArticle = { ...article, status: nextStatus };
    StorageService.saveNews(updated, currentUser);
    reloadAllData();
  };

  const handleToggleArticleFeatured = (article: NewsArticle) => {
    const updated = { ...article, isFeatured: !article.isFeatured };
    StorageService.saveNews(updated, currentUser);
    reloadAllData();
  };

  const handleSaveBreaking = (item: BreakingNewsItem) => {
    StorageService.saveBreakingNews(item, currentUser);
    reloadAllData();
  };

  const handleDeleteBreaking = (id: string) => {
    StorageService.deleteBreakingNews(id, currentUser);
    reloadAllData();
  };

  const handleSaveCategory = (cat: Category) => {
    StorageService.saveCategory(cat, currentUser);
    reloadAllData();
  };

  const handleDeleteCategory = (id: string) => {
    StorageService.deleteCategory(id, currentUser);
    reloadAllData();
  };

  const handleSaveReporter = (rep: Reporter) => {
    StorageService.saveReporter(rep, currentUser);
    reloadAllData();
  };

  const handleDeleteReporter = (id: string) => {
    StorageService.deleteReporter(id, currentUser);
    reloadAllData();
  };

  const handleSaveUser = (user: UserAccount) => {
    StorageService.saveUser(user, currentUser);
    reloadAllData();
  };

  const handleDeleteUser = (id: string) => {
    StorageService.deleteUser(id, currentUser);
    reloadAllData();
  };

  const handleSaveAdsterra = (config: AdsterraConfig): boolean => {
    const success = StorageService.saveAdsterraConfig(config, currentUser);
    if (success) {
      setAdsterraConfig(config);
      reloadAllData();
    }
    return success;
  };

  const handleSaveSettings = (settings: WebsiteSettings) => {
    StorageService.saveWebsiteSettings(settings, currentUser);
    setWebsiteSettings(settings);
    reloadAllData();
  };

  const handleSaveComment = (comment: NewsComment) => {
    StorageService.saveComment(comment);
    reloadAllData();
  };

  const handleDeleteComment = (id: string) => {
    StorageService.deleteComment(id);
    reloadAllData();
  };

  const handleUploadMedia = (item: MediaItem) => {
    StorageService.saveMedia(item, currentUser);
    reloadAllData();
  };

  const handleDeleteMedia = (id: string) => {
    StorageService.deleteMedia(id);
    reloadAllData();
  };

  // Published articles and categorized lists for Home Page
  const publishedNews = news
    .filter((n) => n.status === 'published')
    .sort(
      (a, b) =>
        new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime()
    );
  const featuredArticles = publishedNews.filter((n) => n.isFeatured);
  const leadArticle = featuredArticles[0] || publishedNews[0];
  const restLatest = publishedNews.filter((n) => n.id !== leadArticle?.id);
  const sideFeaturedArticles = restLatest.slice(0, 2);
  const bottomFeaturedArticles = restLatest.slice(2, 6);
  const popularArticles = [...publishedNews]
    .filter((n) => Date.now() - new Date(n.publishDate).getTime() < 7 * 24 * 3600 * 1000)
    .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));

  // Category blocks
  const nationalNews = publishedNews.filter((n) => n.categoryId === 'cat-1');
  const politicsNews = publishedNews.filter((n) => n.categoryId === 'cat-2');
  const economyNews = publishedNews.filter((n) => n.categoryId === 'cat-5');
  const intlNews = publishedNews.filter((n) => n.categoryId === 'cat-4');
  const sportsNews = publishedNews.filter((n) => n.categoryId === 'cat-6');
  const techNews = publishedNews.filter((n) => n.categoryId === 'cat-9');
  const healthNews = publishedNews.filter((n) => n.categoryId === 'cat-10' || n.tags.includes('স্বাস্থ্য'));
  const entertainmentNews = publishedNews.filter((n) => n.categoryId === 'cat-7');
  const educationNews = publishedNews.filter((n) => n.categoryId === 'cat-8');
  const opinionNews = publishedNews.filter((n) => n.categoryId === 'cat-11');
  const videoNews = publishedNews.filter((n) => n.categoryId === 'cat-12' || n.tags.includes('ভিডিও'));

  // Filtered news when a category is selected in portal view
  const categoryFilteredNews =
    selectedCategoryFilter === 'all'
      ? publishedNews
      : publishedNews.filter((n) => n.categoryId === selectedCategoryFilter.id);

  // Active breaking news for ticker: latest breaking-flagged posts first,
  // so the newest post always stays in front; stored items are fallback.
  const latestBreakingItems = publishedNews
    .filter(
      (n) =>
        n.isBreaking &&
        Date.now() - new Date(n.publishDate).getTime() < 24 * 3600 * 1000
    )
    .slice(0, 6)
    .map((n, i) => ({
      id: n.id,
      title: n.title,
      newsId: n.id,
      isActive: true,
      priority: i + 1,
      createdAt: n.publishDate,
    }));
  const activeBreakingItems =
    latestBreakingItems.length > 0
      ? latestBreakingItems
      : breakingNews.filter((b) => b.isActive);

  // -------------------------------------------------------------
  // ADMIN PANEL ROUTING
  // -------------------------------------------------------------
  if (viewMode === 'admin') {
    if (!isAuthenticated) {
      return (
        <div className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-4">
          <LoginModal
            isOpen={true}
            onClose={() => {
              setViewMode('portal');
              window.location.hash = '';
            }}
            onLoginSuccess={handleLoginSuccess}
            initialResetToken={passwordResetToken}
            onResetTokenConsumed={() => {
              setPasswordResetToken(null);
              if (window.location.hash.startsWith('#/reset-password')) {
                window.location.hash = '';
              }
            }}
          />
        </div>
      );
    }

    const isSuperAdmin = currentUser?.role === 'super_admin' || currentUser?.email.toLowerCase() === 'monir.lakshmipur34@gmail.com';
    const isAdminOrAbove = isSuperAdmin || currentUser?.role === 'admin';
    const isEditorOrAbove = isAdminOrAbove || currentUser?.role === 'editor';
    const isReporterOrAbove = isEditorOrAbove || currentUser?.role === 'reporter';

    const renderAccessDenied = (message: string) => (
      <div className="bg-white p-8 rounded-xl border border-red-200 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
        <div className="w-14 h-14 bg-red-100 text-[#E31E24] rounded-full flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h3 className="font-serif-bn font-bold text-xl text-neutral-900">
          সংরক্ষিত এলাকা (অননুমোদিত এক্সেস)
        </h3>
        <p className="text-xs text-neutral-600 leading-relaxed">{message}</p>
        <button
          onClick={() => setAdminSection('dashboard')}
          className="inline-block px-4 py-2 bg-[#E31E24] text-white text-xs font-bold rounded hover:bg-[#c9171c] cursor-pointer"
        >
          ড্যাশবোর্ডে ফিরে যান
        </button>
      </div>
    );

    return (
      <AdminLayout
        currentSection={adminSection}
        onSelectSection={(sec) => {
          if (sec === 'add_news') setArticleToEditInAdmin(null);
          setAdminSection(sec);
        }}
        currentUser={currentUser}
        allUsers={isSuperAdmin ? users : []}
        onSwitchUser={(user) => {
          StorageService.setCurrentUser(user);
          setCurrentUser(user);
        }}
        onExitAdmin={() => {
          setViewMode('portal');
          setPortalSubView('home');
        }}
        onLogout={() => handleLogout()}
      >
        {adminSection === 'dashboard' && (
          <DashboardOverview
            news={news}
            categories={categories}
            reporters={reporters}
            auditLogs={auditLogs}
            onNavigate={(sec) => setAdminSection(sec)}
            onEditArticle={(art) => {
              setArticleToEditInAdmin(art);
              setAdminSection('add_news');
            }}
          />
        )}

        {adminSection === 'all_news' && (
          <NewsManager
            news={news}
            categories={categories}
            currentUser={currentUser}
            onAddNew={() => {
              setArticleToEditInAdmin(null);
              setAdminSection('add_news');
            }}
            onEdit={(art) => {
              setArticleToEditInAdmin(art);
              setAdminSection('add_news');
            }}
            onDelete={handleDeleteArticle}
            onDuplicate={handleDuplicateArticle}
            onToggleStatus={handleToggleArticleStatus}
          />
        )}

        {adminSection === 'add_news' && (
          <NewsEditor
            articleToEdit={articleToEditInAdmin}
            initialData={aiInitialDataForEditor}
            categories={categories}
            reporters={reporters}
            currentUser={currentUser}
            onSave={(saved) => {
              setAiInitialDataForEditor(null);
              handleSaveArticle(saved);
            }}
            onCancel={() => {
              setAiInitialDataForEditor(null);
              setAdminSection('all_news');
            }}
            onOpenPhotocardStudio={(art) => {
              setArticleForPhotocardStudio(art);
              setAdminSection('photocard_studio');
            }}
          />
        )}

        {adminSection === 'photocard_studio' && (
          <PhotocardStudio
            categories={categories}
            allNews={publishedNews}
            currentUser={currentUser}
            initialNewsArticle={articleForPhotocardStudio as any}
            onOpenNewsDetails={(art) => {
              setViewMode('portal');
              handleSelectArticle(art);
            }}
            onNavigateToVideoStudio={() => setAdminSection('video_news_studio')}
          />
        )}

        {adminSection === 'video_news_studio' && (
          <VideoThumbnailStudio
            categories={categories}
            allNews={publishedNews}
            currentUser={currentUser}
            onNavigateToNews={(artId) => {
              if (artId) {
                const target = news.find((n) => n.id === artId);
                if (target) {
                  setViewMode('portal');
                  handleSelectArticle(target);
                }
              }
            }}
          />
        )}

        {adminSection === 'ai_newsroom' && (
          <AiNewsroom
            categories={categories}
            onOpenNewsEditorWithData={(data) => {
              setArticleToEditInAdmin(null);
              setAiInitialDataForEditor(data);
              setAdminSection('add_news');
            }}
          />
        )}

        {adminSection === 'breaking_news' && (
          isEditorOrAbove ? (
            <BreakingNewsManager
              breakingItems={breakingNews}
              allNews={publishedNews}
              currentUser={currentUser}
              onSave={handleSaveBreaking}
              onDelete={handleDeleteBreaking}
            />
          ) : renderAccessDenied('ব্রেকিং নিউজ নিয়ন্ত্রণ শুধুমাত্র সম্পাদক ও অ্যাডমিনদের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'featured_news' && (
          isEditorOrAbove ? (
            <FeaturedNewsManager
              news={publishedNews}
              onToggleFeatured={handleToggleArticleFeatured}
            />
          ) : renderAccessDenied('ফিচার্ড সংবাদ নিয়ন্ত্রণ শুধুমাত্র সম্পাদক ও অ্যাডমিনদের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'categories' && (
          isEditorOrAbove ? (
            <CategoryManager
              categories={categories}
              currentUser={currentUser}
              onSave={handleSaveCategory}
              onDelete={handleDeleteCategory}
            />
          ) : renderAccessDenied('ক্যাটাগরি ব্যবস্থাপনা শুধুমাত্র সম্পাদক ও অ্যাডমিনদের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'reporters' && (
          isEditorOrAbove ? (
            <ReportersManager
              reporters={reporters}
              currentUser={currentUser}
              onSaveReporter={handleSaveReporter}
              onDeleteReporter={handleDeleteReporter}
            />
          ) : renderAccessDenied('প্রতিবেদক প্রোফাইল ব্যবস্থাপনা শুধুমাত্র সম্পাদক ও অ্যাডমিনদের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'users_roles' && (
          isSuperAdmin ? (
            <UserRolesManager
              users={users}
              currentUser={currentUser}
              onSaveUser={handleSaveUser}
              onDeleteUser={handleDeleteUser}
            />
          ) : (
            <div className="bg-white p-8 rounded-xl border border-red-200 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
              <div className="w-14 h-14 bg-red-100 text-[#E31E24] rounded-full flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h3 className="font-serif-bn font-bold text-xl text-neutral-900">
                অননুমোদিত এক্সেস (সংরক্ষিত এলাকা)
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                ব্যবহারকারী ব্যবস্থাপনা, পাসওয়ার্ড ও ভূমিকা নির্ধারণের ক্ষমতা শুধুমাত্র প্রধান সুপার অ্যাডমিন (মনির হোসেন)-এর জন্য সংরক্ষিত। একজন {currentUser?.role === 'reporter' ? 'প্রতিবেদক' : currentUser?.role === 'editor' ? 'সম্পাদক' : 'স্টাফ'} হিসেবে আপনার এই পেজে প্রবেশের অনুমতি নেই।
              </p>
              <button
                onClick={() => setAdminSection('dashboard')}
                className="inline-block px-4 py-2 bg-[#E31E24] text-white text-xs font-bold rounded hover:bg-[#c9171c] cursor-pointer"
              >
                ড্যাশবোর্ডে ফিরে যান
              </button>
            </div>
          )
        )}

        {adminSection === 'advertisement' && (
          isSuperAdmin ? (
            <AdsterraManager
              config={adsterraConfig}
              currentUser={currentUser}
              onSave={handleSaveAdsterra}
            />
          ) : renderAccessDenied('Adsterra বিজ্ঞাপন ও আয় সংক্রান্ত সেটিংস শুধুমাত্র প্রধান সুপার অ্যাডমিনের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'media_library' && (
          isReporterOrAbove ? (
            <MediaLibrary
              media={media}
              currentUser={currentUser}
              onUpload={handleUploadMedia}
              onDelete={handleDeleteMedia}
            />
          ) : renderAccessDenied('মিডিয়া লাইব্রেরিতে আপনার প্রবেশের অনুমতি নেই।')
        )}

        {adminSection === 'comments' && (
          isEditorOrAbove ? (
            <CommentsManager
              comments={comments}
              news={news}
              onSaveComment={handleSaveComment}
              onDeleteComment={handleDeleteComment}
            />
          ) : renderAccessDenied('পাঠক মন্তব্য পরিচালনা শুধুমাত্র সম্পাদক ও অ্যাডমিনদের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'analytics' && (
          isAdminOrAbove ? (
            <AnalyticsView
              news={news}
              categories={categories}
              reporters={reporters}
            />
          ) : renderAccessDenied('ভিজিটর ও অ্যানালিটিক্স তথ্য শুধুমাত্র অ্যাডমিন ও সুপার অ্যাডমিনের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'website_settings' && (
          isSuperAdmin ? (
            <WebsiteSettingsManager
              settings={websiteSettings}
              currentUser={currentUser}
              onSave={handleSaveSettings}
            />
          ) : renderAccessDenied('ওয়েবসাইট ব্র্যান্ডিং ও মূল সেটিংস শুধুমাত্র প্রধান সুপার অ্যাডমিনের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'seo_settings' && (
          isAdminOrAbove ? (
            <SeoSettingsManager
              settings={websiteSettings}
              news={publishedNews}
              onSaveSettings={handleSaveSettings}
            />
          ) : renderAccessDenied('এসইও ও সাইটম্যাপ সেটিংস শুধুমাত্র অ্যাডমিন ও সুপার অ্যাডমিনের জন্য সংরক্ষিত।')
        )}

        {adminSection === 'backup_deployment' && (
          isSuperAdmin ? (
            <BackupDeploymentManager />
          ) : (
            <div className="bg-white p-8 rounded-xl border border-red-200 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
              <div className="w-14 h-14 bg-red-100 text-[#E31E24] rounded-full flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h3 className="font-serif-bn font-bold text-xl text-neutral-900">
                অননুমোদিত এক্সেস
              </h3>
              <p className="text-xs text-neutral-600">
                এই বিভাগটি শুধুমাত্র প্রধান সুপার অ্যাডমিনদের জন্য উন্মুক্ত।
              </p>
              <button
                onClick={() => setAdminSection('dashboard')}
                className="inline-block px-4 py-2 bg-[#E31E24] text-white text-xs font-bold rounded hover:bg-[#c9171c] cursor-pointer"
              >
                ড্যাশবোর্ডে ফিরে যান
              </button>
            </div>
          )
        )}

        {adminSection === 'audit_logs' && (
          isSuperAdmin ? (
            <AuditLogsView logs={auditLogs} />
          ) : (
            <div className="bg-white p-8 rounded-xl border border-red-200 text-center max-w-lg mx-auto my-12 space-y-4 shadow-sm">
              <div className="w-14 h-14 bg-red-100 text-[#E31E24] rounded-full flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h3 className="font-serif-bn font-bold text-xl text-neutral-900">
                অননুমোদিত এক্সেস
              </h3>
              <p className="text-xs text-neutral-600">
                নিরাপত্তা ও অডিট লগ শুধুমাত্র সুপার অ্যাডমিনদের জন্য।
              </p>
              <button
                onClick={() => setAdminSection('dashboard')}
                className="inline-block px-4 py-2 bg-[#E31E24] text-white text-xs font-bold rounded hover:bg-[#c9171c] cursor-pointer"
              >
                ড্যাশবোর্ডে ফিরে যান
              </button>
            </div>
          )
        )}
      </AdminLayout>
    );
  }

  // -------------------------------------------------------------
  // PUBLIC NEWS PORTAL
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#151515] flex flex-col font-sans">
      {/* Top Header Bar */}
      <HeaderTop
        settings={websiteSettings}
        onOpenSearch={() => {
          setPortalSubView('search');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Main Header with Logo & Leaderboard Banner */}
      <HeaderMain
        onHomeClick={() => {
          setSelectedCategoryFilter('all');
          setPortalSubView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToAdminAds={() => {
          setViewMode('admin');
          setAdminSection('advertisement');
        }}
        onSelectCategorySlug={(slug) => {
          const match = categories.find((c) => c.slug === slug);
          if (match) {
            setSelectedCategoryFilter(match);
            setPortalSubView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onOpenLiveTv={() => {
          const el = document.getElementById('video-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
          else {
            setPortalSubView('home');
            setTimeout(() => document.getElementById('video-section')?.scrollIntoView({ behavior: 'smooth' }), 100);
          }
        }}
      />

      {/* Navigation Bar */}
      <Navbar
        key={portalSubView}
        categories={categories}
        activeCategoryId={selectedCategoryFilter === 'all' ? undefined : selectedCategoryFilter.id}
        onSelectCategory={(cat) => {
          setSelectedCategoryFilter(cat);
          setPortalSubView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectVideoSection={() => {
          const el = document.getElementById('video-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
          else {
            setPortalSubView('home');
            setTimeout(() => document.getElementById('video-section')?.scrollIntoView({ behavior: 'smooth' }), 100);
          }
        }}
        onSelectPhotoSection={() => {
          const el = document.getElementById('photo-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
          else {
            setPortalSubView('home');
            setTimeout(() => document.getElementById('photo-section')?.scrollIntoView({ behavior: 'smooth' }), 100);
          }
        }}
        onSelectTrendingSection={() => {
          const el = document.getElementById('latest-popular-widget');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Breaking News Ticker */}
      <BreakingNewsTicker
        items={activeBreakingItems}
        onSelectNews={handleSelectBreakingNews}
      />

      {/* Subviews Container */}
      <main className="flex-1">
        {/* 1. Article Details Subview */}
        {portalSubView === 'details' && selectedArticle && (
          <NewsDetailsView
            article={selectedArticle}
            categories={categories}
            allNews={publishedNews}
            currentUser={currentUser}
            onBackToHome={() => {
              setPortalSubView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectArticle={handleSelectArticle}
            onSelectCategory={(cat) => {
              setSelectedCategoryFilter(cat);
              setPortalSubView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateToAdminAds={() => {
              setViewMode('admin');
              setAdminSection('advertisement');
            }}
            onEditArticle={(art) => {
              setArticleToEditInAdmin(art);
              setViewMode('admin');
              setAdminSection('add_news');
            }}
          />
        )}

        {/* 2. Search & Archive Subview */}
        {portalSubView === 'search' && (
          <SearchAndArchiveView
            allNews={publishedNews}
            categories={categories}
            reporters={reporters}
            initialQuery={searchQuery}
            onSelectArticle={handleSelectArticle}
            onBackToHome={() => {
              setPortalSubView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* 2.5. Photocard Authenticity Verification Subview */}
        {portalSubView === 'verify' && (
          <PhotocardVerificationView
            allNews={publishedNews}
            categories={categories}
            onSelectArticle={handleSelectArticle}
            onBackToHome={() => {
              setPortalSubView('home');
              window.location.hash = '';
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* 3. Category Filtered Archive or Standard Home Page */}
        {portalSubView === 'home' && selectedCategoryFilter !== 'all' && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <div className="flex items-center justify-between border-b-2 border-neutral-200 pb-3 mb-6">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-7 rounded-xs"
                  style={{ backgroundColor: selectedCategoryFilter.color || '#E31E24' }}
                ></span>
                <h1 className="font-serif-bn text-2xl md:text-3xl font-bold text-neutral-900">
                  {selectedCategoryFilter.name}
                </h1>
                <span className="text-xs text-neutral-400 font-mono">
                  / {selectedCategoryFilter.englishName}
                </span>
              </div>
              <button
                onClick={() => setSelectedCategoryFilter('all')}
                className="text-xs font-semibold text-[#E31E24] hover:underline cursor-pointer"
              >
                &larr; সকল সংবাদে ফিরে যান
              </button>
            </div>

            {categoryFilteredNews.length === 0 && (
              <div className="text-center py-16 bg-white border border-neutral-200 rounded">
                <p className="font-serif-bn text-lg font-bold text-neutral-700 mb-2">
                  এই বিভাগে এখনো কোনো সংবাদ প্রকাশিত হয়নি
                </p>
                <p className="text-sm text-neutral-500">
                  শীঘ্রই {selectedCategoryFilter.name} বিভাগের সংবাদ এখানে পাবেন। ততক্ষণে প্রচ্ছদের সর্বশেষ সংবাদ পড়ুন।
                </p>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categoryFilteredNews.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectArticle(item)}
                  className="group cursor-pointer bg-white border border-neutral-200 rounded overflow-hidden hover:border-[#E31E24] transition-all flex flex-col shadow-2xs"
                >
                  <div className="aspect-video bg-neutral-100 overflow-hidden rounded-t">
                    <img
                      src={item.featuredImage}
                      alt={item.title}
                      className={`w-full h-full object-cover ${item.featuredImage?.startsWith('/photocards/') ? 'object-top' : ''} transition-transform duration-300 group-hover:scale-105`}
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif-bn text-base font-bold text-neutral-900 group-hover:text-[#E31E24] transition-colors leading-snug line-clamp-2 mb-2">
                        {item.title}
                      </h3>
                      <p className="text-xs text-neutral-600 line-clamp-2 mb-3 leading-relaxed">
                        {item.shortDescription}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
                      <span>{item.reporterName}</span>
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 text-neutral-500 font-medium">
                          <BookOpen className="w-3 h-3 text-[#E31E24]" />
                          <span>{formatReadingTime(item)}</span>
                        </span>
                        <span aria-hidden="true" className="text-neutral-300">·</span>
                        <span>{item.subcategory || selectedCategoryFilter.name}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Complete Editorial Home Layout */}
        {portalSubView === 'home' && selectedCategoryFilter === 'all' && (
          <div className="max-w-7xl mx-auto px-4 py-6">
            {/* Homepage Board Ad Slot */}
            <AdsterraSlot
              location="homepage_board"
            />

            {/* Hero News Editorial Section */}
            <HeroNewsSection
              leadArticle={leadArticle}
              sideArticles={sideFeaturedArticles}
              bottomArticles={bottomFeaturedArticles}
              categories={categories}
              onSelectArticle={handleSelectArticle}
            />

            {/* Split Section: National & Politics News + Sidebar (Latest / Popular) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8">
              {/* Left 8 cols: National / Politics category block */}
              <div className="lg:col-span-8">
                {nationalNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.id === 'cat-1') || categories[0]}
                    articles={nationalNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}

                {politicsNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.slug === 'politics') || categories[1]}
                    articles={politicsNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}

                {economyNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.slug === 'economy') || categories[4]}
                    articles={economyNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}
              </div>

              {/* Right 4 cols: Sticky Sidebar with Latest vs Popular and Ad Board Banner */}
              <aside className="lg:col-span-4 space-y-6">
                <div id="latest-popular-widget">
                  <LatestAndPopularTabs
                    latestNews={publishedNews}
                    popularNews={popularArticles}
                    onSelectArticle={handleSelectArticle}
                  />
                </div>

                {/* বিজ্ঞাপন বোর্ড (Ad Board) */}
                <AdsterraSlot
                  location="ad_board"
                />
              </aside>
            </div>

            {/* Opinion and Columnists Section */}
            {opinionNews.length > 0 && (
              <OpinionSection
                articles={opinionNews}
                onSelectArticle={handleSelectArticle}
              />
            )}

            {/* International & Sports Section Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8">
              <div className="lg:col-span-6">
                {intlNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.slug === 'international') || categories[3]}
                    articles={intlNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}
              </div>
              <div className="lg:col-span-6">
                {sportsNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.slug === 'sports') || categories[5]}
                    articles={sportsNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}
              </div>
            </div>

            {/* Health & Technology Section Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8">
              <div className="lg:col-span-6">
                {healthNews.length > 0 && (
                  <CategoryGridSection
                    category={
                      categories.find((c) => c.slug === 'health') || {
                        id: 'cat-10',
                        name: 'স্বাস্থ্য',
                        englishName: 'Health',
                        slug: 'health',
                        order: 10,
                        isActive: true,
                        showInMenu: true,
                        color: '#16A34A',
                      }
                    }
                    articles={healthNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}
              </div>
              <div className="lg:col-span-6">
                {techNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.slug === 'technology') || categories[8]}
                    articles={techNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}
              </div>
            </div>

            {/* Entertainment & Education Section Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8">
              <div className="lg:col-span-6">
                {entertainmentNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.id === 'cat-7') || categories[6]}
                    articles={entertainmentNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}
              </div>
              <div className="lg:col-span-6">
                {educationNews.length > 0 && (
                  <CategoryGridSection
                    category={categories.find((c) => c.id === 'cat-8') || categories[7]}
                    articles={educationNews}
                    onSelectCategory={(cat) => setSelectedCategoryFilter(cat)}
                    onSelectArticle={handleSelectArticle}
                  />
                )}
              </div>
            </div>

            {/* Video News Section */}
            <div id="video-section">
              <VideoSection
                articles={videoNews.length > 0 ? videoNews : publishedNews.slice(0, 4)}
                onSelectArticle={handleSelectArticle}
              />
            </div>

            {/* Photo Gallery Section */}
            <div id="photo-section">
              <PhotoGallerySection />
            </div>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Banner (if enabled) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-neutral-300 shadow-lg">
        <AdsterraSlot
          location="mobile_sticky"
          className="my-0.5"
        />
      </div>

      {/* Comprehensive Footer */}
      <Footer
        settings={websiteSettings}
        onNavigateToAdmin={handleOpenAdmin}
      />

      {/* Global Auth Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          setIsLoginModalOpen(false);
          if (passwordResetToken) {
            setPasswordResetToken(null);
            if (window.location.hash.startsWith('#/reset-password')) {
              window.location.hash = '';
            }
          }
        }}
        onLoginSuccess={handleLoginSuccess}
        initialResetToken={passwordResetToken}
        onResetTokenConsumed={() => {
          setPasswordResetToken(null);
          if (window.location.hash.startsWith('#/reset-password')) {
            window.location.hash = '';
          }
        }}
      />
    </div>
  );
}
