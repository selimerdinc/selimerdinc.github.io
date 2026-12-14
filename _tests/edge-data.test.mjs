import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

// fetch_medium.py 150 karakterden uzun özetleri "..." ile keser; başlıklar Medium'dan olduğu gibi gelir.
const articles = [
  { title: 'Playwright ile github.com/selimerdinc/selimerdinc.github.io/uzun-bir-yol Testleri', link: 'https://medium.com/@selimerdinc/a',
    date: '2026-12-01', date_tr: '1 Aralık 2026', description: 'Kesilmiş bir özet metni burada biter...', tags: [] },
  { title: 'Tarihsiz yazı', link: 'https://medium.com/@selimerdinc/b', date: '2026-11-02', description: 'Kısa.', tags: [] },
];

let server, browser;
before(async () => {
  server = await startServer(await buildSite({ articles }));
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

test('kesilmiş özette çift üç nokta yok', async () => {
  const { page, context } = await openPage(browser, server.url);
  const d = (await page.locator('#makaleler .article-desc').first().innerText()).trim();
  assert.ok(!/\.\.\.…|……|\.\.\.\.\.\./.test(d), d);
  assert.match(d, /biter(\.\.\.|…)$/);
  await context.close();
});

test('uzun başlık mobilde taşmaz', async () => {
  const { page, context } = await openPage(browser, server.url, { viewport: { width: 320, height: 700 } });
  const r = await page.evaluate(() => ({ w: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }));
  assert.ok(r.sw <= r.w, `${r.sw} > ${r.w}`);
  await context.close();
});

test('türkçe tarihi olmayan yazıda tarih boş kalmaz', async () => {
  const { page, context } = await openPage(browser, server.url);
  const row = page.locator('#makaleler .article-row').filter({ hasText: 'Tarihsiz yazı' });
  assert.equal((await row.locator('time').innerText()).trim(), '2026-11-02');
  await context.close();
});
