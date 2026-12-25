// Load size, load time and frame time on the real graphics chip. usage: node studio/measure.mjs <tag> [med,high] [shot,shot]
// CAPPED=1 keeps the screen's own frame rate, which is what a player sees.
// Builds the game, draws on the real graphics chip in a hidden (muted) browser with the frame cap off, and switches automatic quality off.
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { build, preview } from 'vite';
import * as game from './game.mjs';

const [tag = 'base', tiers = 'med,high', only = 'down,shops,park,night'] = process.argv.slice(2);
const S = JSON.parse(readFileSync(new URL('shots.json', import.meta.url)));
const out = `shots/studio/${tag}`; mkdirSync(out, { recursive: true });
await build({ logLevel: 'error' });
const server = await preview({ preview: { host: '127.0.0.1', port: S.server.port, strictPort: true }, logLevel: 'error' });
const url = server.resolvedUrls.local[0], result = {};
let browser;
try {
  // always hidden: a window that jumps to the front interrupts whoever is using the computer
  browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=metal', ...(process.env.CAPPED ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit']), '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
  for (const tier of tiers.split(',')) {
    // a 13" MacBook Air window: the game itself limits how many of these pixels it draws
    const context = await browser.newContext({ viewport: { width: 1470, height: 830 }, deviceScaleFactor: 2 });
    const page = await context.newPage(), sizes = [];
    page.on('requestfinished', q => sizes.push(q.sizes().then(s => s.responseBodySize, () => 0)));
    const bytes = async () => +((await Promise.all(sizes)).reduce((a, b) => a + b, 0) / 1e6).toFixed(1);
    const t0 = Date.now();
    await page.goto(url + '?q=' + tier);
    await page.waitForSelector('.sheet.main', { timeout: 180000 });
    const load = { menuSeconds: (Date.now() - t0) / 1000, menuMB: await bytes() };
    await game.ready(page);
    load.playingSeconds = (Date.now() - t0) / 1000; load.playingMB = await bytes();
    const setup = await page.evaluate(() => {
      G.perf = () => {}; G.scale = 1; G.resize();
      const T = window.__T = { on: false, cpu: [], part: {} };
      // where the processor time goes, and which of these coincide with a stutter
      const time = (o, k, n) => { if (!o?.[k]) return; const f = o[k].bind(o); o[k] = (...a) => { const c = performance.now(); try { return f(...a); } finally { if (T.on) { const d = performance.now() - c, p = T.part[n] ||= { ms: 0, max: 0, n: 0 }; p.ms += d; p.n++; p.max = Math.max(p.max, d); } } }; };
      time(G.sky.pm, 'fromScene', 'sky reflection rebuild'); time(G.city, 'update', 'city streaming'); time(G.props, 'update', 'props'); time(G.traffic, 'update', 'traffic'); time(G.peds, 'update', 'people'); time(G.r.shadowMap, 'render', 'shadow drawing'); time(G, 'frame', 'whole frame');
      const draw = G.frame; G.frame = dt => { if (T.on) T.at.push(performance.now()); return draw(dt); };
      const c = G.r.domElement, g = G.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info');
      return { chip: e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '', pixels: `${c.width}x${c.height}`, shadowMap: G.sky.sun.shadow.mapSize.x, shadowMetres: G.sky.range * 2, cmPerShadowPixel: +(G.sky.range * 200 / G.sky.sun.shadow.mapSize.x).toFixed(1), msaa: G.q.samples };
    });
    // each variant switches one thing off; the time saved is what that thing costs
    const variants = {
      full: null,
      'half resolution': () => { G.scale = .5; G.resize(); return () => { G.scale = 1; G.resize(); }; },
      'no shadows': () => { const m = G.r.shadowMap, f = m.render; m.render = () => {}; return () => { m.render = f; }; },
      'no reflections or sun rays': () => { const p = G.cinematic; if (!p) return () => {}; Object.defineProperty(p, 'enabled', { get: () => false, set() {}, configurable: true }); return () => { delete p.enabled; p.enabled = true; }; },
    };
    variants['no tight shadows'] = () => { const h = G.sky.cascade.half; G.sky.cascade.size(0); return () => G.sky.cascade.size(h); };
    variants['full again'] = null;
    // VARIANTS="full,no tight shadows" runs only those
    const pick = process.env.VARIANTS?.split(',');
    if (pick) for (const k of Object.keys(variants)) if (!pick.includes(k)) delete variants[k];
    const shots = {};
    for (const shot of S.shots) {
      if (!only.split(',').includes(shot.id)) continue;
      await game.place(page, shot);
      shots[shot.id] = {};
      for (const [name, change] of Object.entries(variants).slice(0, process.env.CAPPED ? 1 : 9)) {
        const r = await page.evaluate(async change => {
          const T = window.__T, undo = change && (0, eval)('(' + change + ')')();
          const frames = n => new Promise(done => { const d = []; let last; const f = t => { if (last !== undefined) d.push(t - last); last = t; d.length < n ? requestAnimationFrame(f) : done(d); }; requestAnimationFrame(f); });
          G.paused = false; await frames(60);
          T.part = {}; T.at = []; T.on = true; G.paused = false;
          while (T.at.length < 241) { await frames(20); if (performance.now() - T.at[0] > 60000) break; }
          const d = T.at.slice(1).map((t, i) => t - T.at[i]);
          T.on = false; undo?.();
          const total = d.reduce((a, b) => a + b, 0), sorted = d.slice().sort((a, b) => a - b), at = k => +sorted[Math.floor(d.length * k)].toFixed(1);
          const part = Object.fromEntries(Object.entries(T.part).map(([k, p]) => [k, { perFrame: +(p.ms / d.length).toFixed(2), worst: +p.max.toFixed(1), times: p.n }]));
          return { fps: Math.round(1000 * d.length / total), ms: at(.5), slowMs: at(.95), stutters: d.filter(x => x > 40).length, drew: d.length, paused: G.paused, part };
        }, change && change.toString());
        if (r.paused || r.drew < 200) throw new Error(`${tier} ${shot.id} ${name}: the game was not drawing (${r.drew} frames)`);
        shots[shot.id][name] = r;
        console.log(tier, shot.id, name.padEnd(26), 'fps', r.fps, 'ms', r.ms, 'p95', r.slowMs, 'stutters', r.stutters);
      }
      console.log(JSON.stringify(shots[shot.id].full.part));
    }
    console.log(tier, JSON.stringify({ load, setup }));
    result[tier] = { load, setup, shots };
    await context.close();
  }
  writeFileSync(`${out}/measure${process.env.CAPPED ? '-capped' : ''}.json`, JSON.stringify(result, null, 1));
} finally { await browser?.close(); await server.close(); }
