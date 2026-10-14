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
  Smartphone,
  LogOut,
  X,
} from 'lucide-react';
import { ArticleEntity, FeedEntity, ScreenType, AppPreferences } from './types';
import { dbService, getPrefs, savePrefs } from './data/db';
import { syncAllFeedsInParallel, syncSingleFeed, reloadArticleImages } from './utils/feedFetcher';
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

  // App Exit confirmation modal state (per requirement: exit if back pressed on landing)
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [isAppExited, setIsAppExited] = useState(false);

  // Data State (Room Database emulation)
  const [feeds, setFeeds] = useState<FeedEntity[]>([]);
  const [articles, setArticles] = useState<ArticleEntity[]>([]);
  const [prefs, setPrefs] = useState<AppPreferences>(getPrefs());

  // Loading & Background Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusText, setSyncStatusText] = useState<string | null>(null);
  const [isAddingFeed, setIsAddingFeed] = useState(false);
  const [isReloadingArticle, setIsReloadingArticle] = useState(false);

  // Search/Filter query (ONLY in Starred Screen)
  const [searchQuery, setSearchQuery] = useState('');

  // Device Frame Viewport Toggle (Android Mobile Frame vs Responsive Full-width)
  const [isAndroidDeviceFrame, setIsAndroidDeviceFrame] = useState(false);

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

    // Media query change listener when system theme is active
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

  // Load Initial Data from Room IndexedDB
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

  // Hardware/Browser Back Button Navigation Integration
  useEffect(() => {
    const handlePopState = () => {
      if (screen !== 'landing') {
        // Redirects to landing page per requirement
        setScreen('landing');
        setCurrentArticleId(null);
        setIsDrawerOpen(false);
        setIsFeedModalOpen(false);
      } else {
        // Exits app or prompts exit per requirement
        setShowExitDialog(true);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [screen]);

  // Navigation Back Handler
  // "Ensure that if back button is pressed in the app, it redirects to the app landing page.
  //  and if back button is pressed on the landing page, it exits the app."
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
      // If back is pressed inside the app (article, settings, manual, about), ALWAYS redirect to landing page!
      setScreen('landing');
      setCurrentArticleId(null);
      // Synchronize history
      try {
        window.history.pushState({ screen: 'landing' }, '');
      } catch {}
      return;
    }

    // If back button is pressed on the landing page, exit the app per specification!
    setShowExitDialog(true);
  };

  // Perform App Exit
  const handleConfirmExit = () => {
    setShowExitDialog(false);
    setIsAppExited(true);
    // Also try window.close if opened in standalone/window
    try {
      window.close();
    } catch {}
  };

  // Parallel Background Sync (NFR: parallel max 4 concurrent, off main thread)
  const handleSyncFeeds = useCallback(async () => {
    if (isSyncing || feeds.length === 0) return;
    setIsSyncing(true);
    setSyncStatusText(`Syncing ${feeds.length} feeds...`);

    try {
      await syncAllFeedsInParallel(
        feeds,
        prefs.maxConcurrentFetches || 4,
        (completed, total, currentFeed) => {
          setSyncStatusText(`Fetching ${completed}/${total}: ${currentFeed}`);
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
      const feedId = `feed_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newFeed: FeedEntity = {
        id: feedId,
        url,
        name: customName || new URL(url).hostname,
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

  // Delete Feed (fixed without iframe window.confirm blocking)
  const handleDeleteFeed = async (feedId: string) => {
    await dbService.deleteFeed(feedId);
    if (selectedFeedId === feedId) {
      setSelectedFeedId('all');
    }
    await refreshDatabaseData();
  };

  // Rename Feed (updates feed name and article feedNames)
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

  // Open Article (Sets read=1 per BRD Section 6)
  const handleOpenArticle = async (articleId: string) => {
    await dbService.markArticleRead(articleId, true);
    setCurrentArticleId(articleId);
    setScreen('article');
    try {
      window.history.pushState({ screen: 'article', id: articleId }, '');
    } catch {}
    await refreshDatabaseData();
  };

  // Toggle Article Starred
  const handleToggleStar = async (articleId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    await dbService.toggleArticleStarred(articleId);
    await refreshDatabaseData();
  };

  // Reload Article Images
  const handleReloadArticleImages = async () => {
    if (!currentArticleId || isReloadingArticle) return;
    const current = articles.find((a) => a.id === currentArticleId);
    if (!current) return;

    setIsReloadingArticle(true);
    try {
      await reloadArticleImages(current);
      await refreshDatabaseData();
    } catch (err) {
      console.error('Failed to reload images:', err);
    } finally {
      setIsReloadingArticle(false);
    }
  };

  // Trigger 5-Day Cleanup Now
  const handleTriggerCleanup = async () => {
    const res = await dbService.cleanupOldArticles(5);
    await refreshDatabaseData();
    return res;
  };

  // Simulate 5 Days Passed and Run Cleanup
  const handleSimulateAgeAndCleanup = async () => {
    const all = await dbService.getAllArticles();
    const sixDaysAgo = Date.now() - 6 * 24 * 60 * 60 * 1000;

    for (const art of all) {
      if (art.read === 1 && art.starred === 0) {
        art.fetchedAt = sixDaysAgo;
        await dbService.updateArticle(art);
      }
    }

    await dbService.cleanupOldArticles(5);
    await refreshDatabaseData();
  };

  // Purge all read articles
  const handleClearReadArticles = async () => {
    await dbService.cleanupOldArticles(0);
    await refreshDatabaseData();
  };

  // Update Settings (instantly updates prefs & persistence)
  const handleUpdatePrefs = (updated: Partial<AppPreferences>) => {
    const newPrefs = { ...prefs, ...updated };
    setPrefs(newPrefs);
    savePrefs(newPrefs);
  };

  // Derived Filtered Articles
  const displayedArticles = useMemo(() => {
    let list = [...articles];

    // Filter by Selected Feed / Starred
    if (selectedFeedId === 'starred') {
      list = list.filter((a) => a.starred === 1);

      // Search query ONLY filters on Starred screen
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

    // Sort descending by pubDateTimestamp or fetchedAt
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
      if (selectedFeedId === 'starred') {
        return `${displayedArticles.length} starred articles`;
      }
      return `${displayedArticles.length} articles · ${totalUnreadCount} unread`;
    }
    return undefined;
  }, [screen, selectedFeedId, displayedArticles.length, totalUnreadCount]);

  // If App has been exited on landing page
  if (isAppExited) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] dark:bg-[#262624] text-[#1C1B1F] dark:text-[#E6E1E5] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-[20px] bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center mb-4">
          <LogOut className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold tracking-tight mb-2">ShNews Exited</h2>
        <p className="text-xs text-[#79747E] dark:text-[#938F99] max-w-xs mb-5">
          You have exited the ShNews application. Your cached articles and reading status are safely preserved offline.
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
        color: isDarkMode ? '#E6E1E5' : '#1C1B1F',
      }}
      className={`min-h-screen flex flex-col font-sans transition-colors ${
        isAndroidDeviceFrame ? 'py-4 px-2 sm:px-6 items-center justify-center bg-neutral-300 dark:bg-neutral-900' : ''
      }`}
    >
      {/* Outer Android Frame or Fullscreen Wrapper */}
      <div
        className={`w-full flex flex-col flex-1 transition-all relative overflow-hidden ${
          isAndroidDeviceFrame
            ? 'max-w-[420px] h-[860px] max-h-[95vh] rounded-[36px] shadow-2xl border-[6px] border-neutral-800 dark:border-neutral-700 bg-[#FAF9F5] dark:bg-[#262624]'
            : 'max-w-4xl mx-auto bg-[#FAF9F5] dark:bg-[#262624]'
        }`}
      >
        {/* Android Device Frame Status Bar */}
        {isAndroidDeviceFrame && (
          <div className="h-6 px-6 pt-1 flex items-center justify-between text-[11px] text-[#79747E] dark:text-[#938F99] bg-[#FAF9F5] dark:bg-[#262624] shrink-0 select-none">
            <span className="font-semibold tabular-nums">09:41</span>
            <div className="w-16 h-3 bg-neutral-800/10 dark:bg-neutral-200/10 rounded-full mx-auto" />
            <div className="flex items-center gap-1 text-[10px]">
              <span>5G</span>
              <span>100%</span>
            </div>
          </div>
        )}

        {/* Top App Bar */}
        <TopAppBar
          currentScreen={screen}
          title={screenTitle}
          subtitle={screenSubtitle}
          isSyncing={isSyncing}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          onNavigateBack={handleNavigateBack}
          onRefresh={handleSyncFeeds}
          isStarredView={selectedFeedId === 'starred'}
          onQuickToggleStarred={() => {
            setSelectedFeedId(selectedFeedId === 'starred' ? 'all' : 'starred');
            setScreen('landing');
          }}
          onReloadArticleImages={handleReloadArticleImages}
          isReloadingArticle={isReloadingArticle}
        />

        {/* Sync Status Banner */}
        {syncStatusText && (
          <div className="bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/15 px-4 py-1.5 text-center text-xs font-medium text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center gap-2 border-b border-[#2F6FDE]/20">
            <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
            <span>{syncStatusText}</span>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
          {/* SCREEN 1: LANDING SCREEN */}
          {screen === 'landing' && (
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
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
                      className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] text-[#1C1B1F] dark:text-[#E6E1E5] placeholder-[#79747E] focus:outline-hidden focus:ring-2 focus:ring-[#2F6FDE] dark:focus:ring-[#7AA7F5]"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#79747E] hover:text-[#1C1B1F]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Feed Header Banner when viewing a single source */}
              {selectedFeedId !== 'all' && selectedFeedId !== 'starred' && (
                <div className="p-3 rounded-2xl bg-[#2F6FDE]/5 dark:bg-[#7AA7F5]/10 border border-[#2F6FDE]/20 flex items-center justify-between gap-3">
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
                    {/* Mark All As Read at a source level */}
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

              {/* Starred Banner if in Starred Mode (FR4a) */}
              {selectedFeedId === 'starred' && (
                <div className="p-3 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-between text-xs text-amber-700 dark:text-amber-300">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />
                    <span className="font-semibold">Starred Articles</span>
                  </div>
                  <span className="text-[11px]">Tap star on any card to unstar in place</span>
                </div>
              )}

              {/* Empty State per FR2 */}
              {feeds.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 text-center space-y-4">
                  <button
                    onClick={() => setIsFeedModalOpen(true)}
                    className="w-20 h-20 rounded-[18px] bg-[#2F6FDE] dark:bg-[#7AA7F5] text-white dark:text-[#262624] flex items-center justify-center shadow-lg hover:shadow-xl active:scale-95 transition-all mx-auto"
                    aria-label="Add your first feed"
                  >
                    <Plus className="w-10 h-10" />
                  </button>

                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
                      No Feeds Added
                    </h3>
                    <p className="text-xs text-[#79747E] dark:text-[#938F99] max-w-xs mx-auto">
                      Tap the blue button above to add your first RSS or Atom feed, or import subscriptions from OPML.
                    </p>
                  </div>
                </div>
              ) : displayedArticles.length === 0 ? (
                /* No articles in current view */
                <div className="py-16 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#1C1B1F] dark:text-[#E6E1E5]">
                    {selectedFeedId === 'starred' ? 'No starred articles yet' : 'No articles found'}
                  </p>
                  <p className="text-xs text-[#79747E] dark:text-[#938F99]">
                    {selectedFeedId === 'starred'
                      ? 'Star articles while reading to safeguard them from the 5-day cleanup.'
                      : 'Try refreshing feeds from the top bar.'}
                  </p>
                </div>
              ) : (
                /* Articles List */
                <div className="space-y-3 pb-24">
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

          {/* SCREEN 3: ARTICLE VIEW (Horizontal swipe navigation & full text by default) */}
          {screen === 'article' && currentArticle && (
            <ArticleView
              article={currentArticle}
              previousArticle={previousArticle}
              nextArticle={nextArticle}
              onToggleStar={handleToggleStar}
              onReloadImages={handleReloadArticleImages}
              isReloadingImages={isReloadingArticle}
              onPreviousArticle={handlePreviousArticle}
              onNextArticle={handleNextArticle}
              fontSize={prefs.fontSize}
            />
          )}

          {/* SCREEN: SETTINGS (FR3 & FR5) */}
          {screen === 'settings' && (
            <SettingsScreen
              prefs={prefs}
              onUpdatePrefs={handleUpdatePrefs}
              onTriggerCleanup={handleTriggerCleanup}
              onSimulateAgeAndCleanup={handleSimulateAgeAndCleanup}
              onClearReadArticles={handleClearReadArticles}
            />
          )}

          {/* SCREEN: USER MANUAL (FR3) */}
          {screen === 'manual' && <UserManualScreen />}

          {/* SCREEN: ABOUT / INFO (FR6) */}
          {screen === 'about' && <AboutScreen />}
        </main>

        {/* 18 dp Rounded Floating Action Button (FAB) on Landing */}
        {screen === 'landing' && feeds.length > 0 && (
          <button
            onClick={() => setIsFeedModalOpen(true)}
            aria-label="Add feed"
            className="absolute bottom-5 right-5 z-20 w-14 h-14 rounded-[18px] bg-[#2F6FDE] hover:bg-[#255bc2] dark:bg-[#7AA7F5] dark:hover:bg-[#6898ea] text-white dark:text-[#262624] shadow-lg flex items-center justify-center active:scale-95 transition-all"
            title="Add RSS / Atom feed or import OPML"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        )}

        {/* Bottom Utility Bar: Frame toggle and Landing Exit button */}
        <div className="h-8 px-4 border-t border-[#E8E6DF]/80 dark:border-[#3D3D3A]/80 flex items-center justify-between text-[11px] text-[#79747E] dark:text-[#938F99] bg-[#FAF9F5] dark:bg-[#262624] select-none shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>On-Device Storage · GPL v3</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAndroidDeviceFrame(!isAndroidDeviceFrame)}
              className="flex items-center gap-1 hover:text-[#2F6FDE] dark:hover:text-[#7AA7F5] transition-colors"
              title="Toggle Android Device Frame Preview"
            >
              <Smartphone className="w-3 h-3" />
              <span>{isAndroidDeviceFrame ? 'Full Screen' : 'Phone Frame'}</span>
            </button>

            {screen === 'landing' && (
              <button
                onClick={() => setShowExitDialog(true)}
                className="flex items-center gap-1 text-red-500/80 hover:text-red-500 transition-colors"
                title="Exit Application"
              >
                <LogOut className="w-3 h-3" />
                <span>Exit</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Exit App Confirmation Dialog */}
      {showExitDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setShowExitDialog(false)}
          />
          <div className="relative z-10 w-full max-w-xs bg-[#FAF9F5] dark:bg-[#262624] text-[#1C1B1F] dark:text-[#E6E1E5] rounded-[24px] shadow-2xl border border-[#E8E6DF] dark:border-[#3D3D3A] p-5 text-center space-y-3">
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
                className="flex-1 py-2 px-3 rounded-xl border border-[#E8E6DF] dark:border-[#3D3D3A] text-xs font-semibold text-[#79747E] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5]"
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

      {/* Navigation Drawer (Sidebar with dedicated Sources scroll) */}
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
        onOpenAddFeed={() => setIsFeedModalOpen(true)}
        onDeleteFeed={handleDeleteFeed}
        onMarkFeedAsRead={handleMarkFeedAsRead}
        onNavigate={(targetScreen) => {
          setScreen(targetScreen);
        }}
      />

      {/* Feed Management Modal (Add by URL & Import OPML) */}
      <FeedManagementModal
        isOpen={isFeedModalOpen}
        onClose={() => setIsFeedModalOpen(false)}
        feeds={feeds}
        onAddFeed={handleAddFeed}
        onDeleteFeed={handleDeleteFeed}
        onRenameFeed={handleRenameFeed}
        onImportOpml={handleImportOpml}
        isAdding={isAddingFeed}
      />
    </div>
  );
}
