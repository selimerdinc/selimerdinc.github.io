import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

let server, browser, page;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
  ({ page } = await openPage(browser, server.url));
});
after(async () => { await browser?.close(); server?.close(); });

test('bölüm sırası', async () => {
  const ids = await page.$$eval('#landing, main#main > section', (els) => els.map((e) => e.id));
  assert.deepEqual(ids, ['landing', 'hakkimda', 'projeler', 'deneyim', 'teknolojiler', 'makaleler', 'iletisim']);
});

test('eski bölümler yok', async () => {
  for (const sel of ['#scryno-section', '#red-pather-section', '.neumorphism-card-big', '[data-aos]']) {
    assert.equal(await page.locator(sel).count(), 0, sel);
  }
});

test('tek h1', async () => {
  assert.equal(await page.locator('h1').count(), 1);
});
