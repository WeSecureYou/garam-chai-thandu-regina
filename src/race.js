// Street races on real Regina roads, against rivals or friends in the same room.
import * as THREE from 'three';
import { VEHICLES } from './vehicles.js';
import { Car, COLORS, angd, clamp, pick } from './actors.js';
import { X } from './lifeui.js';
import { money } from './life.js';
import { LEAN } from './lean.js';
import { setLod } from './lod.js';
import { pilot } from './pilot.js';
import { GRID, lapPoints } from './track.js';
export const COURSES = [
  { id: 'gp', gu: 'રેજાઈના ગ્રાં પ્રી (F1)', en: 'Regina Grand Prix (F1)', free: 3, fee: 500, win: 5000 },
  { id: 'loop', gu: 'ડાઉનટાઉન ચક્કર', en: 'Downtown loop', via: ['victoriapark', 'library', 'cornwall', 'station', 'policehq', 'chaistall', 'victoriapark'], fee: 100, win: 450 },
  { id: 'lake', gu: 'વાસ્કાના સ્પ્રિન્ટ', en: 'Wascana sprint', via: ['victoriapark', 'legislature', 'museum', 'wascanalake', 'sciencecentre'], fee: 200, win: 900 },
  { id: 'cross', gu: 'સ્ટેડિયમથી ધાબા', en: 'Stadium to dhaba', via: ['brandt', 'station', 'warehouse', 'dhaba'], fee: 300, win: 1400 },
  { id: 'west', gu: 'કેથેડ્રલ ઘુમાવ', en: 'Cathedral twist', via: ['cathedral', 'brandt', 'warehouse', 'cityhall', 'cathedral'], fee: 250, win: 1100 },
  { id: 'uni', gu: 'યુનિવર્સિટી રન', en: 'University run', via: ['station', 'broadway', 'conexus', 'university'], fee: 400, win: 2000 }];
const NAMES = [X('બકો', 'Bako'), X('ટીનો', 'Tino'), X('જીગી', 'Jigi'), X('હર્ષ ટર્બો', 'Harsh Turbo'), X('પિન્કી રેસર', 'Pinky Racer'), X('મોન્ટુ', 'Montu'), X('રિન્કુ ડ્રિફ્ટ', 'Rinku Drift')];
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor(t * 10 % 10)}`;
const sr = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const num = (v, d = 0) => Number.isFinite(v) ? v : d;
export class Race {
  constructor(G) { this.G = G; this.on = null; this.paths = {}; this.marks = []; this.guest = {}; this.n = 4; this.ai = 2; this.bet = 500; }
  aiCount(humans, want = this.ai) { return clamp(Math.floor(num(want, 0)), 0, Math.max(0, 7 - humans)); }
  // built-in courses, the player's own, and ones friends sent along with an invitation
  course(id, trk) { const C = COURSES.find(c => c.id === id) || (this.G.life.s.tracks || []).find(c => c.id === id); if (C || !trk) return C || this.guest[id]; const f = v => Number.isFinite(+v) ? clamp(+v, -8400, 8400) : 0; if (typeof id !== 'string' || !/^t[a-z0-9]{4,12}$/.test(id) || !Array.isArray(trk.pts) || trk.pts.length < 2) return null; const n = String(trk.n || 'Track').replace(/[<>&"'`]/g, '').slice(0, 22); const keys = Object.keys(this.guest); if (keys.length >= 20 && !this.guest[id]) delete this.guest[keys[0]]; return this.guest[id] = { id, gu: n, en: n, pts: trk.pts.slice(0, 24).map(p => [f(p?.[0]), f(p?.[1])]), loop: trk.loop ? 1 : 0, laps: clamp(Math.floor(+trk.laps) || 1, 1, 5), own: 1 }; }
  pack(id) { const C = this.course(id); return C?.pts ? { n: C.en, pts: C.pts, loop: C.loop, laps: C.laps } : undefined; }
  stops(C) { if (!C.pts) return C.via.map(k => this.G.places[k]); const P = C.pts.map(([x, z]) => ({ rx: x, rz: z })), o = []; for (let i = 0; i < (C.loop ? C.laps : 1); i++) o.push(...P); if (C.loop) o.push(P[0]); return o; }
  fee(C) { return C.own ? this.bet : C.fee; } win(C) { return C.own ? this.bet * (this.n + 1) * .95 : C.win; }
  // one line along the streets, with how fast each bend can be taken
  path(C) {
    if (this.paths[C.id]) return this.paths[C.id]; const G = this.G, P = []; let a = null;
    const gr = C.free ? 2.7 : 1; if (C.free) P.push(...lapPoints(C.free)); else for (const p of this.stops(C)) { if (a) { const r = G.router.route(a.rx, a.rz, p.rx, p.rz, true)?.pts; if (r) for (let i = 0; i < r.length; i += 2) { const q = [r[i], r[i + 1]], n = P.length; if (n && Math.hypot(q[0] - P[n - 1][0], q[1] - P[n - 1][1]) < 1.5) continue; while (P.length > 1) { const b = P[P.length - 1], c = P[P.length - 2], x1 = b[0] - c[0], z1 = b[1] - c[1], x2 = q[0] - b[0], z2 = q[1] - b[1]; if ((x1 * x2 + z1 * z2) / (Math.hypot(x1, z1) * Math.hypot(x2, z2) || 1) > -.75) break; P.pop(); } const e = P[P.length - 1]; if (!e || Math.hypot(q[0] - e[0], q[1] - e[1]) > 1.5) P.push(q); } } a = p; }
    const o = []; let len = 0; for (let i = 0; i < P.length; i++) { if (i) { const [x0, z0] = P[i - 1], [x1, z1] = P[i], d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(d / 6)); for (let k = 1; k <= n; k++) o.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); } else o.push(P[0]); }
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < o.length - 1; i++) { o[i][0] = o[i][0] * .5 + (o[i - 1][0] + o[i + 1][0]) * .25; o[i][1] = o[i][1] * .5 + (o[i - 1][1] + o[i + 1][1]) * .25; }
    const s = [0], v = []; for (let i = 1; i < o.length; i++) s.push(len += Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); for (let i = 0; i < o.length; i++) { const p = o[Math.max(0, i - 2)], q = o[i], r = o[Math.min(o.length - 1, i + 2)], a1 = Math.atan2(q[0] - p[0], q[1] - p[1]), a2 = Math.atan2(r[0] - q[0], r[1] - q[1]), k = Math.abs(angd(a1, a2)) / Math.max(4, Math.hypot(r[0] - p[0], r[1] - p[1]) / 2); v.push(i < 2 || i > o.length - 3 ? 90 : Math.min(90, Math.sqrt(8.2 * gr / Math.max(k, 1e-4)))); }
    for (let i = o.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 6.5 * gr * (s[i + 1] - s[i]))); const flat = new Float32Array(o.length * 2); o.forEach((q, i) => flat.set(q, i * 2)); const cp = []; for (let d = 170; d < len - 90; d += 170) cp.push(s.findIndex(x => x >= d)); cp.push(o.length - 1); return this.paths[C.id] = { o, s, v, len, flat, cp, free: C.free ? 1 : 0 };
  }
  at(L, d, off = 0) { let i = Math.min(L.o.length - 2, Math.max(0, L.s.findIndex(x => x > d) - 1)); if (d >= L.len) i = L.o.length - 2; const a = L.o[i], b = L.o[i + 1], t = clamp((d - L.s[i]) / (L.s[i + 1] - L.s[i] || 1), 0, 1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { x: a[0] + dx * t - dz / l * off, z: a[1] + dz * t + dx / l * off, yaw: Math.atan2(dx, dz), i }; }
  // where a car is along the course; it cannot jump ahead by cutting far across the city
  follow(L, r) { const c = r.c; let b = 1e9, bi = r.i; for (let i = Math.max(0, r.i - 3); i < Math.min(L.o.length, r.i + 16); i++) { const d = Math.hypot(L.o[i][0] - c.x, L.o[i][1] - c.z); if (d < b) { b = d; bi = i; } } r.offR = b; if (b < 30) { r.i = bi; r.d = L.s[bi]; } }
  // ----- before the start
  best() { const G = this.G, own = G.life.s.cars.filter(k => VEHICLES[k] && !VEHICLES[k].twoWheeler).sort((a, b) => VEHICLES[b].topSpeed - VEHICLES[a].topSpeed)[0]; return own || 'rickshaw'; }
  start(id, mates = null, slot = 0, f1 = !!mates && id === 'gp', opts = null) {
    const G = this.G, P = G.player, C = this.course(id), L = C && this.path(C); if (!L || L.len < 200) return false; if (mates && !this.on && !G.dying) this.free(); if (G.uber.on) { G.uber.cancel(); if (G.uber.on) return false; } if (this.on || G.inside || G.dying) { if (G.inside) G.hud.note(X('પહેલાં બહાર નીકળ', 'Go outside first'), 'warn'); return false; } if (G.missions.cur) { G.hud.note(X('પહેલાં મિશન પતાવ', 'Finish the mission first'), 'warn'); return false; } if (G.police.stars) { G.hud.note(X('પહેલાં પોલીસથી છટક', 'Lose the police first'), 'warn'); return false; }
    if (!mates && !G.life.spend(this.fee(C), X('રેસની એન્ટ્રી', 'Race entry'))) return false; let c = f1 ? null : P.car && !P.car.net && !P.car.spec.twoWheeler && P.car.id !== 'police' ? P.car : null; if (P.car && !c) G.exit(true); if (f1) { c = G.deliverCar('f1'); c.keep = true; } else if (!c) { const h = G.homeCar && !G.homeCar.gone && !G.homeCar.spec.twoWheeler ? G.homeCar : null; c = h || G.deliverCar(this.best()); c.mine = 1; G.homeCar = c; }
    const ai = mates ? this.aiCount(mates.length + 1, opts?.ai ?? 0) : 0, seed = clamp(Math.floor(num(opts?.seed, 1 + Math.floor(Math.random() * 999999))), 1, 1e6), lead = mates ? (opts?.lead || G.multi.me) : null;
    this.on = { C, L, win: this.win(C), t: 0, hold: 1, cd: 4.6, all: [], aiCars: [], cp: 0, mates, stuck: 0, done: 0, aiCount: ai, aiSeed: seed, lead, isLead: !mates || lead === G.multi.me, aiT: 0 }; G.waypoint = null; for (const id of mates || []) { const o = G.multi.others.get(id); if (o) { o.fin = 0; o.d.q = 0; } } G.lifeui.fade(() => this.on && this.setup(c, slot)); return true;
  }
  // Friends said yes, so everyone goes to the same start line whatever they were doing: riding along in somebody's car,
  // indoors, on a mission, in a taxi or running from the police. Before, any of these left a player where they stood.
  free() {
    const G = this.G, P = G.player, M = G.missions; G.uber.end(); G.thru?.clear(); if (P.ride) G.multi.getOff(); if (G.plane.on) G.plane.exit(); if (G.rail?.riding) { G.rail.riding = null; G.life.s.rail = null; G.me.group.visible = true; }
    if (G.inside) G.leaveNow(true); if (M.cur) M.leave();
    G.police.clear(); G.phone.close(); if (G.lobby.up) G.hud.close(); if (G.paused) { G.hud.close(); G.play(); }
  }
  placeAt(L, c, n) { const q = this.at(L, 26 - Math.floor(n / 2) * 8, n % 2 ? 1.9 : -1.9); c.x = q.x; c.z = q.z; c.yaw = q.yaw; c.vx = c.vz = c.yr = c.steer = 0; c.dead = 0; c.sync(0); }
  setup(c, slot) {
    const G = this.G, P = G.player, R = this.on, { L, mates, C } = R; if (P.car !== c) { if (P.car) G.exit(true); G.getIn(c); } this.clearRoad(L);
    const me = { c, me: 1, n: X(G.myName(), G.myName()), i: 0, d: 0 }; R.all.push(me); this.placeAt(L, c, mates ? slot : 3); R.me = me; R.rivalQueue = []; this.crowd(R); G.cy = c.yaw; G.camBack = 0;
    const paint = ['#c8102e', '#0b3fa8', '#f28a1a', '#0e7a5a', '#e9e9e6', '#1b1d22', '#e0c020'];
    if (!mates) { const v = VEHICLES[c.id], top = v.topSpeed * (c.kit?.top || 1), pool = Object.keys(VEHICLES).filter(k => { const q = VEHICLES[k]; return !q.twoWheeler && !q.track && !['police', 'plow', 'citybus', 'bus', 'truck'].includes(k) && q.topSpeed > top * .72 && q.topSpeed < top * 1.3; }), nm = [...NAMES].sort(() => Math.random() - .5); for (let i = 0; i < Math.min(7, C.own || C.free ? this.n : 4); i++) { const k = c.id === 'f1' ? 'f1' : pool.length ? pick(pool) : c.id; R.rivalQueue.push({ k, mode: 'race', opt: k === 'f1' ? { color: paint[i], seed: i } : undefined, kit: { power: clamp(top / VEHICLES[k].topSpeed, .8, 1.35), top: clamp(top / VEHICLES[k].topSpeed, .85, 1.3), grip: 1.06, brake: 1.15 }, drv: 40 + i, slot: i < 3 ? i : i + 1, n: nm[i], kk: .9 + i * .045 + Math.random() * .04, lane: (i % 2 ? 1 : -1) * (1 + Math.random() * 1.6), ai: 0 }); } }
    else if (R.aiCount > 0) {
      const rng = sr(R.aiSeed), isF1 = !!C.free, pool = Object.keys(VEHICLES).filter(k => { const q = VEHICLES[k]; return !q.twoWheeler && !q.track && !['police', 'plow', 'citybus', 'bus', 'truck'].includes(k) && q.topSpeed > 32 && q.topSpeed < 58; }), nm = [...NAMES].map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), top = 46;
      for (let i = 0; i < R.aiCount; i++) {
        const k = isF1 ? 'f1' : pool.length ? pool[Math.floor(rng() * pool.length)] : 'm5';
        const col = isF1 ? paint[i % paint.length] : COLORS[Math.floor(rng() * COLORS.length)];
        R.rivalQueue.push({ k, mode: R.isLead ? 'race' : 'net', opt: { color: col, seed: isF1 ? i : R.aiSeed + i }, kit: R.isLead ? { power: clamp(top / VEHICLES[k].topSpeed, .8, 1.35), top: clamp(top / VEHICLES[k].topSpeed, .85, 1.3), grip: 1.06, brake: 1.15 } : null, drv: 40 + i, slot: mates.length + 1 + i, n: nm[i % nm.length], kk: .9 + i * .045 + rng() * .04, lane: (i % 2 ? 1 : -1) * (1 + rng() * 1.6), ai: 1, aiIdx: i });
      }
    }
    this.spawnRival(R);
    G.hud.objective(C, X('તૈયાર!', 'Get ready!'), ''); G.audioMood('chase');
  }
  spawnRival(R) {
    const q = R.rivalQueue?.shift(); if (!q) return; const G = this.G;
    const r = new Car(q.k, 0, 0, 0, q.mode, G, q.opt); r.keep = true; r.raged = 1;
    if (q.kit) r.kit = q.kit; if (r.spec.open) r.addDriver(null, q.drv);
    r.v.group.visible = true; G.traffic.add(r); this.placeAt(R.L, r, q.slot);
    const e = q.ai
      ? { c: r, n: q.n, i: 0, d: 0, ai: 1, aiIdx: q.aiIdx, net: R.isLead ? 0 : 1, buf: [], k: q.kk, lane: q.lane, fin: 0 }
      : { c: r, n: q.n, i: 0, d: 0, k: q.kk, lane: q.lane };
    if (!q.ai || R.isLead) r.brain = dt => this.rival(e, dt);
    R.all.push(e); if (q.ai) R.aiCars.push(e);
  }
  // the marshals keep ordinary traffic off the course
  clearRoad(L) { const G = this.G, T = G.traffic, near = c => { for (let i = 0; i < L.o.length; i += 3) if (Math.abs(L.o[i][0] - c.x) < 12 && Math.abs(L.o[i][1] - c.z) < 12) return true; return false; }; for (let i = T.cars.length - 1; i >= 0; i--) { const c = T.cars[i]; if (c === G.player.car || c === G.homeCar || c.keep || !['ai', 'loose', 'parked'].includes(c.mode) || !near(c)) continue; T.cars.splice(i, 1); c.remove(); } }
  rival(r, dt) {
    const R = this.on, c = r.c; if (!R || R.hold) { c.drive(dt, 0, 0, true); return; } const L = R.L; this.follow(L, r); if (r.fin) { c.drive(dt, c.speed > 1 ? -.6 : 0, 0, false); return; }
    const v = Math.max(0, c.speed), gap = R.me.d - r.d, want = L.v[Math.min(L.v.length - 1, r.i + Math.round(v * .12))] * r.k * clamp(1 + gap / 900, .86, 1.16) * (1 - this.G.sky.w.cover * .12) * (1 - this.G.sky.w.rain * .1); pilot(this.G, L, r, dt, want); if (L.len - r.d < 8) this.finish(r);
  }
  // people who came to watch, on both sides of the start (added one per frame in fans())
  crowd(R) { const G = this.G, L = R.L, n = LEAN ? 6 : 14, w = L.free ? 0 : (G.roads.near(L.o[4][0], L.o[4][1], null)?.e.w || 9) / 2 + 1.5; R.folk = []; R.folkQueue = []; if (L.free) return; for (let i = 0; i < n; i++) { const q = this.at(L, 8 + Math.floor(i / 2) * 3.1 + Math.random(), (i % 2 ? 1 : -1) * (w + Math.random() * 1.4)); R.folkQueue.push({ x: q.x, z: q.z, ry: q.yaw + (i % 2 ? 1 : -1) * Math.PI / 2, seed: Math.floor(Math.random() * 1e6), st: pick(['cheer', 'film', 'clap', 'dance']), t: 2 + Math.random() * 5 }); } }
  fans(R, dt) { const G = this.G; if (R.folkQueue?.length) { const p = R.folkQueue.shift(), ch = G.takeChar(null, p.seed, l => (l.age || 30) < 45); ch.group.position.set(p.x, 0, p.z); ch.group.rotation.y = p.ry; G.scene.add(ch.group); R.folk.push({ ch, st: p.st, t: p.t }); } for (const p of R.folk || []) { const g = p.ch.group, d = Math.hypot(g.position.x - G.cam.position.x, g.position.z - G.cam.position.z); g.visible = d < 140; if (!g.visible) continue; if ((p.t -= dt) < 0) { p.t = 4 + Math.random() * 5; p.st = pick(['cheer', 'cheer', 'film', 'clap', 'dance', 'laugh']); } setLod(g, d < 13 ? 0 : d < 34 ? 1 : 2, [.028, .06]); p.ch.update(dt, { speed: 0, state: p.st, talking: false }); } }
  finish(r) { const R = this.on; if (r.fin) return; r.fin = R.t; r.pos = R.all.filter(q => q.fin).length; }
  // ----- running
  gate(n) {
    let g = this.marks[n]; if (!g) { const G = this.G, m = new THREE.MeshBasicMaterial({ color: '#ffab1a', transparent: true, opacity: .8, fog: false }), a = new THREE.Mesh(new THREE.TorusGeometry(7.2, .13, 8, 40, Math.PI), m), t = document.createElement('canvas'); t.width = 256; t.height = 32; const x = t.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#111'; x.fillRect(i * 16, j * 16, 16, 16); } g = this.marks[n] = new THREE.Group(); const f = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 1.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(t), side: THREE.DoubleSide })); f.position.y = 5.6; g.add(a, f); g.a = a; g.f = f; G.scene.add(g); } return g;
  }
  gotAi(id, d) {
    const R = this.on, M = this.G.multi; if (!R?.mates?.includes(id) || !Array.isArray(d.a)) return;
    // after the host has gone, several may be driving the rivals: the lowest lasting id goes on, the others follow
    if (R.isLead || R.lead !== id) { const now = R.isLead ? M.sid : M.others.get(R.lead)?.d.id; if (now && !(M.others.get(id)?.d.id < now)) return; this.takeLead(id); }
    R.aiH = R.t;
    const w = num(d.w);
    for (const a of d.a.slice(0, R.aiCars.length)) {
      if (!Array.isArray(a)) continue;
      const idx = Math.floor(num(a[0], -1)), e = R.aiCars[idx];
      if (!e || e.c.gone) continue;
      const x = clamp(num(a[1]), -8000, 8000), z = clamp(num(a[2]), -8000, 8000), yaw = num(a[3]), vx = clamp(num(a[4]), -90, 90), vz = clamp(num(a[5]), -90, 90), dist = clamp(num(a[6]), 0, 1e5), fin = clamp(num(a[7]), 0, 9e6), brk = !!a[8];
      e.d = dist; if (fin > 0 && !e.fin) e.fin = fin; e.c.brake = brk;
      if (e.buf.length && w <= e.buf.at(-1).w) continue;
      e.buf.push({ w, i: 0, x, z, y: 0, a: yaw, vx, vz, sa: 0 });
      if (e.buf.length > 8) e.buf.shift();
    }
  }
  takeLead(newLead) {
    const R = this.on, G = this.G; if (!R || !R.mates || !R.aiCars.length) return;
    R.lead = newLead; R.aiH = R.t;
    if (newLead === G.multi.me && !R.isLead) {
      R.isLead = true;
      for (const e of R.aiCars) {
        if (e.c.gone) continue;
        e.net = 0; e.c.mode = 'race';
        e.c.kit ||= { power: clamp(46 / VEHICLES[e.c.id].topSpeed, .8, 1.35), top: clamp(46 / VEHICLES[e.c.id].topSpeed, .85, 1.3), grip: 1.06, brake: 1.15 };
        this.follow(R.L, e);
        e.c.brain = dt => this.rival(e, dt);
      }
    } else if (newLead !== G.multi.me && R.isLead) {
      R.isLead = false; for (const e of R.aiCars) { if (e.c.gone) continue; e.net = 1; e.c.mode = 'net'; e.c.brain = null; e.buf = []; e.fin = 0; }
    }
  }
  // A friend's line broke, or the host left and everybody has a new id: their place in the race is kept by their lasting id.
  lost(id, o, soft) { const R = this.on, i = R?.mates ? R.mates.indexOf(id) : -1; if (i < 0 || !o.d.id) return; (R.was ||= new Map()).set(o.d.id, { i, fin: o.fin, lead: soft && R.lead === id }); R.mates[i] = ''; }
  back(id, o) { const R = this.on, w = R?.was?.get(o.d.id); if (!w || !o.d.q && R.t > 8) return; /* a page opened again is no longer driving */ R.was.delete(o.d.id); R.mates[w.i] = id; o.fin = w.fin; if (w.lead) R.lead = id; }
  rank() { const R = this.on, A = [...R.all]; if (R.mates) for (const id of R.mates) { const o = this.G.multi.others.get(id); if (o) A.push({ d: o.d.q || 0, fin: o.fin, n: X(o.d.n, o.d.n), net: 1 }); } return A.sort((a, b) => (a.fin || 1e6) - (b.fin || 1e6) || b.d - a.d); }
  update(dt) {
    const G = this.G, R = this.on; if (!R?.me) return; const L = R.L, me = R.me, c = me.c, P = G.player; if (G.dying || G.life.s.jail || P.car !== c && !R.hold || c.gone) return this.end(X('રેસ છોડી દીધી', 'You left the race'));
    this.spawnRival(R); this.fans(R, dt); if (R.hold) { const n = Math.ceil(R.cd - .6); R.cd -= dt; const k = Math.ceil(R.cd - .6); if (k !== n && k >= 0) { G.moment(k || 'go'); G.hud.big(k ? X(['', 'એક', 'બે', 'ત્રણ'][k] || '', String(k)) : X('દોડાવ!', 'Go!'), '', false, .9); } if (R.cd <= .6) R.hold = 0; } else R.t += dt;
    if (R.mates && R.aiCars.length) {
      if (R.isLead) {
        if ((R.aiT -= dt) <= 0) {
          R.aiT = .09;
          const live = R.mates.filter(id => G.multi.others.has(id));
          if (live.length) {
            const list = R.aiCars.filter(e => !e.c.gone).map(e => [e.aiIdx, +e.c.x.toFixed(2), +e.c.z.toFixed(2), +e.c.yaw.toFixed(3), +e.c.vx.toFixed(1), +e.c.vz.toFixed(1), Math.round(e.d), +(e.fin || 0).toFixed(2), e.c.brake ? 1 : 0]);
            const w = Math.round((G.now || performance.now()) * 10) / 10;
            for (const id of live) G.multi.tell('rai', { w, a: list }, id);
          }
        }
      } else if (R.t - (R.aiH ||= 0) > 3) this.takeLead(G.multi.me); // whoever drove the rivals has finished, left or gone silent
      else {
        const lo = G.multi.others.get(R.lead), q = this.aq ||= {};
        for (const e of R.aiCars) if (!e.c.gone && e.buf.length) {
          const at = lo?.at !== undefined ? lo.at : e.buf.at(-1).w;
          G.multi.curve(e.buf, at, q);
          e.c.x = q.x; e.c.z = q.z; e.c.yaw = q.a; e.c.vx = q.vx; e.c.vz = q.vz;
          e.c.v.spin?.(e.c.speed * dt); e.c.sync(dt);
        }
      }
    }
    if (c.dmg > .85) c.dmg = .85; this.follow(L, me); if (!me.fin) { const cp = L.cp[R.cp]; if (me.i >= cp - 1 && me.offR < 16) { if (R.cp === L.cp.length - 1) { this.finish(me); return this.won(); } R.cp++; G.sfx('coin'); } R.stuck = me.offR > 45 ? R.stuck + dt : 0; if (R.stuck > 3.5) { R.stuck = 0; const p = this.at(L, me.d, 0); c.x = p.x; c.z = p.z; c.yaw = p.yaw; c.vx = c.vz = 0; G.cy = p.yaw; G.hud.note(X('રસ્તા પર પાછો', 'Back on the course'), 'warn'); } }
    for (let n = 0; n < 2; n++) { const g = this.gate(n), i = L.cp[R.cp + n]; g.visible = i !== undefined; if (i === undefined) continue; const q = this.at(L, L.s[i], 0), end = R.cp + n === L.cp.length - 1; g.position.set(q.x, 0, q.z); g.rotation.y = q.yaw; g.a.material.opacity = n ? .35 : .85; g.a.material.color.set(end ? '#48e05a' : '#ffab1a'); g.f.visible = end; }
    G.route = { pts: L.flat.subarray(Math.max(0, me.i * 2)) }; G.routeT = 1; const A = this.rank(), pos = A.indexOf(me) + 1; if ((R.hT = (R.hT || 0) - dt) < 0) { R.hT = .1; G.hud.objective(R.C, X(`${pos}/${A.length} નંબર · ${Math.max(0, Math.round(L.len - me.d))} મી બાકી`, `Position ${pos} of ${A.length} · ${Math.max(0, Math.round(L.len - me.d))} m left`), clock(R.t)); }
  }
  won() {
    const G = this.G, R = this.on, me = R.me, C = R.C, s = G.life.s, pos = this.rank().indexOf(me) + 1, prize = R.mates ? [600, 250, 100][pos - 1] || 50 : [R.win, C.own ? R.win * .2 : R.win * .45, C.own ? 0 : R.win * .2][pos - 1] || 0, B = s.races ||= {}, rec = !B[C.id] || R.t < B[C.id].t; if (rec) B[C.id] = { t: +R.t.toFixed(1), car: me.c.id }; if (R.mates) G.multi.tell('fin', { v: +R.t.toFixed(1) });
    if (prize) G.life.earn(Math.round(prize), X('રેસનું ઇનામ', 'Race prize')); G.moment(pos === 1 ? 'win' : 'lose', pos); G.hud.big(pos === 1 ? X('પહેલો નંબર!', 'You won!') : X(`${pos}મો નંબર`, `Finished ${pos}${['', 'st', 'nd', 'rd'][pos] || 'th'}`), `${clock(R.t)}${prize ? ` · +${money(Math.round(prize))}` : ''}${rec ? ` · ${G.hud.lang() === 'en' ? 'best time' : 'નવો રેકોર્ડ'}` : ''}`, pos > 3, 5); G.audioMood(pos === 1 ? 'win' : 'calm'); setTimeout(() => { if (!this.on) G.audioMood('calm'); }, 8000); R.done = 1; this.end();
  }
  end(why) { const G = this.G, R = this.on; if (!R) return; this.on = null; for (const p of R.folk || []) { G.scene.remove(p.ch.group); G.giveChar(p.ch); } if (R.C.own && R.done && !R.mates && Math.random() < .35) setTimeout(() => { G.hud.note(X('કોઈએ પોલીસને ફોન કર્યો!', 'Someone called the police on the street race!'), 'warn'); G.crime(1); }, 4000); for (const r of R.all) if (!r.me) { if (r.net) { const i = G.traffic.cars.indexOf(r.c); if (i >= 0) G.traffic.cars.splice(i, 1); if (!r.c.gone) r.c.remove(); } else { r.c.brain = null; r.c.keep = false; r.c.raged = 0; r.c.mode = 'loose'; r.c.t = 2; r.c.path = 1; r.c.kit = null; } } for (const g of this.marks) if (g) g.visible = false; G.route = null; G.routeT = 0; G.hud.objective(); if (why) { G.hud.note(why, 'warn'); G.audioMood('calm'); if (R.mates) G.multi.tell('fin', { v: 9e6 }); } G.persist(); }
  // ----- the app
  page(ph) {
    const G = this.G, b = o => ph.b(o), s = G.life.s, M = G.multi, B = s.races || {}; if (this.on) return ph.head('રેસ', 'Races') + `<div class="hero"><b>${b(this.on.C)}</b></div>` + ph.btn('રેસ છોડો', 'Quit the race', 'rquit', { k: 'cta alt red' }); if (ph.arg === 'new') return this.editor(ph); const c = ph.arg && this.course(ph.arg);
    if (c) { const L = this.path(c); return ph.head(c.gu, c.en) + `<canvas class="crs" width="600" height="420"></canvas><div class="cell">${ph.row(b(X('લંબાઈ', 'Length')), '', (L.len / 1000).toFixed(1) + ' km')}${ph.row(b(X('એન્ટ્રી', 'Entry fee')), '', money(this.fee(c)))}${ph.row(b(X('પહેલું ઇનામ', 'First prize')), '', money(this.win(c)))}${ph.row(b(X('તારો બેસ્ટ ટાઇમ', 'Your best time')), B[c.id] ? b(VEHICLES[B[c.id].car]) : '', B[c.id] ? clock(B[c.id].t) : '–')}</div>` + (c.own || c.free ? `<h4>${b(X('હરીફ', 'Racers'))}</h4><div class="chips">${[1, 2, 4, 6, 7].map(n => `<button data-a="rk:n:${n}" class="${n === this.n ? 'on' : ''}">${n}</button>`).join('')}</div>` : '') + (c.own ? `<h4>${b(X('શરત (દરેકની)', 'Bet, each'))}</h4><div class="chips">${[0, 100, 500, 2000, 10000].map(n => `<button data-a="rk:bet:${n}" class="${n === this.bet ? 'on' : ''}">${money(n)}</button>`).join('')}</div>` : '') + (M.on && M.others.size ? `<h4>${b(X('મિત્રો સાથે કમ્પ્યુટર હરીફ', 'Computer racers with friends'))}</h4><div class="chips">${[0, 1, 2, 3, 4].filter(n => n <= Math.max(0, 6 - M.others.size)).map(n => `<button data-a="rk:ai:${n}" class="${n === this.aiCount(M.others.size + 1) ? 'on' : ''}">${n}</button>`).join('')}</div>` : '') + (c.free ? ph.btn('F1 કારમાં રેસ', 'Race an F1 car', `rgo:${c.id}:f1`, { off: !ph.L.can(this.fee(c)) }) + ph.btn('મારી ગાડીમાં રેસ', 'Race my own car', `rgo:${c.id}`, { k: 'cta alt', off: !ph.L.can(this.fee(c)) }) + ph.btn('રસ્તો બતાવો', 'Directions', 'rk:way', { k: 'cta alt' }) : ph.btn(c.own ? 'સ્ટ્રીટ રેસર્સને બોલાવો' : 'રેસ શરૂ કરો', c.own ? 'Call the street racers' : 'Race against rivals', `rgo:${c.id}`, { off: !ph.L.can(this.fee(c)) })) + (M.on && M.others.size ? ph.btn('મિત્રો સાથે રેસ', 'Race your friends', `rinv:${c.id}`, { k: 'cta alt' }) : `<p class="mut">${b(X('મિત્રો સાથે રેસ કરવા Game Center માં રૂમ ખોલ.', 'To race friends, open a room in Game Center first.'))}</p>`) + (c.own && !this.guest[c.id] ? ph.btn('ટ્રેક કાઢી નાખો', 'Delete this track', `rk:del:${c.id}`, { k: 'cta alt red' }) : ''); }
    return ph.head('રેસ', 'Races') + `<p class="mut">${ph.t(X('પોતાની ગાડી લઈને આવ. ગાડી ન હોય તો કાકાની રિક્ષા તો છે જ.', 'Bring your own car. If you have none, there is always the rickshaw.'))}</p>${ph.btn('પોતાનો ટ્રેક બનાવો', 'Make your own track', 'arg:new')}${(s.tracks || []).length ? `<h4>${b(X('તારા ટ્રેક', 'Your tracks'))}</h4><div class="cell">${s.tracks.map(c => ph.row(b(c), `${(this.path(c).len / 1000).toFixed(1)} km${B[c.id] ? ` · ${clock(B[c.id].t)}` : ''}`, '', `arg:${c.id}`)).join('')}</div>` : ''}<h4>${b(X('તૈયાર રેસ', 'Races'))}</h4><div class="cell">${COURSES.map(c => ph.row(b(c), `${(this.path(c).len / 1000).toFixed(1)} km${B[c.id] ? ` · ${clock(B[c.id].t)}` : ''}`, money(c.win), `arg:${c.id}`)).join('')}</div>`;
  }
  do(ph, f, a) { const G = this.G; if (f === 'rk') return this.edit(ph, a); if (f === 'rgo') { ph.close(); const M = G.multi, solo = () => { G.play(); if (this.start(a[0], null, 0, a[1] === 'f1') && !M.on) setTimeout(() => this.on || G.inv.offer('race', a[0]), 9e4); }; if (!M.others.size) return solo(); G.lifeui.menu(X('કોની સાથે?', 'Who are you racing?'), '', [{ k: 'hot', t: X('મિત્રો સાથે', 'My friends'), d: X('બધાને આમંત્રણ જશે', 'Everyone online gets an invitation'), on: () => { G.play(); M.callRace(a[0]); } }, { t: X('હરીફો સાથે', 'The rivals'), on: solo }]); } else if (f === 'rinv') { ph.close(); G.multi.callRace(a[0]); } else { ph.close(); this.end(X('રેસ છોડી દીધી', 'You left the race')); } }
  // ----- the track maker: tap the map to drop points, the streets in between are found by themselves
  editor(ph) {
    const b = o => ph.b(o), E = this.ed ||= { pts: [], x: this.G.player.x, z: this.G.player.z, k: .3, loop: 1, laps: 2, n: '' }, L = E.L; return ph.head('ટ્રેક બનાવો', 'Track maker') + `<p class="mut">${b(X('નકશા પર અડ એટલે પોઇન્ટ મુકાય. ખસેડવા ખેંચ.', 'Tap the map to add a point. Drag to move around.'))}</p><canvas class="crs trk" width="600" height="420"></canvas><div class="chips"><button data-a="rk:zoom:1.5">+</button><button data-a="rk:zoom:.667">−</button><button data-a="rk:me">${b(X('હું ક્યાં', 'My place'))}</button><button data-a="rk:undo" ${E.pts.length ? '' : 'disabled'}>${b(X('પાછું લે', 'Undo'))}</button><button data-a="rk:loop" class="${E.loop ? 'on' : ''}">${b(X('ગોળ ટ્રેક', 'Loop'))}</button></div>` + (E.loop ? `<h4>${b(X('ચક્કર', 'Laps'))}</h4><div class="chips">${[1, 2, 3, 5].map(n => `<button data-a="rk:laps:${n}" class="${E.laps === n ? 'on' : ''}">${n}</button>`).join('')}</div>` : '') + `<div class="cell">${ph.row(b(X('પોઇન્ટ', 'Points')), '', String(E.pts.length))}${ph.row(b(X('લંબાઈ', 'Length')), '', L ? (L.len / 1000).toFixed(1) + ' km' : '–')}</div><input id="trn" maxlength="22" placeholder="${this.G.hud.lang() === 'en' ? 'Track name' : 'ટ્રેકનું નામ'}" value="${E.n}">` + ph.btn('ટ્રેક સાચવો', 'Save track', 'rk:save', { off: !L || L.len < 300 });
  }
  remake() { const E = this.ed; E.L = null; if (E.pts.length < 2) return; delete this.paths._ed; try { const L = this.path({ id: '_ed', pts: E.pts, loop: E.loop, laps: E.laps }); if (L.o.length > 20) E.L = L; } catch { /* no way through */ } delete this.paths._ed; }
  edit(ph, [c, v]) {
    const G = this.G, s = G.life.s, E = this.ed, i = ph.el?.querySelector('#trn'); if (E && i) E.n = i.value.replace(/[<>&"'`]/g, '').slice(0, 22);
    if (c === 'way') return ph.way({ x: 4470, z: -2339 }); if (c === 'n') this.n = +v; else if (c === 'ai') this.ai = clamp(Math.floor(+v) || 0, 0, 4); else if (c === 'bet') this.bet = +v; else if (c === 'del') { s.tracks = (s.tracks || []).filter(t => t.id !== v); ph.arg = null; G.persist(); }
    else if (E) { if (c === 'zoom') E.k = clamp(E.k * v, .05, 1.6); else if (c === 'me') { E.x = G.player.x; E.z = G.player.z; } else if (c === 'undo') { E.pts.pop(); this.remake(); } else if (c === 'loop') { E.loop = E.loop ? 0 : 1; this.remake(); } else if (c === 'laps') { E.laps = +v; this.remake(); } else if (c === 'save' && E.L) { const T = s.tracks ||= [], n = E.n.trim() || `Track ${T.length + 1}`, id = 't' + Math.floor(Math.random() * 2e9).toString(36).padStart(5, '0'); T.unshift({ id, gu: n, en: n, pts: E.pts.map(p => p.map(q => +q.toFixed(1))), loop: E.loop, laps: E.laps, own: 1 }); if (T.length > 8) T.pop(); this.ed = null; ph.arg = id; G.hud.note(X('ટ્રેક તૈયાર! હવે રેસર્સને બોલાવ.', 'Track saved. Now call the racers.'), 'ok'); G.persist(); } }
    ph.keep = 1; ph.render();
  }
  drawEd(cv) {
    const E = this.ed, G = this.G, g = cv.getContext('2d'), M = G.map; if (!E) return; const Y = (x, z) => [300 + (x - E.x) * E.k, 210 + (z - E.z) * E.k], paint = () => { M.draw(g, 300 - E.x * E.k, 210 - E.z * E.k, E.k, [600, 420]); if (E.L) M.line(g, E.L.flat, Y, 7); E.pts.forEach((p, i) => { const [x, y] = Y(...p); g.fillStyle = i ? '#ffab1a' : '#48e05a'; g.strokeStyle = '#0d1b2a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 12, 0, 7); g.stroke(); g.fill(); g.fillStyle = '#0d1b2a'; g.font = '700 14px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, y + 1); }); const [x, y] = Y(G.player.x, G.player.z); g.fillStyle = '#3aa0ff'; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); }; paint();
    cv.style.touchAction = 'none'; let d = null; const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 420 / r.height]; };
    cv.onpointerdown = e => { d = { p: at(e), x: E.x, z: E.z, m: 0 }; cv.setPointerCapture?.(e.pointerId); e.stopPropagation(); }; cv.onpointermove = e => { if (!d) return; const p = at(e), a = p[0] - d.p[0], b = p[1] - d.p[1]; if (Math.hypot(a, b) > 14) d.m = 1; if (d.m) { E.x = d.x - a / E.k; E.z = d.z - b / E.k; paint(); } }; cv.onpointercancel = () => d = null;
    cv.onpointerup = e => { const q = d; d = null; if (!q || q.m) return; const p = at(e), x = E.x + (p[0] - 300) / E.k, z = E.z + (p[1] - 210) / E.k, n = G.roads.near(x, z, e => e.main, 6); if (!n || Math.hypot(n.x - x, n.z - z) > 45 + 14 / E.k) return G.hud.note(X('રસ્તાની નજીક અડ', 'Tap closer to a street'), 'warn'); if (E.pts.length >= 24) return G.hud.note(X('24 પોઇન્ટથી વધારે નહીં', 'No more than 24 points'), 'warn'); E.pts.push([n.x, n.z]); this.remake(); G.sfx('coin'); this.edit(G.phone, ['x']); };
  }
  draw(cv, id) { if (id === 'new') return this.drawEd(cv); const L = this.path(this.course(id)), g = cv.getContext('2d'), M = this.G.map, xs = L.o.map(p => p[0]), zs = L.o.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), k = Math.min(520 / (b - a), 340 / (d - c)); M.draw(g, 300 - (a + b) / 2 * k, 210 - (c + d) / 2 * k, k, [600, 420]); const Y = (x, z) => [300 + (x - (a + b) / 2) * k, 210 + (z - (c + d) / 2) * k]; M.line(g, L.flat, Y, 7); for (const [p, col] of [[L.o[0], '#48e05a'], [L.o.at(-1), '#ff3d7f']]) { const [x, y] = Y(...p); g.fillStyle = col; g.strokeStyle = '#0d1b2a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 10, 0, 7); g.stroke(); g.fill(); } }
}
