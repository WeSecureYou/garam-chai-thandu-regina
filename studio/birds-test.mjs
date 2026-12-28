// Birds: does one ever appear out of nothing? Walks, turns and drives, and looks at every bird in every frame.
// "pop" = a bird that was not within 4 m of there the frame before, in the picture, with its size on screen in pixels.
// Works on builds from before src/birds.js too. usage: sh studio/mac.sh node <play.mjs> <dist> studio/birds-test.mjs d
import path from 'node:path';
export default async ({ page, E, wait }) => {
  const OUT = process.env.OUT || 'studio/water', K = page.keyboard; let bad = 0; const say = (ok, n, v) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', n, JSON.stringify(v)); };
  const shot = n => page.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 82 });
  await page.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas.main)){opacity:0!important}' });
  await E(() => {
    G.missions.cur = null; G.sky.force('sunny'); G.sky.time = 13; const C = G.props.clutter, B = C.birds?.flocks ? C.birds : null; window.B = B;
    window.list = () => { const o = []; if (B) { for (const f of B.flocks) if (f.st !== 'none') for (const b of f.birds) if (b.on) o.push([f.i * 10 + b.k, b.x, b.y, b.z, f.kind, b.st]); } else { (C.gbData || []).forEach((b, i) => { if (b.active) o.push([i, b.x, b.y, b.z, b.kind, b.st]); }); } return o; };
    window.LEN = { goose: 1.62, duck: .9, gull: 1.2, crow: .95, magpie: .58, pigeon: .66 };
    window.watch = () => { window.pops = []; window.seen = {}; window.last = new Map(list().map(b => [b[0], b])); window.skip = 2; };
    const f = G.frame.bind(G), v = G.cam.position.clone(); watch();
    G.frame = dt => { f(dt); const c = G.cam, now = new Map(); for (const b of list()) { now.set(b[0], b); const o = last.get(b[0]), d = Math.hypot(b[1] - c.position.x, b[2] - c.position.y, b[3] - c.position.z); seen[b[4]] = (seen[b[4]] || 0) + 1; if (o && o[4] === b[4] && Math.hypot(o[1] - b[1], o[3] - b[3]) < 4) continue; v.set(b[1], b[2] + .2, b[3]).project(c); const on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, w = d > 1 ? G.walls.ray(c.position.x, c.position.z, (b[1] - c.position.x) / d, (b[3] - c.position.z) / d, d) < d - 2 : false; pops.push({ k: b[4], d: Math.round(d), px: +(LEN[b[4]] / d / Math.tan(c.fov * Math.PI / 360) * innerHeight / 2).toFixed(1), on, w, fly: b[5] === 1 ? 1 : 0 }); } last = now; if (skip-- > 0) pops.length = 0; };
    window.go = (x, z, yaw) => { const P = G.player; if (P.car) G.exit(true); P.x = x; P.z = z; P.y = 0; P.vx = P.vz = 0; P.yaw = G.cy = yaw; G.cp = .1; };
    window.ride = (x, z) => { const q = G.roads.near(x, z, e => e.main), s = q.e, c = G.deliverCar('rs6'), P = G.player; c.keep = true; c.x = q.x; c.z = q.z; const n = G.roads.near(q.x + 3, q.z + 3, e => e === s); c.yaw = Math.atan2(n.x - q.x, n.z - q.z); P.x = c.x; P.z = c.z; G.getIn(c); };
  });
  const R = async n => { const r = await E(() => ({ seen, pops })); const v = r.pops.filter(p => p.on && !p.w), near = v.filter(p => p.px > 4); console.log(`  ${n}: ${r.pops.length} birds came, ${v.length} in the picture, ${near.length} over 4 px wide; nearest ${v.length ? Math.min(...v.map(p => p.d)) : '-'} m, biggest ${v.length ? Math.max(...v.map(p => p.px)) : '-'} px; kinds ${Object.keys(r.seen)}`); near.slice(0, 4).forEach(p => console.log('     ' + JSON.stringify(p))); return { near, r }; };
  for (const S of (process.env.SEASONS || 'summer,winter').split(',')) {
    await E(s => { G.set.season = s; G.seasons(true); G.sky.force('sunny'); G.sky.time = 13; }, S);
    for (const [n, x, z, yaw] of [['lake', -164, 1160, 0], ['town', ...await E(() => { const p = G.places.victoriapark; return [p.x, p.z, p.yaw]; })], ['houses', ...await E(() => { const p = G.places.start; return [p.x + 700, p.z + 900, 0]; })]]) {
      await E(a => go(...a), [x, z, yaw]); await wait(4500); await E(() => { watch(); }); await K.down('w'); await K.down('Shift');
      for (let i = 0; i < 12; i++) { await wait(900); await E(i => { G.cy += i % 3 === 2 ? 1.5 : .25; }, i); } await K.up('w'); await K.up('Shift'); await shot(`birds-${S}-${n}`); const a = await R(`${S} ${n} on foot`); say(!a.near.length, `${S} ${n}: none out of nothing`, a.near.length);
      if (S === 'summer' && n === 'lake' && await E(() => !!B)) say(Object.keys(a.r.seen).some(q => ['goose', 'duck', 'gull'].includes(q)), 'lake birds at the lake', Object.keys(a.r.seen));
      if (S === 'winter') { const k = Object.keys(a.r.seen); say(!k.some(q => ['goose', 'duck', 'gull'].includes(q)), 'winter: only birds that stay', k); }
    }
    await E(() => { const p = G.places.victoriapark; go(p.x, p.z, 0); ride(p.x, p.z); }); await wait(2500); await E(() => watch()); await K.down('w'); await wait(14000); await K.up('w'); const c = await R(`${S} car`); say(!c.near.length, `${S} car: none out of nothing`, c.near.length); await E(() => G.exit(true));
  }
  // the nearest flock, close up, and what it does when you walk into it (only where birds are a module)
  if (await E(() => !!B)) {
    await E(() => { G.set.season = 'summer'; G.seasons(true); go(-164, 1160, 0); }); await wait(6000);
    for (let i = 0; i < 40 && !(await E(() => B.flocks.some(f => f.st === 'down'))); i++) await wait(500);
    const k = await E(() => { const f = B.flocks.filter(f => f.st === 'down').sort((a, b) => Math.hypot(a.x - G.player.x, a.z - G.player.z) - Math.hypot(b.x - G.player.x, b.z - G.player.z))[0]; if (!f) return null; window.F = f; let a = 0; for (let i = 0; i < 16; i++) { a = i * .39; if (!G.water.depth(f.x + Math.sin(a) * 13, f.z + Math.cos(a) * 13)) break; } go(f.x + Math.sin(a) * 13, f.z + Math.cos(a) * 13, a + Math.PI); return f.kind; }); say(!!k, 'a flock at the lake', k); await wait(1500); await shot('birds-flock'); await K.down('w'); say(await (async () => { for (let i = 0; i < 40; i++) { if (await E(() => F.birds.some(b => b.on && b.st === 1))) return true; await wait(150); } return false; })(), 'it goes up when you come close', k); await K.up('w'); await wait(700); await shot('birds-up'); await wait(1300); await shot('birds-away');
  }
  // every kind close up, on the ground and in the air
  if (await E(() => !!B)) {
    await E(() => { G.set.season = 'summer'; G.seasons(true); go(-164, 1150, 0); B.bird = (f => function (b, F, K, dt, x, z) { return b.held ? (b.dy = 0, this.e.set(b.p || 0, b.yaw, 0, 'YXZ')) : f.call(this, b, F, K, dt, x, z); })(B.bird); const cam = G.camera.bind(G); G.camera = dt => { cam(dt); if (window.VIEW) { G.cam.position.set(...VIEW[0]); G.cam.lookAt(...VIEW[1]); G.cam.fov = 40; G.cam.updateProjectionMatrix(); } }; }); await wait(1500);
    for (const k of ['goose', 'duck', 'gull', 'crow', 'magpie', 'pigeon']) for (const up of [0, 1]) {
      await E(([k, up]) => { const P = G.player, X = P.x + 6, Z = P.z, L = LEN[k]; for (const f of B.flocks) f.st = 'none', f.wait = 99; const f = B.flocks[0]; f.kind = k; f.st = up ? 'away' : 'down'; f.x = X; f.z = Z; f.wet = false; f.birds.forEach((b, i) => { b.on = i < 3 ? 1 : 0; b.held = 1; b.st = up ? 1 : 0; b.x = X + (i - 1) * L * (up ? 1.5 : .8); b.z = Z + (i % 2) * .3; b.y = up ? 2 : 0; b.yaw = [1.5, .5, 2.8][i]; }); window.VIEW = up ? [[X, 2.6, Z + 2.6 + L * 2], [X, 2, Z]] : [[X, .35 + L * .5, Z + .8 + L * 1.7], [X, L * .25, Z]]; }, [k, up]); await wait(450); await shot('kind-' + k + (up ? '-fly' : ''));
    } await E(() => { VIEW = null; for (const f of B.flocks) for (const b of f.birds) b.held = 0; });
  }
  console.log(bad ? bad + ' BAD' : 'BIRDS OK');
};
