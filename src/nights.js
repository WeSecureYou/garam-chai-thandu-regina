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
import { redLeft, signalMap } from './actors.js';
import { pilot } from './pilot.js';
const FAST = ['m3c', 'm4c', 'm2c', 'gt63', 'm5', 'rs6', 'p911', 'huracan', 'm3', 'c7', 'gtr', 'r8'], LOUD = [X('એ... હાલો હાલો! ઘુમાવ ભાઈ!', 'Come on, come on! Spin it, brother!'), X('બાપ રે! ટાયર તો ગયાં!', 'Oh man! Those tyres are gone!'), X('વડોદરાનો છોકરો લાગે છે, જોરદાર!', 'Must be a Vadodara boy. Unreal!'), X('વિડિયો ઉતાર, જલદી!', 'Film it, quick!'), X('પોલીસ આવે એ પહેલાં એક રાઉન્ડ વધારે!', 'One more round before the cops come!')], RUN = X('ભાગો! પોલીસ આવી!', 'Run! Police!');
const S = Math.sin, C = Math.cos, ease = t => t * t * (3 - 2 * t);
export class Nights {
  constructor(G) { this.G = G; this.show = null; this.race = null; this.tT = 35; this.rT = 25; this.qT = 14; this.hype = 0; }
  get downtown() { const F = this.G.focus; return Math.hypot(F.x - 60, F.z + 130) < 1500; }
  get dark() { return this.G.U.night.value > .45; }
  // In solo play, don't spawn a second crowd and fleet over a heist or
  // camera cut. Existing events and multiplayer keep their own clocks.
  get free() { const G = this.G; return (G.multi.on || (!G.director?.shot && !(G.life.s.heist?.prep>=2 && G.track?.arrived))) && !G.demo && !G.inside && !G.missions.cur && !G.police.stars && !G.race.on && !G.plane.on && !G.rail.riding && !G.life.s.jail && !G.dying; }
  car(id, x, z, yaw, glow) { const G = this.G, c = new Car(id, x, z, yaw, 'race', G, { color: pick(PAINTS)[0], seed: Math.floor(rnd(1e6)) }); c.keep = true; c.raged = 1; c.brain = () => {}; c.kit = { power: 1.1, top: 1.03, grip: 1.1, brake: 1.1 }; if (glow) underglow(c.v, c.spec, glow); G.traffic.add(c); c.dist = 99; c.sync(0); return c; }
  pool() { return FAST.filter(k => VEHICLES[k]); }
  free_(c) { if (!c || c.gone || c === this.G.player.car) { if (c) c.keep = false; return; } c.brain = null; c.keep = false; c.raged = 0; c.kit = null; c.burn = c.slip = c.ds = 0; c.mode = 'loose'; c.t = 2; c.path = 1; }
  update(dt) {
    const G = this.G; if (G.demo) return; this.smoke(); const T = this.show, R = this.race; if (T) this.takeover(T, dt); else if (this.free && this.downtown && (this.qT -= dt) < 0) { this.qT = 6; if (this.open(70, 1)) this.qT = LEAN ? rnd(110, 70) : rnd(60, 30); } else if (this.dark && this.free && (this.tT -= dt) < 0) { this.tT = 9; if (this.open()) this.tT = rnd(260, 150); }
    if (R) this.racing(R, dt); else if (this.free && !T && (this.rT -= dt * (this.dark ? 1 : .3)) < 0) { this.rT = 8; if (this.go()) this.rT = rnd(150, 70); }
  }
  // where tyres are smoking: traffic stops short of it and walkers turn to film (actors.js)
  smoke() { const G = this.G, T = this.show, me = G.player.car, Z = this.zones ||= []; Z.length = 0; if (T && !T.raid) Z.push(T.ring ||= { x: T.x, z: T.z, r: T.R + 1 }); if (me?.burn > .4) Z.push({ x: me.x, z: me.z, r: 6 }); for (const o of G.multi.others.values()) if (o.v && o.f?.burn > .4) Z.push({ x: o.x, z: o.z, r: 6 }); G.smoke = G.M.smoke = Z.length ? Z : null; }
  // anybody who is not part of the show, inside the ring
  comes(T) { const G = this.G, P = G.player, near = (o, r) => Math.hypot(o.x - T.x, o.z - T.z) < r; return near(P, T.R) || G.traffic.cars.some(c => c.mode !== 'race' && c !== P.car && near(c, T.R + c.spec.length / 2)) || G.peds.list.some(p => near(p, T.R - 1.5)) || [...G.multi.others.values()].some(o => near(o, T.R)); }
  // ----- a junction taken over
  open(at, red = 0) {
    const G = this.G, M = G.M, F = G.focus, V = G.player, sn = S(G.cy), cs = C(G.cy); let best = null, bs = 1e9; const n = M.nodes.length / 2;
    let cl = null; if (red) for (const q of signalMap(M).list) { const d = Math.hypot(q.x - F.x, q.z - F.z); if (d > 230 || d < at) continue; const f = ((q.x - F.x) * sn + (q.z - F.z) * cs) / d, s = d - f * 90 + rnd(40); if (s < bs) { bs = s; cl = q; best = q.nodes[0]; } } else for (let i = 0; i < n; i++) { const x = M.nodes[i * 2], z = M.nodes[i * 2 + 1], d = Math.hypot(x - F.x, z - F.z); if (d > (at ? 400 : 260) || d < (at ?? 95)) continue; const A = M.adj[i]; if (!A || A.length < 4 || (M.nr[i] || 0) < 7) continue; const f = ((x - F.x) * sn + (z - F.z) * cs) / d, s = d - f * 90 - M.nr[i] * 6 + rnd(40); if (s < bs) { bs = s; best = i; } }
    if (best === null) return false; const x = cl ? cl.x : M.nodes[best * 2], z = cl ? cl.z : M.nodes[best * 2 + 1], R = Math.max(10.5, Math.min(14, (M.nr[best] || 8) + 2)), T = this.show = { x, z, R, t: 0, end: rnd(130, 95), cars: [], stars: [], folk: [], lights: [], turn: 0, tt: 0 }; if (red) { T.red = best; T.end = rnd(125, 85); T.calm = Math.random() < .7; }
    const L = G.traffic.cars; for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c !== V.car && c !== G.homeCar && !c.keep && ['ai', 'loose', 'parked'].includes(c.mode) && Math.hypot(c.x - x, c.z - z) < R + 17) { L.splice(i, 1); c.remove(); } }
    const P = this.pool(), glow = () => pick(GLOWS.slice(1))[0], dirs = (cl ? cl.nodes.flatMap(n => M.adj[n].map(e => [n, e])).filter(([n, e]) => e.len > 14 && !(cl.nodes.includes(e.a) && cl.nodes.includes(e.b))) : M.adj[best].map(e => [best, e])).slice(0, red ? 4 : 5).map(([node, q]) => { const e = q.e ?? q, E = M.edges[e] || e; const a = E.a === node, p = E.p, k = a ? 2 : p.length - 4; return { a: Math.atan2(p[k] - x, p[k + 1] - z), w: E.w || 10 }; });
    // Queue cars and crowd so takeover builds smoothly (one car and one person per frame)
    T.carQueue = []; T.starQueue = []; T.folkQueue = [];
    for (const { a, w } of dirs) for (const o of w > 13 && !LEAN && !red ? [-.24, .24] : [0]) { const r = R + 6, q = a + o; T.carQueue.push([pick(P), x + S(q) * r, z + C(q) * r, q + Math.PI + rnd(.5, -.5) + (o ? 0 : .7), glow()]); }
    const ns = red ? LEAN ? 2 : 3 : LEAN ? 1 : 2; for (let i = 0; i < ns; i++) { const a = dirs[0].a + .8 + i * 6.283 / ns; T.starQueue.push([P[(i * 3 + Math.floor(rnd(P.length))) % P.length], x + S(a) * (R - 1.9), z + C(a) * (R - 1.9), a + Math.PI, glow(), a, i]); }
    const m = LEAN ? 8 : red ? 16 : 20; for (let i = 0; i < m; i++) { const a = i / m * 6.283 + rnd(.12, -.12); if (dirs.some(d => Math.abs(angd(d.a, a)) < .12)) continue; const r = R + rnd(1.6, .2); T.folkQueue.push({ a, r, x: x + S(a) * r, z: z + C(a) * r, seed: Math.floor(rnd(1e6)), yaw: a + Math.PI }); }
    G.hud.note(red ? X('લાલ સિગ્નલ પર ડોનટ ચાલુ! જોવા જા', 'Donuts at the red light up ahead!') : X('નજીકમાં સ્ટ્રીટ ટેકઓવર! ગાડીઓ ઘૂમે છે', 'Street takeover nearby! Cars are spinning'), 'msg'); this.hype = 0; return true;
  }
  spin(q, T, dt, on, stop) { // donuts: the nose points in, the tail hangs out and smokes
    const c = q.c; if (c === this.G.player.car || c.gone) return; q.go = clamp((q.go ?? 1) + (stop ? -dt / .35 : dt), 0, 1); if (!stop) q.k = clamp(q.k + (on ? dt / 1.8 : -dt / 1.8), 0, 1); /* somebody there: the driver stops where the car is */ if (q.k <= 0) { c.burn = c.slip = c.vx = c.vz = 0; c.brake = true; return; }
    const w = 2.25 * q.dir * ease(q.k) * q.go; q.a += w * dt; const r = 2.8 + .3 * S(this.G.time * .7 + q.home), e = ease(q.k), hx = T.x + S(q.home) * (T.R - 1.9), hz = T.z + C(q.home) * (T.R - 1.9), ox = c.x, oz = c.z; c.x = hx + (T.x + S(q.a) * r - hx) * e; c.z = hz + (T.z + C(q.a) * r - hz) * e;
    c.yaw = q.a + q.dir * (Math.PI / 2 + .95); if (q.k < 1) c.yaw = q.home + Math.PI + angd(q.home + Math.PI, c.yaw) * e; c.vx = (c.x - ox) / Math.max(dt, .004); c.vz = (c.z - oz) / Math.max(dt, .004); c.steer = -q.dir * .5; c.lean = q.dir * .045 * e; c.burn = e * q.go; c.slip = 7 * e * q.go; c.brake = q.go < 1; c.v.spin(c.speed * dt, dt, 14 * dt);
  }
  takeover(T, dt) {
    const G = this.G, P = G.player, me = P.car, d = Math.hypot(P.x - T.x, P.z - T.z); T.t += dt; if (d > 420 || !this.dark && T.red === undefined && T.t > 20 || G.inside && T.t > 200) return this.close();
    if (T.starQueue?.length) { const [id, cx, cz, yaw, gl, a, i] = T.starQueue.shift(), c = this.car(id, cx, cz, yaw, gl); if (!c.spec.open) c.addDriver(null, 71 + i); T.stars.push({ c, a, home: a, k: 0, dir: i % 2 ? -1 : 1 }); }
    else if (T.carQueue?.length) T.cars.push(this.car(...T.carQueue.shift()));
    if (T.folkQueue?.length) { const q = T.folkQueue.shift(), ch = G.takeChar(null, q.seed, l => (l.age || 30) < 42), p = { ch, a: q.a, r: q.r, x: q.x, z: q.z, st: 'film', t: 0, v: 0, yaw: q.yaw }; ch.group.position.set(p.x, 0, p.z); G.scene.add(ch.group); T.folk.push(p); }
    const inRing = me && Math.hypot(me.x - T.x, me.z - T.z) < T.R - 1, mine = inRing && (me.burn > .4 || me.ds); T.mine = clamp((T.mine || 0) + (inRing ? dt : -dt * .4), 0, 6); if (mine) this.hype += dt;
    // at a red light the crew goes one after another for as long as it stays red, and everybody waits through the green
    if (!T.raid && T.red !== undefined) { const left = redLeft(G, T.red, 0), k = Math.floor((21 - left) / 21 * T.stars.length), on = left > 1.2; if (on && !T.on && d < 90) G.sfx('mission_pass'); T.on = on; const stop = this.comes(T); T.stars.forEach((q, i) => this.spin(q, T, dt, on && i === k && T.mine < .5, stop)); const w = T.stars[Math.floor(G.time / 5) % T.stars.length]; if (!on && w && w.k <= 0 && w.c !== me && G.time % 5 < 3.6) { w.c.burn = .75; w.c.slip = 4.5; w.c.v.spin(0, dt, 13 * dt); } } else if (!T.raid) { if ((T.tt -= dt) < 0) { T.turn++; T.tt = rnd(17, 11); } const stop = this.comes(T), cur = T.turn % T.stars.length; // one car has the middle at a time: the next starts when the last is home
      T.stars.forEach((q, i) => { this.spin(q, T, dt, T.mine < .5 && i === cur && T.stars.every(o => o === q || o.k <= 0), stop); if (q.k <= 0 && i !== cur && !stop && (G.time + i * 2) % 7 < 1.6) { q.c.burn = .75; q.c.slip = 4.5; q.c.v.spin(0, dt, 13 * dt); } }); } else T.stars.forEach(q => this.spin(q, T, dt, false));
    // the crowd
    for (const p of T.folk) {
      const g = p.ch.group, pd = Math.hypot(p.x - G.cam.position.x, p.z - G.cam.position.z); let sp = 0, st = p.st, yaw = Math.atan2(T.x - p.x, T.z - p.z); if ((p.t -= dt) < 0) { p.t = rnd(9, 4); p.st = pick(mine || T.stars.some(q => q.k > .6) ? ['cheer', 'cheer', 'film', 'film', 'clap', 'dance', 'dance2', 'laugh'] : ['film', 'idle', 'idle', 'talk', 'dance', 'laugh', 'text']); }
      let ax = 0, az = 0; if (T.raid) { ax = (p.x - T.x); az = (p.z - T.z); const l = Math.hypot(ax, az); ax /= l; az /= l; sp = T.calm ? 1.5 : 5.2; } else { for (const c of me ? [me] : []) { const x = p.x - c.x, z = p.z - c.z, l = Math.hypot(x, z); if (l < 4.2) { ax = x / l; az = z / l; sp = 3.4; } } if (!sp) { const r = Math.hypot(p.x - T.x, p.z - T.z), hx = T.x + S(p.a) * p.r - p.x, hz = T.z + C(p.a) * p.r - p.z, l = Math.hypot(hx, hz); if (l > .5) { ax = hx / l; az = hz / l; sp = 1.4; } } }
      p.v += (sp - p.v) * (1 - Math.exp(-dt * 6)); if (sp) { p.x += ax * p.v * dt; p.z += az * p.v * dt; yaw = Math.atan2(ax, az); G.walls.push(p, .3); st = 'run'; } p.yaw += angd(p.yaw, yaw) * (1 - Math.exp(-dt * 7)); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; g.visible = pd < 150; setLod(g, pd < 13 ? 0 : pd < 34 ? 1 : 2, [.028, .06]); p.sk = (p.sk || 0) + dt; if (pd < 40 || (p.f = !p.f)) { p.ch.update(p.sk, { speed: p.v > .1 ? p.v : 0, state: sp ? 'run' : st, talking: st === 'talk' }); p.sk = 0; }
    }
    // noise: engine on the limiter, tyres, a bass beat from an open boot
    const star = T.stars.find(q => q.k > .5 || q.c.burn > .5); if (d < 130 && star) { const id = star.c.spec.engine; if (!T.eng || T.eng.key !== id) { T.eng?.stop(); T.eng = G.audio.engine(id); if (T.eng) T.eng.key = id; } T.eng?.set({ rpm0to1: .82 + .12 * S(G.time * 9), throttle: 1, x: star.c.x, z: star.c.z }); if ((T.sk = (T.sk || 0) - dt) < 0) { T.sk = .85; G.sfx('skid', star.c); } } else if (T.eng) { T.eng.stop(); T.eng = null; }
    if (d < 85 && !T.raid && T.cars[0] && (T.bt = (T.bt || 0) - dt) < 0) { T.bt = .47; G.sfx('thump', T.cars[0]); }
    if (d < 45 && !T.raid && (T.say = (T.say ?? 2) - dt) < 0) { T.say = rnd(17, 10); const f = pick(T.folk); if (f) G.bark({ x: f.x, z: f.z, c: f.ch, ch: f.ch }, pick(LOUD)); }
    if (d < 60 && !T.told) { T.told = 1; G.hud.note(me ? X('વચ્ચે જઈને ડોનટ માર: W + Space દબાવી વળાંક આપ', 'Roll into the middle and do a donut: hold W + Space and steer') : X('ગાડી લઈને આવ અને વચ્ચે ડોનટ માર', 'Bring a car and do a donut in the middle'), 'msg'); }
    if (!T.raid && T.t > T.end) { T.raid = 1; T.t = 0; T.end = 1e9; const f = pick(T.folk); if (d < 70 && !T.calm) { if (f) G.bark({ x: f.x, z: f.z, c: f.ch, ch: f.ch }, RUN); G.hud.note(RUN, 'warn'); } if (!T.calm && this.hype > 5 && d < 70) G.crime(1); for (let i = 0; i < (T.calm ? 0 : 2); i++) { const c = G.traffic.spawnAI(70, 170, 'police'); if (c) c.siren = 1; } for (const q of T.stars) setTimeout(() => this.free_(q.c), 1900 + rnd(900)); for (const c of T.cars) setTimeout(() => this.free_(c), rnd(5200, 1500)); }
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
    const L = R.L; G.race.follow(L, r); const v = Math.max(0, c.speed), want = Math.min(33, L.v[Math.min(L.v.length - 1, r.i + Math.round(v * .12))]) * r.k * (1 - G.sky.w.cover * .3) * (1 - G.sky.w.rain * .12); pilot(G, L, r, dt, want);
  }
  racing(R, dt) {
    const G = this.G, P = G.player, me = P.car; R.t += dt; const lead = R.all.reduce((a, b) => b.d > a.d ? b : a), near = R.all.reduce((a, b) => (b.c.dist ?? 1e9) < (a.c.dist ?? 1e9) ? b : a);
    if ((near.c.dist ?? 999) < 140) { const id = near.c.spec.engine; if (!R.eng || R.eng.key !== id) { R.eng?.stop(); R.eng = G.audio.engine(id); if (R.eng) R.eng.key = id; } const v = Math.abs(near.c.speed); R.eng?.set({ rpm0to1: R.t < 2.4 ? .8 + .1 * S(G.time * 8) : clamp(.42 + (v % 13) / 13 * .5, 0, 1), throttle: 1, x: near.c.x, z: near.c.z }); if (!R.seen && near.c.dist < 90) { R.seen = 1; G.hud.note(me ? X('સ્ટ્રીટ રેસર્સ! પકડી પાડ તો પૈસા', 'Street racers! Beat them and take the money') : X('સ્ટ્રીટ રેસ જાય છે, બાજુ ખસ!', 'Street race coming through, step back!'), 'msg'); } } else if (R.eng) { R.eng.stop(); R.eng = null; }
    if (me) { const m = R.me; m.c = me; G.race.follow(R.L, m); if (m.offR < 14 && near.c.dist < 60) R.in = 1; } else R.in = 0;
    const done = lead.d > R.L.len - 12, won = R.in && R.me.d > R.L.len - 14 && R.me.offR < 25 && !done; if (won) { const v = 250 + R.all.length * 120; G.life.earn(v, X('સ્ટ્રીટ રેસ જીત્યો', 'Won a street race')); G.hud.big(X('તેં બધાને હરાવ્યા!', 'You smoked them all!'), `+${money(v)}`, false, 3.4); G.sfx('mission_pass'); }
    if (won || done || R.t > 100 || (near.c.dist ?? 0) > 520 && R.t > 6 || R.all.every(r => r.c.gone)) { if (done && R.in && !won) G.hud.note(X('રેસર્સ નીકળી ગયા. બીજી વાર!', 'They got away. Next time!'), 'warn'); R.eng?.stop(); for (const r of R.all) this.free_(r.c); this.race = null; }
  }
}
