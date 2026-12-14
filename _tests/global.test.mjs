import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

let server, browser;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

test('mobilde taşma yok', async () => {
  const { page, context } = await openPage(browser, server.url, { viewport: { width: 390, height: 844 } });
  await page.waitForLoadState('load');
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished' || a.effect?.getTiming().iterations === Infinity), null, { timeout: 8000 });
  const r = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const bad = [...document.querySelectorAll('body *')].filter((el) => {
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) return false;
      if (el.closest('.sr-only')) return false;
      // Karşılama ışığı bilinçli olarak taşar ve .landing (overflow: hidden) tarafından kırpılır.
      if (el.closest('.landing-bg')) return false;
      return b.right > w + 1 || b.left < -1;
    }).map((el) => `${el.tagName}.${el.className} ${Math.round(el.getBoundingClientRect().right)}`);
    return { w, sw: document.documentElement.scrollWidth, bad: bad.slice(0, 5) };
  });
  assert.deepEqual(r.bad, []);
  assert.ok(r.sw <= r.w, `${r.sw} > ${r.w}`);
  await context.close();
});

test('odak görünür', async () => {
  const { page, context } = await openPage(browser, server.url);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const s = await page.evaluate(() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      const b = el.getBoundingClientRect();
      return { tag: el.tagName, text: el.textContent.trim().slice(0, 20), outline: cs.outlineStyle, w: b.width, h: b.height, top: b.top };
    });
    assert.notEqual(s.outline, 'none', JSON.stringify(s));
    assert.ok(s.w > 0 && s.h > 0 && s.top >= 0, JSON.stringify(s));
  }
  await context.close();
});

test('dış istek yok ve konsol hatası yok', async () => {
  const { page, errors, external, context } = await openPage(browser, server.url);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  await context.close();
});

test('404 sayfası', async () => {
  const { page, errors, external, context } = await openPage(browser, server.url, { path: '/olmayan-sayfa' });
  assert.match(await page.title(), /Sayfa bulunamadı/);
  assert.equal(await page.locator('h1').count(), 1);
  assert.equal(await page.locator('a[href="/"]').count() >= 1, true);
  assert.equal(await page.locator('a[href*="#scryno-section"], a[href*="#red-pather-section"], a[href*="#medium-articles"]').count(), 0);
  assert.deepEqual(external, []);
  // Belgenin kendisi 404 döner; tarayıcı bunu konsola yazar, o beklenen.
  assert.deepEqual(errors.filter((e) => !/status of 404/.test(e)), []);
  await context.close();
});

test('favicon dosyaları', async () => {
  const { page, context } = await openPage(browser, server.url);
  const hrefs = await page.$$eval('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]', (els) => els.map((e) => e.getAttribute('href')));
  hrefs.push('/favicon.ico');
  for (const h of hrefs) {
    const r = await page.request.get(server.url + h);
    assert.equal(r.status(), 200, h);
  }
  const m = await (await page.request.get(server.url + '/assets/favicon/site.webmanifest')).json();
  for (const i of m.icons) assert.equal((await page.request.get(server.url + i.src)).status(), 200, i.src);
  assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), '#111214');
  await context.close();
});
