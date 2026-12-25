// Headless muted screenshots of the redesigned car screens (CarPlay, Car tab, Workshop, Tuning bench).
// usage: sh studio/mac.sh node studio/carui-shot.mjs [tag]
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const tag = process.argv[2] || 'carui';
const out = `shots/studio/${tag}`;
mkdirSync(out, { recursive: true });

let server, browser;
const report = [];
const errors = new Set();

try {
  server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  console.log('vite ready:', url);

  browser = await chromium.launch({
    headless: true,
    args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });

  const ctx = await browser.newContext({ viewport: { width: 1470, height: 830 } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.add(m.text().slice(0, 300)); });
  page.on('pageerror', e => errors.add(String(e.stack || e).slice(0, 300)));

  await page.addInitScript(() => {
    let s = 42;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
  });

  await page.goto(url + '?q=low');
  await page.waitForSelector('.sheet.main', { timeout: 180000 });
  await page.click('.menu .go');
  await page.click('[data-a="play"]', { timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => window.G?.playing && !G.demo && !G.paused, null, { timeout: 60000 });
  await page.waitForTimeout(1500);

  // Put player inside a feature-rich car (ghost or m5) so all Car tab controls & CarPlay screen show
  await page.evaluate(() => {
    G.dial ||= {}; G.dial.god = true; G.dial.stop = true;
    const c = G.deliverCar('m5');
    const P = G.player;
    c.x = P.x + 2; c.z = P.z + 2; c.yaw = P.yaw; c.vx = c.vz = c.speed = 0;
    G.getIn(c);
    G.camMode = 2;
    G.cy = c.yaw;
    G.cp = 0.08;
    G.life.s.tune ||= {};
    G.life.s.tune.m5 = { ...(G.life.s.tune.m5 || {}), eng: 2, tur: 1, exh: 2, brk: 2, tyr: 2, sus: 2, dm: 1, hud: true, seatH: 2, hvac: 22 };
    G.tune.fit(c);
    G.hud.setLang?.('en');
    G.set.lang = 'en';
  });
  await page.waitForTimeout(1500);

  const shot = async (name) => {
    await page.waitForTimeout(450);
    const p = `${out}/${name}.png`;
    await page.screenshot({ path: p });
    report.push(p);
    console.log('saved', p);
  };

  const setLang = async (lang) => {
    await page.evaluate(l => { G.set.lang = l; G.hud.setLang?.(l); G.persist?.(); }, lang);
  };

  // Feature gating audit
  const gateAudit = await page.evaluate(async () => {
    const { has, carTabHTML } = await import('/src/cabinfx.js');
    const res = {};
    for (const id of ['m5', 'ghost', 'sedan', 'police', 'truck', 'bus']) {
      const html = carTabHTML(G, { id, spec: {} }, '');
      res[id] = {
        hasAmb: has(id, 'a'), hasHud: has(id, 'h'), hasSeat: has(id, 's'), hasClim: has(id, 'c'), hasStar: has(id, 't'),
        shownAmb: html.includes('data-cfx="amb:'),
        shownHud: html.includes('data-cfx="hud"'),
        shownSeat: html.includes('data-cfx="seatH:'),
        shownClim: html.includes('data-cfx="hvac:'),
        shownStar: html.includes('data-cfx="star"'),
      };
    }
    return res;
  });
  writeFileSync(`${out}/gate-audit.json`, JSON.stringify(gateAudit, null, 2));

  // Capture helper for a viewport + language
  for (const [vw, vh, size] of [[1470, 830, '1470'], [844, 390, '844']]) {
    await page.setViewportSize({ width: vw, height: vh });
    for (const lang of ['en', 'gu']) {
      await setLang(lang);
      // 1. Driving seat with CarPlay centre screen
      await page.evaluate(() => { G.tube?._cp?.close?.(); G.hud?.close?.(); G.camMode = 2; });
      if (lang === 'en') {
        await shot(`carplay-dash-${lang}-${size}`);
      }
      // 2. CarPlay panel - Music tab
      await page.evaluate(async () => { await G.tube.toggleCarPlay(); if (!G.tube._cp.isOpen) G.tube._cp.open(); document.querySelector('[data-cp="tab:music"]')?.click(); });
      await shot(`carplay-music-${lang}-${size}`);
      // 3. CarPlay panel - Car tab
      await page.evaluate(() => { document.querySelector('[data-cp="tab:car"]')?.click(); });
      await shot(`carplay-car-${lang}-${size}`);
      // 4. Workshop - Paint tab
      await page.evaluate(() => { G.tube._cp.close(); G.tune.open(null); });
      await page.waitForTimeout(700);
      await shot(`ws-paint-${lang}-${size}`);
      // 5. Workshop - Tuning Bench (Setup tab)
      await page.evaluate(() => { document.querySelector('[data-w="tab:setup"]')?.click(); });
      await page.waitForTimeout(900);
      await shot(`ws-bench-${lang}-${size}`);
      if (size === '1470' && lang === 'en') {
        await page.evaluate(() => { const b = document.querySelector('.ws-body'); if (b) b.scrollTop = 420; });
        await shot('ws-bench-sliders-en-1470');
      }
      await page.evaluate(() => { G.hud.close(); });
    }
  }

  writeFileSync(`${out}/errors.json`, JSON.stringify([...errors], null, 2));
  console.log('done:', report.length, 'shots,', errors.size, 'errors');
} finally {
  if (browser) await browser.close();
  if (server) await server.close();
}
