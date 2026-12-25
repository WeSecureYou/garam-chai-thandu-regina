// Renders every shot from the real game. usage: node studio/capture.mjs <tag> [id,id]
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as game from './game.mjs';

const [tag = 'base', only] = process.argv.slice(2);
const S = JSON.parse(readFileSync(new URL('shots.json', import.meta.url)));
const out = `shots/studio/${tag}`; mkdirSync(out, { recursive: true });
let server, url = S.server.url, browser;
if (S.server.type === 'vite') {
  const { createServer } = await import('vite');
  server = await createServer({ server: { host: '127.0.0.1', port: S.server.port }, logLevel: 'error' });
  await server.listen(); url = server.resolvedUrls.local[0];
}
try {
  browser = await chromium.launch({ args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const [width, height] = S.viewport;
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  const errors = new Set(), stats = {};
  page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.add(m.text().slice(0, 900)); });
  page.on('response', r => { if (r.status() >= 400 && !new URL(r.url()).pathname.startsWith('/api/')) errors.add(r.status() + ' ' + new URL(r.url()).pathname); });
  page.on('pageerror', e => errors.add(String(e.stack).slice(0, 600)));
  await page.addInitScript(seed => {
    let s = seed; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
  }, S.seed);
  await page.goto(url + (game.query || ''));
  await game.ready(page);
  for (const shot of S.shots) {
    if (only && !only.split(',').includes(shot.id)) continue;
    await game.place(page, shot);
    stats[shot.id] = await game.stats(page);
    await page.screenshot({ path: `${out}/${shot.id}.png` });
    console.log(shot.id, stats[shot.id].tris, stats[shot.id].calls);
  }
  writeFileSync(`${out}/stats.json`, JSON.stringify({ budget: S.budget, stats, errors: [...errors] }, null, 1));
  if (errors.size) console.log([...errors].slice(0, 8).join('\n'));
} finally { await browser?.close(); await server?.close(); }
