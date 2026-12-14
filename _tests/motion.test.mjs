import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

let server, browser;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

const settle = (page) => page.waitForFunction(() => document.getAnimations()
  .every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), null, { timeout: 8000 });

test('bağlantılarda kalıcı alt çizgi yok', async () => {
  const { page, context } = await openPage(browser, server.url);
  const deco = await page.$$eval('#landing .landing-social a, #makaleler a, #iletisim a, .footer a',
    (els) => els.map((e) => `${e.textContent.trim().slice(0, 20)}=${getComputedStyle(e).textDecorationLine}`));
  assert.ok(deco.length > 5);
  assert.deepEqual(deco.filter((d) => !d.endsWith('=none')), []);
  await context.close();
});

test('iletişim düğmeleri simgeli', async () => {
  const { page, context } = await openPage(browser, server.url);
  assert.equal(await page.locator('#iletisim .contact-links a svg').count(), 4);
  await context.close();
});

test('e-posta kopyalanır', async () => {
  const { page, context } = await openPage(browser, server.url);
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.url });
  const btn = page.locator('#iletisim .copy-email');
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'selim@selimerdinc.com');
  assert.match(await btn.innerText(), /Kopyalandı/);
  await context.close();
});

test('kopyala düğmesi JS yokken görünmez', async () => {
  const { page, context } = await openPage(browser, server.url, { javaScriptEnabled: false });
  assert.equal(await page.locator('#iletisim .copy-email').isVisible(), false);
  await context.close();
});

test('bölümler kaydırınca belirir', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  const el = page.locator('#deneyim .reveal').first();
  assert.equal(await el.evaluate((e) => getComputedStyle(e).opacity), '0');
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(100);
  await settle(page);
  assert.equal(await el.evaluate((e) => getComputedStyle(e).opacity), '1');
  await context.close();
});

for (const [name, opts] of [['js kapalıyken her şey görünür', { javaScriptEnabled: false }], ['hareket azaltılınca her şey görünür', { reducedMotion: 'reduce' }]]) {
  test(name, async () => {
    const { page, context } = await openPage(browser, server.url, opts);
    await page.waitForLoadState('load');
    const ops = await page.$$eval('.reveal, .section-title, .stat-value', (els) => els.map((e) => getComputedStyle(e).opacity));
    assert.ok(ops.length > 10);
    assert.ok(ops.every((o) => o === '1'), ops.join());
    await context.close();
  });
}

test('sayılar görününce sayar ve doğru değerde biter', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  const final = await page.$$eval('#hakkimda .stat-value', (els) => els.map((e) => e.dataset.final));
  assert.equal(final.length, 4);
  await page.locator('#hakkimda .stats').scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const mid = await page.$$eval('#hakkimda .stat-value', (els) => els.map((e) => e.textContent.trim()));
  await page.waitForTimeout(1600);
  const end = await page.$$eval('#hakkimda .stat-value', (els) => els.map((e) => e.textContent.trim()));
  assert.deepEqual(end, final);
  assert.notDeepEqual(mid, final, 'sayma görülmedi');
  await context.close();
});

test('deneyim çizgisi kaydırdıkça dolar', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  const p = () => page.$eval('#deneyim .exp-list', (e) => parseFloat(getComputedStyle(e).getPropertyValue('--p')) || 0);
  const a = await p();
  await page.locator('#deneyim .exp-row').nth(2).scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const b = await p();
  assert.ok(b > a && b <= 1, `${a} -> ${b}`);
  await context.close();
});

test('üst menü karşılamadan sonra belirir ve bölümü işaretler', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  const nav = page.locator('.topnav');
  assert.equal(await nav.isVisible(), false);
  await page.evaluate(() => document.getElementById('deneyim').scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(400);
  assert.equal(await nav.isVisible(), true);
  assert.equal(await nav.locator('a[aria-current="true"]').getAttribute('href'), '#deneyim');
  const prog = await nav.evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--progress')));
  assert.ok(prog > 0 && prog < 1, String(prog));
  await context.close();
});

test('proje ışığı fareyi izler', async () => {
  const { page, context } = await openPage(browser, server.url);
  const row = page.locator('#projeler .project-row').first();
  await row.scrollIntoViewIfNeeded();
  const box = await row.boundingBox();
  await page.mouse.move(box.x + 40, box.y + 30);
  await page.mouse.move(box.x + 120, box.y + 40);
  const mx = await row.evaluate((e) => e.style.getPropertyValue('--mx'));
  assert.match(mx, /^\d+(\.\d+)?px$/);
  await context.close();
});
