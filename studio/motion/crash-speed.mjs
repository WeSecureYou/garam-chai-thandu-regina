// How smoothly the game runs in traffic and through crashes, in real frames: 25 s of driving in town traffic, then ten crashes
// at 90 km/h (corner, side, rear in turn), three seconds of each timed. The first blow is reported on its own.
// QL=med node ~/.t3/garam-tools/speed/play.mjs <dist> studio/motion/crash-speed.mjs d       (play-wk.mjs for Safari's engine)
export default async ({ E, wait }) => {
  const n = +process.env.BLOWS || 10;
  await E(() => {
    G.dial.god = true; G.dial.fed = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.set.season = 'summer'; G.seasons(true); G.sky.force('clear'); G.sky.time = 14; G.camMode = 0; G.crime = () => {};
    window.straight = (min, far) => { let b = null; for (const e of G.M.edges) { if (e.c !== 2 && e.c !== 3 || !e.main || e.len < min) continue; const k = e.p.length, dx = e.p[k - 2] - e.p[0], dz = e.p[k - 1] - e.p[1]; if (Math.hypot(dx, dz) / e.len < .998) continue; const d = Math.abs(Math.hypot(e.p[0], e.p[1]) - far); if (!b || d < b.d) b = { d, yaw: Math.atan2(dx, dz), x: e.p[0], z: e.p[1], w: e.w }; } return b; };
    window.go = (R, s, o) => [R.x + Math.sin(R.yaw) * s + Math.cos(R.yaw) * o, R.z + Math.cos(R.yaw) * s - Math.sin(R.yaw) * o];
    window.time = sec => new Promise(ok => { const a = []; let t = performance.now(), t0 = t; const f = () => { const q = performance.now(); a.push(q - t); t = q; if (q - t0 < sec * 1000) requestAnimationFrame(f); else ok(a.slice(1)); }; requestAnimationFrame(f); });
    window.JS = []; { const was = G.frame.bind(G); G.frame = (...q) => { const t = performance.now(); try { return was(...q); } finally { JS.push(performance.now() - t); } }; } window.R = straight(150, 0); const [x, z] = go(R, 40, -R.w / 4); G.player.x = x; G.player.z = z;
  });
  const say = (name, a, js) => { const b = [...a].sort((p, q) => p - q), k = v => b[Math.min(b.length - 1, b.length * v | 0)].toFixed(1), sum = a.reduce((p, q) => p + q, 0); console.log(`${name.padEnd(12)} fps ${(1000 * a.length / sum).toFixed(0)} med ${k(.5)} p95 ${k(.95)} p99 ${k(.99)} max ${b.at(-1).toFixed(0)} >25ms ${a.filter(v => v > 25).length} >50ms ${a.filter(v => v > 50).length} of ${a.length}${a.some(v => v > 50) ? ' | long ones: ' + a.map((v, i) => [v, i]).filter(q => q[0] > 50).map(([v, i]) => `${v.toFixed(0)} ms at ${(a.slice(0, i).reduce((p, q) => p + q, 0) / 1000).toFixed(1)} s (${js?.[i + 1]?.toFixed(0) ?? '?'} in the game's own code)`).join(', ') : ''}`); };
  await wait(5000);
  await E(() => { const c = window.C = G.deliverCar('sedan'); c.keep = true; const [x, z] = go(R, 40, -R.w / 4); c.x = x; c.z = z; c.yaw = R.yaw; G.player.x = x; G.player.z = z; G.getIn(c); });
  await wait(9000); // traffic fills up
  await E(() => { G.keys.KeyW = true; window.easy = setInterval(() => { const v = Math.hypot(C.vx, C.vz); G.keys.KeyW = v < 9; }, 50); });
  const cars = await E(() => G.traffic.cars.length); say(`traffic (${cars})`, await E(() => { JS.length = 0; return time(25); }), await E(() => JS.slice()));
  await E(() => {
    clearInterval(easy); G.keys.KeyW = false; G.traffic.spawnAI = () => null; G.traffic.park = () => {}; for (const c of [...G.traffic.cars]) if (c !== C) { c.remove(); G.traffic.cars.splice(G.traffic.cars.indexOf(c), 1); }
    window.R = straight(150, 700); const [x, z] = go(R, 40, 0); C.x = x; C.z = z; C.yaw = R.yaw; C.vx = C.vz = 0; G.player.x = x; G.player.z = z;
  });
  await wait(4000);
  await E(() => { const d = window.D = G.deliverCar('suv'); d.keep = true; const [x, z] = go(R, 75, .7); d.x = x; d.z = z; d.yaw = R.yaw; d.sync(0); if (G.player.car !== C) { G.player.x = C.x; G.player.z = C.z; G.getIn(C); } });
  await wait(3000); const all = []; let bent = 0, prog = 0;
  for (let i = 0; i < n; i++) {
    await E(i => { for (const [c, s, o, y] of [[C, 45, 0, 0], [D, 75, i % 3 === 1 ? 0 : .7, [Math.PI, Math.PI / 2, 0][i % 3]]]) { c.dmg = c.dead = 0; c.v.setDamage(0); c.knock = c.ds = c.yr = c.steer = c.t = c.vx = c.vz = 0; c.path = null; c.join = 0; c.mode = c === C ? 'player' : 'parked'; [c.x, c.z] = go(R, s, o); c.yaw = R.yaw + y; } G.player.hp = 100; if (G.player.car !== C) { G.player.x = C.x; G.player.z = C.z; G.getIn(C); } }, i);
    await wait(1200);
    const r = await E(async () => { const p = G.r.info.programs.length, sn = Math.sin(C.yaw), cs = Math.cos(C.yaw); C.vx = sn * 25; C.vz = cs * 25; const a = await time(3); return { a, dmg: C.dmg, prog: G.r.info.programs.length - p }; });
    if (!i) say('first crash', r.a); all.push(...r.a); bent += r.dmg > 0; prog += r.prog;
  }
  say(`${n} crashes`, all); console.log(`             ${bent} of ${n} did damage, ${prog} new shaders`);
};
