// Getting into and out of vehicles. The game moves the player in or out at once, as before; this is what is seen
// meanwhile. The driver's door is cut out of the car's own shape (a few ms a frame), swung, then put back.
import * as THREE from 'three';
import { applyCharEuler } from './avatars.js';

const { min, max, abs, sin, cos, atan2, hypot, PI, sign } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t, turn = (a, b, t) => a + atan2(sin(b - a), cos(b - a)) * t;
const OPEN = new Set(['rickshaw', 'chakdo', 'bike', 'scooter', 'f1']), TWO = new Set(['bike', 'scooter']), NODOOR = new Set(['bus', 'citybus']);

// ---- the door: triangles inside the box go to the door, the rest stay on the body, both on one set of vertices
const cuts = new WeakMap(); // geometry -> Map(box and place in the car -> {body, door})

function* clip(geo, mat, matrix, box, two) {
  const attrs = Object.entries(geo.attributes), pos = geo.attributes.position, idx = geo.index, n = idx ? idx.count : pos.count, p = new THREE.Vector3();
  const N = pos.count, P = new Float32Array(N * 3), out = [], door = [], extra = []; // extra: new corners as [i, j, t]
  for (let i = 0; i < N; i++) { p.fromBufferAttribute(pos, i).applyMatrix4(matrix); P[i * 3] = p.x * box.side; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; if (i % 30000 === 29999) yield; }
  const at = (v, k) => { if (v < N) return P[v * 3 + k]; const [i, j, t] = extra[v - N]; return lerp(at(i, k), at(j, k), t); };
  const planes = [[0, box.x, 1], [1, box.y0, 1], [1, box.y1, -1], [2, box.z0, 1], [2, box.z1, -1]];
  const fan = (to, poly) => { for (let i = 1; i < poly.length - 1; i++) to.push(poly[0], poly[i], poly[i + 1]); };
  for (let f = 0; f < n; f += 3) {
    if (f % 9000 === 8997) yield;
    const t = [0, 1, 2].map(k => idx ? idx.getX(f + k) : f + k);
    let poly = t, rest = [];
    for (const [k, c, s] of planes) {
      const d = poly.map(v => (at(v, k) - c) * s);
      if (d.every(x => x >= 0)) continue;
      if (d.every(x => x <= 0)) { poly = null; break; }
      const inn = [], outt = [];
      for (let i = 0; i < poly.length; i++) {
        const j = (i + 1) % poly.length, a = poly[i], b = poly[j];
        (d[i] >= 0 ? inn : outt).push(a);
        if ((d[i] >= 0) !== (d[j] >= 0)) { const v = N + extra.length; extra.push([a, b, d[i] / (d[i] - d[j])]); inn.push(v); outt.push(v); }
      }
      rest.push(outt); poly = inn;
    }
    if (!poly) { out.push(t[0], t[1], t[2]); continue; } // wholly outside: the triangle stays as it was
    for (const r of rest) fan(out, r);
    fan(door, poly);
  }
  if (!door.length) return null;
  yield;
  const total = N + extra.length, made = {};
  for (const [name, a] of attrs) {
    const s = a.itemSize, Type = (a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor, b = new THREE.BufferAttribute(new Type(total * s), s, a.normalized);
    if (!a.isInterleavedBufferAttribute) b.array.set(a.array.subarray(0, N * s)); else for (let i = 0; i < N; i++) for (let k = 0; k < s; k++) b.setComponent(i, k, a.getComponent(i, k));
    for (let e = 0; e < extra.length; e++) { const [i, j, t] = extra[e]; for (let k = 0; k < s; k++) b.setComponent(N + e, k, lerp(b.getComponent(i, k), b.getComponent(j, k), t)); }
    made[name] = b; yield;
  }
  if (two) for (let i = 0, m = door.length; i < m; i += 3) door.push(door[i], door[i + 2], door[i + 1]);
  const make = list => { const g = new THREE.BufferGeometry(); for (const k in made) g.setAttribute(k, made[k]); g.setIndex(total > 65535 ? new THREE.Uint32BufferAttribute(list, 1) : new THREE.Uint16BufferAttribute(list, 1)); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; return g; };
  return { body: make(out), door: make(door) };
}

// each car's front door: [rear shut line, front shut line] in metres from the driver's hips, read off a side view
const DOORS = { sedan: [-.02, 1.15], hatch: [-.12, .78], p911: [-.41, .62], suv: [-.1, 1], pickup: [-.13, .9], tempo: [-.5, .35] };

function shape(spec, id, model) {
  const d = spec.driver, side = sign(d.x) || 1, hw = spec.width / 2, tall = spec.height > 2.4;
  return { side, hw, x: hw * .66, y0: tall ? max(.55, d.y - .65) : max(.3, d.y - .2), y1: tall ? d.y + 1.2 : min(spec.height - .1, d.y + .93), z0: d.z + (DOORS[model]?.[0] ?? -.14), z1: d.z + (DOORS[model]?.[1] ?? .9), open: OPEN.has(id), two: TWO.has(id), door: !OPEN.has(id) && !NODOOR.has(id) };
}

function meshes(group, skip) {
  const L = [], inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const walk = o => { if (o === skip || !o.visible) return; if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.renderOrder < 3) L.push([o, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)]); for (const c of o.children) walk(c); };
  group.updateWorldMatrix(true, true); walk(group); return L;
}

function* cutAll(group, skip, S) {
  const found = [], box = new THREE.Box3();
  for (const [m, mx] of meshes(group, skip)) {
    const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(mx);
    if ((S.side > 0 ? box.max.x : -box.min.x) < S.x || box.max.y < S.y0 || box.min.y > S.y1 || box.max.z < S.z0 || box.min.z > S.z1) continue;
    // one shape can be used twice in a car (left and right), so its place is part of the key
    const key = `${S.side} ${S.y0} ${S.z0} ${mx.elements.map(v => v.toFixed(3))}`; let M = cuts.get(g); if (!M) cuts.set(g, M = new Map());
    let c = M.get(key); if (!c) M.set(key, c = (yield* clip(g, m.material, mx, S, m.material.side === THREE.FrontSide)) || {});
    if (c.door) found.push({ m, mx, whole: g, body: c.body, door: c.door });
  }
  return found;
}

// ---- the person
const W = [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector3()), Q = [new THREE.Quaternion(), new THREE.Quaternion()];

// laid over the clips while the avatar's state is 'car': duck, then hands and feet onto real places
export function carPose(av, c) {
  const B = av.bones, R = av.root;
  if (c.duck > .01) { applyCharEuler(B.get('Bip01_Spine1'), R, .42 * c.duck, 0, 0); applyCharEuler(B.get('Bip01_Spine2'), R, .25 * c.duck, 0, 0); applyCharEuler(B.get('Bip01_Head'), R, .1 * c.duck, 0, 0); }
  if (c.wheel > .01) { const w = c.wheel; for (const [s, k] of [['L', 1], ['R', -1]]) { applyCharEuler(B.get(`Bip01_${s}_UpperArm`), R, -.52 * w, .14 * k * w, .12 * k * w); applyCharEuler(B.get(`Bip01_${s}_Forearm`), R, -.45 * w, -.25 * k * w, 0); } }
  if (c.look) { applyCharEuler(B.get('Bip01_Neck'), R, 0, c.look * .4, 0); applyCharEuler(B.get('Bip01_Head'), R, 0, c.look * .5, 0); }
  R.updateWorldMatrix(true, true); R.getWorldQuaternion(Q[0]);
  for (const [s, i, k] of [['L', 0, 1], ['R', 1, -1]]) {
    const h = B.get(`Bip01_${s}_Hand`), f = B.get(`Bip01_${s}_Foot`);
    if (h && c.hw[i] > .01) { h.getWorldPosition(W[0]).lerp(c.hand[i], c.hw[i]); av.ik(s, W[0], W[1].set(k * .7, -1, -.4).applyQuaternion(Q[0])); }
    if (f && c.fw[i] > .01) { f.getWorldQuaternion(Q[1]); f.getWorldPosition(W[2]).lerp(c.foot[i], c.fw[i]); av.ik(s, W[2], W[3].set(k * .15, .2, 1).applyQuaternion(Q[0]), 1); const inv = f.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); f.quaternion.copy(inv.multiply(Q[1])); }
  }
}

export class CarEntry {
  constructor(G) { this.G = G; this.list = []; this.job = null; this.ready = null; this.nearT = 0; }
  has(person) { return this.list.some(a => a.person === person); }
  get mine() { const G = this.G; return this.list.find(a => a.person === G.me) || null; }

  // person: the createCharacter object; its group is already a child of car.v.group, and stays one meanwhile
  start(car, person, out, from, fromYaw) {
    const old = this.list.find(a => a.person === person), was = { x: person.group.position.x, z: person.group.position.z, yaw: person.group.rotation.y }; this.stop(person);
    const spec = car.spec || car.v.spec, S = shape(spec, car.id || car.v.spec.id, car.v.real?.name || car.id || car.v.spec.id), g = person.group, d = spec.driver, group = car.v.group;
    const a = { car, person, group, g, S, d, out, p: out ? 1 : 0, walk: 0, walkT: 0, t: 0, age: 0, hold: 0, quick: false, cut: null, gen: null, pivot: null, need: 0, tries: 0, pose: { sit: 0, duck: 0, wheel: 0, look: 0, speed: 0, hw: [0, 0], fw: [0, 0], hand: [new THREE.Vector3(), new THREE.Vector3()], foot: [new THREE.Vector3(), new THREE.Vector3()] } };
    a.stand = { x: S.side * (S.hw + (S.door ? .46 : .36)), z: S.two ? d.z : S.z0 - .02, yaw: S.two ? 0 : -S.side * .75 };
    if (!out) {
      group.updateWorldMatrix(true, false); const l = group.worldToLocal(new THREE.Vector3(from.x, group.position.y, from.z));
      if (l.x * S.side < 0 && abs(l.z) < spec.length / 2) l.z = l.z > 0 ? spec.length / 2 + .4 : -spec.length / 2 - .4; // round the end, not through the car
      a.from = { x: l.x, z: l.z, yaw: fromYaw - group.rotation.y }; a.walkT = clamp(hypot(l.x - a.stand.x, l.z - a.stand.z) / 3, .12, .65);
    } else {
      a.walkT = .45;
      if (old && !old.out) { // changed their mind half way: back out from where they are
        a.p = old.walk < 1 ? 0 : old.p; if (old.walk < 1) a.stand = was;
      }
    }
    if (S.door) a.need = 2; // the next frame: by then the first-person cabin has given the car its own body back
    this.list.push(a); this.place(a, 0);
    return a;
  }

  stop(person) { const i = this.list.findIndex(a => a.person === person); if (i < 0) return; const [a] = this.list.splice(i, 1); this.end(a); }
  end(a) { this.restore(a); if (a.out) this.stepOut(a); else if (a.g.parent === a.group) { a.g.position.set(a.d.x, a.d.y, a.d.z); a.g.rotation.set(0, 0, 0); } }

  restore(a) {
    if (a.pivot) { for (const c of a.cut) { if (c.m.geometry === c.body) c.m.geometry = c.whole; c.m.userData.whole = null; } a.pivot.removeFromParent(); a.pivot = null; }
    a.gen = null; a.cut = null;
  }
  stepOut(a) {
    const G = this.G, to = a.person === G.me ? (!G.player.car && G.player) : a.to; if (!to) return;
    G.scene.add(a.g); a.g.position.set(to.x, to.y || 0, to.z); a.g.rotation.set(0, to.yaw, 0);
  }
  // the car may change its shape meanwhile (a sharper model loads, a dent): then the cut no longer fits
  fits(a) { return a.cut.every(c => { if (c.m.geometry !== (a.pivot ? c.body : c.whole)) return false; let o = c.m; while (o && o !== a.group) o = o.parent; return !!o; }); }
  cutting(a) {
    if (a.cut && !this.fits(a)) { this.restore(a); a.need = a.tries++ < 3 ? 1 : 0; }
    // one cut at a time in one car: a second one would take the hole of the first for the car's real shape
    if (a.need && !this.list.some(b => b !== a && b.group === a.group && (b.pivot || b.gen || b === a.after)) && !--a.need) a.gen = cutAll(a.group, a.g, a.S);
    if (a.gen) { const r = this.work(a.gen, 3); if (r.done) { a.gen = null; a.cut = r.value.length ? r.value : null; this.ready = null; if (a.cut && !this.fits(a)) { a.cut = null; a.need = a.tries++ < 3 ? 1 : 0; } } }
  }
  // somebody is pulled out: they climb out first and leave the door open, then the player gets in
  pull(car, ped, mine) {
    const a = this.start(car, ped.c, true); a.to = ped; a.keep = true; mine.after = a;
    mine.stand.x = mine.S.side * (mine.S.hw + .8); mine.stand.z = mine.S.z0 - .45;
  }

  swing(a) {
    a.pivot = new THREE.Group(); a.pivot.name = 'door'; a.pivot.position.set(a.S.side * a.S.hw * .93, 0, a.S.z1); a.group.add(a.pivot);
    for (const c of a.cut) {
      const m = new THREE.Mesh(c.door, c.m.material); m.castShadow = c.m.castShadow; m.receiveShadow = c.m.receiveShadow; m.renderOrder = c.m.renderOrder; m.customDepthMaterial = c.m.customDepthMaterial;
      m.matrixAutoUpdate = false; m.matrix.copy(c.mx).premultiply(Q4.makeTranslation(-a.pivot.position.x, 0, -a.pivot.position.z));
      m.userData.real = 1; a.pivot.add(m); c.m.userData.whole = c.whole; c.m.geometry = c.body;
    }
  }

  // a car close enough to get into has its door cut ahead of time, a little each frame
  prepare(car) {
    if (!car || this.ready === car || this.job?.car === car) return;
    const spec = car.spec, S = shape(spec, car.id, car.v.real?.name || car.id); this.job = S.door ? { car, gen: cutAll(car.v.group, this.G.me.group, S) } : null; this.ready = car;
  }
  work(gen, ms) { const t = performance.now(); for (;;) { const r = gen.next(); if (r.done) return r; if (performance.now() - t > ms) return r; } }

  update(dt) {
    const G = this.G, P = G.player;
    if (!this.list.length) {
      if (this.job) { if (this.work(this.job.gen, 2).done) this.job = null; }
      else if ((this.nearT -= dt) < 0) { this.nearT = .3; if (!P.car && !G.inside) { const c = G.nearCar(); if (c) this.prepare(c); else this.ready = null; } }
      return;
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const a = this.list[i], me = a.person === G.me;
      // anything that takes the player elsewhere ends it at once
      if (a.g.parent !== a.group) { this.restore(a); this.list.splice(i, 1); continue; }
      if (me && (G.inside || P.rag || G.dying || (a.out ? P.car || hypot(P.x - a.px, P.z - a.pz) > .6 : P.car !== a.car))) { this.end(a); this.list.splice(i, 1); continue; }
      if (me && !a.quick) { const k = G.keys, [x, y] = G.axes(0); if (k.ShiftLeft || k.ShiftRight || G.pad?.dash || (a.t > .25 && (abs(x) > .3 || abs(y) > .3))) a.quick = true; }
      this.cutting(a); if ((a.age += dt) > 8) a.done = true; // whatever happens, nobody is stuck in a doorway
      this.advance(a, dt * (a.quick || a.after?.quick || (me && a.car.speed > 3) ? 3 : 1));
      if (a.done) {
        const next = this.list.find(b => b.after === a); if (next) { next.after = null; if (a.pivot) { next.pivot = a.pivot; next.cut = a.cut; next.gen = null; next.need = 0; next.p = .38; next.walk = 1; a.pivot = null; a.cut = null; } }
        this.end(a); this.list.splice(i, 1); continue;
      }
      this.place(a, dt);
    }
  }

  advance(a, dt) {
    a.t += dt; if (a.done) return;
    // the door does not move before it is cut out
    if (a.S.door && !a.cut && (a.need || a.gen) && a.hold < .5 && (a.out ? a.p > .97 : a.p >= .1 && !a.after)) { a.hold += dt; return; }
    // a driver who is thrown out is on their own feet at once, where the car is now: it may still be rolling
    if (a.to && a.p <= 0) { const w = a.group.localToWorld(W[4].set(a.stand.x, 0, a.stand.z)); a.to.x = w.x; a.to.z = w.z; a.to.yaw = a.group.rotation.y + a.stand.yaw; a.done = true; return; }
    if (!a.out) { if (a.walk < 1) a.walk = min(1, a.walk + dt / a.walkT); else if (!(a.after && this.list.includes(a.after))) a.p = min(1, a.p + dt / 1.12); a.done = a.p >= 1; }
    else { if (a.p > 0) a.p = max(0, a.p - dt / .98); else a.walk = min(1, a.walk + dt / a.walkT); a.done = a.walk >= 1; }
  }

  place(a, dt) {
    const { S, d, g, pose: c, stand: s0 } = a, p = a.p, sd = S.side;
    if (a.cut && !a.pivot && p > (a.keep ? 0 : .1) && p < .95) this.swing(a);
    const door = !S.door ? 0 : a.keep ? min(1, sm(0, .1, p) * 1.0 + (p < .5 ? 1 : 0)) * (1 - sm(.8, .98, p)) : sm(.12, .38, p) * (1 - sm(.8, .98, p));
    if (a.pivot) a.pivot.rotation.y = -sd * door * 1.12;
    if (door > .05 && !a.opened) { a.opened = 1; this.G.sfx('door', a.car); }
    if (!a.keep && door < .03 && a.opened === 1 && (a.out ? p < .2 : p > .9)) { a.opened = 2; this.G.sfx('door', a.car); }

    // where the hips are: beside the door, in the gap by the sill, then on the seat
    const in1 = sm(.36, .62, p), sit = sm(.52, .84, p), x1 = sd * max(abs(d.x) + .34, S.hw - (S.two ? .25 : .06));
    let x = lerp(s0.x, x1, in1), z = lerp(s0.z, d.z + .14, in1), yaw = turn(s0.yaw, 0, sm(.32, .58, p));
    x = lerp(x, d.x, sit); z = lerp(z, d.z, sit);
    let y = lerp(0, d.y, sit), speed = 0;
    if (a.walk < 1 && !a.out) { // the walk up to the door
      const f = a.from, u = sm(0, 1, a.walk), dx = s0.x - f.x, dz = s0.z - f.z, l = hypot(dx, dz);
      x = f.x + dx * u; z = f.z + dz * u; speed = l / a.walkT * min(1.3, 6 * a.walk * (1 - a.walk));
      const head = l > .3 ? atan2(dx, dz) : s0.yaw; yaw = turn(turn(f.yaw, head, sm(0, .3, a.walk)), s0.yaw, sm(.65, 1, a.walk));
    } else if (a.out && a.p <= 0) { // the step away, to where the game has put the player
      const G = this.G, P = a.person === G.me ? G.player : a.to;
      if (P) {
        const w = a.group.worldToLocal(W[4].set(P.x, a.group.position.y, P.z)), u = sm(0, 1, a.walk), end = P.yaw - a.group.rotation.y;
        if (!a.timed) { a.timed = 1; a.walkT = clamp(hypot(w.x - s0.x, w.z - s0.z) / 1.5, a.walkT, 1.4); } x = lerp(s0.x, w.x, u); z = lerp(s0.z, w.z, u); yaw = turn(s0.yaw, end, u); speed = hypot(w.x - s0.x, w.z - s0.z) / a.walkT;
      }
    }
    g.position.set(x, y, z); g.rotation.set(0, yaw, 0); g.updateWorldMatrix(true, false);
    c.sit = sit; c.two = S.two || S.open; c.speed = speed; c.duck = sin(PI * sm(.34, .86, p)) * (S.open ? .35 : 1); c.wheel = sm(.86, 1, p); c.look = a.out ? sin(PI * 2 * sm(0, .5, 1 - p)) * (p > .5 ? .9 : 0) : 0;

    // hands: to the handle and with the door as it moves
    const near = sd > 0 ? 1 : 0, far = 1 - near, hx = sd * (S.hw + .04), hy = min(d.y + .42, 1.5), hz = S.z0 + .14;
    c.hw[0] = c.hw[1] = c.fw[0] = c.fw[1] = 0;
    if (S.door) {
      const reach = sm(.0, .12, p) * (1 - sm(.36, .46, p)), shut = sm(.72, .82, p) * (1 - sm(.92, .99, p)), h = c.hand[near];
      const ang = -sd * door * 1.12, px = sd * S.hw * .93, rx = hx - px - (shut > 0 ? sd * .14 : 0), rz = hz - S.z1;
      h.set(px + rx * cos(ang) + rz * sin(ang), hy, S.z1 - rx * sin(ang) + rz * cos(ang));
      a.group.localToWorld(h); c.hw[near] = max(reach, shut);
    } else if (!S.two) { const h = c.hand[near].set(sd * (S.hw - .05), d.y + .7, d.z + .3); a.group.localToWorld(h); c.hw[near] = sm(.2, .36, p) * (1 - sm(.62, .78, p)); }
    else { for (const [i, k] of [[0, 1], [1, -1]]) { const bars = a.group.userData.bars; const h = c.hand[i].set(bars ? bars[0] * k : .3 * k, bars ? bars[1] : 1.05, bars ? bars[2] : d.z + .55); a.group.localToWorld(h); c.hw[i] = sm(.1, .3, p) * (1 - sm(.92, 1, p)); } }
    // the leg that goes in first; on two wheels, the far leg swings over the saddle
    const u = sm(.36, .66, p), lift = sin(PI * u);
    if (S.two) { const f = c.foot[near === 1 ? 0 : 1]; const i = near === 1 ? 0 : 1, over = sd > 0 ? 1 : 0; const t = c.foot[over].set(lerp(x, -sd * .26, u), lerp(.1, .35, u) + lift * .95, d.z - .45 * lift + .25 * u); a.group.localToWorld(t); c.fw[over] = sm(.3, .4, p) * (1 - sm(.7, .85, p)); }
    else {
      const t = c.foot[near].set(lerp(sd * (S.hw + .2), d.x + sd * .06, u), lerp(.09, max(.3, d.y - .22), u) + lift * .24, lerp(d.z, d.z + .34, u));
      a.group.localToWorld(t); c.fw[near] = sm(.36, .46, p) * (1 - sm(.74, .86, p));
      const t2 = c.foot[far].set(lerp(sd * (S.hw + .24), d.x - sd * .12, sm(.66, .86, p)), lerp(.09, max(.3, d.y - .22), sm(.66, .82, p)) + sin(PI * sm(.66, .86, p)) * .2, d.z + lerp(-.05, .32, sm(.66, .86, p)));
      a.group.localToWorld(t2); c.fw[far] = sm(.5, .62, p) * (1 - sm(.84, .94, p));
    }
    if (a.walk < 1 && !a.out) c.hw[0] = c.hw[1] = c.fw[0] = c.fw[1] = 0;
    if (a.out && a.p <= 0) c.hw[0] = c.hw[1] = c.fw[0] = c.fw[1] = 0;
    a.person.update(dt || .016, { speed, state: 'car', car: c }, a.g);
  }
}
const Q4 = new THREE.Matrix4();
