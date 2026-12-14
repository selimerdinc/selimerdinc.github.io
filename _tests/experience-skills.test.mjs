import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildSite, startServer, openPage, chromium, ROOT } from './helpers.mjs';

// Basit YAML sayacı: veri dosyalarındaki "- name:" / "- title:" girdileri ve çocuklar.
const yml = (f) => fs.readFileSync(path.join(ROOT, '_data', f), 'utf8');
const timelineCount = (yml('timeline.yml').match(/^- title:/gm) || []).length;
const langs = yml('skills-languages.yml').split(/^- name: /m).slice(1).map((b) => ({
  name: b.split('\n')[0].trim(),
  children: (b.split('children:')[1] || '').split('\n').filter((l) => /^\s+- /.test(l)).length,
}));
const toolCount = (yml('skills-tools.yml').match(/^- name:/gm) || []).length;

let server, browser, page;
before(async () => {
  server = await startServer(await buildSite());
  browser = await chromium.launch();
  ({ page } = await openPage(browser, server.url));
});
after(async () => { await browser?.close(); server?.close(); });

test('deneyim satırları', async () => {
  const rows = page.locator('#deneyim .exp-row');
  assert.equal(await rows.count(), timelineCount);
  const first = rows.first();
  assert.match(await first.locator('.exp-title').innerText(), /BtcTurk/);
  assert.equal((await first.locator('.exp-date').innerText()).trim(), 'Nisan 2023 - Şu An');
  assert.equal((await first.locator('.exp-type').innerText()).trim(), 'İş');
  const types = (await page.locator('#deneyim .exp-type').allTextContents()).map((t) => t.trim());
  assert.ok(types.every((t) => ['İş', 'Staj', 'Eğitim'].includes(t)), types.join());
  assert.ok(types.includes('Eğitim'));
  assert.ok(await first.locator('.exp-tags li').count() > 0);
});

test('teknoloji grupları', async () => {
  const h3 = (await page.locator('#teknolojiler .skill-group h3').allTextContents()).map((t) => t.trim());
  for (const l of langs) assert.ok(h3.includes(l.name), l.name);
  const total = await page.locator('#teknolojiler .skill-group ul.tags li').count();
  assert.equal(total, langs.reduce((a, l) => a + l.children, 0) + toolCount);
});
