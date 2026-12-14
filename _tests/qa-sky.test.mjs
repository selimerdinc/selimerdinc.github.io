import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

let server, browser;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

const snap = (page) => page.$eval('#landing .qa-sky', (c) => c.toDataURL());

test('QA terimleri arka planda akar', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  const c = page.locator('#landing .qa-sky');
  assert.equal(await c.count(), 1);
  assert.equal(await c.getAttribute('aria-hidden'), 'true');
  const n = Number(await c.getAttribute('data-terms'));
  assert.ok(n >= 20, String(n));
  const a = await snap(page);
  await page.waitForTimeout(600);
  assert.notEqual(await snap(page), a, 'kare değişmedi');
  await context.close();
});

test('fare yaklaşınca terim kırmızı parlar', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  const hot = () => page.$eval('#landing .qa-sky', (c) => Number(c.dataset.hot || 0));
  // Chromium (0,0)'da sentetik mousemove gönderebiliyor; fare dışarıdayken hiçbir terim yanmamalı.
  await page.evaluate(() => document.getElementById('landing').dispatchEvent(new MouseEvent('mouseleave')));
  await page.waitForTimeout(500);
  assert.equal(await hot(), 0);
  const box = await page.locator('#landing').boundingBox();
  let max = 0;
  for (const fy of [0.3, 0.5, 0.7]) {
    for (let i = 0; i <= 12; i++) {
      await page.mouse.move(box.x + box.width * (i / 12), box.y + Math.min(box.height, 900) * fy);
      await page.waitForTimeout(60);
      max = Math.max(max, await hot());
    }
  }
  assert.ok(max >= 1, String(max));
  await context.close();
});

test('karşılama görünmezken akış durur', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  await page.evaluate(() => document.getElementById('deneyim').scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(300);
  assert.equal(await page.$eval('#landing .qa-sky', (c) => c.dataset.running), 'false');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(300);
  assert.equal(await page.$eval('#landing .qa-sky', (c) => c.dataset.running), 'true');
  await context.close();
});

test('hareket azaltılınca terimler durağan', async () => {
  const { page, context } = await openPage(browser, server.url, { reducedMotion: 'reduce' });
  await page.waitForLoadState('load');
  assert.equal(await page.locator('#landing .qa-sky').count(), 1);
  const a = await snap(page);
  await page.waitForTimeout(600);
  assert.equal(await snap(page), a);
  await context.close();
});

test('JS yokken tuval yok', async () => {
  const { page, context } = await openPage(browser, server.url, { javaScriptEnabled: false });
  assert.equal(await page.locator('#landing .qa-sky').count(), 0);
  await context.close();
});

test('terimler hiçbir an üst üste binmez', async () => {
  for (const viewport of [{ width: 1366, height: 860 }, { width: 390, height: 844 }]) {
    const { page, context } = await openPage(browser, server.url, { viewport });
    await page.waitForLoadState('load');
    for (let k = 0; k < 12; k++) {
      const boxes = await page.$eval('#landing .qa-sky', (c) => (c.qaStars || []).map((s) => ({
        t: s.t, l: s.x, r: s.x + s.wd, top: s.y - s.size, bot: s.y + s.size * 0.3
      })).filter((b) => b.r > 0 && b.l < c.clientWidth && b.bot > 0 && b.top < c.clientHeight));
      assert.ok(boxes.length >= 10, 'çok az terim: ' + boxes.length);
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          const hit = a.l < b.r && b.l < a.r && a.top < b.bot && b.top < a.bot;
          assert.ok(!hit, `${viewport.width}px: "${a.t}" ile "${b.t}" üst üste`);
        }
      }
      await page.waitForTimeout(400);
    }
    await context.close();
  }
});
