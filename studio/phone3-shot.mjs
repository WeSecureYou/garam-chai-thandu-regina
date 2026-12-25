// Headless muted Playwright screenshots of the redesigned phone (t3/ui-phone3).
// usage: sh studio/mac.sh node studio/phone3-shot.mjs [tag]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const tag = process.argv[2] || 'phone3';
const out = `shots/studio/${tag}`;
mkdirSync(out, { recursive: true });

let server, browser;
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
  await page.waitForFunction(() => window.G?.playing && !G.demo && !G.paused, null, { timeout: 90000 });
  await page.waitForTimeout(1500);

  // Set up realistic rich player state using real game structures
  await page.evaluate(() => {
    G.dial ||= {}; G.dial.god = true; G.dial.stop = true;
    const s = G.life.s;
    s.bank = 'rbc';
    s.chq = 2480.50;
    s.sav = 6120.00;
    s.score = 728;
    s.hunger = 64;
    s.cars = ['m5', 'sedan'];
    G.save.cash = 340;
    s.tx = [
      { d: 'Dec 25', gu: 'Tim Hortons પગાર', en: 'Tim Hortons payroll', a: 942.50, k: 'chq', b: 'rbc' },
      { d: 'Dec 24', gu: 'SaskTel વાઇફાઇ', en: 'SaskTel Home Internet', a: -85.00, k: 'chq', b: 'rbc' },
      { d: 'Dec 24', gu: 'DoorDash ઓર્ડર', en: 'DoorDash order', a: -24.00, k: 'card', b: 'rbc' },
      { d: 'Dec 23', gu: 'બચતમાં ફેરવ્યા', en: 'Transfer to Savings', a: -300.00, k: 'chq', b: 'rbc' },
      { d: 'Dec 22', gu: 'SGI વીમો', en: 'SGI plates and insurance', a: -124.00, k: 'chq', b: 'rbc' },
    ];
    s.msgs = s.msgs?.length ? s.msgs : [];
    const f1 = G.friends.by('brother');
    const f2 = G.friends.by('planner');
    if (f1) {
      const t = G.friends.thread(f1.id);
      t.length = 0;
      t.push(
        { m: 0, t: { gu: 'ચાલ, કોર્નવોલ મોલ બાજુ આવીએ છીએ!', en: 'Headed over to Cornwall Centre right now!' }, h: 13.2, d: s.d, u: 1 },
        { m: 1, t: { gu: 'ઓકે ભાઈ, ચા પીને નીકળું છું.', en: 'On my way after grabbing chai.' }, h: 13.25, d: s.d, u: 0 },
        { m: 0, t: { gu: '−30° છે, જાડો કોટ પહેરજે!', en: 'It is -30 out, grab the heavy parka!' }, h: 13.3, d: s.d, u: 1 },
      );
    }
    if (f2) {
      const t = G.friends.thread(f2.id);
      t.length = 0;
      t.push({ m: 0, t: { gu: 'આ મહિનાનું ભાડું $420 યાદ છે ને?', en: 'Reminder: $420 rent is due soon.' }, h: 11.4, d: s.d, u: 1 });
    }
    const c = G.deliverCar('m5');
    c.mine = 1; G.homeCar = c;
    c.x = G.player.x + 5; c.z = G.player.z + 5;
    G.set.lang = 'en';
    G.hud.setLang?.('en');
    G.hud.money?.();
  });

  const setScene = async (season, kind, hour) => {
    await page.evaluate(({ season, kind, hour }) => {
      G.set.season = season;
      G.sky.setSeason(season, true);
      G.sky.kind = kind;
      G.sky.time = hour;
      G.sky.update?.(0.016, G.player);
      G.phone.close?.();
    }, { season, kind, hour });
    // Let a few frames settle so sky/exposure/snow/lighting update fully
    await page.waitForTimeout(1200);
  };

  const openPhone = async (app = null, arg = null) => {
    await page.evaluate(({ app, arg }) => {
      G.phone.close?.();
      G.phone.open(app);
      if (arg !== null) { G.phone.arg = arg; G.phone.render(); }
    }, { app, arg });
    await page.waitForTimeout(1150);
  };

  const waitVehicles = async (maxMs = 12000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) {
      const ready = await page.evaluate(() => {
        const imgs = [...document.querySelectorAll('#phone img[data-veh]')];
        if (!imgs.length) return true;
        return imgs.slice(0, Math.min(4, imgs.length)).every(i => i.classList.contains('ready'));
      });
      if (ready) break;
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(300);
  };

  const waitFaces = async (maxMs = 12000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs) {
      const ready = await page.evaluate(() => {
        const avs = [...document.querySelectorAll('#phone .av[data-face]')];
        if (!avs.length) return true;
        return avs.every(a => a.classList.contains('has-face'));
      });
      if (ready) break;
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(250);
  };

  const snap = async (name, cropPhone = false) => {
    const p = `${out}/${name}.png`;
    if (cropPhone) {
      const loc = page.locator('#phone');
      await loc.screenshot({ path: p });
    } else {
      await page.screenshot({ path: p });
    }
    console.log('saved', p);
  };

  // Pre-warm character portraits by opening msgs briefly so Home map tile & Messages both show real faces!
  await openPhone('msgs', null);
  await waitFaces(14000);
  await page.evaluate(() => G.phone.close());

  // 1. HOME in 3 situations (snowy day, night, summer)
  await setScene('winter', 'snow', 13.5);
  await openPhone(null);
  await waitVehicles(10000);
  await snap('home-snow-1470', false);
  await snap('home-snow-crop', true);

  await setScene('winter', 'clear', 22.2);
  await openPhone(null);
  await waitVehicles(6000);
  await snap('home-night-1470', false);
  await snap('home-night-crop', true);

  await setScene('summer', 'sunny', 15.5);
  await openPhone(null);
  await waitVehicles(6000);
  await snap('home-summer-1470', false);
  await snap('home-summer-crop', true);

  // Return to crisp snowy day for the 5 apps
  await setScene('winter', 'snow', 13.5);

  // 2. MESSAGES (list + thread)
  await openPhone('msgs', null);
  await waitFaces(8000);
  await snap('app-msgs-list-crop', true);
  await openPhone('msgs', 'brother');
  await waitFaces(4000);
  await snap('app-msgs-thread-crop', true);

  // 3. BANK (RBC takeover)
  await openPhone('bank', null);
  await snap('app-bank-crop', true);
  await openPhone('bank', 'rbc');
  await snap('app-bank-acct-crop', true);

  // 4. UBER (map picker + choose ride with 3D car & big price)
  await openPhone('ride', null);
  await page.waitForTimeout(500);
  await snap('app-uber-pick-crop', true);
  await page.evaluate(() => {
    const places = G.uber.places();
    const target = places.find(p => p.id !== 'pin' && G.uber.quote(p)?.len > 150) || places[1] || places[0];
    G.phone.arg = `go/${target.id}`;
    G.phone.render();
  });
  await waitVehicles(10000);
  await page.waitForTimeout(450);
  await snap('app-uber-go-crop', true);

  // 5. DOORDASH (real food photos)
  await openPhone('eats', null);
  await page.waitForTimeout(700);
  await snap('app-eats-crop', true);

  // 6. GARAGE / SGI (real 3D car renders on colour grounds)
  await openPhone('garage', null);
  await waitVehicles(16000);
  await page.waitForTimeout(500);
  await snap('app-garage-crop', true);

  // 6b. EVERY OTHER APP: opens, has a visible Home button, and Home really goes home
  for (const app of ['calls', 'face', 'showroom', 'tune', 'race', 'jobs', 'homes', 'invest', 'compute', 'mapp', 'radio', 'news', 'bills', 'find', 'street', 'air', 'crew', 'ai', 'missions', 'learn', 'multi', 'me', 'set', 'eats', 'garage', 'bank', 'ride', 'msgs']) {
    await openPhone(null, null);
    await page.evaluate(a => G.phone.do('app', [a]), app);
    await page.waitForTimeout(700);
    if (!await page.evaluate(() => !!document.querySelector('#phone .ph:not(.in-home)'))) { console.log('nav', app, 'opens its own screen'); continue; }
    const seen = await page.evaluate(() => {
      const b = document.querySelector('#phone .nav .bar'); if (!b) return 'none';
      const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return b.contains(t) && r.width > 80 ? 'ok' : 'covered';
    });
    if (process.env.APPS) await snap('x-' + app, true);
    const got = seen === 'ok' ? await page.click('#phone .nav .bar', { timeout: 3000 }).then(() => page.evaluate(() => !!document.querySelector('#phone .ph.in-home') ? 'home' : 'not home')) : '-';
    console.log('nav', app, seen, got);
  }

  await page.evaluate(() => { const s = G.life.s; s.cars = ['m5', 'rs6', 'sedan']; G.set.wall = 'laferrari'; });
  await openPhone(null); await waitVehicles(); await page.waitForTimeout(900); await snap('home-laferrari-crop', true);
  await page.evaluate(() => { G.set.wall = 'tokyo'; }); await openPhone(null); await page.waitForTimeout(1100); await snap('home-tokyo-crop', true);
  await openPhone('garage'); await page.waitForTimeout(1300); await snap('garage-tokyo-crop', true);
  await page.evaluate(() => document.querySelector('[data-sg="1"]').click()); await page.waitForTimeout(900); await snap('garage-2-crop', true);
  await page.evaluate(() => { document.querySelector('#phone .scr').scrollTop = 520; }); await page.waitForTimeout(500); await snap('garage-sale-crop', true);
  await openPhone('set'); await page.waitForTimeout(1100); await snap('settings-crop', true);

  // 7. GUJARATI (home + bank)
  await page.evaluate(() => { G.set.lang = 'gu'; G.hud.setLang?.('gu'); G.hud.money?.(); });
  await openPhone(null);
  await waitVehicles(6000);
  await snap('home-gu-crop', true);
  await openPhone('bank', null);
  await snap('app-bank-gu-crop', true);

  // Reset to English for touch layouts
  await page.evaluate(() => { G.set.lang = 'en'; G.hud.setLang?.('en'); document.body.classList.add('touch'); });

  // 8. MOBILE PORTRAIT 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  await openPhone(null);
  await waitVehicles(6000);
  await snap('home-390x844', false);
  await openPhone('msgs', 'brother');
  await waitFaces(4000);
  await snap('msgs-390x844', false);

  // 9. MOBILE LANDSCAPE 844x390
  await page.setViewportSize({ width: 844, height: 390 });
  await openPhone(null);
  await waitVehicles(6000);
  await snap('home-844x390', false);
  await openPhone('msgs', 'brother');
  await waitFaces(4000);
  await snap('msgs-844x390', false);

  console.log('console/page errors:', errors.size ? [...errors] : 'none');
} finally {
  await browser?.close();
  await server?.close();
}
