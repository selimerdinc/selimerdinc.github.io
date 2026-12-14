import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

let server, browser;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

test('terminal satırları', async () => {
  const { page, context } = await openPage(browser, server.url);
  const lines = page.locator('.terminal .t-line');
  assert.equal(await lines.count(), 5);
  for (const t of await lines.allTextContents()) assert.match(t, /PASS/);
  assert.equal((await page.locator('.terminal .t-summary').textContent()).trim(), '5 tests, 5 passed, 0 failed');
  assert.match(await lines.first().textContent(), /Deneyim en az \d+ yıl/);
  await context.close();
});

test('karşılama içerik', async () => {
  const { page, context } = await openPage(browser, server.url);
  assert.equal((await page.locator('#landing h1').textContent()).trim(), 'Selim Erdinç');
  assert.match(await page.locator('#landing').innerText(), /BtcTurk/);
  assert.equal(await page.locator('#landing a[href="#iletisim"]').count(), 1);
  assert.equal(await page.locator('#landing a[href$="CV_SE.pdf"]').count(), 1);
  await context.close();
});

test('js kapalı', async () => {
  const { page, context } = await openPage(browser, server.url, { javaScriptEnabled: false });
  const lines = page.locator('.terminal .t-line');
  assert.equal(await lines.count(), 5);
  for (let i = 0; i < 5; i++) assert.ok(await lines.nth(i).isVisible(), `satır ${i}`);
  const op = await lines.evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
  assert.deepEqual(op, ['1', '1', '1', '1', '1']);
  assert.ok(await page.locator('.terminal .t-summary').isVisible());
  await context.close();
});

test('azaltılmış hareket', async () => {
  const { page, context } = await openPage(browser, server.url, { reducedMotion: 'reduce' });
  await page.waitForLoadState('load');
  const r = await page.$$eval('.terminal .t-line', (els) => ({
    op: els.map((e) => getComputedStyle(e).opacity),
    anims: els.flatMap((e) => e.getAnimations()).length,
  }));
  assert.ok(r.op.every((o) => o === '1'), r.op.join());
  assert.equal(r.anims, 0);
  await context.close();
});

test('hareket serbestken satırlar sırayla belirir', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForLoadState('load');
  assert.ok(await page.locator('.terminal.is-running').count() === 1);
  assert.ok(await page.$eval('.terminal', (t) => t.getAnimations({ subtree: true }).length) > 0, 'animasyon yok');
  await page.waitForFunction(() => document.querySelector('.terminal').getAnimations({ subtree: true }).every((a) => a.playState === 'finished'), null, { timeout: 8000 });
  const op = await page.$$eval('.terminal .t-line', (els) => els.map((e) => getComputedStyle(e).opacity));
  assert.ok(op.every((o) => o === '1'), op.join());
  await context.close();
});

test('erişilebilirlik', async () => {
  const { page, context } = await openPage(browser, server.url);
  assert.equal(await page.locator('.terminal').getAttribute('aria-hidden'), 'true');
  const sr = await page.locator('#landing .sr-only').allTextContents();
  const txt = sr.join(' ');
  assert.match(txt, /5/);
  assert.match(txt, /5 test, tamamı geçti/);
  await context.close();
});

test('deneyim yılı karşılama ve hakkımda aynı', async () => {
  const { page, context } = await openPage(browser, server.url);
  const t = (await page.locator('.terminal .t-line').first().textContent()).match(/en az (\d+) yıl/)[1];
  const s = (await page.locator('#hakkimda .stat-value').first().innerText()).trim();
  assert.equal(s, `${t}+`);
  await context.close();
});
