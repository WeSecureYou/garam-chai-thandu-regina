// Drive-thrus: a marked lane beside the building, a menu board that talks back, a pay window, a pick-up window and a
// short queue of cars. A lane is only built where the ground along a wall is really clear; other shops go without.
import * as THREE from 'three';
import { VEHICLES, createVehicle } from './vehicles.js';
import { LEAN } from './lean.js'; import { LITE } from './power.js';
import { MENUS, word } from './brands.js';
import { orderFor } from './orders.js';
import { money } from './life.js';
import { pick } from './actors.js';
import { Kit, sharedMats, canvas, texture } from './storefront.js';

const X = (gu, en) => ({ gu, en });
const NEAR = 150, FAR = 210, OFF = 2.4;
const HELLO = [X('કેમ છો! ગરમાગરમ ઓર્ડર બોલો, માઇક સાંભળે છે!', 'Hello there! Shout your order, the mic is listening!'), X('હલો હલો... અવાજ આવે છે? હા, બોલો બોલો!', 'Hello, hello... can you hear me? Yes, go ahead!'), X('વેલકમ વેલકમ! આજે સું લેસો સાહેબ?', 'Welcome, welcome! What will you take today, sir?')];
const NEXT = [X('બરાબર! ગાડી આગળ લો, પહેલી બારીએ પૈસા. ધીમે હોં, બરફ છે!', 'Right! Pull up to the first window to pay. Slowly, it is icy!'), X('થઈ ગયું! આગળ આવો, પણ બોર્ડને ના ઠોકતા!', 'Done! Drive forward, and please do not hit my board!')];
const PAID = X('પૈસા મળી ગયા! બીજી બારીએ થેલી લઈ લો.', 'Got the money! Collect your bag at the next window.');
const BAG = [X('લો તમારી થેલી! કેચપ અંદર જ છે, ઢોળતા નહીં.', 'Here is your bag! Ketchup is inside, do not spill.'), X('ગરમ છે હોં! ભાવે તો કાલે પાછા આવજો.', 'It is hot! Come back tomorrow if you like it.')];
const ids = () => Object.entries(VEHICLES).filter(([k, v]) => v.weight && !v.twoWheeler && !v.open && !v.lux && v.length < 5.3 && v.height < 2.1 && k !== 'police').map(q => q[0]);

export class DriveThru {
  constructor(G) { this.G = G; this.plans = new Map(); this.live = new Map(); this.arts = new Map(); this.t = 0; this.order_ = null; this.kinds = ids(); }
  // a lane along one wall of the building, keeping the wall on the driver's left
  plan(s) {
    const G = this.G, a = s.yaw, ox = s.x - Math.sin(a) * 1.7, oz = s.z - Math.cos(a) * 1.7;
    let best = null;
    for (const b of G.M.blds) {
      if (Math.abs(b.x - ox) > b.r + 3 || Math.abs(b.z - oz) > b.r + 3) continue;
      const p = b.p, n = p.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x0 = p[i * 2], z0 = p[i * 2 + 1], x1 = p[j * 2], z1 = p[j * 2 + 1], len = Math.hypot(x1 - x0, z1 - z0); if (len < 13) continue;
        let nx = (z1 - z0) / len, nz = -(x1 - x0) / len; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (G.walls.inside(G.M, mx + nx * .6, mz + nz * .6)) { nx = -nx; nz = -nz; }
        // never across the front door
        if (nx * Math.sin(a) + nz * Math.cos(a) > .8 && Math.abs((mx - ox) * nx + (mz - oz) * nz) < 1.5) continue;
        const L = Math.min(24, len + 3), hx = nz, hz = -nx, sx = mx + nx * OFF - hx * L / 2, sz = mz + nz * OFF - hz * L / 2; let ok = true;
        for (let u = -3; u <= L + 3 && ok; u += 1.4) ok = G.clear(sx + hx * u, sz + hz * u, 1.15, .25);
        if (ok && (!best || L > best.L)) best = { x: sx, z: sz, hx, hz, L, yaw: Math.atan2(hx, hz) };
      }
    }
    if (!best) return null;
    const L = best.L, atm = s.kind === 'bank';
    return Object.assign(best, { atm, board: atm ? -9 : L * .24, pay: atm ? -9 : L < 18 ? L * .72 : L * .55, pick: atm ? L * .55 : L < 18 ? L * .72 : L * .86 });
  }
  // world position to lane coordinates: x towards the wall, s along the lane
  local(q, x, z) { const dx = x - q.x, dz = z - q.z; return { x: dx * q.hz - dz * q.hx, s: dx * q.hx + dz * q.hz }; }
  // one board per chain, painted a few lines a frame and kept: its words cost up to 60 ms in one go
  *paint(s) {
    const b = s.brand, c = canvas(512, 512), g = c.getContext('2d'), L = MENUS[b.menu] || [];
    g.fillStyle = '#14110f'; g.fillRect(0, 0, 512, 384); g.fillStyle = b.bg; g.fillRect(0, 0, 512, 64); word(g, b.show, 256, 34, 40, b.fg, { max: 490 }); yield;
    for (const [k, i] of L.slice(0, 7).entries()) { if (k % 3 === 2) yield; const y = 90 + k * 42; word(g, i.gu, 16, y, 24, '#fff', { font: 'guj', align: 'left', max: 210 }); word(g, i.en, 236, y, 17, '#c9b99c', { font: 'sans', wt: 600, align: 'left', max: 190 }); word(g, money(i.c), 466, y, 22, '#ffd76a', { max: 80 }); } yield;
    g.fillStyle = b.bg; g.fillRect(0, 384, 512, 128); word(g, s.kind === 'bank' ? 'ATM · ' + b.show : 'DRIVE-THRU', 256, 430, 56, b.fg, { max: 490 }); word(g, s.kind === 'bank' ? 'ગાડીમાં બેઠાં પૈસા' : 'ગાડીમાં બેઠાં ઓર્ડર', 256, 482, 34, b.fg, { font: 'guj', max: 490 });
    const t = texture(c); return [this.key(s), { t, art: new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .3, vertexColors: true, roughness: .6 }) }];
  }
  key(s) { return s.brand.id + (s.kind === 'bank' ? ' atm' : ''); }
  make(s, q) {
    const G = this.G, b = s.brand, k = new Kit(), { art } = this.arts.get(this.key(s));
    const menuUV = [0, .25, 1, 1], stripUV = [0, 0, 1, .25], L = q.L;
    k.box('#3d3f42', .1, .001, L / 2, 3.5, .009, L + 7);
    for (const x of [-1.3, 1.3]) k.box('#e8b81e', x, .012, L / 2, .1, .012, L);
    for (let u = 2; u < L - 2; u += 5.5) for (const sd of [-1, 1]) k.box('#f2f2f2', sd * .28, .014, u, .13, .012, .9, -sd * .65);
    k.quad('art', 0, .03, .4, 2.2, .55, stripUV, Math.PI, '#ffffff', -Math.PI / 2);
    // height bar at the way in
    for (const x of [-1.55, 1.55]) { k.cyl('#e8b81e', x, 0, 1.2, .07, 2.75); }
    for (let i = 0; i < 8; i++) k.box(i % 2 ? '#1a1a1a' : '#f2c200', -1.36 + i * .39, 2.55, 1.2, .39, .18, .12);
    k.quad('art', 0, 2.87, 1.14, 1.6, .4, stripUV, Math.PI);
    if (!q.atm) {
      const u = q.board; k.box('#2a2d31', 1.95, 0, u, .12, .9, .12); k.box('#2a2d31', 1.95, .85, u, .16, 1.45, 1.8); k.quad('art', 1.86, 1.57, u, 1.7, 1.27, menuUV, -Math.PI / 2);
      k.box(b.bg, 1.9, 2.3, u, .3, .16, 1.9); k.box('#3a3f45', 1.75, .85, u - 1.15, .2, .55, .3); for (let i = 0; i < 4; i++) k.box('#111316', 1.64, .98 + i * .08, u - 1.15, .02, .03, .2); k.box('#2a2d31', 1.78, 0, u - 1.15, .08, .85, .08); k.box('#5dff9a', 1.64, 1.32, u - 1.15, .02, .03, .05, 0, 'glow');
      for (const [u2, label] of q.pay === q.pick ? [[q.pay, 1]] : [[q.pay, 1], [q.pick, 2]]) {
        k.box('#d9d6cf', 2.2, 0, u2, .42, .95, 1.5); k.box('#d9d6cf', 2.2, 2.05, u2, .42, .3, 1.5); for (const v of [-.72, .72]) k.box('#8d939a', 2.2, .95, u2 + v, .44, 1.1, .07);
        k.box('#ffdca6', 2.36, .98, u2, .02, 1.05, 1.36, 0, 'glow'); k.box(b.uni[0], 2.25, 1.0, u2 + .2, .14, .58, .34); k.ball('#b9825c', 2.25, 1.72, u2 + .2, .13); k.box(b.uni[1], 2.23, 1.8, u2 + .2, .22, .07, .24);
        k.box('#8d939a', 1.95, .92, u2, .22, .05, 1.5); k.box(b.bg, 2.0, 2.33, u2, .85, .1, 1.8); k.quad('art', 1.97, 2.2, u2, 1.2, .26, stripUV, -Math.PI / 2);
        for (let i = 0; i < label; i++) k.box('#ffd76a', 1.95, 2.46, u2 - (label - 1) * .12 + i * .24, .05, .2, .09, 0, 'glow');
      }
    } else {
      const u = q.pick; k.box(b.bg, 2.05, 0, u, .6, 2.1, 1.1); k.box('#1a1d22', 1.73, .95, u, .05, .6, .7); k.box('#7fd0ff', 1.7, 1.22, u, .02, .26, .42, 0, 'glow'); k.box('#9aa0a6', 1.68, .92, u, .1, .05, .5); k.quad('art', 1.73, 1.85, u, 1, .25, stripUV, -Math.PI / 2); k.box(b.bg, 1.85, 2.2, u, 1.1, .1, 1.5);
    }
    const g = new THREE.Group(); g.position.set(q.x, 0, q.z); g.rotation.y = q.yaw; const geos = k.build(g, { ...sharedMats(), art }); G.scene.add(g);
    const f = { s, q, g, geos, art, cars: [], spawn: 0 };
    if (!q.atm) { const n = LEAN ? 1 : 1 + s.seed % 3; for (let i = 0; i < n; i++) this.addCar(f, q.pay - i * 6.5); }
    return f;
  }
  addCar(f, s) {
    if (s < -2 || !this.kinds.length) return; const id = pick(this.kinds), v = this.G.pool?.[id]?.pop() || createVehicle(id, { seed: Math.floor(Math.random() * 99) });
    v.setLights({ head: this.G.sky.U.night.value > .25 ? 1 : 0, brake: 0, indicator: 0, beacon: 0 }); const c = { id, v, s, wait: 0, stop: 0 }; this.place(f, c); this.G.scene.add(v.group); f.cars.push(c);
  }
  place(f, c) { const q = f.q, g = c.v.group; g.position.set(q.x + q.hx * c.s, 0, q.z + q.hz * c.s); g.rotation.set(0, q.yaw, 0); g.visible = true; }
  dropCar(c) { this.G.scene.remove(c.v.group); const P = this.G.pool; if (P && (P[c.id] ||= []).length < (LITE ? 0 : LEAN ? 1 : 5)) P[c.id].push(c.v); else c.v.dispose(); }
  free(s, f) { this.G.scene.remove(f.g); for (const c of f.cars) this.dropCar(c); for (const g of f.geos) g.dispose(); this.live.delete(s); }
  stream(F) {
    this.list ||= this.G.shops.list.filter(s => s.brand?.drive);
    for (const [s, f] of this.live) if (Math.hypot(s.x - F.x, s.z - F.z) > FAR) this.free(s, f);
    for (const s of this.list) {
      if (this.live.has(s) || this.live.size >= (LEAN ? 2 : 4)) continue; const d = Math.hypot(s.x - F.x, s.z - F.z); if (d > NEAR) continue;
      let q = this.plans.get(s); if (q === undefined) { q = this.plan(s); if (q && [...this.plans.values()].some(o => o && Math.hypot(o.x - q.x, o.z - q.z) < 14)) q = null; this.plans.set(s, q); }
      if (q) { if (this.arts.has(this.key(s))) this.live.set(s, this.make(s, q)); else this.job = this.paint(s); break; }
    }
  }
  queue(f, dt) {
    const q = f.q, G = this.G, P = G.player, me = P.car || P, at = this.local(q, me.x, me.z), inLane = Math.abs(at.x) < 2.2 && at.s > -4 && at.s < q.L + 4;
    let ahead = 1e9;
    for (let i = 0; i < f.cars.length; i++) {
      const c = f.cars[i], stops = [q.board, q.pay, q.pick, q.L + 7];
      let lim = Math.min(stops[c.stop], ahead - 6); while (c.s > stops[c.stop] - .05 && c.stop < 3 && c.wait > (c.stop === 2 ? 5 : 2.5)) { c.stop++; c.wait = 0; lim = Math.min(stops[c.stop], ahead - 6); }
      if (inLane && c.s < at.s) lim = Math.min(lim, at.s - (P.car ? 6 : 3.5));
      const v = Math.max(0, Math.min(2.4, (lim - c.s) * 1.4)); if (v > .02) { c.s += v * dt; this.place(f, c); c.v.spin(v * dt, dt); } else if (c.s > stops[c.stop] - .2) c.wait += dt;
      ahead = c.s;
      // the queue is solid
      for (const o of [-1.2, 1.2]) { const cx = q.x + q.hx * (c.s + o), cz = q.z + q.hz * (c.s + o), dx = me.x - cx, dz = me.z - cz, d = Math.hypot(dx, dz), R = P.car ? 2.1 : 1.25; if (d < R && d > .01) { me.x += dx / d * (R - d); me.z += dz / d * (R - d); if (P.car) { P.car.vx *= .6; P.car.vz *= .6; } } }
    }
    if (f.cars[0]?.s > q.L + 6.5) this.dropCar(f.cars.shift());
    if (!q.atm && (f.spawn -= dt) < 0) { f.spawn = 14; if (f.cars.length < (LEAN ? 1 : 3) && (!inLane || at.s > 10) && (!f.cars.length || f.cars.at(-1).s > 8)) this.addCar(f, 0); }
    return inLane ? at : null;
  }
  say(who, l) { this.G.hud.say(who, l, Math.max(4, this.G.voice('ped', l.gu) + .4)); }
  offer(o, gu, en, act) { this.G.hud.hint('E', { gu, en }); this.G.act = act; }
  update(dt) {
    const G = this.G, P = G.player, F = G.focus; if (G.inside) return;
    if (this.job) { const j = this.job.next(); if (j.done) { this.job = null; this.arts.set(...j.value); } } else if ((this.t -= dt) < 0) { this.t = .5; this.stream(F); }
    for (const [s, f] of this.live) {
      const at = this.queue(f, dt), c = P.car; f.art.emissiveIntensity = .2 + G.sky.U.night.value * .8;
      if (!at || !c || Math.abs(c.speed) > 3 || G.talk) continue;
      const q = f.q, b = s.brand, O = this.order_, mine = O && O.s === s, near = u => Math.abs(at.s - u) < 2.6;
      if (!G.shops.open(s)) { if (near(q.board) || near(q.pick)) this.offer(s, `${b.name} બંધ છે`, `${b.name} is closed`, () => G.sfx('mission_fail')); continue; }
      if (q.atm) { if (near(q.pick)) this.offer(s, 'ડ્રાઇવ-થ્રુ એટીએમ', 'Drive-thru ATM', () => G.phone.open('bank')); continue; }
      if (mine && !O.paid && near(q.pay)) this.offer(s, `પૈસા આપો · ${money(O.i.c)}`, `Pay ${money(O.i.c)}`, () => this.payWindow(O));
      else if (mine && O.paid && near(q.pick)) this.offer(s, 'થેલી લો', 'Take the bag', () => this.bag(O));
      else if (!mine && near(q.board)) this.offer(s, 'ઓર્ડર આપો', 'Order', () => this.menu(s));
    }
  }
  menu(s) {
    const G = this.G, b = s.brand; this.say(b.name, pick(HELLO));
    G.lifeui.menu(X(b.name, b.name), null, MENUS[b.menu].map(i => ({ t: i, r: money(i.c), off: !G.life.can(i.c), on: () => {
      this.order_ = { s, i, paid: false }; G.play(); const O = orderFor(i), next = pick(NEXT); this.say(G.me_, O.o); setTimeout(() => this.say(b.name, { gu: `${i.gu}, ${next.gu}`, en: `${i.en}. ${next.en}` }), 2600); } })));
  }
  payWindow(O) { const G = this.G; if (!G.life.spend(O.i.c, O.i)) return; O.paid = true; G.sfx('bell'); this.say(O.s.brand.name, PAID); }
  bag(O) {
    const G = this.G, L = G.life, P = G.player, i = O.i; this.order_ = null; this.say(O.s.brand.name, pick(BAG));
    if (i.h) L.eat(i.h, 3); if (i.w) P.warm = Math.min(100, P.warm + i.w); if (i.e) L.s.energy = Math.min(100, L.s.energy + i.e); if (i.m) L.s.mood = Math.min(100, L.s.mood + i.m); if (i.hp) P.hp = Math.min(100, P.hp + i.hp);
    G.consume(i.prop || 'bite'); G.serve.yum(); G.persist();
  }
  // main.js calls this on reset so a half-finished order does not survive it
  clear() { for (const [s, f] of this.live) this.free(s, f); this.order_ = null; }
}
