// The taxi in traffic: whole rides through a busy town, stepped without drawing. For each: distance, minutes, mean speed,
// seconds standing still away from red lights, the longest stop, and seconds spent inside another car (driving through it).
// sh studio/mac.sh env LIMIT=170000 node ~/.t3/garam-tools/speed/play.mjs <dist> studio/motion/taxi-test.mjs d      RIDES, SEED
export default async ({ E, wait }) => {
  const rides = +process.env.RIDES || 8, seed = +process.env.SEED || 5;
  await E(() => { G.dial.god = true; G.dial.fed = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.set.season = 'winter'; G.seasons(true); G.sky.force('clear'); G.sky.time = 14; });
  await wait(2500);
  await E(seed => {
    window.requestAnimationFrame = () => 0; let a = seed * 2654435761 >>> 0; Math.random = () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const T = G.traffic, U = G.uber, P = G.player, M = G.M; U.paint = () => {}; U.arrive = () => { U.on = 'there'; }; G.hud.note = G.hud.say = G.hud.hint = G.hud.big = () => {}; G.voice = () => 0;
    const red = c => { const s = c.path?.stops?.find(s => s.d - c.d - c.spec.length / 2 > -1.2), cl = s && M.sm?.at.get(s.node); if (!cl || s.d - c.d > 60) return false; const t = ((G.time + (G.sigT || 0) + cl.off - s.ph * 19.5) % 39 + 39) % 39; return t >= 15; };
    const inside = (a, b) => { const as = Math.sin(a.yaw), ac = Math.cos(a.yaw), bs = Math.sin(b.yaw), bc = Math.cos(b.yaw), R = a.r + b.r - .3; return a.cs.some(i => b.cs.some(j => Math.hypot(b.x + bs * j - a.x - as * i, b.z + bc * j - a.z - ac * i) < R)); };
    window.ride = i => {
      const ang = i * 2.4, at = G.roads.near(Math.sin(ang) * 250, Math.cos(ang) * 250, e => e.main && e.c <= 3, 4), to = G.roads.near(Math.sin(ang + 2.6) * 620, Math.cos(ang + 2.6) * 620, e => e.main && e.c <= 3, 4);
      if (P.ride) P.ride = null; if (U.on) { U.on = null; U.end(); } P.x = at.x; P.z = at.z; for (const c of [...T.cars]) c.remove(); T.cars.length = 0; T.lx = 1e9; U.cls = 'x'; for (let k = 0; k < 600; k++) { G.time += 1 / 30; T.update(1 / 30); G.peds.update(1 / 30); }
      U.ask({ id: 'pin', x: to.x, z: to.z, d: 'x', t: { gu: '', en: '' } }); window.W = { came: 0, t: 0, still: 0, one: 0, longest: 0, thru: 0, len: 0, i, state: 'coming', why: {} };
    };
    window.go = n => {
      const dt = 1 / 30; for (let s = 0; s < n && W.state !== 'done'; s++) {
        G.time += dt; T.update(dt); G.peds.update(dt); G.act = null; U.update(dt); const c = U.c; if (!U.on) { W.state = 'done'; W.lost = 1; break; }
        if (U.on === 'wait') { P.ride = c; U.lines = []; U.go(); W.len = U.R?.len || 0; W.state = 'riding'; continue; } if (U.on === 'there') { W.state = 'done'; W.ok = 1; break; }
        if (!c) continue; if (W.state === 'coming') W.came += dt; else W.t += dt; const v = c.mode === 'ai' && !c.join ? c.sp : Math.hypot(c.vx, c.vz);
        if (v < .5 && !red(c)) { W.still += dt; W.one += dt; W.longest = Math.max(W.longest, W.one); if (W.one > 6) { const k = c.wy || (c.by ? c.by.mode || 'person' : '?'); W.why[k] = +((W.why[k] || 0) + dt).toFixed(1); } } else W.one = 0;
        if (v > .5 && T.cars.some(o => o !== c && Math.abs(o.x - c.x) < 9 && Math.abs(o.z - c.z) < 9 && inside(c, o))) W.thru += dt;
      }
      return W;
    };
  }, seed);
  const sum = { len: 0, t: 0, still: 0, thru: 0, ok: 0, came: 0, longest: 0 };
  for (let i = 0; i < rides; i++) {
    await E(i => ride(i), i); let w; for (let t = 0; t < 420; t += 15) { w = await E(() => go(450)); if (w.state === 'done') break; }
    console.log(`ride ${i + 1}: ${w.ok ? 'arrived' : w.lost ? 'LOST' : 'NEVER ARRIVED'} | came in ${w.came.toFixed(0)} s | ${(w.len / 1000).toFixed(2)} km in ${w.t.toFixed(0)} s = ${(w.len / Math.max(1, w.t) * 3.6).toFixed(0)} km/h | standing without a red light ${w.still.toFixed(0)} s, longest ${w.longest.toFixed(0)} s ${JSON.stringify(w.why)} | through other cars ${w.thru.toFixed(1)} s`);
    if (w.ok) { sum.ok++; sum.len += w.len; sum.t += w.t; } sum.still += w.still; sum.thru += w.thru; sum.came += w.came; sum.longest = Math.max(sum.longest, w.longest);
  }
  console.log(`TAXI ${sum.ok} of ${rides} arrived, ${(sum.len / Math.max(1, sum.t) * 3.6).toFixed(0)} km/h door to door, came in ${(sum.came / rides).toFixed(0)} s, standing without a red light ${(sum.still / rides).toFixed(0)} s a ride, longest ${sum.longest.toFixed(0)} s, through other cars ${sum.thru.toFixed(1)} s in all`);
};
