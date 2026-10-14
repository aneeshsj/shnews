import { ArticleEntity, FeedEntity } from '../types';
import { parseFeedXml, stripHtmlTags } from './rssParser';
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
async function fetchXmlContent(feedUrl: string): Promise<string> {
  // 1. Try local server-side proxy (for dev mode)
  try {
    const res = await fetch(`/api/fetch-feed?url=${encodeURIComponent(feedUrl)}`);
    if (res.ok) {
      const text = await res.text();
      if (text && text.trim().startsWith('<')) return text;
    }
  } catch (e) {
    // Continue to next fallback
  }

  // 2. Try direct fetch
  try {
    const directRes = await fetch(feedUrl, {
      headers: { Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
    });
    if (directRes.ok) {
      const text = await directRes.text();
      if (text && text.trim().startsWith('<')) return text;
    }
  } catch (e) {
    // Continue to CORS fallbacks
  }

  // 3. Fallback A: AllOrigins CORS proxy
  try {
    const proxyRes = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(feedUrl)}`);
    if (proxyRes.ok) {
      const text = await proxyRes.text();
      if (text && text.trim().length > 0) return text;
    }
  } catch (e) {
    // Continue to Fallback B
  }

  // 4. Fallback B: Corsproxy.io
  try {
    const proxyResB = await fetch(`https://corsproxy.io/?${encodeURIComponent(feedUrl)}`);
    if (proxyResB.ok) {
      const text = await proxyResB.text();
      if (text && text.trim().length > 0) return text;
    }
  } catch (e) {
    // Continue to Fallback C
  }

  // 5. Fallback C: Codetabs proxy
  try {
    const proxyResC = await fetch(`https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(feedUrl)}`);
    if (proxyResC.ok) {
      const text = await proxyResC.text();
      if (text && text.trim().length > 0) return text;
    }
  } catch (e) {
    // Failed all fallbacks
  }

  throw new Error(`Unable to reach feed: ${feedUrl}`);
}

// Fetch a single feed and process its articles
export async function syncSingleFeed(feed: FeedEntity): Promise<FetchResult> {
  try {
    const xml = await fetchXmlContent(feed.url);
    const { feed: parsedInfo, articles: rawArticles } = parseFeedXml(xml, feed.url);

    // Update feed details if available
    if (parsedInfo.name && !feed.name) {
      feed.name = parsedInfo.name;
    }
    feed.lastFetchedAt = Date.now();
    feed.error = undefined;
    await dbService.addFeed(feed);

    // Prepare full ArticleEntity records
    const fullArticles: ArticleEntity[] = rawArticles.map((raw) => {
      const artId = `${feed.id}_${raw.id || raw.link || Date.now()}`;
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

// Reload Article Images (FR4: "Reload button re-fetches the article to load images")
export async function reloadArticleImages(article: ArticleEntity): Promise<ArticleEntity> {
  const updated = { ...article };

  // If the article has empty or very brief content, try full extraction
  if (!updated.contentHtml || updated.contentHtml.length < 200) {
    try {
      const res = await fetch(`/api/extract-article?url=${encodeURIComponent(article.link)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.extractedHtml && data.extractedHtml.length > updated.contentHtml.length) {
          updated.contentHtml = data.extractedHtml;
          updated.plainText = stripHtmlTags(data.extractedHtml).slice(0, 300);
        }
      }
    } catch {
      // Continue with existing content
    }
  }

  // Mark images as loaded and update local record in Room DB
  updated.imagesLoaded = true;
  await dbService.updateArticle(updated);
  return updated;
}
