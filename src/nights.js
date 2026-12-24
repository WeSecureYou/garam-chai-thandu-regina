// The city after dark: street racers who tear past, and takeovers, where a crowd closes a junction with its cars and
// somebody spins donuts in the middle until the police turn up. The player can roll in and join either one.
import { Car, angd, clamp, pick, rnd } from './actors.js';
import { VEHICLES } from './vehicles.js';
import { PAINTS, GLOWS, underglow } from './tune.js';
import { LEAN } from './lean.js';
import { setLod } from './lod.js';
import { SZ } from './season.js';
import { X } from './lifeui.js';
import { money } from './life.js';
const FAST = ['m3c', 'm4c', 'gt63', 'm5', 'rs6', 'p911', 'huracan', 'm3', 'supra', 'gtr'], LOUD = [X('એ... હાલો હાલો! ઘુમાવ ભાઈ!', 'Come on, come on! Spin it, brother!'), X('બાપ રે! ટાયર તો ગયાં!', 'Oh man! Those tyres are gone!'), X('વડોદરાનો છોકરો લાગે છે, જોરદાર!', 'Must be a Vadodara boy. Unreal!'), X('વિડિયો ઉતાર, જલદી!', 'Film it, quick!'), X('પોલીસ આવે એ પહેલાં એક રાઉન્ડ વધારે!', 'One more round before the cops come!')], RUN = X('ભાગો! પોલીસ આવી!', 'Run! Police!');
const S = Math.sin, C = Math.cos, ease = t => t * t * (3 - 2 * t);
export class Nights {
  constructor(G) { this.G = G; this.show = null; this.race = null; this.tT = 35; this.rT = 25; this.hype = 0; }
  get dark() { return this.G.U.night.value > .45; }
  get free() { const G = this.G; return !G.demo && !G.inside && !G.missions.cur && !G.police.stars && !G.race.on && !G.plane.on && !G.rail.riding && !G.life.s.jail && !G.dying; }
  car(id, x, z, yaw, glow) { const G = this.G, c = new Car(id, x, z, yaw, 'race', G, { color: pick(PAINTS)[0], seed: Math.floor(rnd(1e6)) }); c.keep = true; c.raged = 1; c.brain = () => {}; c.kit = { power: 1.1, top: 1.03, grip: 1.1, brake: 1.1 }; if (glow) underglow(c.v, c.spec, glow); G.traffic.add(c); c.dist = 99; c.sync(0); return c; }
  pool() { return FAST.filter(k => VEHICLES[k]); }
  free_(c) { if (!c || c.gone || c === this.G.player.car) { if (c) c.keep = false; return; } c.brain = null; c.keep = false; c.raged = 0; c.kit = null; c.burn = c.slip = c.ds = 0; c.mode = 'loose'; c.t = 2; c.path = 1; }
  update(dt) {
    const G = this.G; if (G.demo) return; const T = this.show, R = this.race; if (T) this.takeover(T, dt); else if (this.dark && this.free && (this.tT -= dt) < 0) { this.tT = 9; if (this.open()) this.tT = rnd(260, 150); }
    if (R) this.racing(R, dt); else if (this.free && !T && (this.rT -= dt * (this.dark ? 1 : .3)) < 0) { this.rT = 8; if (this.go()) this.rT = rnd(150, 70); }
  }
  // ----- a junction taken over
  open(at) {
    const G = this.G, M = G.M, F = G.focus, V = G.player, sn = S(G.cy), cs = C(G.cy); let best = null, bs = 1e9; const n = M.nodes.length / 2;
    for (let i = 0; i < n; i++) { const x = M.nodes[i * 2], z = M.nodes[i * 2 + 1], d = Math.hypot(x - F.x, z - F.z); if (d > (at ? 400 : 260) || d < (at ?? 95)) continue; const A = M.adj[i]; if (!A || A.length < 4 || (M.nr[i] || 0) < 7) continue; const f = ((x - F.x) * sn + (z - F.z) * cs) / d, s = d - f * 90 - M.nr[i] * 6 + rnd(40); if (s < bs) { bs = s; best = i; } }
    if (best === null) return false; const x = M.nodes[best * 2], z = M.nodes[best * 2 + 1], R = Math.max(10.5, Math.min(14, (M.nr[best] || 8) + 2)), T = this.show = { x, z, R, t: 0, end: rnd(130, 95), cars: [], stars: [], folk: [], lights: [], turn: 0, tt: 0 };
    const L = G.traffic.cars; for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c !== V.car && c !== G.homeCar && !c.keep && ['ai', 'loose', 'parked'].includes(c.mode) && Math.hypot(c.x - x, c.z - z) < R + 17) { L.splice(i, 1); c.remove(); } }
    const P = this.pool(), glow = () => pick(GLOWS.slice(1))[0], dirs = M.adj[best].slice(0, 5).map(q => { const e = q.e ?? q, E = M.edges[e] || e; const a = E.a === best, p = E.p, k = a ? 2 : p.length - 4; return { a: Math.atan2(p[k] - x, p[k + 1] - z), w: E.w || 10 }; });
    // one car across every road in, nose to the middle, lamps on
    for (const { a, w } of dirs) for (const o of w > 13 && !LEAN ? [-.24, .24] : [0]) { const r = R + 6, q = a + o; T.cars.push(this.car(pick(P), x + S(q) * r, z + C(q) * r, q + Math.PI + rnd(.5, -.5) + (o ? 0 : .7), glow())); }
    for (let i = 0; i < (LEAN ? 1 : 2); i++) { const a = dirs[0].a + .8 + i * Math.PI, c = this.car(P[(i * 3 + Math.floor(rnd(P.length))) % P.length], x + S(a) * (R - 3.2), z + C(a) * (R - 3.2), a + Math.PI, glow()); if (!c.spec.open) c.addDriver(null, 71 + i); T.stars.push({ c, a, home: a, k: 0, dir: i % 2 ? -1 : 1 }); }
    const m = LEAN ? 8 : 20; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rnd(.12, -.12); if (dirs.some(d => Math.abs(angd(d.a, a)) < .12)) continue; const r = R + rnd(1.6, .2), ch = G.takeChar(null, Math.floor(rnd(1e6)), l => (l.age || 30) < 42), p = { ch, a, r, x: x + S(a) * r, z: z + C(a) * r, st: 'film', t: 0, v: 0, yaw: a + Math.PI }; ch.group.position.set(p.x, 0, p.z); G.scene.add(ch.group); T.folk.push(p); }
    G.hud.note(X('નજીકમાં સ્ટ્રીટ ટેકઓવર! ગાડીઓ ઘૂમે છે', 'Street takeover nearby! Cars are spinning'), 'msg'); this.hype = 0; return true;
  }
  spin(q, T, dt, on) { // donuts: the nose points in, the tail hangs out and smokes
    const c = q.c; if (c === this.G.player.car || c.gone) return; q.k = clamp(q.k + (on ? dt / 1.8 : -dt / 1.8), 0, 1); if (q.k <= 0) { c.burn = c.slip = c.vx = c.vz = 0; c.brake = true; return; }
    const w = 2.25 * q.dir * ease(q.k); q.a += w * dt; const r = 3.7 + .5 * S(this.G.time * .7 + q.home), e = ease(q.k), hx = T.x + S(q.home) * (T.R - 3.2), hz = T.z + C(q.home) * (T.R - 3.2), ox = c.x, oz = c.z; c.x = hx + (T.x + S(q.a) * r - hx) * e; c.z = hz + (T.z + C(q.a) * r - hz) * e;
    c.yaw = q.a + q.dir * (Math.PI / 2 + .95); if (q.k < 1) c.yaw = q.home + Math.PI + angd(q.home + Math.PI, c.yaw) * e; c.vx = (c.x - ox) / Math.max(dt, .004); c.vz = (c.z - oz) / Math.max(dt, .004); c.steer = -q.dir * .5; c.lean = q.dir * .045 * e; c.burn = e; c.slip = 7 * e; c.brake = false; c.v.spin(14 * dt);
  }
  takeover(T, dt) {
    const G = this.G, P = G.player, me = P.car, d = Math.hypot(P.x - T.x, P.z - T.z); T.t += dt; if (d > 420 || !this.dark && T.t > 20 || G.inside && T.t > 200) return this.close();
    const inRing = me && Math.hypot(me.x - T.x, me.z - T.z) < T.R - 1, mine = inRing && (me.burn > .4 || me.ds); T.mine = clamp((T.mine || 0) + (inRing ? dt : -dt * .4), 0, 6); if (mine) this.hype += dt;
    if (!T.raid) { if ((T.tt -= dt) < 0) { T.turn++; T.tt = rnd(17, 11); } T.stars.forEach((q, i) => this.spin(q, T, dt, T.mine < .5 && (T.turn % 3 === 2 || T.turn % T.stars.length === i))); } else T.stars.forEach(q => this.spin(q, T, dt, false));
    // the crowd
    for (const p of T.folk) {
      const g = p.ch.group, pd = Math.hypot(p.x - G.cam.position.x, p.z - G.cam.position.z); let sp = 0, st = p.st, yaw = Math.atan2(T.x - p.x, T.z - p.z); if ((p.t -= dt) < 0) { p.t = rnd(9, 4); p.st = pick(mine || T.stars.some(q => q.k > .6) ? ['cheer', 'cheer', 'film', 'film', 'clap', 'dance', 'dance2', 'laugh'] : ['film', 'idle', 'idle', 'talk', 'dance', 'laugh', 'text']); }
      let ax = 0, az = 0; if (T.raid) { ax = (p.x - T.x); az = (p.z - T.z); const l = Math.hypot(ax, az); ax /= l; az /= l; sp = 5.2; } else { for (const c of me ? [me] : []) { const x = p.x - c.x, z = p.z - c.z, l = Math.hypot(x, z); if (l < 4.2) { ax = x / l; az = z / l; sp = 3.4; } } if (!sp) { const r = Math.hypot(p.x - T.x, p.z - T.z), hx = T.x + S(p.a) * p.r - p.x, hz = T.z + C(p.a) * p.r - p.z, l = Math.hypot(hx, hz); if (l > .5) { ax = hx / l; az = hz / l; sp = 1.4; } } }
      p.v += (sp - p.v) * (1 - Math.exp(-dt * 6)); if (sp) { p.x += ax * p.v * dt; p.z += az * p.v * dt; yaw = Math.atan2(ax, az); G.walls.push(p, .3); st = 'run'; } p.yaw += angd(p.yaw, yaw) * (1 - Math.exp(-dt * 7)); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; g.visible = pd < 150; setLod(g, pd < 13 ? 0 : pd < 34 ? 1 : 2, [.028, .06]); p.sk = (p.sk || 0) + dt; if (pd < 40 || (p.f = !p.f)) { p.ch.update(p.sk, { speed: p.v > .1 ? p.v : 0, state: sp ? 'run' : st, talking: st === 'talk' }); p.sk = 0; }
    }
    // noise: engine on the limiter, tyres, a bass beat from an open boot
    const star = T.stars.find(q => q.k > .5); if (d < 130 && star) { const id = star.c.spec.engine; if (!T.eng || T.eng.key !== id) { T.eng?.stop(); T.eng = G.audio.engine(id); if (T.eng) T.eng.key = id; } T.eng?.set({ rpm0to1: .82 + .12 * S(G.time * 9), throttle: 1, x: star.c.x, z: star.c.z }); if ((T.sk = (T.sk || 0) - dt) < 0) { T.sk = .85; G.sfx('skid', star.c); } } else if (T.eng) { T.eng.stop(); T.eng = null; }
    if (d < 85 && !T.raid && (T.bt = (T.bt || 0) - dt) < 0) { T.bt = .47; G.sfx('thump', T.cars[0]); }
    if (d < 45 && !T.raid && (T.say = (T.say ?? 2) - dt) < 0) { T.say = rnd(17, 10); const f = pick(T.folk); if (f) G.bark({ x: f.x, z: f.z, c: f.ch, ch: f.ch }, pick(LOUD)); }
    if (d < 60 && !T.told) { T.told = 1; G.hud.note(me ? X('વચ્ચે જઈને ડોનટ માર: W + Space દબાવી વળાંક આપ', 'Roll into the middle and do a donut: hold W + Space and steer') : X('ગાડી લઈને આવ અને વચ્ચે ડોનટ માર', 'Bring a car and do a donut in the middle'), 'msg'); }
    if (!T.raid && T.t > T.end) { T.raid = 1; T.t = 0; T.end = 1e9; const f = pick(T.folk); if (d < 70) { if (f) G.bark({ x: f.x, z: f.z, c: f.ch, ch: f.ch }, RUN); G.hud.note(RUN, 'warn'); } if (this.hype > 5 && d < 70) G.crime(1); for (let i = 0; i < 2; i++) { const c = G.traffic.spawnAI(70, 170, 'police'); if (c) c.siren = 1; } for (const q of T.stars) setTimeout(() => this.free_(q.c), 1900 + rnd(900)); for (const c of T.cars) setTimeout(() => this.free_(c), rnd(5200, 1500)); }
    if (T.raid && T.t > 9) this.close();
  }
  close() { const G = this.G, T = this.show; if (!T) return; this.show = null; T.eng?.stop(); for (const p of T.folk) { G.scene.remove(p.ch.group); G.giveChar(p.ch); } for (const q of [...T.stars.map(q => q.c), ...T.cars]) if (q.mode === 'race') this.free_(q); this.tT = rnd(240, 140); }
  // the crowd pays for a good drift
  cheer(p) { const G = this.G, T = this.show; if (!T || T.raid || Math.hypot(G.player.x - T.x, G.player.z - T.z) > T.R + 4) return; const v = Math.min(400, Math.round(p / 25)); G.life.earn(v, X('ભીડે આપ્યા', 'From the crowd')); G.hud.big(X('ભીડ ગાંડી થઈ ગઈ!', 'The crowd goes wild!'), `+${money(v)}`, false, 2.4); for (const f of T.folk) { f.st = pick(['cheer', 'clap', 'dance']); f.t = 5; } }
  // ----- racers on the open road
  go() {
    const G = this.G, F = G.focus, P = G.player, h = P.car ? P.car.yaw : G.cy, at = (a, r) => G.roads.near(F.x + S(a) * r, F.z + C(a) * r, e => e.c <= 3 && e.main, 4), a = at(h + Math.PI + rnd(.5, -.5), 210), b = G.roads.near(F.x, F.z, e => e.c <= 3 && e.main, 3), c = at(h + rnd(.5, -.5), 800); if (!a || !b || !c || b.d > 60 || Math.hypot(a.x - F.x, a.z - F.z) < 100) return false;
    for (const [k, q] of [['_n1', a], ['_n2', b], ['_n3', c]]) G.places[k] = { x: q.x, z: q.z, rx: q.x, rz: q.z }; let L; try { L = G.race.path({ id: '_night', via: ['_n1', '_n2', '_n3'] }); } catch { L = null; } delete G.race.paths._night; for (const k of ['_n1', '_n2', '_n3']) delete G.places[k]; if (!L || L.len < 450 || L.len > 2600) return false;
    const n = LEAN ? 2 : 2 + Math.floor(rnd(2.4)), R = this.race = { L, t: 0, all: [] }, pool = this.pool().sort(() => Math.random() - .5); for (let i = 0; i < n; i++) { const q = G.race.at(L, 14 - Math.floor(i / 2) * 7, i % 2 ? 1.9 : -1.9), car = this.car(pool[i % pool.length], q.x, q.z, q.yaw, pick(GLOWS.slice(1))[0]); if (!car.spec.open) car.addDriver(null, 90 + i); const r = { c: car, i: 0, d: 0, k: .82 + i * .035 + rnd(.04), lane: (i % 2 ? 1 : -1) * 1.7 }; car.brain = dt => this.drive(r, dt); R.all.push(r); }
    R.me = { c: null, i: 0, d: 0 }; return true;
  }
  drive(r, dt) {
    const G = this.G, R = this.race, c = r.c; if (!R || c === G.player.car) return; if (R.t < 2.4) { c.drive(dt, 1, 0, true); c.vx *= .9; c.vz *= .9; return; } // smoke off the line
    const L = R.L; G.race.follow(L, r); const v = Math.max(0, c.speed), q = G.race.at(L, Math.min(L.len, r.d + 8 + v * .55), r.lane), dy = angd(c.yaw, Math.atan2(q.x - c.x, q.z - c.z)), want = Math.min(41, L.v[Math.min(L.v.length - 1, r.i + Math.round(v * .12))]) * r.k * (1 - G.sky.w.cover * .3) * (1 - G.sky.w.rain * .12); let st = clamp(dy * 2.6, -1, 1), th = v < want ? 1 : v > want + 2 ? -1 : 0;
    for (const o of G.traffic.cars) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 45 || Math.abs(dz) > 45) continue; const sn = S(c.yaw), cs = C(c.yaw), f = dx * sn + dz * cs, l = dx * cs - dz * sn; if (f > 0 && f < 9 + v * .95 && Math.abs(l) < c.r + o.r + .6) { st = clamp(st + (l > 0 ? -.4 : .4), -1, 1); if (f < 5 + v * .3) th = -.6; } }
    if (v < 1) { r.jam = (r.jam || 0) + dt; if (r.jam > 2) { r.jam = 0; const p = G.race.at(L, r.d + 5, r.lane); c.x = p.x; c.z = p.z; c.yaw = p.yaw; c.vx = S(p.yaw) * 7; c.vz = C(p.yaw) * 7; } } else r.jam = 0;
    c.drive(dt, th, st, false); if (Math.abs(st) > .55 && v > 11) c.slip = Math.max(c.slip, 3.6);
  }
  racing(R, dt) {
    const G = this.G, P = G.player, me = P.car; R.t += dt; const lead = R.all.reduce((a, b) => b.d > a.d ? b : a), near = R.all.reduce((a, b) => (b.c.dist ?? 1e9) < (a.c.dist ?? 1e9) ? b : a);
    if ((near.c.dist ?? 999) < 140) { const id = near.c.spec.engine; if (!R.eng || R.eng.key !== id) { R.eng?.stop(); R.eng = G.audio.engine(id); if (R.eng) R.eng.key = id; } const v = Math.abs(near.c.speed); R.eng?.set({ rpm0to1: R.t < 2.4 ? .8 + .1 * S(G.time * 8) : clamp(.42 + (v % 13) / 13 * .5, 0, 1), throttle: 1, x: near.c.x, z: near.c.z }); if (!R.seen && near.c.dist < 90) { R.seen = 1; G.hud.note(me ? X('સ્ટ્રીટ રેસર્સ! પકડી પાડ તો પૈસા', 'Street racers! Beat them and take the money') : X('સ્ટ્રીટ રેસ જાય છે, બાજુ ખસ!', 'Street race coming through, step back!'), 'msg'); } } else if (R.eng) { R.eng.stop(); R.eng = null; }
    if (me) { const m = R.me; m.c = me; G.race.follow(R.L, m); if (m.offR < 14 && near.c.dist < 60) R.in = 1; } else R.in = 0;
    const done = lead.d > R.L.len - 12, won = R.in && R.me.d > R.L.len - 14 && R.me.offR < 25 && !done; if (won) { const v = 250 + R.all.length * 120; G.life.earn(v, X('સ્ટ્રીટ રેસ જીત્યો', 'Won a street race')); G.hud.big(X('તેં બધાને હરાવ્યા!', 'You smoked them all!'), `+${money(v)}`, false, 3.4); G.sfx('mission_pass'); }
    if (won || done || R.t > 100 || (near.c.dist ?? 0) > 520 && R.t > 6 || R.all.every(r => r.c.gone)) { if (done && R.in && !won) G.hud.note(X('રેસર્સ નીકળી ગયા. બીજી વાર!', 'They got away. Next time!'), 'warn'); R.eng?.stop(); for (const r of R.all) this.free_(r.c); this.race = null; }
  }
}
