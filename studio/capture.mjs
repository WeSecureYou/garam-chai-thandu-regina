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
// a page stuck in a loop never answers: give up rather than sit there holding the Mac
setTimeout(() => { console.error('capture: stuck, giving up'); process.exit(1); }, 420000).unref();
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
  console.log('game ready');
  for (const shot of S.shots) {
    if (only && !only.split(',').includes(shot.id)) continue;
    await game.place(page, shot);
    stats[shot.id] = await game.stats(page);
    // AB=1: the scene is frozen and shot twice, with the tight shadow layer and without, so nothing else can differ
    if (process.env.AB) {
      const half = await page.evaluate(() => { G.paused = true; return G.sky.cascade.half; });
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${shot.id}.png` });
      // AB=2 also shows what each layer draws on its own: the tight one alone, and no sun shadows at all
      if (process.env.AB === '2') for (const [name, wide, tight] of [['tight', 0, 1], ['none', 0, 0]]) {
        await page.evaluate(([w, t]) => { G.sky.sun.shadow.intensity = w; G.sky.cascade.light.shadow.intensity = t; }, [wide, tight]);
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${out}/${shot.id}.${name}.png` });
      }
      await page.evaluate(() => { G.sky.sun.shadow.intensity = 1; G.sky.cascade.light.shadow.intensity = 1; });
      await page.evaluate(() => G.sky.cascade.size(0));
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${out}/${shot.id}.off.png` });
      await page.evaluate(h => { G.sky.cascade.size(h); G.paused = false; }, half);
    } else await page.screenshot({ path: `${out}/${shot.id}.png` });
    console.log(shot.id, stats[shot.id].tris, stats[shot.id].calls);
  }
  writeFileSync(`${out}/stats.json`, JSON.stringify({ budget: S.budget, stats, errors: [...errors] }, null, 1));
  if (errors.size) console.log([...errors].slice(0, 8).join('\n'));
} finally { await browser?.close(); await server?.close(); }
