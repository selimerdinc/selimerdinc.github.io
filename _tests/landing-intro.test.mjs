import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, startServer, openPage, chromium } from './helpers.mjs';

let server, browser;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

const finiteDone = (page) => page.waitForFunction(() => document.querySelector('#landing')
  .getAnimations({ subtree: true }).every((a) => a.playState === 'finished' || a.effect?.getTiming().iterations === Infinity),
  null, { timeout: 10000 });

test('açılış koreografisi çalışır ve görünür biter', async () => {
  const { page, context } = await openPage(browser, server.url);
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('intro')));
  assert.equal(await page.locator('#landing .landing-name .w').count(), 2);
  assert.equal((await page.locator('#landing h1').textContent()).replace(/\s+/g, ' ').trim(), 'Selim Erdinç');
  const n = await page.evaluate(() => document.querySelector('#landing').getAnimations({ subtree: true }).length);
  assert.ok(n >= 10, String(n));
  await finiteDone(page);
  const r = await page.$$eval('#landing .landing-name .w > span, .landing-role, .landing-lead, .landing-actions, .landing-social, .terminal, .t-cmd-text, .t-pass, .t-summary',
    (els) => els.map((e) => getComputedStyle(e).opacity));
  assert.ok(r.every((o) => o === '1'), r.join());
  await context.close();
});

test('testler önce koşar sonra PASS verir', async () => {
  const { page, context } = await openPage(browser, server.url);
  await page.waitForTimeout(1300);
  const early = await page.$eval('.terminal .t-line:last-child', (l) => ({
    pass: getComputedStyle(l.querySelector('.t-pass')).opacity, run: getComputedStyle(l.querySelector('.t-run')).opacity }));
  assert.equal(early.pass, '0');
  await finiteDone(page);
  const late = await page.$$eval('.terminal .t-line', (ls) => ls.map((l) => [getComputedStyle(l.querySelector('.t-pass')).opacity, getComputedStyle(l.querySelector('.t-run')).visibility]));
  assert.ok(late.every(([p, v]) => p === '1' && v === 'hidden'), JSON.stringify(late));
  await context.close();
});

test('komut yazılarak gelir', async () => {
  const { page, context } = await openPage(browser, server.url);
  assert.equal((await page.locator('.t-cmd-text').textContent()).trim(), 'robot profil.robot');
  const steps = await page.$eval('.t-cmd-text', (e) => e.getAnimations().map((a) => a.effect.getComputedTiming().easing || ''));
  assert.ok(steps.length >= 1);
  await context.close();
});

for (const [name, opts] of [['js kapalı', { javaScriptEnabled: false }], ['hareket azaltılmış', { reducedMotion: 'reduce' }]]) {
  test(`${name}: karşılama baştan tam görünür`, async () => {
    const { page, context } = await openPage(browser, server.url, opts);
    await page.waitForLoadState('load');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('intro')), false);
    const r = await page.$$eval('#landing .landing-name .w > span, .landing-role, .landing-lead, .landing-actions, .terminal, .t-cmd-text, .t-pass, .t-summary',
      (els) => els.map((e) => getComputedStyle(e).opacity));
    assert.ok(r.every((o) => o === '1'), r.join());
    const run = await page.$$eval('.t-run', (els) => els.map((e) => getComputedStyle(e).visibility));
    assert.ok(run.every((v) => v === 'hidden'), run.join());
    await context.close();
  });
}

test('terminal fareyle eğilir', async () => {
  const { page, context } = await openPage(browser, server.url);
  await finiteDone(page);
  const box = await page.locator('#landing').boundingBox();
  await page.mouse.move(box.x + 100, box.y + 100);
  await page.mouse.move(box.x + box.width - 100, box.y + 200);
  await page.waitForTimeout(400);
  const t = await page.$eval('.terminal', (e) => e.style.getPropertyValue('--rx') + '|' + e.style.getPropertyValue('--ry'));
  assert.match(t, /^-?\d+(\.\d+)?deg\|-?\d+(\.\d+)?deg$/);
  await context.close();
});

test('kaydırınca karşılama derinlik kazanır', async () => {
  const { page, context } = await openPage(browser, server.url);
  await finiteDone(page);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
  await page.waitForTimeout(250);
  const y = await page.$eval('#landing', (e) => parseFloat(e.style.getPropertyValue('--scroll')));
  assert.ok(y > 0, String(y));
  await context.close();
});
