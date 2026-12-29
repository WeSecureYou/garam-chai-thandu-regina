// On foot in the lake: wading by depth, every stroke as a strip, out of air, a car. Pictures go to $OUT (or studio/water/).
// ice: the frozen lake carries a person, thin ice cracks and gives, out of the hole again, a car goes through.
// usage: PART=wade,strip,air,car,ice sh studio/mac.sh node <play.mjs> <dist> studio/swim-test.mjs d
import path from 'node:path';
export default async ({ page, E, wait }) => {
  const OUT = process.env.OUT || 'studio/water', PART = (process.env.PART || 'wade,strip,air,car').split(','); let bad = 0;
  const say = (ok, name, v) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', name, JSON.stringify(v)); }, K = page.keyboard;
  const shot = (n, clip) => page.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 82, ...(clip ? { clip } : {}) });
  const until = async (f, ms) => { for (let t = 0; t < ms; t += 120) { if (await E(f)) return true; await wait(120); } return false; };
  await page.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas.main)):not(#water-breath):not(#underwater){opacity:0!important}' });
  await E(() => {
    G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('sunny'); G.sky.time = 13.5; G.traffic.cars.length = 0;
    window.L = { x: -164.45, z: 1168.2, ux: -.0653, uz: .9979 };
    window.stand = d => { const P = G.player; if (P.car) G.exit(true); P.x = L.x + L.ux * d; P.z = L.z + L.uz * d; P.vx = P.vz = 0; P.yaw = G.cy = Math.atan2(L.ux, L.uz); G.cp = .16; };
    window.st = () => { const P = G.player, W = G.water, d = W.depth(P.x, P.z); return { in: +W.lake.shore.dist(P.x, P.z).toFixed(1), water: +Math.max(0, .14 - (W.swimming ? .02 - d * .82 : P.y)).toFixed(2), y: +P.y.toFixed(2), v: +Math.hypot(P.vx, P.vz).toFixed(2), m: W.weak || (W.swimming ? W.body.mode : W.inWater ? 'wade' : 'land'), dive: +W.dive.toFixed(2), air: +W.breath.toFixed(1), shown: document.getElementById('water-breath').style.display !== 'none', car: !!P.car, dying: !!G.dying, hp: Math.round(P.hp), warm: Math.round(P.warm) }; };
    // frames one at a time, and a camera at the side
    const f = G.frame.bind(G), cam = G.camera.bind(G); window.HOLD = 0; window.STEP = 0; window.V = null; G.frame = dt => { if (!HOLD) return f(dt); while (STEP > 0) { STEP--; f(1 / 60); } };
    G.camera = dt => { cam(dt); if (V) { const P = G.player, c = G.cam, s = Math.sin(P.yaw), k = Math.cos(P.yaw), h = P.y + .95; c.position.set(P.x - k * V.side + s * V.fwd, h + V.up, P.z + s * V.side + k * V.fwd); c.lookAt(P.x + s * .1, h + V.at, P.z + k * .1); c.fov = V.fov || 50; c.updateProjectionMatrix(); } };
  });
  await E(() => stand(-6)); await wait(5000);
  if (PART.includes('wade')) {
    await shot('wade-0-shore'); await E(() => stand(-.4)); await wait(1200); const s0 = await E(() => st()); say(s0.y === 0 && s0.m === 'land', 'standing on the shore does nothing', s0);
    await K.down('w'); const T = []; for (let i = 0; i < 60; i++) { const s = await E(() => st()); T.push(s); if (s.in > .8 && s.in < 1.3) await shot('wade-1-ankle'); else if (s.water > .5 && s.water < .62) await shot('wade-2-knee'); else if (s.water > .95 && s.water < 1.05) await shot('wade-3-waist'); if (s.m === 'breast') break; await wait(180); }
    await wait(1500); await shot('wade-4-swims'); T.push(await E(() => st())); await K.up('w');
    console.log('  shore  water  feet  speed'); for (const s of T) console.log('  ' + [s.in, s.water, s.y, s.v, s.m].join('  '));
    say(T.at(-1).m === 'breast', 'walks in and ends up swimming', T.at(-1)); say(T.every(s => s.m !== 'wade' || s.water < 1.45), 'feet on the bed until the chest', 0);
    await K.down('s'); say(await until(() => st().m === 'land', 25000), 'swims back and walks out', await E(() => st())); await K.up('s'); await wait(900); await shot('wade-5-out');
  }
  if (PART.includes('strip')) {
    const w = page.viewportSize(), clip = { x: w.width / 2 - 320, y: w.height / 2 - 200, width: 640, height: 400 };
    for (const [m, keys, per, set] of [['crawl', ['Shift', 'w'], 68], ['breast', ['w'], 100], ['tread', [], 97], ['under', ['w'], 90, 'dive'], ['down', ['q'], 60, 'down'], ['gasp', [], 70, 'gasp'], ['weary', [], 140, 'weary']]) {
      await E(() => { stand(26); G.cy = Math.atan2(L.ux, L.uz) + 1.4; G.player.yaw = G.cy; const W = G.water; W.weak = ''; W.breath = 20; W.dive = 0; W.vd = 0; V = null; }); await wait(700);
      if (set === 'dive') { await E(() => { G.cp = .16; }); await K.down('q'); await wait(1500); await K.up('q'); }
      if (set === 'gasp' || set === 'weary') await E(m => { G.water._spent(); if (m === 'weary') { G.water.weak = 'weary'; } G.water.weakT = -99; }, set);
      for (const k of keys) await K.down(k); if (set !== 'down') await wait(2200);
      say(await E(m => m === 'down' || (G.water.weak || G.water.body.mode) === m, m), 'stroke ' + m, await E(() => st())); await shot('play-' + m);
      for (const [v, V] of [['a', { side: 2.7, fwd: .2, up: .75, at: .05 }], ['b', { side: 2.7, fwd: .2, up: -.55, at: -.1 }]]) {
        await E(V => { window.V = V; HOLD = 1; STEP = 30; }, V); await wait(350);
        for (let i = 0; i < 8; i++) { await E(n => { STEP = n; }, Math.round(per / 8)); await until(() => STEP <= 0, 900); await wait(60); await shot(`s-${m}-${v}${i}`, clip); }
        await E(() => { HOLD = 0; });
      }
      for (const k of keys) await K.up(k); await E(() => { V = null; });
    }
  }
  if (PART.includes('air')) {
    await E(() => { stand(13); G.water.weak = ''; }); await wait(900); await K.down('q'); await wait(1500); await E(() => { G.water.breath = 1.2; }); const u = await E(() => st()); say(u.shown && u.dive > .5, 'breath shown under water', u); await shot('air-1-last');
    say(await until(() => st().m === 'gasp' && st().dive < .05, 6000), 'comes up coughing', await E(() => st())); await K.up('q'); await wait(500); await shot('air-2-cough'); say(!(await E(() => st().shown)), 'no breath shown above', 0);
    say(await until(() => st().m === 'weary', 7000), 'makes for the bank', await E(() => st())); await wait(1500); await shot('air-3-weary');
    say(await until(() => st().m === 'land', 45000), 'reaches the bank by itself', await E(() => st())); await wait(900); await shot('air-4-cold'); const e = await E(() => ({ ...st(), title: document.body.innerText.includes('Drowned'), inside: !!G.inside })); say(!e.dying && !e.title && !e.inside && e.hp > 50, 'no hospital', e);
    await K.down('w'); await K.down('Shift'); await wait(1200); say(await E(() => st().v < 3), 'weak at first', await E(() => st())); await wait(1000); await shot('air-5-walk'); await K.up('w'); await K.up('Shift');
  }
  if (PART.includes('car')) {
    await E(() => { window.put = (d, v) => { const c = G.deliverCar('rs6'), P = G.player; c.keep = true; c.x = L.x + L.ux * d; c.z = L.z + L.uz * d; c.yaw = Math.atan2(L.ux, L.uz); c.vx = L.ux * v; c.vz = L.uz * v; P.x = c.x; P.z = c.z; P.yaw = c.yaw; P.y = 0; G.getIn(c); window.C = c; }; G.water.chill = 0; stand(-25); }); await wait(3000);
    const cs = () => E(() => { const q = G.water.cars.get(C); return { ...st(), cy: +C.y.toFixed(2), nose: +C.pitch.toFixed(2), cabin: q && +q.s.cabin.toFixed(2), open: q?.open }; });
    await E(() => put(-14, 19)); say(await until(() => G.water.cars.has(C), 9000), 'car in the water', await cs()); await wait(1800); await shot('car-1-floats'); await K.press('f'); await wait(300); const h = await cs(); say(h.car && h.open === 1, 'door held shut, window down', h);
    say(await until(() => !G.player.car, 4000), 'out of the window', await cs()); await wait(700); await shot('car-2-out'); say(await E(() => G.water.swimming), 'swims', await cs());
    await E(() => stand(-25)); await wait(3500); await E(() => put(-14, 19)); await until(() => G.water.cars.has(C), 9000); const T = []; for (let i = 0; i < 90; i++) { T.push(await cs()); if (i === 12 || i === 24 || i === 40) await shot('car-3-' + i); if (!(await E(() => !!G.player.car))) break; await wait(500); }
    console.log(T.filter((q, i) => !(i % 4)).map(q => `  cy ${q.cy} nose ${q.nose} cabin ${q.cabin} air ${q.air} ${q.shown ? 'shown' : ''}`).join('\n'));
    say(!T.at(-1).car, 'out of air: leaves the car', T.at(-1)); await wait(1200); await shot('car-4-up'); say(await until(() => st().m === 'land', 60000), 'reaches the bank', await cs());
  }
  // somebody is in a hole while the ice breaks in more places than there are holes to draw: theirs must stay
  if (PART.includes('holes')) {
    await E(() => { G.set.season = 'winter'; G.seasons(true); stand(14); }); await wait(1500);
    await E(() => { const P = G.player; G.water.ice.open(P.x, P.z, 1.15); window.H0 = [P.x, P.z]; }); await wait(2500);
    const seen = () => E(() => { const P = G.player, W = G.water; return { in: !!W.ice.hole(P.x, P.z), swims: W.swimming, y: +P.y.toFixed(2), holes: W.ice.holes.length }; });
    const h0 = await seen(); say(h0.in && h0.swims, 'in a hole in the ice', h0);
    for (let i = 0; i < 7; i++) { await E(i => { const k = i - 3; G.water.ice.open(H0[0] + L.uz * k * 6, H0[1] - L.ux * k * 6 + 9, 1.15); }, i); await wait(300); }
    await wait(700); const h1 = await seen(); await shot('holes'); say(h1.in && h1.swims, 'still in it after seven more broke open', h1);
  }
  if (PART.includes('ice')) {
    await E(() => { G.set.season = 'winter'; G.seasons(true); G.sky.force('sunny'); G.sky.time = 13; stand(-6); window.I = G.water.ice; });
    say(await until(() => I.frozen, 9000), 'winter', 0); await wait(3500);
    const is = () => E(() => ({ ...st(), load: +I.load.toFixed(2), holes: I.holes.length, cy: window.C && +C.y.toFixed(2), afloat: !!window.C && G.water.cars.has(C) }));
    // where the ice is good, and where it is thin (u points out into the lake)
    const at = await E(() => { const sh = G.water.lake.shore, f = { good: null, thin: null, car: null }; for (let r = 0; r < 400; r += 2) for (let a = 0; a < 6.28; a += .15) { const x = L.x + Math.sin(a) * r, z = L.z + Math.cos(a) * r, s = sh.dist(x, z, 16), t = I.thick(x, z, s) * 100; if (s < 5 || G.occupied(x, z, 9)) continue; if (!f.good && t > 30) f.good = [x, z, t]; if (!f.car && s > 7 && t > 6 && t < 13) f.car = [x, z, t]; } for (const e of sh.edges) { if (f.thin) break; if (Math.hypot(e[0] - L.x, e[1] - L.z) > 1500) continue; const l = Math.hypot(e[2] - e[0], e[3] - e[1]); for (let q = 0; q < l && !f.thin; q += 1) for (const sd of [1, -1]) for (const o of [7, 8, 9, 10]) { const x = e[0] + (e[2] - e[0]) * q / l - (e[3] - e[1]) / l * o * sd, z = e[1] + (e[3] - e[1]) * q / l + (e[2] - e[0]) / l * o * sd, s = sh.dist(x, z, 16); if (s < 6.5 || I.thick(x, z, s) * 100 > 3.8 || G.occupied(x, z, 9)) continue; f.thin = [x, z, I.thick(x, z, s) * 100]; } } return f; }); console.log('  ice [x, z, cm]', JSON.stringify(at));
    await E(p => { stand(-6); const P = G.player; P.x = p[0]; P.z = p[1]; }, at.good); await K.down('w'); await wait(2500); await K.up('w'); const g = await is(); say(g.y === 0 && !g.holes && g.m === 'land', 'good ice carries a person', g); await shot('ice-0-walk');
    say(!!at.thin, 'there is ice too thin for a person', at.thin); if (at.thin) {
      await E(p => { const P = G.player; P.x = p[0]; P.z = p[1]; P.vx = P.vz = 0; G.cp = .3; }, at.thin); await wait(600); say(await until(() => I.load > .45, 6000), 'thin ice cracks first', await is()); await shot('ice-1-cracks');
      say(await until(() => G.water.swimming, 6000), 'then it gives', await is()); await wait(1300); await shot('ice-2-hole'); await K.down('w'); say(await until(() => st().m === 'land', 12000), 'out over the edge', await is()); await wait(500); await shot('ice-3-out'); await wait(1500); await K.up('w'); const o = await is(); say(!o.dying && o.y > -.05, 'stands on the ice, cold', o); await shot('ice-4-stands');
    }
    await E(p => { const c = G.deliverCar('rs6'), P = G.player; c.keep = true; c.x = p[0]; c.z = p[1]; c.vx = c.vz = 0; P.x = c.x; P.z = c.z; G.getIn(c); window.C = c; G.water.chill = 0; }, at.car); say(await until(() => I.load > .5, 8000), 'the ice cracks under a car that stands', await is()); await shot('ice-5-car-cracks');
    say(await until(() => G.water.cars.has(C), 8000), 'the car goes through', await is()); await wait(1500); await shot('ice-6-car'); await K.press('f'); say(await until(() => !G.player.car, 5000), 'out of the window', await is()); await wait(1500); await shot('ice-7-swim'); await K.down('w'); say(await until(() => st().m === 'land', 15000), 'and up on the ice', await is()); await K.up('w'); await wait(800); await shot('ice-8-out');
    await wait(9000); await shot('ice-9-later'); say(!(await is()).dying, 'nobody dies', await is());
  }
  console.log(bad ? bad + ' BAD' : 'SWIM OK');
};
