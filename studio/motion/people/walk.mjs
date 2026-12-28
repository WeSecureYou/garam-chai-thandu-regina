// A scripted walk for play.mjs: the player walks, stops, turns, crosses a kerb and sprints while a side camera holds him.
// Writes slide per step (cm) and, with OUT=<dir>, a strip of frames. usage:
//   sh studio/mac.sh env OUT=<dir> node ~/.t3/garam-tools/speed/play.mjs <abs dist> <abs path of this file> d
import fs from 'node:fs';
import path from 'node:path';
export default async ({ page, E, wait }) => {
  const OUT = process.env.OUT, only = process.env.ONLY;
  await E(() => {
    G.dial.god = G.dial.fed = true; G.dial.stop = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.scenes.t = 1e9;
    G.set.season = 'summer'; G.seasons(1); G.sky.force('sunny'); G.sky.time = 13;
    // a long straight pavement beside a quiet street
    let best; for (const e of G.M.edges) { if (e.c !== 3 || e.len < 90 || e.p.length !== 4) continue; const d = Math.hypot(e.p[0], e.p[1]); if (!best || d < best.d) best = { e, d }; }
    const p = best.e.p, dx = p[2] - p[0], dz = p[3] - p[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, nx = -uz, nz = ux, o = Math.min(1.6, best.e.w / 2 - 1);
    window.W = { ux, uz, nx, nz, kerb: best.e.w / 2, o, x: p[0] + ux * 30 + nx * o, z: p[1] + uz * 30 + nz * o, yaw: Math.atan2(ux, uz), side: 1 };
    window.put = (yaw = W.yaw, x = W.x, z = W.z) => { const P = G.player; P.x = x; P.z = z; P.y = P.vx = P.vz = 0; P.yaw = yaw; G.cy = yaw; };
    put();
    const cam = G.camera.bind(G);
    window.VIEW = { d: 3.4, h: 1.15, side: -1, front: 0 };
    G.camera = dt => { cam(dt); if (!window.VIEW) return; const P = G.player, v = VIEW; G.cam.position.set(P.x + W.nx * v.d * v.side + W.ux * v.front, v.h, P.z + W.nz * v.d * v.side + W.uz * v.front); G.cam.lookAt(P.x, .85, P.z); if (G.cam.fov !== 40) { G.cam.fov = 40; G.cam.updateProjectionMatrix(); } };
    // nobody else in the way
    G.peds.update = () => {}; G.traffic.update = () => {}; for (const c of G.traffic.cars) { c.x = c.z = 1e5; c.v.group.position.set(1e5, 0, 1e5); } for (let i = G.peds.list.length - 1; i >= 0; i--) G.peds.remove(i);
    document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(canvas){opacity:0!important}</style>');
  });
  await wait(2500);
  // the movement keys are camera-relative: hold the camera's heading still so "up" is along the pavement
  await E(() => { window.LOG = []; window.HOLD = W.yaw; const f = () => { if (HOLD !== null) G.cy = HOLD; const a = G.me._avatar; if (a) { const g = G.me.group, row = { t: performance.now(), s: window.SEG, x: g.position.x, z: g.position.z, st: G.anim, feet: [] }; for (const s of ['L', 'R']) { const toe = a.bones.get(`Bip01_${s}_Toe0`), m = toe.matrixWorld.elements; row.feet.push([m[12], m[13], m[14]]); } if (window.SEG) LOG.push(row); } requestAnimationFrame(f); }; requestAnimationFrame(f); });
  let filming = false;
  const film = async (name, ms, every = 110) => { if (!filming || only && !name.startsWith(only)) return wait(ms); const t0 = Date.now(); let i = 0; while (Date.now() - t0 < ms) { const f = path.join(OUT, `${name}-${String(i++).padStart(2, '0')}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 80, clip: { x: 480, y: 130, width: 400, height: 520 } }); await wait(every); } };
  const seg = n => E(n => { window.SEG = n; }, n), key = (k, down) => down ? page.keyboard.down(k) : page.keyboard.up(k);
  const run = async () => {
  await E(() => { put(); LOG.length = 0; VIEW = { d: 3.4, h: 1.15, side: -1, front: 0 }; HOLD = W.yaw; }); await wait(700);
  await seg('stand'); await film('a-stand', 900, 250);
  await seg('start-jog'); await key('KeyW', 1); await film('b-start', 1100, 60); await seg('jog'); await wait(900); await film('c-jog', 900, 50);
  await seg('stop'); await key('KeyW', 0); await film('d-stop', 1200, 60);
  await seg('turn'); await E(() => { let n = 0; const P = G.player, from = P.yaw; const f = () => { P.yaw = from + Math.min(1, n++ / 40) * Math.PI; if (n <= 40) requestAnimationFrame(f); }; f(); }); await film('e-turn', 1600, 90);
  // a slow walk, as with a stick pushed a third of the way
  await E(() => { put(); G._axes = G.axes; G.axes = () => [0, .5]; }); await seg(null); await wait(700); await seg('walk'); await film('f-walk', 1700, 80); await E(() => { G.axes = G._axes; });
  await seg('sprint'); await E(() => put()); await key('ShiftLeft', 1); await key('KeyW', 1); await wait(900); await film('g-sprint', 800, 40); await key('KeyW', 0); await key('ShiftLeft', 0); await seg('sprint-stop'); await wait(1500);
  // across the kerb: from the road on to the pavement
  await E(() => { const o = W.kerb - W.o - 1.3; put(Math.atan2(W.nx, W.nz), W.x + W.nx * o, W.z + W.nz * o); window.HOLD = Math.atan2(W.nx, W.nz); VIEW = { d: 2.2, h: 1.0, side: -1, front: -2.6 }; G._axes = G.axes; G.axes = () => [0, .5]; });
  await seg('kerb'); await film('h-kerb', 2000, 70); await E(() => { G.axes = G._axes; }); await seg(null);
  };
  await run();
  const log = await E(() => LOG.slice());
  if (OUT) { filming = true; await run(); }
  if (OUT) fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify(log));
  // slide: how far the ball of a foot travels over the ground while it is down, per step
  const by = {};
  for (let i = 0; i < 2; i++) {
    let lo = Infinity; for (const r of log) lo = Math.min(lo, r.feet[i][1]);
    let c = null;
    const end = () => { if (c && c.n >= 3) (by[c.s] ||= []).push(c.d * 100); c = null; };
    for (const r of log) {
      const [x, y, z] = r.feet[i];
      if (y > lo + .035) { end(); continue; }
      if (c && c.s !== r.s) end();
      if (!c) c = { s: r.s, x, z, d: 0, n: 1 }; else { c.d += Math.hypot(x - c.x, z - c.z); c.x = x; c.z = z; c.n++; }
    }
    end();
  }
  const all = Object.values(by).flat().sort((a, b) => a - b);
  console.log('slide cm per step (median / worst):', Object.entries(by).map(([k, v]) => { v.sort((a, b) => a - b); return `${k} ${v[v.length >> 1].toFixed(1)}/${v.at(-1).toFixed(1)} (${v.length})`; }).join(' · '));
  console.log('all steps: median', all[all.length >> 1]?.toFixed(2), 'mean', (all.reduce((a, b) => a + b, 0) / all.length).toFixed(2), 'p90', all[all.length * .9 | 0]?.toFixed(1), 'n', all.length);
};
