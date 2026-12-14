import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Playwright ortamda global kurulu (NODE_PATH); ESM import onu görmediği için require ile alınır.
export const { chromium } = createRequire(import.meta.url)('playwright');

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.json': 'application/json', '.pdf': 'application/pdf' };

const built = new Map();
let variants = 0;

// Siteyi Jekyll ile derler, çıktı klasörünü döndürür. Aynı süreçte bir kez derler;
// SKIP_BUILD=1 ise mevcut çıktıyı kullanır. opts.articles verilirse kaynak geçici bir
// kopyaya alınır ve _data/articles.json onunla değiştirilir.
export function buildSite(opts = {}) {
  const key = JSON.stringify(opts);
  if (built.has(key)) return built.get(key);
  const variant = opts.articles ? `home-site-articles-${++variants}` : 'home-site';
  const out = path.join(os.tmpdir(), variant);
  let src = ROOT;
  if (!(process.env.SKIP_BUILD === '1' && fs.existsSync(path.join(out, 'index.html')))) {
    if (opts.articles) {
      src = path.join(os.tmpdir(), 'home-src');
      fs.rmSync(src, { recursive: true, force: true });
      const skip = new Set(['.git', 'node_modules', 'vendor', '_site', '.superpowers', '.jekyll-cache', 'docs']);
      fs.cpSync(ROOT, src, { recursive: true, filter: (p) => !skip.has(path.relative(ROOT, p).split(path.sep)[0]) });
      fs.writeFileSync(path.join(src, '_data/articles.json'), JSON.stringify(opts.articles));
    }
    execFileSync('bundle', ['exec', 'jekyll', 'build', '-q', '-s', src, '-d', out],
      // Jekyll katmanları çalışma klasörüne göre çözüyor: kopyadan derlerken cwd kopya olmalı.
      { cwd: src, stdio: ['ignore', 'ignore', 'inherit'],
        env: { ...process.env, JEKYLL_ENV: 'production', BUNDLE_GEMFILE: path.join(ROOT, 'Gemfile') } });
  }
  const p = Promise.resolve(out);
  built.set(key, p);
  return p;
}

// Derlenmiş siteyi sunar; bilinmeyen yol → 404.html.
export function startServer(dir) {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(dir, p);
    if (file.startsWith(dir) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      return res.end(fs.readFileSync(file));
    }
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    res.end(fs.readFileSync(path.join(dir, '404.html')));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () =>
    resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } })));
}

// Sayfayı açar; konsol/sayfa hatalarını ve yerel olmayan istekleri toplar.
export async function openPage(browser, url, opts = {}) {
  const { path: p = '/', ...ctxOpts } = opts;
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...ctxOpts });
  const page = await context.newPage();
  const errors = [];
  const external = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (!u.startsWith(url)) { external.push(u); return route.abort(); }
    return route.continue();
  });
  await page.goto(url + p);
  return { page, errors, external, context };
}
