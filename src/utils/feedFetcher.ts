import { ArticleEntity, FeedEntity } from '../types';
import { parseFeedXml, stripHtmlTags, extractImagesFromHtml } from './rssParser';
import { dbService } from '../data/db';

interface FetchResult {
  feedId: string;
  feedName: string;
  success: boolean;
  insertedCount: number;
  totalFetched: number;
  error?: string;
}

// Helper to fetch XML with robust CORS & proxy fallbacks
// Helper to fetch XML with robust CORS & proxy fallbacks
async function fetchXmlContent(feedUrl: string): Promise<{ xml: string; discoveredUrl?: string }> {
  let targetUrl = feedUrl.trim();
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
    targetUrl = `https://${targetUrl}`;
  }

  // 1. Try local server-side proxy
  try {
    const res = await fetch(`/api/fetch-feed?url=${encodeURIComponent(targetUrl)}`);
    if (res.ok) {
      const text = await res.text();
      const discovered = res.headers.get('x-feed-url');
      if (text && (text.includes('<rss') || text.includes('<feed') || text.includes('<channel') || text.trim().startsWith('<'))) {
        return { xml: text, discoveredUrl: discovered || targetUrl };
      }
    }
  } catch (e) {
    // Continue to direct & CORS fallbacks
  }

  // 2. Try direct fetch
  try {
    const directRes = await fetch(targetUrl, {
      headers: {
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
      },
    });
    if (directRes.ok) {
      const text = await directRes.text();
      if (text && (text.includes('<rss') || text.includes('<feed') || text.includes('<channel') || text.trim().startsWith('<'))) {
        return { xml: text, discoveredUrl: targetUrl };
      }
    }
  } catch (e) {
    // Continue to CORS fallbacks
  }

  // 3. Fallback A: AllOrigins CORS proxy
  try {
    const proxyRes = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`);
    if (proxyRes.ok) {
      const text = await proxyRes.text();
      if (text && (text.includes('<rss') || text.includes('<feed') || text.includes('<channel') || text.trim().startsWith('<'))) {
        return { xml: text, discoveredUrl: targetUrl };
      }
    }
  } catch (e) {
    // Continue
  }

  // 4. Fallback B: Corsproxy.io
  try {
    const proxyResB = await fetch(`https://corsproxy.io/?${encodeURIComponent(targetUrl)}`);
    if (proxyResB.ok) {
      const text = await proxyResB.text();
      if (text && (text.includes('<rss') || text.includes('<feed') || text.includes('<channel') || text.trim().startsWith('<'))) {
        return { xml: text, discoveredUrl: targetUrl };
      }
    }
  } catch (e) {
    // Continue
  }

  // 5. Fallback C: Codetabs proxy
  try {
    const proxyResC = await fetch(`https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`);
    if (proxyResC.ok) {
      const text = await proxyResC.text();
      if (text && (text.includes('<rss') || text.includes('<feed') || text.includes('<channel') || text.trim().startsWith('<'))) {
        return { xml: text, discoveredUrl: targetUrl };
      }
    }
  } catch (e) {
    // End of fallbacks
  }

  throw new Error(`Unable to reach feed: ${feedUrl}`);
}

// Fetch a single feed and process its articles
export async function syncSingleFeed(feed: FeedEntity): Promise<FetchResult> {
  try {
    const { xml, discoveredUrl } = await fetchXmlContent(feed.url);
    if (discoveredUrl && discoveredUrl !== feed.url) {
      feed.url = discoveredUrl;
    }

    const { feed: parsedInfo, articles: rawArticles } = parseFeedXml(xml, feed.url);

    // Update feed details if available
    let fallbackHostname = '';
    try {
      fallbackHostname = new URL(feed.url).hostname;
    } catch {}

    if (parsedInfo.name && (!feed.name || feed.name === fallbackHostname || feed.name === feed.url)) {
      feed.name = parsedInfo.name;
    }
    if (parsedInfo.description && !feed.description) {
      feed.description = parsedInfo.description;
    }
    if (parsedInfo.siteUrl && !feed.siteUrl) {
      feed.siteUrl = parsedInfo.siteUrl;
    }
    feed.lastFetchedAt = Date.now();
    feed.error = undefined;
    await dbService.addFeed(feed);

    // Prepare full ArticleEntity records
    const fullArticles: ArticleEntity[] = rawArticles.map((raw) => {
      const rawIdentifier = raw.id || raw.link || raw.title || 'article';
      const cleanSuffix = rawIdentifier.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
      const artId = `${feed.id}_${cleanSuffix}`;
      return {
        id: artId,
        feedId: feed.id,
        feedName: feed.name,
        title: raw.title || 'Untitled Article',
        date: raw.date || 'Recently',
        pubDateTimestamp: raw.pubDateTimestamp || Date.now(),
        contentHtml: raw.contentHtml || '',
        plainText: raw.plainText || stripHtmlTags(raw.contentHtml || '').slice(0, 300),
        fetchedAt: Date.now(),
        read: 0,
        starred: 0,
        link: raw.link || '',
        author: raw.author || '',
        imagesLoaded: true,
        images: raw.images || [],
      };
    });

    const { inserted } = await dbService.saveNewArticles(fullArticles);

    return {
      feedId: feed.id,
      feedName: feed.name,
      success: true,
      insertedCount: inserted,
      totalFetched: fullArticles.length,
    };
  } catch (err: any) {
    feed.error = err.message || 'Fetch failed';
    await dbService.addFeed(feed);
    return {
      feedId: feed.id,
      feedName: feed.name,
      success: false,
      insertedCount: 0,
      totalFetched: 0,
      error: err.message,
    };
  }
}

// Parallel fetch pool with max concurrency (NFR: parallel max 4 concurrent, off main thread)
export async function syncAllFeedsInParallel(
  feeds: FeedEntity[],
  concurrency = 4,
  onProgress?: (completed: number, total: number, currentFeed: string) => void
): Promise<FetchResult[]> {
  const results: FetchResult[] = [];
  const queue = [...feeds];
  const total = feeds.length;
  let completed = 0;

  if (total === 0) return [];

  // Concurrency pool runner
  const workers = Array(Math.min(concurrency, total))
    .fill(null)
    .map(async () => {
      while (queue.length > 0) {
        const feed = queue.shift();
        if (!feed) break;

        if (onProgress) {
          onProgress(completed, total, feed.name);
        }

        const res = await syncSingleFeed(feed);
        results.push(res);
        completed++;

        if (onProgress) {
          onProgress(completed, total, feed.name);
        }
      }
    });

  await Promise.all(workers);
  return results;
}

// Load Full Article Content & Images (enforces full article publishing from source URL)
export async function loadFullArticleContent(article: ArticleEntity): Promise<ArticleEntity> {
  const updated: ArticleEntity = { ...article };

  if (article.link) {
    try {
      const res = await fetch(`/api/extract-article?url=${encodeURIComponent(article.link)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.extractedHtml && data.extractedHtml.trim().length > 0) {
          updated.contentHtml = data.extractedHtml;
          updated.plainText = stripHtmlTags(data.extractedHtml).slice(0, 300);
          const fullImages = extractImagesFromHtml(data.extractedHtml);
          if (fullImages.length > 0) {
            updated.images = fullImages;
          }
        }
      }
    } catch {
      // Continue with existing content
    }
  }

  // Mark images as loaded and update local record in IndexedDB
  updated.imagesLoaded = true;
  await dbService.updateArticle(updated);
  return updated;
}

// Backward-compatible alias
export const reloadArticleImages = loadFullArticleContent;

