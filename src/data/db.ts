import { ArticleEntity, FeedEntity, AppPreferences } from '../types';

const DB_NAME = 'shnews_room_db';
const DB_VERSION = 1;

const PREFS_KEY = 'shnews_prefs';

export const DEFAULT_PREFS: AppPreferences = {
  theme: 'system',
  maxConcurrentFetches: 4,
  autoCleanupDays: 5,
  loadImagesOnReloadOnly: true,
  lastCleanupTimestamp: Date.now(),
  fontSize: 'medium',
};

class ShNewsDatabase {
  private db: IDBDatabase | null = null;
  private isInitialized = false;

  private async openDB(): Promise<IDBDatabase> {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // 1. Feeds store
        if (!db.objectStoreNames.contains('feeds')) {
          const feedStore = db.createObjectStore('feeds', { keyPath: 'id' });
          feedStore.createIndex('url', 'url', { unique: true });
        }

        // 2. Articles store
        if (!db.objectStoreNames.contains('articles')) {
          const articleStore = db.createObjectStore('articles', { keyPath: 'id' });
          articleStore.createIndex('feedId', 'feedId', { unique: false });
          articleStore.createIndex('read', 'read', { unique: false });
          articleStore.createIndex('starred', 'starred', { unique: false });
          articleStore.createIndex('fetchedAt', 'fetchedAt', { unique: false });
          articleStore.createIndex('pubDateTimestamp', 'pubDateTimestamp', { unique: false });
        }
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('IndexedDB open error:', (event.target as IDBOpenDBRequest).error);
        reject((event.target as IDBOpenDBRequest).error);
      };
    });
  }

  // Requirement #1: Clean default state - NO subscriptions or articles seeded by default!
  public async init(): Promise<void> {
    if (this.isInitialized) return;
    const db = await this.openDB();

    // Check if legacy mock seeds exist from previous version; if so, clear them once
    const legacyCleanKey = 'shnews_legacy_seeded_cleaned_v2';
    if (typeof localStorage !== 'undefined' && !localStorage.getItem(legacyCleanKey)) {
      const tx = db.transaction(['feeds', 'articles'], 'readwrite');
      const feedStore = tx.objectStore('feeds');
      const articleStore = tx.objectStore('articles');
      const req = feedStore.getAll();
      req.onsuccess = () => {
        const feeds = (req.result || []) as FeedEntity[];
        const hasOnlyOldSeeds = feeds.length > 0 && feeds.every((f) => f.id.startsWith('feed_'));
        if (hasOnlyOldSeeds) {
          feedStore.clear();
          articleStore.clear();
        }
      };
      localStorage.setItem(legacyCleanKey, 'true');
    }

    this.isInitialized = true;
  }

  // Reset entire database to pristine empty state
  public async resetAllData(): Promise<void> {
    await this.init();
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['feeds', 'articles'], 'readwrite');
      tx.objectStore('feeds').clear();
      tx.objectStore('articles').clear();
      tx.oncomplete = () => {
        savePrefs(DEFAULT_PREFS);
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  // Feeds Management (FR1)
  public async getAllFeeds(): Promise<FeedEntity[]> {
    await this.init();
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('feeds', 'readonly');
      const store = tx.objectStore('feeds');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  public async addFeed(feed: FeedEntity): Promise<void> {
    await this.init();
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('feeds', 'readwrite');
      const store = tx.objectStore('feeds');
      const req = store.put(feed);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async deleteFeed(feedId: string): Promise<void> {
    await this.init();
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['feeds', 'articles'], 'readwrite');
      const feedStore = tx.objectStore('feeds');
      const articleStore = tx.objectStore('articles');

      feedStore.delete(feedId);

      const req = articleStore.getAll();
      req.onsuccess = () => {
        const allArticles = (req.result || []) as ArticleEntity[];
        for (const art of allArticles) {
          if (art.feedId === feedId) {
            articleStore.delete(art.id);
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  public async updateFeedName(feedId: string, newName: string): Promise<void> {
    await this.init();
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['feeds', 'articles'], 'readwrite');
      const feedStore = tx.objectStore('feeds');
      const articleStore = tx.objectStore('articles');

      const feedReq = feedStore.get(feedId);
      feedReq.onsuccess = () => {
        const feed = feedReq.result as FeedEntity | undefined;
        if (feed) {
          feed.name = newName;
          feedStore.put(feed);
        }
      };

      const artReq = articleStore.getAll();
      artReq.onsuccess = () => {
        const allArticles = (artReq.result || []) as ArticleEntity[];
        for (const art of allArticles) {
          if (art.feedId === feedId) {
            art.feedName = newName;
            articleStore.put(art);
          }
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Articles DAO (FR2, FR3, FR4, FR4a)
  public async getAllArticles(options?: {
    feedId?: string;
    starredOnly?: boolean;
    unreadOnly?: boolean;
  }): Promise<ArticleEntity[]> {
    await this.init();
    const db = await this.openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction('articles', 'readonly');
      const store = tx.objectStore('articles');
      const req = store.getAll();

      req.onsuccess = () => {
        let items: ArticleEntity[] = req.result || [];

        if (options?.feedId && options.feedId !== 'all') {
          items = items.filter((a) => a.feedId === options.feedId);
        }

        if (options?.starredOnly) {
          items = items.filter((a) => a.starred === 1);
        }

        if (options?.unreadOnly) {
          items = items.filter((a) => a.read === 0);
        }

        // Sort descending by publication date
        items.sort((a, b) => (b.pubDateTimestamp || b.fetchedAt) - (a.pubDateTimestamp || a.fetchedAt));
        resolve(items);
      };

      req.onerror = () => reject(req.error);
    });
  }

  public async getArticle(id: string): Promise<ArticleEntity | null> {
    await this.init();
    const db = await this.openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction('articles', 'readonly');
      const store = tx.objectStore('articles');
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  // Deduplicate and save articles (FR5 & Section 6)
  public async saveNewArticles(articles: ArticleEntity[]): Promise<{ inserted: number; skipped: number }> {
    await this.init();
    const db = await this.openDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction('articles', 'readwrite');
      const store = tx.objectStore('articles');
      let inserted = 0;
      let skipped = 0;

      let remaining = articles.length;
      if (remaining === 0) {
        return resolve({ inserted: 0, skipped: 0 });
      }

      articles.forEach((article) => {
        const getReq = store.get(article.id);
        getReq.onsuccess = () => {
          if (!getReq.result) {
            // New article: insert with read=0, starred=0
            store.put(article);
            inserted++;
          } else {
            // Preserve read & starred status of existing article
            skipped++;
          }
          remaining--;
          if (remaining === 0) {
            resolve({ inserted, skipped });
          }
        };
        getReq.onerror = () => {
          remaining--;
          if (remaining === 0) resolve({ inserted, skipped });
        };
      });

      tx.onerror = () => reject(tx.error);
    });
  }

  public async updateArticle(article: ArticleEntity): Promise<void> {
    await this.init();
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('articles', 'readwrite');
      const store = tx.objectStore('articles');
      const req = store.put(article);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async markArticleRead(id: string, read = true): Promise<void> {
    const article = await this.getArticle(id);
    if (!article) return;
    article.read = read ? 1 : 0;
    await this.updateArticle(article);
  }

  // Mark all articles as read for a given feed (or all feeds)
  public async markFeedArticlesRead(feedId: string): Promise<number> {
    await this.init();
    const db = await this.openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('articles', 'readwrite');
      const store = tx.objectStore('articles');
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result || []) as ArticleEntity[];
        let updatedCount = 0;
        for (const art of all) {
          if ((feedId === 'all' || art.feedId === feedId) && art.read === 0) {
            art.read = 1;
            store.put(art);
            updatedCount++;
          }
        }
        tx.oncomplete = () => resolve(updatedCount);
      };
      req.onerror = () => reject(req.error);
    });
  }

  public async toggleArticleStarred(id: string): Promise<number> {
    const article = await this.getArticle(id);
    if (!article) return 0;
    article.starred = article.starred === 1 ? 0 : 1;
    await this.updateArticle(article);
    return article.starred;
  }

  // Cleanup Logic (FR5 & Section 6)
  // "Every 5 days run: DELETE FROM articles WHERE read = 1 AND starred = 0.
  //  Unread and starred rows are never touched."
  public async cleanupOldArticles(daysThreshold = 5): Promise<{
    deletedCount: number;
    preservedUnread: number;
    preservedStarred: number;
  }> {
    await this.init();
    const db = await this.openDB();
    const cutoffTimestamp = Date.now() - daysThreshold * 24 * 60 * 60 * 1000;

    return new Promise((resolve, reject) => {
      const tx = db.transaction('articles', 'readwrite');
      const store = tx.objectStore('articles');
      const req = store.getAll();

      req.onsuccess = () => {
        const all = (req.result || []) as ArticleEntity[];
        let deletedCount = 0;
        let preservedUnread = 0;
        let preservedStarred = 0;

        all.forEach((art) => {
          if (art.read === 1 && art.starred === 0) {
            // Eligible for cleanup if older than cutoff
            if (art.fetchedAt <= cutoffTimestamp) {
              store.delete(art.id);
              deletedCount++;
            }
          } else if (art.read === 0) {
            preservedUnread++;
          } else if (art.starred === 1) {
            preservedStarred++;
          }
        });

        tx.oncomplete = () => {
          // Update last cleanup timestamp
          const prefs = getPrefs();
          prefs.lastCleanupTimestamp = Date.now();
          savePrefs(prefs);

          resolve({
            deletedCount,
            preservedUnread,
            preservedStarred,
          });
        };
      };

      req.onerror = () => reject(req.error);
    });
  }

  public async getStorageStats(): Promise<{
    totalArticles: number;
    readArticles: number;
    unreadArticles: number;
    starredArticles: number;
    eligibleForCleanup: number;
    feedCount: number;
  }> {
    await this.init();
    const articles = await this.getAllArticles();
    const feeds = await this.getAllFeeds();

    const fiveDaysAgo = Date.now() - 5 * 24 * 60 * 60 * 1000;
    const eligible = articles.filter(
      (a) => a.read === 1 && a.starred === 0 && a.fetchedAt <= fiveDaysAgo
    ).length;

    return {
      totalArticles: articles.length,
      readArticles: articles.filter((a) => a.read === 1).length,
      unreadArticles: articles.filter((a) => a.read === 0).length,
      starredArticles: articles.filter((a) => a.starred === 1).length,
      eligibleForCleanup: eligible,
      feedCount: feeds.length,
    };
  }
}

export const dbService = new ShNewsDatabase();

// SharedPreferences emulation for settings (FR3 & Section 5: shnews_prefs)
export function getPrefs(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.error('Failed to save preferences:', err);
  }
}
