// Bounce light, off and on, from the frozen scene at the player's camera.
// usage: node studio/bounce-shots.mjs <outdir> [street,house] [win13,sum13] [off,on,only,flat]   (Q=high|med|low, TREE=path, SHADERS=1, BUILT=1 for its dist)
// only: nothing but the bounced light on each surface's own colour. flat: nothing but the flat ambient that is left.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer, preview } from 'vite';
import * as game from './game.mjs';

const [out = 'shots/studio/bounce', places, times, modes = 'off,on'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const P = {
  street: { at: { x: -62.9, z: -258.6, yaw: 1.567, cp: .04 } },
  corner: { road: [0, 0, .12] },
  house: { road: [-1500, 900, .35] },
  shops: { road: [-700, 300, .5] },
  shopfront: { road: [150, 40, 0], face: { dist: 7, eye: 1.7 } },
  eaves: { road: [-1500, 900, 0], face: { dist: 7, eye: 1.6 } }
};
const T = {
  win13: { hour: 13, weather: 'clear', season: 'winter' }, win16: { hour: 16.3, weather: 'clear', season: 'winter' },
  sum13: { hour: 13, weather: 'sunny', season: 'summer' }, sum19: { hour: 20.1, weather: 'sunny', season: 'summer' },
  night: { hour: 22.5, weather: 'clear', season: 'winter' }, dull: { hour: 13, weather: 'cloudy', season: 'winter' }
};
const pick = (all, s) => s ? s.split(',').map(k => [k, all[k]]) : Object.entries(all);
setTimeout(() => { console.error('stuck, giving up'); process.exit(1); }, 400000).unref();
let server, browser;
try {
  const root = process.env.TREE || process.cwd();
  server = process.env.BUILT ? await preview({ root, preview: { host: '127.0.0.1', port: 5371 }, logLevel: 'error' }) : await createServer({ root, configFile: root + '/vite.config.js', server: { host: '127.0.0.1', port: 5371, watch: null, hmr: false }, logLevel: 'error' });
  await server.listen?.();
  browser = await chromium.launch({ args: ['--mute-audio', '--disable-audio-output', '--ignore-gpu-blocklist', '--use-angle=metal'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(), errors = new Set();
  page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.add(m.text().slice(0, 1500)); });
  page.on('pageerror', e => errors.add(String(e.stack).slice(0, 600)));
  await page.addInitScript(seed => { let s = seed; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; Object.defineProperty(window, 'speechSynthesis', { value: undefined }); }, 711);
  await page.goto(server.resolvedUrls.local[0] + game.query + '&bouncedbg' + (process.env.SHADERS ? '&shaders' : ''));
  await game.ready(page);
  await page.evaluate(() => { const B = G.bounce; if (!B) return; const u = B.update; B.update = function (g, dt) { u.call(this, g, dt); if (window.BOFF) { this.state[2] = 0; this.strength = 0; } }; });
  for (const [pn, p] of pick(P, places)) {
    let first = true;
    for (const [tn, t] of pick(T, times)) {
      if (first) await game.place(page, { ...p, ...t }); else {
        await page.evaluate(({ hour, weather, season }) => { if (G.sky.season !== season) { G.set.season = season; G.seasons(true); } G.sky.time = hour; G.sky.set(weather, true); G.sky.envT = 0; G.sky.apply(0, G.player, true); }, t);
        await page.waitForTimeout(2500);
      }
      first = false;
      const info = await page.evaluate(() => { G.paused = true; const B = G.bounce; return { sun: G.sky.sun.intensity, env: G.scene.environmentIntensity, hemi: G.sky.hemi.intensity, exp: G.sky.exposure, state: B && [...B.state], strength: B?.strength, ms: B?.took, progs: G.r.info.programs.length, tris: G.r.info.render.triangles, calls: G.r.info.render.calls }; });
      for (const m of modes.split(',')) {
        await page.evaluate(m => { window.BOFF = m === 'off'; if (G.bounce?.look) G.bounce.look[0] = { only: 1, flat: 2 }[m] || 0; }, m);
        await page.waitForTimeout(450);
        await page.screenshot({ path: `${out}/${pn}-${tn}-${m}.jpg`, quality: 92, type: 'jpeg' });
      }
      await page.evaluate(() => { window.BOFF = false; if (G.bounce?.look) G.bounce.look[0] = 0; G.paused = false; });
      console.log(pn, tn, JSON.stringify(info));
    }
  }
  writeFileSync(`${out}/errors.json`, JSON.stringify([...errors])); console.log('errors', errors.size, [...errors].slice(0, 4).join('\n'));
} finally { await browser?.close(); await server?.close?.(); }
