import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('shots', { recursive: true });

const U = process.env.U || 'http://localhost:5302';
const Q = process.env.Q || 'high';
const T = process.argv[2] || 'base';
const only = process.argv[3] ? process.argv[3].split(',') : null;

const b = await chromium.launch({
  args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist'],
});
const cx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const p = await cx.newPage();
const er = new Set();
p.on('console', m => {
  if (['error'].includes(m.type())) er.add('error: ' + m.text().slice(0, 900));
});
p.on('pageerror', e => er.add('PE ' + e.stack?.slice(0, 600)));
await p.addInitScript(() => {
  Object.defineProperty(window, 'speechSynthesis', { value: undefined });
});

await p.goto(`${U}/?q=${Q}`);
await p.waitForSelector('.sheet.main', { timeout: 120000 });
await p.waitForTimeout(400);
await p.click('.menu .go');
await p.waitForTimeout(1200);
await p.evaluate(() => {
  G.adm.god = true;
  G.adm.stop = true;
  document.body.insertAdjacentHTML('beforeend', '<style>#ui>*,#ui{opacity:0!important}</style>');
});

// [name, at ([x,z,dyaw] | {x,z,yaw,cp,y}), time, weather]
const VIEWS = [
  ['down', [0, 0, 0.12], 14.0, 'clear'],
  ['house', [-1500, 900, 0.35], 15.2, 'clear'],
  ['shops', [-700, 300, 0.5], 13.0, 'clear'],
  ['park', [40, 100, 0.1], 14.5, 'clear'],
  ['prairie', { x: -2450, z: -1400, yaw: -2.2, cp: 0.04 }, 14.2, 'clear'],
  ['golden', [300, -1200, 0.15], 16.5, 'clear'],
  ['night', [0, 0, 0.12], 20.5, 'clear'],
  ['snow', [0, 0, 0.2], 12.5, 'snow'],
];

const results = [];
for (const [n, at, t, w] of VIEWS) {
  if (only && !only.includes(n)) continue;
  await p.evaluate(([at, t, w]) => {
    G.adm.stop = true;
    G.stopT = t;
    G.sky.time = t;
    G.sky.set(w, true);
    G.sky.envT = 0;
    G.sky.apply(0, G.player, true);
    const P = G.player;
    if (Array.isArray(at)) {
      const q = G.roads.near(at[0], at[1], e => e.c <= 3, 4);
      const dx = q.e.p[2] - q.e.p[0], dz = q.e.p[3] - q.e.p[1], l = Math.hypot(dx, dz) || 1;
      P.x = q.x + dz / l * (q.e.w / 2 + 1.4);
      P.z = q.z - dx / l * (q.e.w / 2 + 1.4);
      P.y = 0;
      P.yaw = G.cy = Math.atan2(dx, dz) + at[2];
      G.cp = 0.03;
    } else if (at) {
      P.x = at.x;
      P.z = at.z;
      P.y = at.y || 0;
      P.yaw = G.cy = at.yaw ?? 0;
      G.cp = at.cp ?? 0.03;
    }
    P.vx = P.vz = 0;
  }, [at, t, w]);
  await p.waitForTimeout(1800);
  // Let city tile queue flush a bit so streamed tiles are built
  await p.evaluate(() => {
    for (let i = 0; i < 40; i++) G.city.update(G.player.x, G.player.z, 2);
    G.props.update(G.player.x, G.player.z, 0.016);
  });
  await p.waitForTimeout(600);
  const stats = await p.evaluate(async () => {
    let f = 0, t0 = performance.now();
    await new Promise(r => {
      const tick = () => {
        f++;
        performance.now() - t0 < 800 ? requestAnimationFrame(tick) : r();
      };
      requestAnimationFrame(tick);
    });
    const fps = Math.round(f / ((performance.now() - t0) / 1000));
    return { fps, tris: G.r.info.render.triangles, calls: G.r.info.render.calls };
  });
  results.push(`${n}:${stats.fps}fps/${stats.tris}t/${stats.calls}c`);
  await p.screenshot({ path: `shots/r_${T}_${n}.jpg`, quality: 86, type: 'jpeg' });
}

console.log(`[${T}|${Q}] ${results.join('  ')}`);
if (er.size) console.log([...er].slice(0, 12).join('\n'));
await b.close();
