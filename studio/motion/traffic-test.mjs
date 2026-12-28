// How badly the town drives: the real game, its traffic and walkers stepped without drawing, at
// 30 steps a second. Counts, per 10 minutes: collisions, minutes stuck and red lights run.
// sh studio/mac.sh env LIMIT=280000 node ~/.t3/garam-tools/speed/play.mjs <dist> studio/motion/traffic-test.mjs d
// PART is town, show or both. SECS is the simulated time at each of the two places (default 300), SEED the random run.
export default async ({ E, wait }) => {
  const secs = +process.env.SECS || 300, seed = +process.env.SEED || 7, part = process.env.PART || 'town show';
  await E(() => {
    G.dial.god = true; G.dial.fed = true; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.missions.cur = null; G.set.season = 'winter'; G.seasons(true); G.sky.force('clear'); G.sky.time = 14;
  });
  await wait(2500);
  await E(seed => {
    window.requestAnimationFrame = () => 0;
    let a = seed * 2654435761 >>> 0; Math.random = () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const T = G.traffic, M = G.M, N = M.nodes;
    // two places: the signals downtown, and a part of town 1.6 km out with plain junctions and stop signs
    const at = (x, z) => { const q = G.roads.near(x, z, e => e.c === 3, 6) || G.roads.near(x, z, e => e.c <= 3, 6), dx = q.e.p[2] - q.e.p[0], dz = q.e.p[3] - q.e.p[1], l = Math.hypot(dx, dz) || 1, o = q.e.w / 2 + 2.2; return [q.x - dz / l * o, q.z + dx / l * o]; };
    window.SPOTS = [['downtown', ...at(0, 0)], ['out of centre', ...at(-900, 1350)]];
    // the light at this node now, from the same clock the game reads
    const red = (node, ph) => { const c = M.sm?.at.get(node); if (!c) return 0; const t = ((G.time + (G.sigT || 0) + c.off - ph * 19.5) % 39 + 39) % 39; return t >= 18 ? t - 17.999 : 0; };
    const uid = new Map(); let next = 1; const id = c => { let i = uid.get(c); if (!i) uid.set(c, i = next++); return i; };
    const speed = c => c.mode === 'ai' && !c.join ? c.sp : Math.hypot(c.vx, c.vz);
    const overlap = (a, b) => { const as = Math.sin(a.yaw), ac = Math.cos(a.yaw), bs = Math.sin(b.yaw), bc = Math.cos(b.yaw), R = a.r + b.r; for (const i of a.cs) for (const j of b.cs) if (Math.hypot(b.x + bs * j - a.x - as * i, b.z + bc * j - a.z - ac * i) < R) return true; return false; };
    const S = window.S = { log: [], roots: new Set() }; const touch = new Map();
    const kind = (a, b) => { const d = Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw))); return (a.mode === 'parked' || b.mode === 'parked') ? 'into a parked car' : d < .7 ? 'same way' : d > 2.4 ? 'head on' : 'crossing'; };
    const meet = (a, b) => { if (!overlap(a, b)) return; const k = id(a) < id(b) ? id(a) + ':' + id(b) : id(b) + ':' + id(a), last = touch.get(k); touch.set(k, G.time); if (last !== undefined && G.time - last < 1.5) return; if (speed(a) < .4 && speed(b) < .4) return; if (a.mode === 'race' || b.mode === 'race') { if (a.mode === 'race' && b.mode === 'race') S.showHits++; else S.showTraffic++; return; } S.hits++; const w = kind(a, b); S.how[w] = (S.how[w] || 0) + 1; const say = c => `${c.spec.id || c.id} ${c.mode}${c.join ? ' joining' : ''}${c.dodge > 0 ? ' dodging' : ''}${c.back > 0 ? ' backing' : ''} v ${speed(c).toFixed(1)} lat ${(c.lat || 0).toFixed(1)}>${(c.latT || 0).toFixed(1)} nud ${(c.nud || 0).toFixed(1)}`; S.log.push(`HIT t ${G.time.toFixed(0)} ${w}: ${say(a)} | ${say(b)}`); };
    for (const f of ['pair', 'separateAI']) { const was = T[f].bind(T); T[f] = (a, b) => { meet(a, b); return was(a, b); }; }
    // who waits for whom, down to the car at the head of the queue (WHY=1 prints it)
    const chain = c => {
      const out = [], seen = new Set(); let q = c, tail = ''; while (q && q.mode && !seen.has(q)) { seen.add(q); out.push(q); q = q.by; } if (q) tail = q.mode ? 'LOOP to ' + id(q) : q.st ? 'walker ' + q.st + (q.cross ? ' crossing' : '') : 'player';
      const say = q => { const s = q.path?.stops?.find(s => s.d - q.d - q.spec.length / 2 > -1.2), g = s ? s.d - q.d - q.spec.length / 2 : 99, b = q.by, sn = Math.sin(q.yaw), cs = Math.cos(q.yaw), f = v => (+v || 0).toFixed(1); let cf = 1e9; try { if (q.pts && q.np) cf = T.conflict?.(q, q.np) ?? 1e9; } catch { }
        return `#${id(q)} ${q.id} ${q.mode} (${f(q.x)},${f(q.z)}) yaw ${f(q.yaw)} st ${f(q._st)}` + (q.join ? ` JOIN ${f(q.join)}` : '') + (q.knock > 0 ? ' knocked' : '') + (q.back > 0 ? ' backing' : '') + (q.hold > 0 ? ' holding' : '') + (q.yield ? ` yield ${f(q.yield)}` : '') + (q.dodge ? ` dodge ${f(q.dodge)}` : '') + (q.lat ? ` lat ${f(q.lat)}>${f(q.latT)}` : '') + ` blocked ${f(q.blocked)}` + (q.wy ? ' for ' + q.wy : '') + (cf < 1e8 ? ` CONFLICT ${f(cf)}` : '') + (g < 20 ? ` stop in ${f(g)} ${M.sm?.at.has(s.node) ? 'lights ' + (red(s.node, s.ph) ? 'red' : 'go') : 'rank ' + s.rank + (s.done ? ' done' : '')}${s.left ? ' left' : ''}` : '') + (b?.x !== undefined ? ` | sees ${b.mode || 'person'} ${f((b.x - q.x) * sn + (b.z - q.z) * cs)} ahead ${f((b.x - q.x) * cs - (b.z - q.z) * sn)} left, turned ${f(Math.atan2(Math.sin((b.yaw || 0) - q.yaw), Math.cos((b.yaw || 0) - q.yaw)))}` : ''); };
      const root = out.at(-1), key = tail + id(root); if (S.roots.has(key)) return; S.roots.add(key); S.log.push(`t ${G.time.toFixed(0)} queue of ${out.length}, ${tail || 'ends at the head'}\n      ` + out.slice(-(tail ? 4 : 2)).map(say).join('\n      '));
    };
    window.go = n => {
      const dt = 1 / 30;
      for (let s = 0; s < n; s++) {
        G.time += dt; try { G.rail.update(dt); } catch { /* no train out here */ } if (window.SHOW) G.nights.update(dt); T.update(dt); G.peds.update(dt); if (window.SHOW) ring(dt);
        const K = G.props.clutter;
        for (const c of T.cars) {
          if (c.mode !== 'ai' && c.mode !== 'loose') continue; const v = speed(c), hl = c.spec.length / 2; S.time += dt; S.dist += v * dt;
          // stuck: not moved for half a minute (the longest red is 21 s)
          c._st = v < .5 ? (c._st || 0) + dt : 0; if (c._st > 30) { S.stuck += dt; if (c._st - dt <= 30) { S.jams++; const b = c.by, w = c.mode !== 'ai' ? 'knocked loose' : !b ? 'nothing seen ahead' : b.mode ? 'a ' + b.mode + ' car' + (b.by === c ? ' that waits for it' : '') : b.st ? 'a walker' : 'the player'; S.why[w] = (S.why[w] || 0) + 1; if (S.log.length < 40) chain(c); } } S.longest = Math.max(S.longest, c._st);
          if (c.mode === 'ai' && !c.join && c.path) {
            c._g ||= new Map();
            for (const q of c.path.stops) { const g = q.d - c.d - hl, was = c._g.get(q); c._g.set(q, g); if (was > 0 && g <= 0 && was - g < 3 && c.sp > 1) { const r = red(q.node, q.ph); if (r) { S.red++; if (r < 1.5) S.redLate++; } } }
          }
          if (v > 1) {
            const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
            // through one of the cars parked along the street (they are scenery, not traffic)
            let in_ = 0; if (K) for (const o of c.cs) if (K.inCar(c.x + sn * o, c.z + cs * o, Math.max(0, c.r - .25))) { in_ = [1, o]; break; } if (in_ && !(c._pk > G.time - 1.5)) { S.parked++; if ((c.nud || 0) > .3 && S.log.filter(l => l[0] === 'W').length < 4) { const L = []; for (const l of K.cars.values()) for (const k of l) { const dx = k.x - c.x, dz = k.z - c.z; if (Math.hypot(dx, dz) < 30) L.push(`${(dx * sn + dz * cs).toFixed(1)} ahead ${(dx * cs - dz * sn).toFixed(1)} left turned ${Math.atan2(Math.sin(k.ry - c.yaw), Math.cos(k.ry - c.yaw)).toFixed(2)}`); } for (const k of T.cars) if (k !== c && k.mode !== 'ai' && Math.hypot(k.x - c.x, k.z - c.z) < 30) { const dx = k.x - c.x, dz = k.z - c.z; L.push(`${k.mode} ${(dx * sn + dz * cs).toFixed(1)} ahead ${(dx * cs - dz * sn).toFixed(1)} left`); } S.log.push('WRONG WAY ' + L.join(' ; ')); }
            if (S.log.filter(l => l[0] === 'T').length < 8) { const k = K.inCar(c.x + sn * in_[1], c.z + cs * in_[1], c.r), e = c.path?.seg?.(c.d)?.e; S.log.push(`THROUGH A PARKED CAR ${c.id} ${c.mode}${c.join ? ' joining' : ''} road c${e?.c} w${e?.w} one${e?.one} lanes${e?.lanes} main${e?.main} len ${e?.len.toFixed(0)} lat ${(c.lat || 0).toFixed(2)}>${(c.latT || 0).toFixed(2)} nud ${(c.nud || 0).toFixed(2)} v ${v.toFixed(1)} | it stands ${((k.x - c.x) * sn + (k.z - c.z) * cs).toFixed(1)} ahead, ${((k.x - c.x) * cs - (k.z - c.z) * sn).toFixed(1)} left, turned ${Math.atan2(Math.sin(k.ry - c.yaw), Math.cos(k.ry - c.yaw)).toFixed(2)}`); } } if (in_) c._pk = G.time;
            for (const p of G.peds.list) { const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue; const hit = Math.abs(dx * sn + dz * cs) < hl + .2 && Math.abs(dx * cs - dz * sn) < c.r + .2; if (hit && v > 1.6) { if (!(p._hit > G.time - 2)) S.people++; p._hit = G.time; } }
          }
        }
      }
    };
    // a takeover: cars that drive into the ring while somebody spins, and seconds of spinning with someone close
    window.ring = dt => {
      const N_ = G.nights.show; if (!N_) return; const spin = N_.stars.filter(q => q.k > .3 || q.c.burn > .5), moving = N_.stars.filter(q => q.k > .3);
      if (moving.length) S.spinning += dt; if (N_.stars.some(q => q.go !== undefined && q.go < 1)) { const w = Math.hypot(G.player.x - N_.x, G.player.z - N_.z) < N_.R ? 'player' : T.cars.find(c => c.mode !== 'race' && Math.hypot(c.x - N_.x, c.z - N_.z) < N_.R + c.spec.length / 2)?.mode || (G.peds.list.some(p => Math.hypot(p.x - N_.x, p.z - N_.z) < N_.R - 1.5) ? 'walker' : 'nobody'); S.why['stopped for ' + w] = +((S.why['stopped for ' + w] || 0) + dt).toFixed(2); }
      for (const c of T.cars) { if (c.mode === 'race' || c.mode === 'parked') continue; const inside = Math.hypot(c.x - N_.x, c.z - N_.z) < N_.R && speed(c) > 1; if (inside && !c._in && spin.length) S.intruded++; c._in = inside; }
      if (moving.some(q => T.cars.some(c => c.mode !== 'race' && Math.hypot(c.x - q.c.x, c.z - q.c.z) < 6) || G.peds.list.some(p => Math.hypot(p.x - q.c.x, p.z - q.c.z) < 4.5))) S.beside += dt;
    };
    window.place = i => {
      const [, x, z] = SPOTS[i]; G.player.x = x; G.player.z = z; for (const c of [...T.cars]) c.remove(); T.cars.length = 0; T.lx = 1e9;
      for (let k = 0; k < 400 && G.city.update(x, z); k++); for (let k = 0; k < 60; k++) G.props.update(x, z, .1);
      Object.assign(S, { time: 0, dist: 0, hits: 0, how: {}, stuck: 0, jams: 0, why: {}, longest: 0, red: 0, redLate: 0, parked: 0, people: 0, cars: 0, showHits: 0, showTraffic: 0, intruded: 0, spinning: 0, beside: 0 }); touch.clear();
    };
  }, seed);
  const total = {};
  if (part.includes('town')) for (let i = 0; i < 2; i++) {
    await E(i => { place(i); go(900); Object.assign(S, { time: 0, dist: 0, hits: 0, how: {}, stuck: 0, jams: 0, why: {}, longest: 0, red: 0, redLate: 0, parked: 0, people: 0 }); }, i); // 30 s to settle
    for (let t = 0; t < secs; t += 30) await E(() => go(900));
    const r = await E(() => ({ ...S, roots: null, spot: null, n: G.traffic.cars.filter(c => c.mode !== 'parked').length, walkers: G.peds.list.length, name: null }));
    const name = await E(i => SPOTS[i][0], i), k = 600 / secs;
    console.log(`${name.padEnd(14)} ${r.n} cars driving, ${r.walkers} walkers, mean ${(r.dist / Math.max(1, r.time) * 3.6).toFixed(0)} km/h | per 10 min: collisions ${(r.hits * k).toFixed(0)} ${JSON.stringify(r.how)} | through parked scenery ${(r.parked * k).toFixed(0)} | red lights run ${(r.red * k).toFixed(0)} (${r.redLate} in the first 1.5 s) | stuck ${(r.stuck * k / 60).toFixed(1)} car-min in ${(r.jams * k).toFixed(0)} jams, longest ${r.longest.toFixed(0)} s ${JSON.stringify(r.why)} | walkers touched ${(r.people * k).toFixed(0)}`);
    if (process.env.WHY) console.log(r.log.map(l => '   ' + l).join('\n')); await E(() => { S.log.length = 0; S.roots.clear(); });
    for (const f of ['hits', 'stuck', 'red', 'parked', 'people', 'jams', 'time', 'dist']) total[f] = (total[f] || 0) + r[f];
  }
  if (part.includes('town')) {
    const k = 600 / (secs * 2);
    console.log(`TOTAL per 10 minutes of traffic: collisions ${(total.hits * k).toFixed(1)} | minutes stuck ${(total.stuck * k / 60).toFixed(2)} | red lights run ${(total.red * k).toFixed(1)} | through parked scenery ${(total.parked * k).toFixed(1)} | walkers touched ${(total.people * k).toFixed(1)} | car-km ${(total.dist * k / 1000).toFixed(1)}`);
  }
  if (!part.includes('show')) return;
  // three takeovers of 90 s each at night, at junctions downtown
  await E(() => { G.sky.time = 23; G.U.night.value = 1; });
  const show = { showHits: 0, showTraffic: 0, intruded: 0, spinning: 0, beside: 0, open: 0 };
  for (let i = 0; i < 3; i++) {
    const ok = await E(i => { place(0); go(600); window.SHOW = 1; G.nights.tT = G.nights.rT = G.nights.qT = 1e9; G.cy = i * 2.1; G.U.night.value = 1; const ok = i === 2 ? G.nights.open(40, 1) : G.nights.open(40, 0) || G.nights.open(0, 0); if (G.nights.show) G.nights.show.end = 1e9; return ok; }, i);
    if (!ok) continue; show.open++;
    for (let t = 0; t < 90; t += 15) await E(() => go(450));
    const r = await E(() => ({ ...S, roots: null })); for (const f of ['showHits', 'showTraffic', 'intruded', 'spinning', 'beside']) show[f] += r[f];
    if (process.env.WHY) console.log('   show ' + i + ' ' + JSON.stringify(r.why) + ` spinning ${r.spinning.toFixed(0)} s`);
    await E(() => { G.nights.close(); window.SHOW = 0; });
  }
  console.log(`SHOW ${show.open} takeovers, ${show.spinning.toFixed(0)} s of spinning: show cars hit each other ${show.showHits} times | hit by traffic ${show.showTraffic} | traffic drove into the ring ${show.intruded} | seconds spinning with a car or walker beside ${show.beside.toFixed(0)}`);
};
