/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Plus,
  Rss,
  Star,
  RefreshCw,
  Search,
  CheckCheck,
  LogOut,
  Layers,
  Settings as SettingsIcon,
} from 'lucide-react';
import { ArticleEntity, FeedEntity, ScreenType, AppPreferences } from './types';
import { dbService, getPrefs, savePrefs } from './data/db';
import { syncAllFeedsInParallel, syncSingleFeed, loadFullArticleContent } from './utils/feedFetcher';
import { TopAppBar } from './components/TopAppBar';
import { ModalNavigationDrawer } from './components/ModalNavigationDrawer';
import { ArticleCard } from './components/ArticleCard';
import { ArticleView } from './components/ArticleView';
import { FeedManagementModal } from './components/FeedManagementModal';
import { SettingsScreen } from './components/SettingsScreen';
import { UserManualScreen } from './components/UserManualScreen';
import { AboutScreen } from './components/AboutScreen';

export default function App() {
  // Navigation & Screen State
  const [screen, setScreen] = useState<ScreenType>('landing');
  const [selectedFeedId, setSelectedFeedId] = useState<string>('all'); // 'all' | 'starred' | feedId
  const [currentArticleId, setCurrentArticleId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFeedModalOpen, setIsFeedModalOpen] = useState(false);
  const [feedModalInitialTab, setFeedModalInitialTab] = useState<'add' | 'manage'>('add');

  // App Exit confirmation modal state
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [isAppExited, setIsAppExited] = useState(false);

  // Data State
  const [feeds, setFeeds] = useState<FeedEntity[]>([]);
  const [articles, setArticles] = useState<ArticleEntity[]>([]);
  const [prefs, setPrefs] = useState<AppPreferences>(getPrefs());

  // Loading & Background Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusText, setSyncStatusText] = useState<string | null>(null);
  const [isAddingFeed, setIsAddingFeed] = useState(false);
  const [isLoadingFullArticle, setIsLoadingFullArticle] = useState(false);

  // Search/Filter query (ONLY in Starred Screen)
  const [searchQuery, setSearchQuery] = useState('');

  // Determine dark state accurately
  const isDarkMode = useMemo(() => {
    if (prefs.theme === 'dark') return true;
    if (prefs.theme === 'light') return false;
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }, [prefs.theme]);

  // Apply theme to HTML root & document body
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    if (isDarkMode) {
      root.classList.add('dark');
      body.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    } else {
      root.classList.remove('dark');
      body.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }

    if (prefs.theme === 'system' && window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => {
        const dark = mediaQuery.matches;
        root.classList.toggle('dark', dark);
        body.classList.toggle('dark', dark);
        root.setAttribute('data-theme', dark ? 'dark' : 'light');
      };
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [isDarkMode, prefs.theme]);

  // Load Data from IndexedDB
  const refreshDatabaseData = useCallback(async () => {
    try {
      await dbService.init();
      const loadedFeeds = await dbService.getAllFeeds();
      const loadedArticles = await dbService.getAllArticles();
      setFeeds(loadedFeeds);
      setArticles(loadedArticles);
    } catch (err) {
      console.error('Failed to load database:', err);
    }
  }, []);

  // On App Launch: Load data and check 5-day periodic cleanup
  useEffect(() => {
    refreshDatabaseData().then(async () => {
      const currentPrefs = getPrefs();
      const fiveDaysMs = 5 * 24 * 60 * 60 * 1000;
      if (Date.now() - currentPrefs.lastCleanupTimestamp >= fiveDaysMs) {
        await dbService.cleanupOldArticles(5);
        await refreshDatabaseData();
      }
    });
  }, [refreshDatabaseData]);

  // Clear search query when leaving starred screen
  useEffect(() => {
    if (selectedFeedId !== 'starred') {
      setSearchQuery('');
    }
  }, [selectedFeedId]);

  // Open Drawer with Back History Integration
  const handleOpenDrawer = () => {
    setIsDrawerOpen(true);
    try {
      window.history.pushState({ drawer: true }, '');
    } catch {}
  };

  // Hardware/Browser Back Button Navigation Integration
  useEffect(() => {
    const handlePopState = () => {
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return;
      }
      if (isFeedModalOpen) {
        setIsFeedModalOpen(false);
        return;
      }
      if (screen !== 'landing') {
        setScreen('landing');
        setCurrentArticleId(null);
        return;
      }
      setShowExitDialog(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [screen, isDrawerOpen, isFeedModalOpen]);

  // Navigation Back Handler
  const handleNavigateBack = () => {
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
      return;
    }
    if (isFeedModalOpen) {
      setIsFeedModalOpen(false);
      return;
    }

    if (screen !== 'landing') {
      setScreen('landing');
      setCurrentArticleId(null);
      try {
        window.history.pushState({ screen: 'landing' }, '');
      } catch {}
      return;
    }

    setShowExitDialog(true);
  };

  // Perform App Exit
  const handleConfirmExit = () => {
    setShowExitDialog(false);
    setIsAppExited(true);
    try {
      window.close();
    } catch {}
  };

  // Parallel Background Sync & Refresh
  const handleSyncFeeds = useCallback(async () => {
    if (isSyncing || feeds.length === 0) return;
    setIsSyncing(true);
    setSyncStatusText(`Refreshing ${feeds.length} feed${feeds.length === 1 ? '' : 's'}...`);

    try {
      await syncAllFeedsInParallel(
        feeds,
        prefs.maxConcurrentFetches || 4,
        (completed, total, currentFeed) => {
          setSyncStatusText(`Refreshing ${completed}/${total}: ${currentFeed}`);
        }
      );
      await refreshDatabaseData();
      setSyncStatusText('Feeds refreshed');
      setTimeout(() => setSyncStatusText(null), 2500);
    } catch {
      setSyncStatusText('Sync completed with warnings');
      setTimeout(() => setSyncStatusText(null), 3000);
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, feeds, prefs.maxConcurrentFetches, refreshDatabaseData]);

  // Add new Feed by URL
  const handleAddFeed = async (url: string, customName?: string): Promise<boolean> => {
    setIsAddingFeed(true);
    try {
      let normalizedUrl = url.trim();
      if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
        normalizedUrl = `https://${normalizedUrl}`;
      }

      let parsedHostname = normalizedUrl;
      try {
        parsedHostname = new URL(normalizedUrl).hostname;
      } catch {}

      const feedId = `feed_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newFeed: FeedEntity = {
        id: feedId,
        url: normalizedUrl,
        name: customName || parsedHostname,
        lastFetchedAt: Date.now(),
      };

      const result = await syncSingleFeed(newFeed);
      await refreshDatabaseData();
      setIsAddingFeed(false);
      return result.success;
    } catch (err) {
      console.error('Add feed failed:', err);
      setIsAddingFeed(false);
      return false;
    }
  };

  // Import OPML Subscriptions
  const handleImportOpml = async (importedFeeds: { title: string; xmlUrl: string }[]): Promise<number> => {
    let count = 0;
    const currentFeeds = await dbService.getAllFeeds();

    for (const item of importedFeeds) {
      const exists = currentFeeds.some((f) => f.url.toLowerCase() === item.xmlUrl.toLowerCase());
      if (!exists) {
        const feedId = `feed_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const newFeed: FeedEntity = {
          id: feedId,
          url: item.xmlUrl,
          name: item.title,
          lastFetchedAt: Date.now(),
        };
        await dbService.addFeed(newFeed);
        count++;
      }
    }

    await refreshDatabaseData();

    // Background sync new feeds in parallel
    const updatedFeeds = await dbService.getAllFeeds();
    syncAllFeedsInParallel(updatedFeeds, prefs.maxConcurrentFetches || 4).then(() => {
      refreshDatabaseData();
    });

    return count;
  };

  // Delete Feed
  const handleDeleteFeed = async (feedId: string) => {
    await dbService.deleteFeed(feedId);
    if (selectedFeedId === feedId) {
      setSelectedFeedId('all');
    }
    await refreshDatabaseData();
  };

  // Rename Feed
  const handleRenameFeed = async (feedId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    await dbService.updateFeedName(feedId, trimmed);
    await refreshDatabaseData();
  };

  // Mark all articles as read for a given source
  const handleMarkFeedAsRead = async (feedId: string) => {
    await dbService.markFeedArticlesRead(feedId);
    await refreshDatabaseData();
  };

  // Open Article (marks article read immediately)
  const handleOpenArticle = async (articleId: string) => {
    // Instantly mark read in React memory state
    setArticles((prev) =>
      prev.map((a) => (a.id === articleId ? { ...a, read: 1 } : a))
    );
    setCurrentArticleId(articleId);
    setScreen('article');
    try {
      window.history.pushState({ screen: 'article', id: articleId }, '');
    } catch {}

    // Persist to IndexedDB
    await dbService.markArticleRead(articleId, true);
    await refreshDatabaseData();
  };

  // Toggle Article Starred
  const handleToggleStar = async (articleId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    await dbService.toggleArticleStarred(articleId);
    await refreshDatabaseData();
  };

  // Open Feed Modal with chosen tab
  const handleOpenFeedModal = (tab: 'add' | 'manage' = 'add') => {
    setFeedModalInitialTab(tab);
    setIsFeedModalOpen(true);
    try {
      window.history.pushState({ modal: true }, '');
    } catch {}
  };

  // Load Full Article & Images (fetches complete article text and all images from original webpage)
  const handleLoadFullArticle = async () => {
    if (!currentArticleId || isLoadingFullArticle) return;
    const current = articles.find((a) => a.id === currentArticleId);
    if (!current) return;

    setIsLoadingFullArticle(true);
    try {
      await loadFullArticleContent(current);
      await refreshDatabaseData();
    } catch (err) {
      console.error('Failed to load full article:', err);
    } finally {
      setIsLoadingFullArticle(false);
    }
  };

  // Purge all read articles
  const handleClearReadArticles = async () => {
    await dbService.cleanupOldArticles(0);
    await refreshDatabaseData();
  };

  // Complete Reset to Clean Default State
  const handleResetAllData = async () => {
    await dbService.resetAllData();
    setSelectedFeedId('all');
    setCurrentArticleId(null);
    setScreen('landing');
    setPrefs(getPrefs());
    await refreshDatabaseData();
  };

  // Update Settings
  const handleUpdatePrefs = (updated: Partial<AppPreferences>) => {
    const newPrefs = { ...prefs, ...updated };
    setPrefs(newPrefs);
    savePrefs(newPrefs);
  };

  // Derived Filtered Articles
  const displayedArticles = useMemo(() => {
    let list = [...articles];

    if (selectedFeedId === 'starred') {
      list = list.filter((a) => a.starred === 1);

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        list = list.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            (a.plainText && a.plainText.toLowerCase().includes(q)) ||
            (a.feedName && a.feedName.toLowerCase().includes(q))
        );
      }
    } else if (selectedFeedId !== 'all') {
      list = list.filter((a) => a.feedId === selectedFeedId);
    }

    list.sort((a, b) => (b.pubDateTimestamp || b.fetchedAt) - (a.pubDateTimestamp || a.fetchedAt));
    return list;
  }, [articles, selectedFeedId, searchQuery]);

  // Current, Previous, and Next Articles for Swiping Navigation
  const currentArticle = useMemo(() => {
    if (!currentArticleId) return null;
    return articles.find((a) => a.id === currentArticleId) || null;
  }, [articles, currentArticleId]);

  const currentIndex = useMemo(() => {
    if (!currentArticleId) return -1;
    return displayedArticles.findIndex((a) => a.id === currentArticleId);
  }, [displayedArticles, currentArticleId]);

  const previousArticle = useMemo(() => {
    if (currentIndex > 0) {
      return displayedArticles[currentIndex - 1];
    }
    return null;
  }, [displayedArticles, currentIndex]);

  const nextArticle = useMemo(() => {
    if (currentIndex >= 0 && currentIndex < displayedArticles.length - 1) {
      return displayedArticles[currentIndex + 1];
    }
    return null;
  }, [displayedArticles, currentIndex]);

  const handleNextArticle = () => {
    if (nextArticle) {
      handleOpenArticle(nextArticle.id);
    }
  };

  const handlePreviousArticle = () => {
    if (previousArticle) {
      handleOpenArticle(previousArticle.id);
    }
  };

  // Metrics & Counts
  const unreadCountsByFeed = useMemo(() => {
    const counts: Record<string, number> = {};
    articles.forEach((a) => {
      if (a.read === 0) {
        counts[a.feedId] = (counts[a.feedId] || 0) + 1;
      }
    });
    return counts;
  }, [articles]);

  const totalUnreadCount = useMemo(() => {
    return articles.filter((a) => a.read === 0).length;
  }, [articles]);

  const starredCount = useMemo(() => {
    return articles.filter((a) => a.starred === 1).length;
  }, [articles]);

  // Current Screen Title
  const screenTitle = useMemo(() => {
    if (screen === 'article') {
      return currentArticle?.feedName || 'Article';
    }
    if (screen === 'settings') return 'Settings';
    if (screen === 'manual') return 'User Manual';
    if (screen === 'about') return 'About ShNews';

    if (selectedFeedId === 'starred') return 'Starred Articles';
    if (selectedFeedId !== 'all') {
      const f = feeds.find((feed) => feed.id === selectedFeedId);
      return f ? f.name : 'Articles';
    }
    return 'ShNews';
  }, [screen, currentArticle, selectedFeedId, feeds]);

  const screenSubtitle = useMemo(() => {
    if (screen === 'landing') {
      if (feeds.length === 0) return undefined;
      if (selectedFeedId === 'starred') {
        return `${displayedArticles.length} starred articles`;
      }
      return `${displayedArticles.length} articles · ${totalUnreadCount} unread`;
    }
    return undefined;
  }, [screen, selectedFeedId, feeds.length, displayedArticles.length, totalUnreadCount]);

  // If App has been exited on landing page
  if (isAppExited) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] dark:bg-[#262624] text-[#141413] dark:text-[#FAF9F5] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-[20px] bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center mb-4">
          <LogOut className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold tracking-tight mb-2">ShNews Exited</h2>
        <p className="text-xs text-[#79747E] dark:text-[#938F99] max-w-xs mb-5">
          You have exited ShNews. Your reading cache and settings remain safely stored on this device.
        </p>
        <button
          onClick={() => setIsAppExited(false)}
          className="px-5 py-2.5 rounded-xl bg-[#2F6FDE] dark:bg-[#7AA7F5] text-white dark:text-[#262624] text-xs font-bold shadow-md hover:opacity-90 active:scale-95 transition-all"
        >
          Reopen ShNews
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: isDarkMode ? '#262624' : '#FAF9F5',
        color: isDarkMode ? '#FAF9F5' : '#141413',
      }}
      className="min-h-dvh h-dvh flex flex-col font-sans transition-colors relative overflow-hidden"
    >
      {/* Top App Bar */}
      <TopAppBar
        currentScreen={screen}
        title={screenTitle}
        subtitle={screenSubtitle}
        isSyncing={isSyncing}
        onOpenDrawer={handleOpenDrawer}
        onNavigateBack={handleNavigateBack}
        onRefresh={feeds.length > 0 ? handleSyncFeeds : undefined}
        isStarredView={selectedFeedId === 'starred'}
        onQuickToggleStarred={() => {
          setSelectedFeedId(selectedFeedId === 'starred' ? 'all' : 'starred');
          setScreen('landing');
        }}
        onLoadFullArticle={handleLoadFullArticle}
        isLoadingFullArticle={isLoadingFullArticle}
      />

      {/* Sync Status Banner */}
      {syncStatusText && (
        <div className="bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/15 px-4 py-1.5 text-center text-xs font-medium text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center gap-2 border-b border-[#2F6FDE]/20 shrink-0">
          <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
          <span>{syncStatusText}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        {/* SCREEN 1: LANDING SCREEN */}
        {screen === 'landing' && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 max-w-3xl mx-auto w-full">
            {/* Search Bar ONLY in Starred Screen */}
            {selectedFeedId === 'starred' && (
              <div className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 text-[#79747E] dark:text-[#938F99] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search starred articles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] text-[#141413] dark:text-[#FAF9F5] placeholder-[#79747E] focus:outline-hidden focus:ring-2 focus:ring-[#2F6FDE] dark:focus:ring-[#7AA7F5]"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#79747E] hover:text-[#141413]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Feed Header Banner when viewing a single source */}
            {selectedFeedId !== 'all' && selectedFeedId !== 'starred' && (
              <div className="p-3.5 rounded-2xl bg-[#2F6FDE]/5 dark:bg-[#7AA7F5]/10 border border-[#2F6FDE]/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Rss className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-bold truncate block">
                      {feeds.find((f) => f.id === selectedFeedId)?.name}
                    </span>
                    <span className="text-[11px] text-[#79747E] dark:text-[#938F99] tabular-nums">
                      {displayedArticles.length} items · {unreadCountsByFeed[selectedFeedId] || 0} unread
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {(unreadCountsByFeed[selectedFeedId] || 0) > 0 && (
                    <button
                      onClick={() => handleMarkFeedAsRead(selectedFeedId)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[#2F6FDE] dark:text-[#7AA7F5] bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 hover:bg-[#2F6FDE]/20 flex items-center gap-1.5 transition-all active:scale-95"
                      title="Mark all articles in this source as read"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}

                  <button
                    onClick={() => setSelectedFeedId('all')}
                    className="px-2 py-1 text-xs text-[#79747E] dark:text-[#938F99] hover:underline"
                  >
                    All Feeds
                  </button>
                </div>
              </div>
            )}

            {/* Starred Banner if in Starred Mode */}
            {selectedFeedId === 'starred' && (
              <div className="p-3 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-between text-xs text-amber-700 dark:text-amber-300">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />
                  <span className="font-semibold">Starred Articles</span>
                </div>
                <span className="text-[11px]">Starred items are protected from 5-day cleanup</span>
              </div>
            )}

            {/* Empty State: Default Clean State (Requirement #1) */}
            {feeds.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 text-center space-y-4">
                <button
                  onClick={() => handleOpenFeedModal('add')}
                  className="w-20 h-20 rounded-[22px] bg-[#2F6FDE] dark:bg-[#7AA7F5] text-white dark:text-[#262624] flex items-center justify-center shadow-lg hover:shadow-xl active:scale-95 transition-all mx-auto"
                  aria-label="Add your first feed"
                >
                  <Plus className="w-10 h-10" />
                </button>

                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-[#141413] dark:text-[#FAF9F5]">
                    No Subscriptions
                  </h3>
                  <p className="text-xs text-[#79747E] dark:text-[#938F99] max-w-xs mx-auto leading-relaxed">
                    You have not subscribed to any feeds yet. Tap the button above to add an RSS or Atom feed URL, or import an OPML file.
                  </p>
                </div>
              </div>
            ) : displayedArticles.length === 0 ? (
              <div className="py-20 text-center space-y-2">
                <p className="text-sm font-semibold text-[#141413] dark:text-[#FAF9F5]">
                  {selectedFeedId === 'starred' ? 'No starred articles yet' : 'No articles found'}
                </p>
                <p className="text-xs text-[#79747E] dark:text-[#938F99]">
                  {selectedFeedId === 'starred'
                    ? 'Star articles while reading to keep them permanently.'
                    : 'Tap refresh on the top bar to fetch new articles.'}
                </p>
              </div>
            ) : (
              /* Articles List */
              <div className="space-y-3 pb-28">
                {displayedArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    onOpenArticle={handleOpenArticle}
                    onToggleStar={(id, e) => handleToggleStar(id, e)}
                    showStarAlways={selectedFeedId === 'starred'}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* SCREEN 2: ARTICLE VIEW */}
        {screen === 'article' && currentArticle && (
          <ArticleView
            article={currentArticle}
            previousArticle={previousArticle}
            nextArticle={nextArticle}
            onToggleStar={handleToggleStar}
            onLoadFullArticle={handleLoadFullArticle}
            isLoadingFullArticle={isLoadingFullArticle}
            onPreviousArticle={handlePreviousArticle}
            onNextArticle={handleNextArticle}
            fontSize={prefs.fontSize}
          />
        )}

        {/* SCREEN 3: SETTINGS */}
        {screen === 'settings' && (
          <SettingsScreen
            prefs={prefs}
            onUpdatePrefs={handleUpdatePrefs}
            onClearReadArticles={handleClearReadArticles}
            onResetAllData={handleResetAllData}
          />
        )}

        {/* SCREEN 4: USER MANUAL */}
        {screen === 'manual' && <UserManualScreen />}

        {/* SCREEN 5: ABOUT / INFO */}
        {screen === 'about' && <AboutScreen />}
      </main>

      {/* Floating Action Button (FAB) on Landing Screen */}
      {screen === 'landing' && feeds.length > 0 && (
        <button
          onClick={() => handleOpenFeedModal('add')}
          aria-label="Add feed"
          className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] right-5 z-20 w-14 h-14 rounded-[20px] bg-[#2F6FDE] hover:bg-[#255bc2] dark:bg-[#7AA7F5] dark:hover:bg-[#6898ea] text-white dark:text-[#262624] shadow-xl flex items-center justify-center active:scale-95 transition-all"
          title="Add RSS / Atom feed"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      )}

      {/* Exit App Confirmation Dialog */}
      {showExitDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setShowExitDialog(false)}
          />
          <div className="relative z-10 w-full max-w-xs bg-[#FAF9F5] dark:bg-[#262624] text-[#141413] dark:text-[#FAF9F5] rounded-[24px] shadow-2xl border border-[#E8E6DC] dark:border-[#3F3E3A] p-5 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 mx-auto flex items-center justify-center">
              <LogOut className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">Exit ShNews?</h3>
              <p className="text-xs text-[#79747E] dark:text-[#938F99] mt-1">
                Are you sure you want to exit the application?
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowExitDialog(false)}
                className="flex-1 py-2 px-3 rounded-xl border border-[#E8E6DC] dark:border-[#3F3E3A] text-xs font-semibold text-[#79747E] hover:text-[#141413] dark:hover:text-[#FAF9F5]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmExit}
                className="flex-1 py-2 px-3 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 transition-colors"
              >
                Exit App
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Drawer */}
      <ModalNavigationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        feeds={feeds}
        selectedFeedId={selectedFeedId}
        unreadCountsByFeed={unreadCountsByFeed}
        totalUnreadCount={totalUnreadCount}
        starredCount={starredCount}
        onSelectFeed={(feedId) => {
          setSelectedFeedId(feedId);
          setScreen('landing');
        }}
        onSelectStarred={() => {
          setSelectedFeedId('starred');
          setScreen('landing');
        }}
        onSelectAll={() => {
          setSelectedFeedId('all');
          setScreen('landing');
        }}
        onOpenAddFeed={(tab = 'add') => handleOpenFeedModal(tab)}
        onDeleteFeed={handleDeleteFeed}
        onMarkFeedAsRead={handleMarkFeedAsRead}
        onNavigate={(targetScreen) => {
          setScreen(targetScreen);
        }}
      />

      {/* Feed Management Modal */}
      <FeedManagementModal
        isOpen={isFeedModalOpen}
        onClose={() => setIsFeedModalOpen(false)}
        feeds={feeds}
        onAddFeed={handleAddFeed}
        onDeleteFeed={handleDeleteFeed}
        onRenameFeed={handleRenameFeed}
        onImportOpml={handleImportOpml}
        isAdding={isAddingFeed}
        initialTab={feedModalInitialTab}
      />
    </div>
  );
}
