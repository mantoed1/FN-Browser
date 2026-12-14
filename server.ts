import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

const AD_SCRIPT_PATTERNS = [
  'googlesyndication.com',
  'doubleclick.net',
  'googleadservices.com',
  'adservice.google.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'adnxs.com',
  'pubmatic.com',
  'rubiconproject.com',
  'scorecardresearch.com',
  'popads.net',
  'hotjar.com',
  'amazon-adsystem.com',
];

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd')
    ) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.slice(7));
    }
  }
  return false;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Protokol tidak didukung');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    isPrivateIp(host)
  ) {
    throw new Error('Alamat lokal tidak diizinkan melalui proxy');
  }
  const resolved = await dns.lookup(host, { all: true });
  for (const entry of resolved) {
    if (isPrivateIp(entry.address)) {
      throw new Error('Alamat IP privat tidak diizinkan');
    }
  }
  return parsed;
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripAdsFromHtml(html: string): { html: string; blockedCount: number } {
  let blockedCount = 0;
  const cleaned = html.replace(
    /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/gi,
    (fullTag, src: string) => {
      const lower = src.toLowerCase();
      if (AD_SCRIPT_PATTERNS.some((pat) => lower.includes(pat))) {
        blockedCount += 1;
        return '';
      }
      return fullTag;
    }
  );
  return { html: cleaned, blockedCount };
}

function injectBrowseBridge(html: string, targetUrl: string): string {
  const safeBase = escapeHtmlAttr(targetUrl);
  const bridge = `<base href="${safeBase}">
<script>
(() => {
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
    try {
      const resolved = new URL(href, document.baseURI).href;
      if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
        e.preventDefault();
        window.parent.postMessage({ type: 'fn-navigate', url: resolved }, '*');
      }
    } catch {}
  }, true);
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    const method = (form.getAttribute('method') || 'get').toLowerCase();
    if (method !== 'get') return;
    try {
      const action = form.getAttribute('action') || document.baseURI;
      const target = new URL(action, document.baseURI);
      const fd = new FormData(form);
      for (const [k, v] of fd.entries()) {
        if (typeof v === 'string') target.searchParams.set(k, v);
      }
      e.preventDefault();
      window.parent.postMessage({ type: 'fn-navigate', url: target.href }, '*');
    } catch {}
  }, true);
})();
</script>`;

  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, (m) => `${m}\n${bridge}`);
  }
  return `${bridge}\n${html}`;
}

interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x2F;/g, '/')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function parseDuckDuckGoHtml(html: string): SearchResultItem[] {
  const results: SearchResultItem[] = [];
  const blockRegex =
    /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>)?/gi;

  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(html)) !== null && results.length < 12) {
    let rawHref = match[1];
    try {
      if (rawHref.startsWith('//')) rawHref = `https:${rawHref}`;
      const u = new URL(rawHref, 'https://html.duckduckgo.com');
      const uddg = u.searchParams.get('uddg');
      if (uddg) rawHref = uddg;
    } catch {
      // keep rawHref
    }
    const title = decodeHtmlEntities(match[2]);
    const snippet = decodeHtmlEntities(match[3] || '');
    if (title && (rawHref.startsWith('http://') || rawHref.startsWith('https://'))) {
      results.push({ title, url: rawHref, snippet });
    }
  }
  return results;
}

interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channel: string;
  views: string;
  duration: string;
  thumbnail: string;
}

function collectYouTubeVideos(node: unknown, out: YouTubeVideoItem[], seen: Set<string>) {
  if (!node || typeof node !== 'object' || out.length >= 16) return;
  if (Array.isArray(node)) {
    for (const item of node) collectYouTubeVideos(item, out, seen);
    return;
  }
  const obj = node as Record<string, unknown>;
  const vr = obj.videoRenderer as Record<string, unknown> | undefined;
  if (vr && typeof vr.videoId === 'string' && !seen.has(vr.videoId)) {
    seen.add(vr.videoId);
    const titleRuns = (vr.title as { runs?: Array<{ text?: string }> } | undefined)?.runs;
    const title = titleRuns?.map((r) => r.text || '').join('') || 'Video YouTube';
    const ownerRuns = (vr.ownerText as { runs?: Array<{ text?: string }> } | undefined)?.runs;
    const channel = ownerRuns?.map((r) => r.text || '').join('') || 'YouTube';
    const views =
      (vr.shortViewCountText as { simpleText?: string } | undefined)?.simpleText ||
      (vr.viewCountText as { simpleText?: string } | undefined)?.simpleText ||
      '';
    const duration =
      (vr.lengthText as { simpleText?: string } | undefined)?.simpleText || '';
    out.push({
      videoId: vr.videoId,
      title,
      channel,
      views,
      duration,
      thumbnail: `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`,
    });
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === 'object') {
      collectYouTubeVideos(val, out, seen);
    }
  }
}

const FALLBACK_YOUTUBE_VIDEOS: YouTubeVideoItem[] = [
  {
    videoId: 'aqz-KE-bpKQ',
    title: 'Big Buck Bunny 60fps 4K / 1080p — Uji Pemutaran Hardware H.264',
    channel: 'Blender Foundation',
    views: '14 jt x ditonton',
    duration: '10:34',
    thumbnail: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg',
  },
  {
    videoId: 'jNQXAC9IVRw',
    title: 'Me at the zoo — Uji Pemutaran Video Ringan YouTube',
    channel: 'jawed',
    views: '330 jt x ditonton',
    duration: '0:19',
    thumbnail: 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg',
  },
  {
    videoId: 'LXb3EKWsInQ',
    title: 'COSTA RICA IN 4K 60fps HDR (Ultra HD)',
    channel: 'Jacob + Katie Schwarz',
    views: '92 jt x ditonton',
    duration: '5:14',
    thumbnail: 'https://i.ytimg.com/vi/LXb3EKWsInQ/hqdefault.jpg',
  },
  {
    videoId: 'M7lc1UVf-VE',
    title: 'YouTube Developers Live: Embedded Player Demo',
    channel: 'Google for Developers',
    views: '2,1 jt x ditonton',
    duration: '3:48',
    thumbnail: 'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',
  },
];

async function startServer() {
  const app = express();

  app.get('/api/search', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.json({ query: '', results: [] });
      return;
    }

    try {
      const response = await fetch(
        `https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
          },
          signal: AbortSignal.timeout(8000),
        }
      );
      const html = await response.text();
      const results = parseDuckDuckGoHtml(html);
      res.json({ query: q, results, live: results.length > 0 });
    } catch {
      res.json({ query: q, results: [], live: false });
    }
  });

  app.get('/api/youtube', async (req, res) => {
    const q = String(req.query.q || '').trim() || 'indonesia teknologi laptop';
    try {
      const response = await fetch(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
          },
          signal: AbortSignal.timeout(8000),
        }
      );
      const html = await response.text();
      const marker = 'var ytInitialData = ';
      const start = html.indexOf(marker);
      const videos: YouTubeVideoItem[] = [];
      if (start !== -1) {
        const end = html.indexOf(';</script>', start);
        if (end !== -1) {
          const jsonStr = html.slice(start + marker.length, end);
          const parsed = JSON.parse(jsonStr) as unknown;
          collectYouTubeVideos(parsed, videos, new Set());
        }
      }
      res.json({
        query: q,
        videos: videos.length > 0 ? videos : FALLBACK_YOUTUBE_VIDEOS,
        live: videos.length > 0,
      });
    } catch {
      res.json({
        query: q,
        videos: FALLBACK_YOUTUBE_VIDEOS,
        live: false,
      });
    }
  });

  app.get('/api/browse', async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const adblock = String(req.query.adblock || '1') !== '0';
    if (!rawUrl) {
      res.status(400).send('URL wajib diisi.');
      return;
    }

    try {
      const target = await assertSafePublicUrl(rawUrl);
      const upstream = await fetch(target.href, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept':
            'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(10000),
      });

      const contentType = upstream.headers.get('content-type') || 'text/html; charset=utf-8';
      const finalUrl = upstream.url || target.href;

      if (contentType.includes('text/html')) {
        let html = await upstream.text();
        if (adblock) {
          html = stripAdsFromHtml(html).html;
        }
        html = injectBrowseBridge(html, finalUrl);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
        return;
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.send(buf);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memuat halaman';
      const safeUrl = escapeHtmlAttr(rawUrl);
      const safeMsg = escapeHtmlAttr(message);
      res.status(502).setHeader('Content-Type', 'text/html; charset=utf-8').send(`<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><title>Halaman Tidak Dapat Dimuat</title>
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:64px auto;padding:0 24px;color:#0f172a;background:#f8fafc}
a{display:inline-block;margin-top:16px;padding:10px 16px;background:#0284c7;color:#fff;text-decoration:none;border-radius:6px;font-size:14px;font-weight:600}
p{color:#475569;font-size:14px;line-height:1.6}</style></head>
<body><h2>Situs tidak dapat ditampilkan di tab web ini</h2>
<p>Alasan: ${safeMsg}</p>
<p>Anda tetap dapat membuka alamat ini secara langsung di tab browser sistem:</p>
<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">Buka ${safeUrl}</a></body></html>`);
    }
  });

  if (!isProd) {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FN Browser server listening on http://localhost:${PORT}`);
  });
}

startServer();
