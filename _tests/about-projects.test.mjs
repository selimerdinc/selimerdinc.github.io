import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSite, startServer, openPage, chromium, ROOT } from './helpers.mjs';

const articles = JSON.parse(fs.readFileSync(path.join(ROOT, '_data/articles.json'), 'utf8'));
let server, browser, page;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
  ({ page } = await openPage(browser, server.url));
});
after(async () => { await browser?.close(); server?.close(); });

test('hakkımda sayıları', async () => {
  const stats = page.locator('#hakkimda .stat');
  assert.equal(await stats.count(), 4);
  const labels = (await page.locator('#hakkimda .stat-label').allTextContents()).map((s) => s.trim());
  assert.deepEqual(labels, ['Yıl Deneyim', 'Şirket', 'Teknik Makale', 'Açık Kaynak']);
  const values = (await page.locator('#hakkimda .stat-value').allTextContents()).map((s) => s.trim());
  assert.match(values[0], /^\d+\+$/);
  assert.equal(values[1], '4');
  assert.equal(values[2], `${articles.length}+`);
  assert.equal(values[3], '10+');
  assert.match(await page.locator('#hakkimda').innerText(), /Test otomasyonu ve kalite güvence/);
});

test('proje satırları', async () => {
  const rows = page.locator('#projeler .project-row');
  assert.equal(await rows.count(), 4);
  for (let i = 0; i < 4; i++) assert.ok(await rows.nth(i).locator('a[href^="https://"]').count() >= 1, `satır ${i}`);
  const scryno = rows.filter({ hasText: 'Scryno' });
  assert.match(await scryno.innerText(), /Sürüm 1\.0\.12/);
});

test('sürüm yoksa etiket yok', async () => {
  const velox = page.locator('#projeler .project-row').filter({ hasText: 'VeloxCase' });
  assert.equal(await velox.locator('.project-version').count(), 0);
});
