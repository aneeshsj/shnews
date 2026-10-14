import { ArticleEntity, ContentBlock, FeedEntity } from '../types';

// Helper to sanitize and strip dangerous tags
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/on\w+='[^']*'/gi, '');
}

// Format date nicely (per UI/UX: labelSmall date bottom-right)
export function formatArticleDate(timestampOrStr: number | string): string {
  try {
    const d = new Date(timestampOrStr);
    if (isNaN(d.getTime())) return 'Recently';

    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) {
      const diffMins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
      return `${diffMins}m ago`;
    }
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    if (diffDays < 7) {
      return `${diffDays}d ago`;
    }

    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  } catch {
    return 'Recently';
  }
}

// Convert HTML content into structured native ContentBlock[]
// Strictly renders in-app with native typography per FR4 ("never a web page")
export function parseHtmlToBlocks(html: string, allowImages = true): ContentBlock[] {
  if (!html || !html.trim()) {
    return [{ type: 'paragraph', text: 'No article content available.' }];
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${sanitizeHtml(html)}</div>`, 'text/html');
  const blocks: ContentBlock[] = [];

  function processNode(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text && text.length > 0) {
        blocks.push({ type: 'paragraph', text });
      }
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tagName = el.tagName.toLowerCase();

    // Headings
    if (/^h[1-6]$/.test(tagName)) {
      const level = parseInt(tagName[1], 10) as 1 | 2 | 3 | 4 | 5 | 6;
      const text = el.textContent?.trim();
      if (text) {
        blocks.push({ type: 'heading', level, text });
      }
      return;
    }

    // Blockquote
    if (tagName === 'blockquote') {
      const text = el.textContent?.trim();
      if (text) {
        blocks.push({ type: 'quote', text });
      }
      return;
    }

    // Lists
    if (tagName === 'ul' || tagName === 'ol') {
      const items: string[] = [];
      el.querySelectorAll(':scope > li').forEach((li) => {
        const itemText = li.textContent?.trim();
        if (itemText) items.push(itemText);
      });
      if (items.length > 0) {
        blocks.push({ type: 'list', items, ordered: tagName === 'ol' });
      }
      return;
    }

    // Code
    if (tagName === 'pre') {
      const codeText = el.textContent || '';
      if (codeText.trim()) {
        blocks.push({ type: 'code', text: codeText.trim() });
      }
      return;
    }

    // Image
    if (tagName === 'img') {
      const src = el.getAttribute('src');
      if (src && (allowImages || src.startsWith('data:'))) {
        const alt = el.getAttribute('alt') || '';
        const title = el.getAttribute('title') || '';
        blocks.push({ type: 'image', src, alt: alt || title || 'Article image' });
      }
      return;
    }

    // Paragraph or generic container
    if (tagName === 'p') {
      // Check for nested img
      const imgs = el.querySelectorAll('img');
      if (imgs.length > 0 && allowImages) {
        imgs.forEach((img) => {
          const src = img.getAttribute('src');
          if (src) {
            blocks.push({
              type: 'image',
              src,
              alt: img.getAttribute('alt') || 'Article image',
            });
          }
        });
      }

      const text = el.textContent?.trim();
      if (text) {
        blocks.push({ type: 'paragraph', text });
      }
      return;
    }

    // For other containers (div, section, article, span), traverse children
    for (let i = 0; i < el.childNodes.length; i++) {
      processNode(el.childNodes[i]);
    }
  }

  const container = doc.body.firstElementChild || doc.body;
  for (let i = 0; i < container.childNodes.length; i++) {
    processNode(container.childNodes[i]);
  }

  // Fallback: if no blocks were produced, extract plain text
  if (blocks.length === 0) {
    const rawText = doc.body.textContent?.trim() || '';
    if (rawText) {
      // Split into paragraphs by double newlines
      const paras = rawText.split(/\n\s*\n/).filter((p) => p.trim());
      paras.forEach((p) => {
        blocks.push({ type: 'paragraph', text: p.trim() });
      });
    }
  }

  return blocks.length > 0 ? blocks : [{ type: 'paragraph', text: 'No content available.' }];
}

// Extract image URLs from HTML
export function extractImagesFromHtml(html: string): string[] {
  if (!html) return [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const imgs = doc.querySelectorAll('img');
  const urls: string[] = [];
  imgs.forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !src.startsWith('data:') && !src.includes('tracker') && !src.includes('pixel')) {
      urls.push(src);
    }
  });
  return urls;
}

// Parse RSS 2.0 / Atom XML text
export function parseFeedXml(xmlString: string, feedUrl: string): { feed: Partial<FeedEntity>; articles: Partial<ArticleEntity>[] } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'text/xml');

  // Check for XML parse errors
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid RSS/Atom XML response');
  }

  const isAtom = doc.documentElement.tagName.toLowerCase() === 'feed';
  const isRss = doc.documentElement.tagName.toLowerCase() === 'rss' || doc.querySelector('channel') !== null;

  if (isAtom) {
    return parseAtomFeed(doc, feedUrl);
  } else if (isRss) {
    return parseRssFeed(doc, feedUrl);
  } else {
    // Try RSS anyway
    return parseRssFeed(doc, feedUrl);
  }
}

function parseRssFeed(doc: Document, feedUrl: string) {
  const channel = doc.querySelector('channel');
  const feedTitle = channel?.querySelector('title')?.textContent?.trim() || new URL(feedUrl).hostname;
  const feedDesc = channel?.querySelector('description')?.textContent?.trim() || '';
  const feedSiteLink = channel?.querySelector('link')?.textContent?.trim() || feedUrl;

  const items = doc.querySelectorAll('item');
  const articles: Partial<ArticleEntity>[] = [];

  items.forEach((item) => {
    const title = item.querySelector('title')?.textContent?.trim() || 'Untitled Article';
    const link = item.querySelector('link')?.textContent?.trim() || '';
    const guid = item.querySelector('guid')?.textContent?.trim() || link || `${title}_${Date.now()}`;
    const pubDateStr = item.querySelector('pubDate')?.textContent?.trim() || '';
    
    // Prefer content:encoded, then content, then description
    let contentHtml = '';
    const encoded = item.getElementsByTagNameNS('*', 'encoded');
    if (encoded.length > 0 && encoded[0].textContent) {
      contentHtml = encoded[0].textContent;
    } else {
      const contentEl = item.querySelector('content');
      if (contentEl && contentEl.textContent) {
        contentHtml = contentEl.textContent;
      } else {
        contentHtml = item.querySelector('description')?.textContent || '';
      }
    }

    const author =
      item.querySelector('author')?.textContent?.trim() ||
      item.getElementsByTagNameNS('*', 'creator')[0]?.textContent?.trim() ||
      '';

    let pubDateTimestamp = Date.now();
    if (pubDateStr) {
      const parsed = Date.parse(pubDateStr);
      if (!isNaN(parsed)) pubDateTimestamp = parsed;
    }

    const images = extractImagesFromHtml(contentHtml);

    // Also check for <enclosure type="image/..."> or <media:content>
    const enclosure = item.querySelector('enclosure[type^="image"]');
    if (enclosure) {
      const url = enclosure.getAttribute('url');
      if (url && !images.includes(url)) images.unshift(url);
    }

    articles.push({
      id: guid,
      title,
      link,
      date: formatArticleDate(pubDateTimestamp),
      pubDateTimestamp,
      contentHtml,
      plainText: stripHtmlTags(contentHtml).slice(0, 300),
      fetchedAt: Date.now(),
      read: 0,
      starred: 0,
      author,
      images,
      imagesLoaded: false,
    });
  });

  return {
    feed: {
      name: feedTitle,
      url: feedUrl,
      siteUrl: feedSiteLink,
      description: feedDesc,
    },
    articles,
  };
}

function parseAtomFeed(doc: Document, feedUrl: string) {
  const feedTitle = doc.querySelector('title')?.textContent?.trim() || new URL(feedUrl).hostname;
  const feedDesc = doc.querySelector('subtitle')?.textContent?.trim() || '';
  const linkEl = doc.querySelector('link[rel="alternate"]') || doc.querySelector('link');
  const feedSiteLink = linkEl?.getAttribute('href') || feedUrl;

  const entries = doc.querySelectorAll('entry');
  const articles: Partial<ArticleEntity>[] = [];

  entries.forEach((entry) => {
    const title = entry.querySelector('title')?.textContent?.trim() || 'Untitled Article';
    const entryLink =
      entry.querySelector('link[rel="alternate"]')?.getAttribute('href') ||
      entry.querySelector('link')?.getAttribute('href') ||
      '';
    const id = entry.querySelector('id')?.textContent?.trim() || entryLink || `${title}_${Date.now()}`;
    const updatedStr =
      entry.querySelector('published')?.textContent?.trim() ||
      entry.querySelector('updated')?.textContent?.trim() ||
      '';

    let contentHtml = '';
    const contentEl = entry.querySelector('content');
    if (contentEl && contentEl.textContent) {
      contentHtml = contentEl.textContent;
    } else {
      contentHtml = entry.querySelector('summary')?.textContent || '';
    }

    const author = entry.querySelector('author > name')?.textContent?.trim() || '';

    let pubDateTimestamp = Date.now();
    if (updatedStr) {
      const parsed = Date.parse(updatedStr);
      if (!isNaN(parsed)) pubDateTimestamp = parsed;
    }

    const images = extractImagesFromHtml(contentHtml);

    articles.push({
      id,
      title,
      link: entryLink,
      date: formatArticleDate(pubDateTimestamp),
      pubDateTimestamp,
      contentHtml,
      plainText: stripHtmlTags(contentHtml).slice(0, 300),
      fetchedAt: Date.now(),
      read: 0,
      starred: 0,
      author,
      images,
      imagesLoaded: false,
    });
  });

  return {
    feed: {
      name: feedTitle,
      url: feedUrl,
      siteUrl: feedSiteLink,
      description: feedDesc,
    },
    articles,
  };
}

export function stripHtmlTags(html: string): string {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}
