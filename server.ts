import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Set user agent resembling OkHttp on Android per tech spec
const USER_AGENT = 'ShNews/0.1 (Android; RSS Reader; Open Source; OkHttp/4.12.0)';

// Helper to fetch with timeout
async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 12000): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*',
        ...(options.headers || {}),
      },
    });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// 1. Endpoint: Fetch raw RSS/Atom XML
app.get('/api/fetch-feed', async (req: Request, res: Response) => {
  const feedUrl = req.query.url as string;
  if (!feedUrl) {
    return res.status(400).json({ error: 'Missing url query parameter' });
  }

  try {
    const response = await fetchWithTimeout(feedUrl);
    if (!response.ok) {
      return res.status(response.status).json({
        error: `Remote server responded with ${response.status}: ${response.statusText}`,
      });
    }

    const xmlText = await response.text();
    res.setHeader('Content-Type', 'text/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300'); // 5 min cache
    return res.send(xmlText);
  } catch (error: any) {
    return res.status(500).json({
      error: `Failed to fetch feed: ${error.message || 'Unknown network error'}`,
    });
  }
});

// 2. Endpoint: Readability extraction fallback if feed lacks full text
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

    // 1. Remove non-content elements
    const cleanHtml = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '')
      .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
      .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '')
      .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
      .replace(/<aside\b[^<]*(?:(?!<\/aside>)<[^<]*)*<\/aside>/gi, '')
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
      const pMatches = cleanHtml.match(/<(p|h2|h3|blockquote|ul|ol)[\s\S]*?<\/\1>/gi);
      if (pMatches && pMatches.length > 0) {
        bodyMatch = pMatches.join('\n');
      } else {
        bodyMatch = cleanHtml;
      }
    }

    return res.json({
      url: articleUrl,
      extractedHtml: bodyMatch,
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
