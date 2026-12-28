// Crashes in the real game, stepped a frame at a time so two builds can be laid side by side: head-on, side, rear, a pole and a
// parked car at 30, 60 and 100 km/h. Prints what each blow did and saves six moments of each (made into strips by crash-sheet.py).
// sh studio/mac.sh env TAG=after OUT=<folder> node ~/.t3/garam-tools/speed/play.mjs <dist> studio/motion/crash-test.mjs d
// CAR=m5 drives another car. LOOK=1 takes one picture of each, 1.5 s after the blow, from where a player looks at it, and one close by.
// KINDS picks some of them ("head pole"), KMH the speeds, NOHOSPITAL=1 leaves out the last check.
import path from 'node:path';
export default async ({ page, E, wait }) => {
  const V = process.env, tag = V.TAG || 'after', out = V.OUT || '.', kinds = (V.KINDS || 'head side rear pole parked').split(' '), speeds = (V.KMH || '30 60 100').split(' ').map(Number);
  const shot = n => page.screenshot({ path: path.join(out, `${tag}-${n}.jpg`), type: 'jpeg', quality: 80 });
  await E(() => {
    G.dial.god = false; G.dial.fed = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('clear'); G.sky.time = 14; G.camMode = 0; G.crime = () => {};
    let best = null; for (const e of G.M.edges) { if (e.c !== 2 && e.c !== 3 || e.len < 150 || e.p.length < 4) continue; const n = e.p.length / 2, dx = e.p[n * 2 - 2] - e.p[0], dz = e.p[n * 2 - 1] - e.p[1], straight = Math.hypot(dx, dz) / e.len; if (straight < .998) continue; const d = Math.hypot(e.p[0], e.p[1]); if (!best || Math.abs(d - 700) < best.d) best = { d: Math.abs(d - 700), e, yaw: Math.atan2(dx, dz), x: e.p[0], z: e.p[1] }; }
    window.R = best; window.spot = (s, o) => [R.x + Math.sin(R.yaw) * s + Math.cos(R.yaw) * o, R.z + Math.cos(R.yaw) * s - Math.sin(R.yaw) * o];
    const [x, z] = spot(60, 0); G.player.x = x; G.player.z = z; G.traffic.spawnAI = () => null; G.traffic.park = () => {}; for (const c of [...G.traffic.cars]) c.remove(); G.traffic.cars.length = 0; G.peds.spawn = () => null;
  });
  await wait(3500);
  await E(car => {
    const make = (id, s) => { const c = G.deliverCar(id); c.keep = true; const [x, z] = spot(s, 0); c.x = x; c.z = z; c.yaw = R.yaw; c.sync(0); return c; };
    window.C = make(car, 50); window.D = make('suv', 66); const [x, z] = spot(50, 0); G.player.x = x; G.player.z = z; G.getIn(C);
    // the pole of the pole test, a real post in the game's own grid
    const Mesh = Object.getPrototypeOf(G.wreck.m.constructor), stick = new Mesh(G.wreck.m.geometry.clone().scale(2.6, 120, 2), G.wreck.m.material); G.scene.add(stick);
    const post = [0, 0, .14]; window.POST = post; window.pole = (x, z) => { for (const L of G.props.posts.values()) { const i = L.indexOf(post); if (i >= 0) L.splice(i, 1); } if (x === undefined) { stick.visible = false; return; } stick.visible = true; stick.position.set(x, 2, z); post[0] = x; post[1] = z; const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); if (!G.props.posts.has(k)) G.props.posts.set(k, []); G.props.posts.get(k).push(post); };
  }, V.CAR || 'sedan');
  await wait(5000);
  await E(() => {
    window.requestAnimationFrame = () => 0; const cam = G.camera.bind(G); window.free = () => { G.camera = cam; };
    window.step = (n, keys = []) => { for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']) G.keys[k] = keys.includes(k); for (let i = 0; i < n; i++) { const t = performance.now(); G.frame(1 / 60); const ms = performance.now() - t; if (window.S) { if (ms > (S.slow || 0)) S.slow = ms; if (S.hit < 0 && ms > (S.calm || 0)) S.calm = ms; } watch?.(); } }; window.PRG = new Set(G.r.info.programs.map(p => p.cacheKey)); window.fresh = () => { const L = G.r.info.programs.filter(p => !PRG.has(p.cacheKey)); for (const p of L) PRG.add(p.cacheKey); return L.map(p => (p.name || p.type || '?') + ' ' + p.cacheKey.slice(0, 60).replace(/\s+/g, ' ')); };
    window.watch = null; const deg = v => (v * 57.2958).toFixed(0), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), I = c => c.spec.mass * (c.spec.length ** 2 + c.spec.width ** 2) / 12, ke = c => .5 * c.spec.mass * (c.vx * c.vx + c.vz * c.vz) + .5 * I(c) * c.yr * c.yr;
    const fix = c => { c.dmg = c.dead = 0; c.v.setDamage(0); c.knock = c.ds = c.burn = c.yr = c.steer = c.t = c.bp = c.bpv = c.bl = c.blv = 0; c.path = null; c.join = 0; c.ride?.forget(); };
    window.setup = (kind, kmh) => {
      const v = kmh / 3.6, A = C, B = D; fix(A); fix(B); const P = G.player; P.hp = 100; P.daze = P.limp = P.out = 0; if (P.car !== A) { P.x = A.x; P.z = A.z; G.getIn(A); G.entry.stop?.(G.me); if (G.me.group.parent !== A.v.group) A.v.group.add(G.me.group); }
      const put = (c, s, o, t, v) => { [c.x, c.z] = spot(s, o); c.yaw = R.yaw + t; c.vx = Math.sin(c.yaw) * v; c.vz = Math.cos(c.yaw) * v; }; pole(); B.mode = 'parked';
      const run = v * .2; // how far A comes in the lead-in
      const L = (A.spec.length + B.spec.length) / 2;
      if (kind === 'head') { put(A, 62 - L / 2 - run, 0, 0, v); put(B, 62 + L / 2 + run, .45, Math.PI, v); B.mode = 'loose'; B.path = null; }
      if (kind === 'side') { put(A, 62 - A.spec.length / 2 - B.spec.width / 2 - run, 0, 0, v); put(B, 62, 1.1, Math.PI / 2, 0); }
      if (kind === 'rear') { put(A, 62 - L / 2 - run, 0, 0, v); put(B, 62 + L / 2, .15, 0, 0); }
      if (kind === 'parked') { put(A, 62 - L / 2 - run, 0, 0, v); put(B, 62 + L / 2, -1.25, 0, 0); }
      if (kind === 'pole') { put(A, 62 - A.spec.length / 2 - run, 0, 0, v); put(B, 95, -8, 0, 0); const [x, z] = spot(62.1, .35); pole(x, z); }
      P.x = A.x; P.z = A.z; G.cy = A.yaw; const [cx, cz] = spot(62, 0), a = R.yaw + 2.25, far = kind === 'head' && kmh > 50 ? 11 : 9;
      G.camera = () => { G.cam.position.set(cx + Math.sin(a) * far, 2.9, cz + Math.cos(a) * far); G.cam.lookAt(cx, .5, cz); G.cam.fov = 46; G.cam.updateProjectionMatrix(); };
      const S = window.S = { E0: ke(A) + ke(B), v0: v, hit: -1, i: 0, sa: 0, sb: 0, ya: A.yaw, yb: B.yaw, b0: [B.x, B.z], peak: 0, va: [A.vx, A.vz] };
      window.watch = () => { S.i++; const dv = Math.hypot(A.vx - S.va[0], A.vz - S.va[1]); if (S.hit < 0 && dv > .12 * v) { S.hit = S.i; S.dv = dv; } S.va = [A.vx, A.vz]; if (S.hit > 0 && S.i === S.hit + 4) S.E1 = ke(A) + ke(B); S.sa += turn(S.ya, A.yaw); S.sb += turn(S.yb, B.yaw); S.ya = A.yaw; S.yb = B.yaw; if (S.hit > 0) S.peak = Math.max(S.peak, Math.abs(A.yr), Math.abs(B.yr)); };
    };
    window.tell = () => { const h = c => c.v.hurt ? `eng ${c.v.hurt.eng.toFixed(2)} bonnet ${c.v.hurt.bonnet.toFixed(2)} lamps ${c.v.hurt.lamps} glass ${c.v.hurt.glass} pull ${c.v.hurt.pull.toFixed(2)} wheels ${c.v.hurt.wheel.map(w => w.toFixed(2)).join('/')} crushed ${(c.v.squash || []).map(q => (q * 100).toFixed(0)).join('/')} cm` : 'no lasting damage';
      return `lost ${((S.dv || 0) * 3.6).toFixed(0)} km/h at the blow | movement energy left ${((S.E1 || 0) / S.E0 * 100).toFixed(0)} % | spin mine ${deg(S.sa)}, other ${deg(S.sb)} deg, peak ${S.peak.toFixed(1)} rad/s | other shoved ${Math.hypot(D.x - S.b0[0], D.z - S.b0[1]).toFixed(1)} m | health ${G.player.hp.toFixed(0)} | longest frame ${S.slow.toFixed(0)} ms, before the blow ${(S.calm || 0).toFixed(0)} | mine dmg ${C.dmg.toFixed(2)}${C.dead ? ' DEAD' : ''}: ${h(C)} | other: ${h(D)}`; };
  });
  for (const kind of kinds) for (const kmh of speeds) {
    await E(([k, v]) => setup(k, v), [kind, kmh]);
    if (V.LOOK) {
      await E(() => { for (let i = 0; i < 60 && S.hit < 0; i++) step(1); step(90); }); for (const [n, far, up, fov, side] of [['far', 6.6, 2.5, 50, .62], ['near', 4.1, 1.55, 46, .5]]) { await E(([far, up, fov, side]) => { G.camera = () => { const a = C.yaw + side; G.cam.position.set(C.x + Math.sin(a) * far, up, C.z + Math.cos(a) * far); G.cam.lookAt(C.x + Math.sin(C.yaw) * .9, .7, C.z + Math.cos(C.yaw) * .9); G.cam.fov = fov; G.cam.updateProjectionMatrix(); }; step(2); }, [far, up, fov, side]); await shot(`${V.CAR || 'sedan'}-${kind}-${kmh}-${n}`); }
      console.log(`${V.CAR || 'sedan'} ${kind} ${kmh} km/h: ` + await E(() => tell())); continue;
    }
    // six moments: just before, the blow, and 0.1, 0.4, 1.2 and 3 s after it
    await E(() => { step(6); }); await shot(`${kind}-${kmh}-0`);
    await E(() => { for (let i = 0; i < 40 && S.hit < 0; i++) step(1); step(1); }); await shot(`${kind}-${kmh}-1`);
    for (const [i, n] of [[2, 6], [3, 18], [4, 48], [5, 108]]) { await E(n => step(n), n); await shot(`${kind}-${kmh}-${i}`); }
    console.log(`${kind} ${kmh} km/h: ` + await E(() => tell())); const f = await E(() => fresh()); if (f.length) console.log(`   ${f.length} new shader programs: ` + f.join(' | '));
  }
  // CLOSE=1: the broken side from close by, what a friend would get told, whether a repair clears it, and shader programs made on the way
  if (V.CLOSE) {
    const n0 = await E(() => G.r.info.programs.length);
    for (const [kind, who, a, far] of [['head', 'C', .5, 4.6], ['rear', 'D', Math.PI - .5, 4.8], ['side', 'D', Math.PI / 2 + .3, 4.6]]) {
      await E(([k]) => { setup(k, 100); step(150); }, [kind]);
      const r = await E(([who, a, far]) => { const c = window[who]; if (who === 'D' && S.sb !== undefined && c.v.hurt?.glass & 8) a = -a; G.camera = () => { G.cam.position.set(c.x + Math.sin(c.yaw + a) * far, 1.75, c.z + Math.cos(c.yaw + a) * far); G.cam.lookAt(c.x, .85, c.z); G.cam.fov = 42; G.cam.updateProjectionMatrix(); }; step(2); const t = c.v.scars(), g = c.v.hurt?.glass, q = c.v.squash.slice(); return { t, g, q }; }, [who, a, far]);
      await shot(`close-${kind}`);
      const b = await E(([who, r]) => { const c = window[who]; c.v.setDamage(0); step(2); const clean = !c.v.hurt && !c.v.squash; c.v.scar(r.t, .4); step(60); const o = { clean, glass: c.v.hurt.glass, q: c.v.squash.map((v, i) => Math.abs(v - r.q[i])), same: c.v.scars() === r.t }; return o; }, [who, r]);
      await shot(`close-${kind}-told`); await E(who => { window[who].v.setDamage(0); step(2); }, who); await shot(`close-${kind}-repaired`);
      console.log(`CLOSE ${kind}: glass ${r.g} | string ${r.t.length} letters | repair clears it ${b.clean} | friend gets glass ${b.glass}, crush off by at most ${(Math.max(...b.q) * 100).toFixed(1)} cm, same string ${b.same}`);
    }
    console.log(`shader programs ${n0} before, ${await E(() => G.r.info.programs.length)} after`);
  }
  if (V.NOHOSPITAL) return;
  // hurt already, then flat out into the pole: does the screen go black, and where does the player end up?
  await E(() => { setup('pole', 100); free(); G.player.hp = 30; window.LOG = { fade: 0, dying: 0, at: [G.player.x, G.player.z] }; });
  const look = () => E(() => { const f = document.getElementById('fade'); if (f?.classList.contains('on')) LOG.fade = 1; if (G.dying) LOG.dying = 1; });
  for (let i = 0; i < 40; i++) { await E(() => step(20)); await look(); await wait(120); if ([3, 9, 16, 24].includes(i)) await shot(`after-${[3, 9, 16, 24].indexOf(i)}`); }
  const x0 = await E(() => [G.player.x, G.player.z]); await E(() => step(60, ['KeyW'])); await shot('after-4'); const v = await E(() => Math.hypot(G.player.vx, G.player.vz)); await E(() => step(60, ['KeyW'])); await shot('after-5');
  console.log('HURT AND FAST INTO A POLE: ' + await E(([v]) => `screen black ${LOG.fade ? 'YES' : 'no'}, passed out ${LOG.dying ? 'YES' : 'no'}, inside ${G.inside?.kind || 'no'}, still in the car ${G.player.car ? 'yes' : 'no'}, health ${G.player.hp.toFixed(0)}, walking speed ${v.toFixed(1)} m/s, wreck ${C.gone ? 'gone' : `stands ${Math.hypot(C.x - G.player.x, C.z - G.player.z).toFixed(1)} m away, ${C.mode}, dead ${!!C.dead}`}`, [v]));
};
