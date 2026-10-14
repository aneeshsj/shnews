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

// Curated high quality feeds with real RSS endpoints
export const CURATED_FEEDS: { name: string; url: string; category: 'Technology' | 'Satire' | 'Productivity' | 'Sports' | 'Economics' | 'News'; description: string }[] = [
  // Technology
  {
    name: 'Ars Technica',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    category: 'Technology',
    description: 'Deep-dive technology journalism, hardware, science, and tech policy.',
  },
  {
    name: 'DistroWatch',
    url: 'https://distrowatch.com/news/dwd.xml',
    category: 'Technology',
    description: 'Linux distribution releases, BSD announcements, and open source news.',
  },
  {
    name: 'Dedoimedo',
    url: 'https://www.dedoimedo.com/feed.xml',
    category: 'Technology',
    description: 'Linux tutorials, operating systems, technology essays, and gaming reviews by Igor Ljubuncic.',
  },
  {
    name: 'Android Police',
    url: 'https://www.androidpolice.com/feed/',
    category: 'Technology',
    description: 'Android OS news, APK breakdowns, device reviews, and ecosystem coverage.',
  },
  {
    name: 'TechCrunch',
    url: 'https://techcrunch.com/feed/',
    category: 'Technology',
    description: 'Startups, venture capital, generative AI, and technology business analysis.',
  },

  // Satire
  {
    name: 'The Onion',
    url: 'https://theonion.com/feed/',
    category: 'Satire',
    description: "America's finest news source and cultural parody since 1988.",
  },
  {
    name: 'Daily Mash',
    url: 'https://www.thedailymash.co.uk/feed',
    category: 'Satire',
    description: 'Sharp, full-text British political and social parody.',
  },
  {
    name: 'NewsThump',
    url: 'https://newsthump.com/feed/',
    category: 'Satire',
    description: 'Topical UK satirical commentary and current events spoof.',
  },
  {
    name: 'ClickHole',
    url: 'https://clickhole.com/feed/',
    category: 'Satire',
    description: 'Absurdist viral internet media and quiz satire.',
  },
  {
    name: 'xkcd',
    url: 'https://xkcd.com/rss.xml',
    category: 'Satire',
    description: 'A webcomic of romance, sarcasm, math, and language by Randall Munroe.',
  },

  // Productivity
  {
    name: 'Farnam Street',
    url: 'https://fs.blog/feed/',
    category: 'Productivity',
    description: 'Mental models, cognitive frameworks, and decision-making mastery.',
  },
  {
    name: 'James Clear',
    url: 'https://jamesclear.com/feed',
    category: 'Productivity',
    description: 'Habit formation, behavioral change, and continuous compounding by author of Atomic Habits.',
  },
  {
    name: 'Zen Habits',
    url: 'https://zenhabits.net/feed/',
    category: 'Productivity',
    description: 'Mindfulness, minimalism, and focus by Leo Babauta.',
  },
  {
    name: 'Asian Efficiency',
    url: 'https://www.asianefficiency.com/feed/',
    category: 'Productivity',
    description: 'Time management frameworks, systems, and workflow optimization.',
  },
  {
    name: 'Raptitude',
    url: 'https://www.raptitude.com/feed/',
    category: 'Productivity',
    description: 'Getting better at being human; street-level philosophy by David Cain.',
  },

  // Sports
  {
    name: 'The Ringer NBA',
    url: 'https://www.theringer.com/rss/nba/index.xml',
    category: 'Sports',
    description: 'NBA tactical analysis, player rankings, draft scouting, and basketball culture.',
  },
  {
    name: 'Hoops Rumors',
    url: 'https://www.hoopsrumors.com/feed',
    category: 'Sports',
    description: 'NBA transactions, salary cap breakdowns, trades, and roster moves.',
  },
  {
    name: 'Liberty Ballers',
    url: 'https://www.libertyballers.com/rss/index.xml',
    category: 'Sports',
    description: 'In-depth tactical basketball, analytics, and film breakdowns.',
  },
  {
    name: 'The Guardian Football',
    url: 'https://www.theguardian.com/football/rss',
    category: 'Sports',
    description: 'Premier League, European football, tactical columns, and match reports.',
  },
  {
    name: 'These Football Times',
    url: 'https://thesefootballtimes.co/feed/',
    category: 'Sports',
    description: 'Longform historical football culture, club histories, and player portraits.',
  },
  {
    name: 'FourFourTwo',
    url: 'https://www.fourfourtwo.com/feeds/all',
    category: 'Sports',
    description: 'Tactical analysis, scouting, interviews, and global football stories.',
  },
  {
    name: 'The Guardian Cricket',
    url: 'https://www.theguardian.com/sport/cricket/rss',
    category: 'Sports',
    description: 'County Championship, Test matches, The Spin, and English domestic cricket.',
  },
  {
    name: 'BBC Cricket',
    url: 'https://feeds.bbci.co.uk/sport/cricket/rss.xml',
    category: 'Sports',
    description: 'County cricket news, scorecards, county championship, and international tours.',
  },

  // Economics
  {
    name: 'Marginal Revolution',
    url: 'https://marginalrevolution.com/feed',
    category: 'Economics',
    description: 'Small steps toward a much better world by Tyler Cowen and Alex Tabarrok.',
  },
  {
    name: 'Conversable Economist',
    url: 'https://conversableeconomist.blogspot.com/feeds/posts/default?alt=rss',
    category: 'Economics',
    description: 'Research-backed economic policy and literature essays by Timothy Taylor.',
  },
  {
    name: 'Brookings Economic Studies',
    url: 'https://www.brookings.edu/topic/economic-studies/feed/',
    category: 'Economics',
    description: 'Empirical fiscal policy, labor markets, and macroeconomic analysis.',
  },
  {
    name: 'The Grumpy Economist',
    url: 'https://johnhcochrane.blogspot.com/feeds/posts/default?alt=rss',
    category: 'Economics',
    description: 'Monetary policy, macroeconomics, and financial regulation by John Cochrane.',
  },

  // News (Global Trends, Science & Ideas That Make You Smarter)
  {
    name: 'Quanta Magazine',
    url: 'https://api.quantamagazine.org/feed/',
    category: 'News',
    description: 'Illuminating math, theoretical physics, biology, and computer science.',
  },
  {
    name: 'Nautilus',
    url: 'https://nautil.us/feed/',
    category: 'News',
    description: 'Literary science, philosophy, and evolutionary thought.',
  },
  {
    name: 'Aeon Essays',
    url: 'https://aeon.co/feed.rss',
    category: 'News',
    description: 'Profound longform philosophy, culture, and the history of ideas.',
  },
  {
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    category: 'News',
    description: 'Authoritative international dispatches and global south reporting.',
  },
  {
    name: 'Reuters',
    url: 'https://www.reutersagency.com/feed/?best-topics=world&post_type=best',
    category: 'News',
    description: 'Global, impartial breaking news and geopolitical analysis.',
  },
  {
    name: 'BBC World News',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    category: 'News',
    description: 'Worldwide news, geopolitical events, and international investigations.',
  },
  {
    name: 'Big Think',
    url: 'https://bigthink.com/feed/',
    category: 'News',
    description: 'Interviews and deep ideas from world-class scientists, thinkers, and historians.',
  },
  {
    name: 'NPR News',
    url: 'https://feeds.npr.org/1001/rss.xml',
    category: 'News',
    description: 'Independent, non-profit public journalism, culture, and world news.',
  },
];

// Initial seeded feeds & articles for immediate out-of-the-box offline reading
const INITIAL_FEEDS: FeedEntity[] = [
  {
    id: 'feed_fsf',
    url: 'https://www.fsf.org/static/fsforg/rss/news.xml',
    name: 'Free Software Foundation',
    siteUrl: 'https://www.fsf.org',
    description: 'Software freedom and copyleft',
    category: 'Free Software',
    lastFetchedAt: Date.now(),
  },
  {
    id: 'feed_eff',
    url: 'https://www.eff.org/rss/updates.xml',
    name: 'Electronic Frontier Foundation',
    siteUrl: 'https://www.eff.org',
    description: 'Digital privacy, freedom of speech, and open protocols',
    category: 'Privacy',
    lastFetchedAt: Date.now(),
  },
  {
    id: 'feed_arstechnica',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    name: 'Ars Technica',
    siteUrl: 'https://arstechnica.com',
    description: 'Technology, open standards, and scientific progress',
    category: 'Technology',
    lastFetchedAt: Date.now(),
  },
];

const INITIAL_ARTICLES: ArticleEntity[] = [
  {
    id: 'art_fsf_1',
    feedId: 'feed_fsf',
    feedName: 'Free Software Foundation',
    title: 'Why Software Freedom and Open Formats Matter More Than Ever',
    date: '2h ago',
    pubDateTimestamp: Date.now() - 2 * 3600 * 1000,
    fetchedAt: Date.now() - 2 * 3600 * 1000,
    read: 0,
    starred: 1, // starred to demonstrate star protection
    author: 'FSF Campaign Team',
    link: 'https://www.fsf.org/campaigns/free-software-run-your-world',
    contentHtml: `
      <p>When you read the news through proprietary applications or algorithmic feeds, you surrender control over what you see, how your attention is shaped, and where your personal reading habits are stored.</p>
      <h2>The Principle of User Sovereignty</h2>
      <p>Free software gives users four essential freedoms: the freedom to run the program as you wish, for any purpose; the freedom to study how the program works and adapt it to your needs; the freedom to redistribute copies so you can help others; and the freedom to distribute copies of your modified versions to the community.</p>
      <blockquote>"To use proprietary software is to accept another person's authority over your computer and your thinking."</blockquote>
      <p>RSS (Really Simple Syndication) and Atom are open standards created for this exact purpose: decentralized, subscription-based distribution where no middleman or advertising broker can censor, filter, or re-order your information stream.</p>
      <h2>ShNews and the GNU GPL v3</h2>
      <p>ShNews is committed to pure user privacy. No telemetry, no centralized servers, and no surveillance. Everything you subscribe to remains on your device, governed solely by you under the terms of the GNU General Public License v3.0.</p>
    `,
    plainText: 'When you read the news through proprietary applications or algorithmic feeds, you surrender control over what you see. Free software gives users four essential freedoms...',
    imagesLoaded: true,
  },
  {
    id: 'art_eff_1',
    feedId: 'feed_eff',
    feedName: 'Electronic Frontier Foundation',
    title: 'Reclaiming the Open Web: Why RSS Still Beats the Algorithm',
    date: '5h ago',
    pubDateTimestamp: Date.now() - 5 * 3600 * 1000,
    fetchedAt: Date.now() - 5 * 3600 * 1000,
    read: 0,
    starred: 0,
    author: 'EFF Editorial Board',
    link: 'https://www.eff.org/deeplinks/reclaiming-open-web-rss',
    contentHtml: `
      <p>Over the last decade, corporate social media platforms attempted to replace the open web with walled gardens. Instead of directly subscribing to the writers, journalists, and publications you trust, platforms inserted algorithmic feeds designed to maximize outrage, engagement, and advertising revenue.</p>
      <h2>The Revival of Decentralized Syndication</h2>
      <p>RSS never died. In fact, it has quietly sustained the most resilient, independent information ecosystem on the Internet. From podcasters and independent journalists to scientific preprints and technical blogs, open feeds provide guaranteed delivery.</p>
      <ul>
        <li>Chronological reading without algorithmic manipulation</li>
        <li>Zero tracking pixels or biometric behavioral telemetry</li>
        <li>Complete offline availability for local preservation</li>
        <li>Open protocols that belong to no single corporation</li>
      </ul>
      <p>Open source readers that operate strictly on-device, like ShNews, prove that modern computing can deliver speed and beauty without sacrificing the civil liberties of its users.</p>
    `,
    plainText: 'Over the last decade, corporate social media platforms attempted to replace the open web with walled gardens. Instead of subscribing directly to writers...',
    imagesLoaded: true,
  },
  {
    id: 'art_ars_1',
    feedId: 'feed_arstechnica',
    feedName: 'Ars Technica',
    title: 'Modernizing Feed Readers: Native Parsing, Fast Off-Thread Caching',
    date: '1d ago',
    pubDateTimestamp: Date.now() - 24 * 3600 * 1000,
    fetchedAt: Date.now() - 24 * 3600 * 1000,
    read: 1, // marked read
    starred: 0,
    author: 'Tech Engineering Desk',
    link: 'https://arstechnica.com/gadgets/native-reading-experience/',
    contentHtml: `
      <p>For years, mobile RSS readers relied on sluggish WebViews that injected external JavaScript, tracking scripts, and heavy DOM trees just to render simple articles.</p>
      <h2>Native Block Typography</h2>
      <p>A high-performance modern reader parses raw HTML into native UI blocks—paragraphs, headings, blockquotes, and code snippets—rendered with native platform text engines. In Jetpack Compose or modern reactive engines, this eliminates layout thrashing, renders instantaneously, and ensures zero battery waste.</p>
      <p>By keeping full-text articles cached locally in an on-device database like Room or IndexedDB, readers can open instantly without waiting for network round-trips. Images are fetched only when the user explicitly requests them via reload, saving bandwidth on metered mobile plans.</p>
    `,
    plainText: 'For years, mobile RSS readers relied on sluggish WebViews that injected external JavaScript. A high-performance modern reader parses raw HTML into native UI blocks...',
    imagesLoaded: true,
  },
  {
    id: 'art_cleanup_sample',
    feedId: 'feed_arstechnica',
    feedName: 'Ars Technica',
    title: 'Older Archived Dispatch (Eligible for 5-Day Cleanup)',
    date: '6d ago',
    pubDateTimestamp: Date.now() - 6 * 24 * 3600 * 1000,
    fetchedAt: Date.now() - 6 * 24 * 3600 * 1000, // 6 days ago!
    read: 1, // Read and not starred -> eligible for 5-day cleanup!
    starred: 0,
    author: 'Archive Desk',
    link: 'https://arstechnica.com/gadgets/sample-old-archive/',
    contentHtml: `
      <p>This is a sample article cached 6 days ago. Because it has been read and is NOT starred, it is eligible for automatic deletion during the 5-day cleanup routine.</p>
      <p>Per BRD Section 6: "Every 5 days run: DELETE FROM articles WHERE read = 1 AND starred = 0. Unread and starred rows are never touched."</p>
      <p>If you star this article now, it will be immediately protected and will NOT be deleted!</p>
    `,
    plainText: 'This is a sample article cached 6 days ago. Because it has been read and is NOT starred, it is eligible for automatic deletion...',
    imagesLoaded: true,
  },
];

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

  public async init(): Promise<void> {
    if (this.isInitialized) return;
    const db = await this.openDB();

    // Check if we need to seed initial data
    const feedsCount = await this.countItems('feeds');
    if (feedsCount === 0) {
      await this.seedInitialData();
    }

    this.isInitialized = true;
  }

  private countItems(storeName: 'feeds' | 'articles'): Promise<number> {
    return new Promise(async (resolve) => {
      const db = await this.openDB();
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(0);
    });
  }

  private async seedInitialData(): Promise<void> {
    const db = await this.openDB();
    const tx = db.transaction(['feeds', 'articles'], 'readwrite');
    const feedStore = tx.objectStore('feeds');
    const articleStore = tx.objectStore('articles');

    for (const feed of INITIAL_FEEDS) {
      feedStore.put(feed);
    }
    for (const article of INITIAL_ARTICLES) {
      articleStore.put(article);
    }

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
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
