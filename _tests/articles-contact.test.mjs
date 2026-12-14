import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

let server, browser;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

test('makaleler', async () => {
  const { page, context } = await openPage(browser, server.url);
  const rows = page.locator('#makaleler .article-row');
  const n = await rows.count();
  assert.ok(n >= 1 && n <= 4, String(n));
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    assert.ok((await r.locator('.article-title').innerText()).trim().length > 0);
    assert.match(await r.locator('time').getAttribute('datetime'), /^\d{4}-\d{2}-\d{2}$/);
    assert.match(await r.locator('a').first().getAttribute('href'), /^https:\/\/medium\.com\//);
  }
  const all = page.locator('#makaleler a', { hasText: 'Tüm yazılar' });
  assert.equal(await all.getAttribute('href'), 'https://medium.com/@selimerdinc');
  await context.close();
});

test('makale yoksa', async (t) => {
  const s = await startServer(await buildSite({ articles: [] }));
  const { page, errors, context } = await openPage(browser, s.url);
  t.after(async () => { await context.close(); s.close(); });
  assert.equal(await page.locator('#makaleler .section-title').count(), 1);
  assert.equal(await page.locator('#makaleler .article-row').count(), 0);
  assert.equal(await page.locator('#makaleler a[href="https://medium.com/@selimerdinc"]').count(), 1);
  assert.equal((await page.locator('#hakkimda .stat-value').nth(2).innerText()).trim(), '0+');
  assert.deepEqual(errors, []);
});

test('iletişim', async () => {
  const { page, context } = await openPage(browser, server.url);
  const c = page.locator('#iletisim');
  assert.equal(await c.locator('a[href="mailto:selim@selimerdinc.com"]').count() >= 1, true);
  for (const h of ['https://github.com/selimerdinc', 'https://www.linkedin.com/in/selimerdinc', 'https://medium.com/@selimerdinc']) {
    assert.equal(await c.locator(`a[href="${h}"]`).count(), 1, h);
  }
  await context.close();
});
