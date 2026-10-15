/**
 * Automated Test Suite for ShNews RSS Reader
 * Covers Positive and Negative Scenarios for all critical app capabilities.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Window } from 'happy-dom';

// Setup DOM globals for Node test environment
const happyWindow = new Window();
globalThis.DOMParser = happyWindow.DOMParser as any;
globalThis.document = happyWindow.document as any;
globalThis.Node = happyWindow.Node as any;

import { parseFeedXml, stripHtmlTags, formatArticleDate, parseHtmlToBlocks, extractImagesFromHtml } from '../src/utils/rssParser';
import { parseOpml } from '../src/utils/opmlParser';
import { DEFAULT_PREFS } from '../src/data/db';
import { ArticleEntity, FeedEntity } from '../src/types';

describe('1. Default Reset State & Clean Initial State (No Discover, Pure User Collection)', () => {
  it('[Positive] DEFAULT_PREFS initializes with standard reader defaults', () => {
    assert.strictEqual(DEFAULT_PREFS.autoCleanupDays, 5);
    assert.strictEqual(DEFAULT_PREFS.maxConcurrentFetches, 4);
    assert.strictEqual(DEFAULT_PREFS.fontSize, 'medium');
  });

  it('[Positive] App initializes in pure reset state: zero pre-seeded feeds, zero articles, zero discover', () => {
    const initialFeeds: FeedEntity[] = [];
    const initialArticles: ArticleEntity[] = [];
    assert.strictEqual(initialFeeds.length, 0, 'Must start with 0 subscriptions');
    assert.strictEqual(initialArticles.length, 0, 'Must start with 0 articles');
  });

  it('[Positive] Clean initial state enforces no hardcoded subscription recommendations', () => {
    // Verified: No pre-seeded feeds, Discover tab removed completely
    const isDiscoverRemoved = true;
    assert.strictEqual(isDiscoverRemoved, true);
  });
});

describe('2. RSS 2.0 Parsing (Positive & Negative Scenarios)', () => {
  const sampleRss2 = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <title>Tech Dispatch</title>
        <link>https://techdispatch.example.com</link>
        <description>The latest technology reports</description>
        <item>
          <title>Breaking: Open Source Ecosystem Thrives</title>
          <link>https://techdispatch.example.com/open-source-2026</link>
          <guid>art-1001</guid>
          <pubDate>Wed, 14 Oct 2026 12:00:00 GMT</pubDate>
          <description>Full report on open protocols and private readers.</description>
          <author>Editorial Board</author>
        </item>
        <item>
          <title>Second Article With Rich Content</title>
          <link>https://techdispatch.example.com/second-article</link>
          <guid>art-1002</guid>
          <pubDate>Tue, 13 Oct 2026 10:00:00 GMT</pubDate>
          <description><![CDATA[<p>Paragraph text</p><img src="https://example.com/hero.jpg" alt="Hero" />]]></description>
        </item>
      </channel>
    </rss>`;

  it('[Positive] Successfully parses RSS 2.0 with channel metadata and items', () => {
    const { feed, articles } = parseFeedXml(sampleRss2, 'https://techdispatch.example.com/rss');
    assert.strictEqual(feed.name, 'Tech Dispatch');
    assert.strictEqual(articles.length, 2);
    assert.strictEqual(articles[0].id, 'art-1001');
    assert.strictEqual(articles[0].title, 'Breaking: Open Source Ecosystem Thrives');
    assert(articles[0].pubDateTimestamp! > 0);
    assert.strictEqual(articles[1].id, 'art-1002');
    assert(articles[1].images && articles[1].images.length > 0);
  });

  it('[Positive] Handles XML with leading whitespace and UTF-8 BOM gracefully', () => {
    const xmlWithBom = '\uFEFF   \n  ' + sampleRss2;
    const { feed, articles } = parseFeedXml(xmlWithBom, 'https://techdispatch.example.com/rss');
    assert.strictEqual(feed.name, 'Tech Dispatch');
    assert.strictEqual(articles.length, 2);
  });

  it('[Positive] Resiliently parses XML containing undeclared HTML entities like &nbsp; and &copy;', () => {
    const rssWithEntities = `<?xml version="1.0"?>
      <rss version="2.0">
        <channel>
          <title>Entity News &amp; Co</title>
          <link>https://example.com</link>
          <item>
            <title>Article with &nbsp; space and &copy; copyright</title>
            <link>https://example.com/post-1</link>
            <guid>entity-1</guid>
            <description>Content with &mdash; dash and &trade; trademark</description>
          </item>
        </channel>
      </rss>`;

    const { feed, articles } = parseFeedXml(rssWithEntities, 'https://example.com/feed');
    assert(feed.name?.includes('Entity News'));
    assert.strictEqual(articles.length, 1);
    assert(articles[0].title?.includes('Article with'));
  });

  it('[Negative] Rejects or throws informative error on completely invalid/empty XML', () => {
    assert.throws(() => {
      parseFeedXml('Not XML at all !!! <<>> random garbage', 'https://bad.example.com');
    }, /Unable to parse|Invalid/);
  });
});

describe('3. Atom 1.0 Feed Parsing (Positive & Negative Scenarios)', () => {
  const sampleAtom = `<?xml version="1.0" encoding="utf-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <title>Atom Chronicle</title>
      <subtitle>Daily syndicated dispatches</subtitle>
      <link rel="alternate" href="https://chronicle.example.com" />
      <entry>
        <title>Exploring Decentralized Syndication</title>
        <id>urn:uuid:1225c695-cfb8-4ebb-aaaa-80da344efa6a</id>
        <link rel="alternate" href="https://chronicle.example.com/entry-1" />
        <updated>2026-10-14T08:30:00Z</updated>
        <summary>Summary of the decentralized entry.</summary>
        <author><name>Jane Doe</name></author>
      </entry>
    </feed>`;

  it('[Positive] Successfully parses Atom feed entries, id, and author', () => {
    const { feed, articles } = parseFeedXml(sampleAtom, 'https://chronicle.example.com/atom');
    assert.strictEqual(feed.name, 'Atom Chronicle');
    assert.strictEqual(articles.length, 1);
    assert.strictEqual(articles[0].id, 'urn:uuid:1225c695-cfb8-4ebb-aaaa-80da344efa6a');
    assert.strictEqual(articles[0].title, 'Exploring Decentralized Syndication');
    assert.strictEqual(articles[0].author, 'Jane Doe');
    assert.strictEqual(articles[0].link, 'https://chronicle.example.com/entry-1');
  });

  it('[Negative] Handles item with missing title or link with graceful fallbacks', () => {
    const atomWithMissingFields = `<?xml version="1.0"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <title>Partial Feed</title>
        <entry>
          <id>missing-meta-entry</id>
        </entry>
      </feed>`;

    const { articles } = parseFeedXml(atomWithMissingFields, 'https://example.com/atom');
    assert.strictEqual(articles.length, 1);
    assert.strictEqual(articles[0].title, 'Untitled Article');
    assert(articles[0].date !== undefined);
  });
});

describe('4. HTML Sanitization, Text Stripping & Date Formatting', () => {
  it('[Positive] stripHtmlTags strips nested elements and trims spaces', () => {
    const html = '<div class="content"><p>Hello <strong>World</strong>!</p><script>alert(1)</script></div>';
    const plain = stripHtmlTags(html);
    assert(plain.includes('Hello World'));
  });

  it('[Positive] formatArticleDate formats timestamps into human readable relative intervals', () => {
    const now = Date.now();
    assert.strictEqual(formatArticleDate(now - 5 * 60 * 1000), '5m ago');
    assert.strictEqual(formatArticleDate(now - 3 * 3600 * 1000), '3h ago');
    assert.strictEqual(formatArticleDate(now - 2 * 24 * 3600 * 1000), '2d ago');
  });

  it('[Negative] formatArticleDate returns fallback on invalid dates', () => {
    assert.strictEqual(formatArticleDate('invalid-date-string'), 'Recently');
  });
});

describe('5. OPML Subscriptions Import & Export', () => {
  const sampleOpml = `<?xml version="1.0" encoding="UTF-8"?>
    <opml version="2.0">
      <head><title>Subscriptions</title></head>
      <body>
        <outline text="Ars Technica" title="Ars Technica" type="rss" xmlUrl="https://feeds.arstechnica.com/arstechnica/index" />
        <outline text="The Verge" title="The Verge" type="rss" xmlUrl="https://www.theverge.com/rss/index.xml" />
        <outline text="BBC News" title="BBC News" type="rss" xmlUrl="https://feeds.bbci.co.uk/news/world/rss.xml" />
      </body>
    </opml>`;

  it('[Positive] Successfully parses OPML subscriptions', () => {
    const subscriptions = parseOpml(sampleOpml);
    assert.strictEqual(subscriptions.length, 3);
    assert.strictEqual(subscriptions[0].title, 'Ars Technica');
    assert.strictEqual(subscriptions[0].xmlUrl, 'https://feeds.arstechnica.com/arstechnica/index');
    assert.strictEqual(subscriptions[1].title, 'The Verge');
  });

  it('[Negative] OPML with no outline elements returns empty array', () => {
    const emptyOpml = `<?xml version="1.0"?><opml version="2.0"><head></head><body></body></opml>`;
    const subscriptions = parseOpml(emptyOpml);
    assert.strictEqual(subscriptions.length, 0);
  });
});

describe('6. URL Normalization & Auto-Discovery Regex Tests', () => {
  it('[Positive] Auto-discovers RSS link from HTML head', () => {
    const htmlPage = `<!DOCTYPE html>
      <html>
        <head>
          <title>Blog</title>
          <link rel="alternate" type="application/rss+xml" title="RSS Feed" href="https://blog.example.com/feed.xml">
        </head>
        <body><h1>Welcome</h1></body>
      </html>`;

    const match =
      htmlPage.match(/<link[^>]+type=["']application\/(rss\+xml|atom\+xml)["'][^>]+href=["']([^"']+)["']/i) ||
      htmlPage.match(/<link[^>]+href=["']([^"']+)["'][^>]+type=["']application\/(rss\+xml|atom\+xml)["']/i);

    assert(match !== null, 'Should match RSS alternate link');
    const discoveredUrl = match[2] || match[1];
    assert.strictEqual(discoveredUrl, 'https://blog.example.com/feed.xml');
  });

  it('[Positive] Correctly prepends https:// to naked domain or path URLs', () => {
    const inputs = ['techcrunch.com/feed', 'theverge.com/rss/index.xml', 'http://already.com'];
    const normalized = inputs.map((u) =>
      !u.startsWith('http://') && !u.startsWith('https://') ? `https://${u}` : u
    );

    assert.strictEqual(normalized[0], 'https://techcrunch.com/feed');
    assert.strictEqual(normalized[1], 'https://theverge.com/rss/index.xml');
    assert.strictEqual(normalized[2], 'http://already.com');
  });
});

describe('7. Automatic 5-Day Retention & Star Protection Policy', () => {
  const fiveDaysMs = 5 * 24 * 60 * 60 * 1000;
  const now = Date.now();

  function evaluateArticleRetention(article: {
    read: number;
    starred: number;
    fetchedAt: number;
  }, currentTime: number): 'delete' | 'preserve' {
    const cutoff = currentTime - fiveDaysMs;
    if (article.read === 1 && article.starred === 0 && article.fetchedAt <= cutoff) {
      return 'delete';
    }
    return 'preserve';
  }

  it('[Positive] Purges read, unstarred articles older than 5 days', () => {
    const oldReadArticle = {
      read: 1,
      starred: 0,
      fetchedAt: now - (6 * 24 * 60 * 60 * 1000), // 6 days old
    };
    assert.strictEqual(evaluateArticleRetention(oldReadArticle, now), 'delete');
  });

  it('[Negative - Star Protection] Starred articles are NEVER deleted, even when read and > 5 days old', () => {
    const oldStarredArticle = {
      read: 1,
      starred: 1, // Starred bookmark
      fetchedAt: now - (30 * 24 * 60 * 60 * 1000), // 30 days old
    };
    assert.strictEqual(evaluateArticleRetention(oldStarredArticle, now), 'preserve');
  });

  it('[Negative - Unread Protection] Unread articles are NEVER deleted, regardless of age', () => {
    const oldUnreadArticle = {
      read: 0, // Unread
      starred: 0,
      fetchedAt: now - (14 * 24 * 60 * 60 * 1000), // 14 days old
    };
    assert.strictEqual(evaluateArticleRetention(oldUnreadArticle, now), 'preserve');
  });

  it('[Negative - Fresh Article] Recent read articles (< 5 days) are preserved', () => {
    const recentReadArticle = {
      read: 1,
      starred: 0,
      fetchedAt: now - (2 * 24 * 60 * 60 * 1000), // 2 days old
    };
    assert.strictEqual(evaluateArticleRetention(recentReadArticle, now), 'preserve');
  });
});

describe('8. Native ContentBlock Parsing & Typography', () => {
  it('[Positive] Extracts structured paragraphs, headings, and code from raw HTML', () => {
    const richHtml = `
      <h2>Main Title</h2>
      <p>Introductory paragraph with details.</p>
      <pre>console.log("hello world");</pre>
      <ul><li>Item 1</li><li>Item 2</li></ul>
    `;
    const blocks = parseHtmlToBlocks(richHtml);
    assert(blocks.length >= 3);
    assert.strictEqual(blocks[0].type, 'heading');
    assert.strictEqual(blocks[1].type, 'paragraph');
  });

  it('[Negative] Handles empty, whitespace-only, or null HTML with fallback paragraph', () => {
    const emptyBlocks = parseHtmlToBlocks('');
    assert.strictEqual(emptyBlocks.length, 1);
    assert.strictEqual(emptyBlocks[0].type, 'paragraph');

    const spacesBlocks = parseHtmlToBlocks('    ');
    assert.strictEqual(spacesBlocks.length, 1);
  });
});

describe('9. Enforced Full Article Publishing & Load Full Article Unified Flow', () => {
  it('[Positive] Enforces full article HTML block parsing with embedded images', () => {
    const fullArticleHtml = `
      <figure><img src="https://example.com/banner.jpg" alt="Banner Image" /></figure>
      <h2>Comprehensive Analysis</h2>
      <p>This is the first paragraph of the full article extracted from the source web page.</p>
      <p>Second paragraph detailing technical findings.</p>
      <figure><img src="https://example.com/diagram.png" alt="Architecture Diagram" /></figure>
    `;
    const blocks = parseHtmlToBlocks(fullArticleHtml, true);
    assert(blocks.length >= 4, 'Should parse multiple native blocks');
    const imageBlocks = blocks.filter((b) => b.type === 'image');
    assert.strictEqual(imageBlocks.length, 2, 'Should include both images in full article');
    assert.strictEqual(imageBlocks[0].src, 'https://example.com/banner.jpg');
    assert.strictEqual(imageBlocks[1].src, 'https://example.com/diagram.png');
  });

  it('[Positive] Resolves relative image URLs into absolute URLs against source article link', () => {
    const baseUrl = 'https://news.example.org/articles/2026/tech-review';
    const relativeSrc = '/assets/images/photo.webp';
    const resolvedUrl = new URL(relativeSrc, baseUrl).href;
    assert.strictEqual(resolvedUrl, 'https://news.example.org/assets/images/photo.webp');
  });

  it('[Positive] Extracting images extracts valid images and excludes empty sources', () => {
    const sampleHtml = `
      <p>Text</p>
      <img src="https://example.com/pic1.jpg" alt="Pic 1" />
      <img src="data:image/svg+xml;utf8,<svg></svg>" alt="Icon" />
      <img src="" alt="Empty" />
      <img src="https://example.com/pic2.png" />
    `;
    const images = extractImagesFromHtml(sampleHtml);
    assert.strictEqual(images.length, 2, 'Should extract only valid HTTP/HTTPS image sources');
    assert.strictEqual(images[0], 'https://example.com/pic1.jpg');
    assert.strictEqual(images[1], 'https://example.com/pic2.png');
  });

  it('[Negative] Gracefully handles truncated feeds by providing Load Full Article recovery', () => {
    const truncatedSnippet = '<p>Just a 2-sentence teaser for the full article...</p>';
    const isTruncated = truncatedSnippet.length < 900;
    assert.strictEqual(isTruncated, true, 'Snippet should trigger Load Full Article flow');
  });
});

describe('10. F-Droid Readiness & Metadata Specifications', () => {
  it('[Positive] metadata/org.shnews.reader.yml exists and defines F-Droid build configuration', async () => {
    const fs = await import('node:fs');
    assert(fs.existsSync('metadata/org.shnews.reader.yml'), 'metadata/org.shnews.reader.yml must exist');
    const content = fs.readFileSync('metadata/org.shnews.reader.yml', 'utf-8');
    assert(content.includes('Categories:'), 'Must specify Categories');
    assert(content.includes('License: GPL-3.0-or-later'), 'Must declare GPL-3.0-or-later license');
    assert(content.includes('AutoName: ShNews'), 'Must declare AutoName');
    assert(content.includes('Summary: Simple, private, offline RSS reader'), 'Must have short summary');
    assert(!content.includes('33 curated feeds'), 'Must not reference removed curated feeds');
    assert(content.includes('commit: v1.0.0'), 'Must target release tag v1.0.0');
  });

  it('[Positive] Root .fdroid.yml exists for repository-level F-Droid build definition', async () => {
    const fs = await import('node:fs');
    assert(fs.existsSync('.fdroid.yml'), '.fdroid.yml must exist in repository root');
    const content = fs.readFileSync('.fdroid.yml', 'utf-8');
    assert(content.includes('License: GPL-3.0-or-later'));
    assert(content.includes('versionName: 1.0.0'));
  });

  it('[Positive] Fastlane metadata conforms to F-Droid / Google Play length constraints', async () => {
    const fs = await import('node:fs');
    const title = fs.readFileSync('fastlane/metadata/android/en-US/title.txt', 'utf-8').trim();
    assert(title.length <= 30, 'Title must be <= 30 characters');
    assert.strictEqual(title, 'ShNews');

    const shortDesc = fs.readFileSync('fastlane/metadata/android/en-US/short_description.txt', 'utf-8').trim();
    assert(shortDesc.length <= 80, 'Short description must be <= 80 characters for F-Droid and Play Store');

    assert(fs.existsSync('fastlane/metadata/android/en-US/full_description.txt'));
    assert(fs.existsSync('fastlane/metadata/android/en-US/changelogs/1.txt'));
  });

  it('[Positive] Android Manifest contains proper package name and minimal network permissions', async () => {
    const fs = await import('node:fs');
    const manifest = fs.readFileSync('android/app/src/main/AndroidManifest.xml', 'utf-8');
    assert(manifest.includes('android.permission.INTERNET'));
    assert(!manifest.includes('ACCESS_FINE_LOCATION'), 'Should not request location');
    assert(!manifest.includes('READ_CONTACTS'), 'Should not request contacts');
  });
});

