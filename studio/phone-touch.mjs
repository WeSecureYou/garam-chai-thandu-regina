// The phone on a real handset shape with a notch: every icon on every page position must be the thing under the finger.
// usage: sh studio/mac.sh node studio/phone-touch.mjs [tag]
import { chromium } from 'playwright'; import { mkdirSync } from 'node:fs'; import { createServer } from 'vite';
const out = `shots/studio/${process.argv[2] || 'touch'}`; mkdirSync(out, { recursive: true });
const sv = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' }); let b, bad = 0;
try {
  await sv.listen(); b = await chromium.launch({ headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
  const p = await (await b.newContext({ viewport: { width: 956, height: 440 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
  p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message); });
  await p.goto(sv.resolvedUrls.local[0] + '?q=low'); await p.waitForSelector('.sheet.main', { timeout: 120000 });
  await p.evaluate(() => { G.set.lang = 'en'; G.own = 1; G.hud.close(); G.play(); }); await p.waitForTimeout(1500);
  for (const [n, w, h, s] of [['pro-land', 956, 440, [62, 62, 0, 21]], ['se-land', 667, 375, [0, 0, 0, 0]], ['pro-port', 440, 956, [0, 0, 62, 34]], ['se-port', 375, 667, [0, 0, 0, 0]]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.evaluate(s => { ['--sl', '--sr', '--st', '--sb'].forEach((k, i) => { document.documentElement.style.setProperty(k, s[i] + 'px'); document.body.style.setProperty(k, s[i] + 'px'); }); G.phone.close(); G.phone.open(null); }, s); await p.waitForTimeout(1300);
    await p.screenshot({ path: `${out}/${n}-top.png` });
    const miss = await p.evaluate(async () => { const pg = document.querySelector('#phone .pg'), m = []; for (const a of document.querySelectorAll('#phone .ap, #phone .lt')) { if (a.closest('.pg')) a.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 30)); const r = a.getBoundingClientRect(); for (const fx of [.2, .5, .8]) { const t = document.elementFromPoint(r.x + r.width * fx, r.y + r.height * .4); if (!a.contains(t)) { m.push(a.dataset.a + '@' + fx + '<' + (t?.className || t?.tagName)); break; } } } pg.scrollTop = 1e6; return m; });
    await p.waitForTimeout(300); await p.screenshot({ path: `${out}/${n}-end.png` }); if (miss.length) bad++; console.log(n, miss.length ? 'NOT TAPPABLE ' + miss.join(' ') : 'every icon and tile tappable');
    for (const a of ['garage', 'msgs', 'set', 'bank', 'ride']) { await p.evaluate(a => { G.phone.open(null); G.phone.do('app', [a]); }, a); await p.waitForTimeout(700); const ok = await p.evaluate(() => { const q = document.querySelector('#phone .nav .bar'), r = q.getBoundingClientRect(); return q.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) && r.bottom <= innerHeight; }); if (!ok) { bad++; console.log(n, a, 'HOME BUTTON HIDDEN'); } if (n === 'pro-land') await p.screenshot({ path: `${out}/${n}-${a}.png` }); }
  }
} finally { await b?.close(); await sv.close(); } process.exit(bad ? 1 : 0);
