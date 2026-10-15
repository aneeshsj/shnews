import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Primary & fallback User Agents for maximum feed compatibility
const USER_AGENTS = [
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 (compatible; ShNews/1.0; RSS Reader)',
  'ShNews/1.0 (Android; RSS Reader; Open Source; OkHttp/4.12.0)',
];

// Helper to fetch with timeout and fallback user-agents
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 12000
): Promise<globalThis.Response> {
  let lastError: any = null;

  for (const ua of USER_AGENTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(url, {
        ...options,
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': ua,
          'Accept':
            'application/rss+xml, application/atom+xml, application/xml, text/xml, application/xhtml+xml, text/html;q=0.9, */*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
          ...(options.headers || {}),
        },
      });
      clearTimeout(timeoutId);

      // If remote returned 403 or 419 (blocked agent), retry with next UA
      if ((res.status === 403 || res.status === 419) && ua !== USER_AGENTS[USER_AGENTS.length - 1]) {
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err;
    }
  }

  throw lastError || new Error(`Failed to fetch ${url}`);
}

// 1. Endpoint: Fetch raw RSS/Atom XML with automatic feed discovery
app.get('/api/fetch-feed', async (req: Request, res: Response) => {
  let feedUrl = (req.query.url as string)?.trim();
  if (!feedUrl) {
    return res.status(400).json({ error: 'Missing url query parameter' });
  }

  if (!feedUrl.startsWith('http://') && !feedUrl.startsWith('https://')) {
    feedUrl = `https://${feedUrl}`;
  }

  try {
    let response = await fetchWithTimeout(feedUrl);
    if (!response.ok) {
      return res.status(response.status).json({
        error: `Remote server responded with ${response.status}: ${response.statusText}`,
      });
    }

    let text = await response.text();
    let effectiveUrl = response.url || feedUrl;

    // Check if the response is an HTML page rather than RSS/Atom XML
    const isXml = text.includes('<rss') || text.includes('<feed') || text.includes('<channel');
    if (!isXml) {
      // Auto-discover RSS/Atom feed from HTML <link rel="alternate" ...>
      const match =
        text.match(/<link[^>]+type=["']application\/(rss\+xml|atom\+xml)["'][^>]+href=["']([^"']+)["']/i) ||
        text.match(/<link[^>]+href=["']([^"']+)["'][^>]+type=["']application\/(rss\+xml|atom\+xml)["']/i);

      if (match) {
        const discovered = match[2] || match[1];
        const absoluteFeedUrl = new URL(discovered, effectiveUrl).href;
        try {
          const secondRes = await fetchWithTimeout(absoluteFeedUrl);
          if (secondRes.ok) {
            const secondText = await secondRes.text();
            if (secondText.includes('<rss') || secondText.includes('<feed') || secondText.includes('<channel')) {
              text = secondText;
              effectiveUrl = absoluteFeedUrl;
            }
          }
        } catch {
          // If auto-discovery failed, keep original text
        }
      }
    }

    res.setHeader('Content-Type', 'text/xml; charset=utf-8');
    res.setHeader('X-Feed-Url', effectiveUrl);
    res.setHeader('Cache-Control', 'public, max-age=180');
    return res.send(text);
  } catch (error: any) {
    return res.status(500).json({
      error: `Failed to fetch feed: ${error.message || 'Unknown network error'}`,
    });
  }
});

// 2. Endpoint: Readability extraction fallback to enforce publishing of full article
app.get('/api/extract-article', async (req: Request, res: Response) => {
  const articleUrl = req.query.url as string;
  if (!articleUrl) {
    return res.status(400).json({ error: 'Missing url query parameter' });
  }

  try {
    const response = await fetchWithTimeout(articleUrl);
    if (!response.ok) {
      return res.status(response.status).json({ error: `Article fetch returned ${response.status}` });
    }

    const html = await response.text();

    // Check for lead og:image or twitter:image
    let leadImage = '';
    const ogMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ||
                    html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i) ||
                    html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i);
    if (ogMatch && ogMatch[1]) {
      try {
        leadImage = new URL(ogMatch[1], articleUrl).href;
      } catch {
        leadImage = ogMatch[1];
      }
    }

    // 1. Remove non-content elements
    const cleanHtml = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '')
      .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
      .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '')
      .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
      .replace(/<aside\b[^<]*(?:(?!<\/aside>)<[^<]*)*<\/aside>/gi, '')
      .replace(/<form\b[^<]*(?:(?!<\/form>)<[^<]*)*<\/form>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '');

    // 2. Search for article container
    let bodyMatch = '';
    const articleRegex = /<article[\s\S]*?<\/article>/i;
    const mainRegex = /<main[\s\S]*?<\/main>/i;
    const roleMainRegex = /<div[^>]*role=["']main["'][\s\S]*?<\/div>/i;
    const contentClassRegex = /<div[^>]*class=["'][^"']*(?:article-body|post-content|entry-content|story-body|article__body|content__body)[^"']*["'][\s\S]*?<\/div>/i;

    const articleMatch = cleanHtml.match(articleRegex);
    const contentClassMatch = cleanHtml.match(contentClassRegex);
    const mainMatch = cleanHtml.match(mainRegex);
    const roleMainMatch = cleanHtml.match(roleMainRegex);

    if (articleMatch && articleMatch[0].length > 300) {
      bodyMatch = articleMatch[0];
    } else if (contentClassMatch && contentClassMatch[0].length > 300) {
      bodyMatch = contentClassMatch[0];
    } else if (mainMatch && mainMatch[0].length > 300) {
      bodyMatch = mainMatch[0];
    } else if (roleMainMatch && roleMainMatch[0].length > 300) {
      bodyMatch = roleMainMatch[0];
    }

    // 3. Fallback: extract all paragraphs and headings if no specific container matched
    if (!bodyMatch || bodyMatch.length < 300) {
      const pMatches = cleanHtml.match(/<(p|h2|h3|blockquote|ul|ol|img|figure)[\s\S]*?<\/\1>/gi);
      if (pMatches && pMatches.length > 0) {
        bodyMatch = pMatches.join('\n');
      } else {
        bodyMatch = cleanHtml;
      }
    }

    // 4. Resolve relative image URLs to absolute and handle lazy-loaded data-src
    bodyMatch = bodyMatch.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
      // Pick best src from data-src, data-original, or src
      const dataSrcMatch = attrs.match(/data-(?:src|original|lazy-src)=["']([^"']+)["']/i);
      const srcMatch = attrs.match(/\bsrc=["']([^"']+)["']/i);
      let targetSrc = dataSrcMatch ? dataSrcMatch[1] : (srcMatch ? srcMatch[1] : '');

      if (!targetSrc || targetSrc.startsWith('data:image/svg') || targetSrc.startsWith('data:image/gif')) {
        if (dataSrcMatch) targetSrc = dataSrcMatch[1];
      }

      if (targetSrc) {
        try {
          targetSrc = new URL(targetSrc, articleUrl).href;
        } catch {
          // Keep as is
        }
        // Replace or set src
        if (srcMatch) {
          return match.replace(srcMatch[0], `src="${targetSrc}"`);
        } else {
          return `<img src="${targetSrc}" ${attrs}>`;
        }
      }
      return match;
    });

    // 5. Prepend lead hero image if present and not already inside the body
    if (leadImage && !bodyMatch.includes(leadImage)) {
      bodyMatch = `<figure class="lead-hero-image"><img src="${leadImage}" alt="Lead article image" /></figure>\n` + bodyMatch;
    }

    return res.json({
      url: articleUrl,
      extractedHtml: bodyMatch,
      hasFullContent: true,
    });
  } catch (error: any) {
    return res.status(500).json({
      error: `Extraction failed: ${error.message || 'Unknown network error'}`,
    });
  }
});

// 3. Endpoint: Image caching proxy (to convert external images to local cached representations)
app.get('/api/proxy-image', async (req: Request, res: Response) => {
  const imageUrl = req.query.url as string;
  if (!imageUrl) {
    return res.status(400).json({ error: 'Missing url query parameter' });
  }

  try {
    const response = await fetchWithTimeout(imageUrl, {
      headers: {
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      },
    }, 10000);

    if (!response.ok) {
      return res.status(response.status).send('Image fetch failed');
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const buffer = await response.arrayBuffer();

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable'); // 7 days cache
    return res.send(Buffer.from(buffer));
  } catch (error: any) {
    return res.status(500).send(`Image proxy error: ${error.message}`);
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShNews server active at http://0.0.0.0:${PORT}`);
  });
}

startServer();
