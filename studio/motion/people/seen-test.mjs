// What a friend sees, in plain node: the real src/seen.js, CarEntry, ragdoll and bodies, with messages 20 times a second.
// A driver climbs out and the parked car takes over; a passenger gets in and out; a knocked-down player falls, lies and gets up.
// usage: node studio/motion/people/seen-test.mjs [out.png]
import fs from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ load(url, cx, next) { return url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(url), 'utf8') } : next(url, cx); } }); // as vite does
const { THREE, person, Still } = await import('./still.mjs');
const { CarEntry } = await import('../../../src/carentry.js'), { VEHICLES, createVehicle } = await import('../../../src/vehicles.js'), S = await import('../../../src/seen.js'), { knock, tumble } = await import('../../../src/ragdoll.js');
const DT = 1 / 60, F = (x, n = 2) => x.toFixed(n), out = process.argv[2]; let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', t); };
const wrap = q => ({ group: q.group, _avatar: q.av, update: (dt, o) => q.av.update(dt, o, q.group) }), hip = q => q.av.bones.get('Bip01_Pelvis').getWorldPosition(new THREE.Vector3());
async function world(seed) {
  const scene = new THREE.Group(), q = await person('m_dhruvil', { height: 1.78 }, seed), c = wrap(q), spec = VEHICLES.sedan, car = (x, z, yaw) => { const v = createVehicle('sedan', { seed: 1 }); v.group.position.set(x, 0, z); v.group.rotation.y = yaw; scene.add(v.group); return { id: 'sedan', spec, v, x, z, yaw, vx: 0, vz: 0, r: spec.width / 2, speed: 0 }; };
  const G = { scene, me: {}, player: { vx: 0, vz: 0 }, keys: {}, axes: () => [0, 0], sfx() {}, nearCar: () => null }; G.entry = new CarEntry(G); const M = { G, pkCars: new Map(), others: new Map(), getOff() {}, scrap(v) { scene.remove(v.group); } };
  const o = { c, dist: 6, d: { v: 0, o: 0, os: 0, i: 0, wm: 0, y: 0 }, x: 0, z: 0, y: 0, yaw: 0, vx: 0, vz: 0 }; M.others.set('a', o); return { scene, q, c, car, G, M, o, spec };
}
const step = (W, r) => { W.scene.updateMatrixWorld(true); const h = hip(W.q); if (r.h) { const d = h.distanceTo(r.h); if (d > r.max) { r.max = d; r.at = r.t; } } r.h = h; r.t += DT; };
{ // ----- the fall: on the owner's screen and, a moment later, on the friend's
  const A = await person('m_dhruvil', { height: 1.78 }, 3), W = await world(3), { o, c } = W; W.scene.add(c.group); const own = new THREE.Group(); own.add(A.group); const N = 10, CW = 200, CH = 210, pic = out && new Still(CW * N, CH * 4, 235);
  for (const [row, push] of [[0, -3.2], [1, 5]]) {
    const b = { x: 0, z: 0, y: 0, yaw: 0 }, log = [], r = { max: 0, t: 0 }; for (let i = 0; i < 20; i++) { A.av.update(DT, { state: 'idle', speed: 0 }, A.group); c.update(DT, { state: 'idle', speed: 0 }); } knock(b, 0, push); o.x = o.z = o.y = o.yaw = 0; delete o.d.rg; r.h = null; let msg = null, low = 9, lowA = 9, off = 0, up = 0, shots = 0, lag = [];
    for (let i = 0; i < 60 * 7; i++) {
      const rag = b.rag && tumble(b, DT, null, .5); A.group.position.set(b.x, b.y, b.z); A.group.rotation.y = b.yaw; A.av.update(DT, { state: rag ? 'tumble' : 'idle', speed: 0, rag }, A.group);
      if (i % 3 === 0) lag.push([i + 3, JSON.parse(JSON.stringify({ ...S.packFall(b.rag?.pose), x: b.x, y: b.y, z: b.z, a: b.yaw }))]); while (lag.length && lag[0][0] <= i) { msg = lag.shift()[1]; delete o.d.rg; Object.assign(o.d, S.checkFall(msg.rg)); }
      if (msg) { const k = .4; o.x += (msg.x - o.x) * k; o.z += (msg.z - o.z) * k; o.y += (msg.y - o.y) * k; o.yaw += (msg.a - o.yaw) * k; } c.group.position.set(o.x, o.y, o.z); c.group.rotation.set(0, o.yaw, 0); const q = S.fallOf(o, DT); c.update(DT, { state: q ? 'tumble' : 'idle', speed: 0, rag: q });
      own.updateMatrixWorld(true); step(W, r); const H = v => v.bones.get('Bip01_Head').getWorldPosition(new THREE.Vector3()), a = H(A.av), e = H(W.q.av); lowA = Math.min(lowA, a.y); low = Math.min(low, e.y); log.push(a); off = Math.max(off, Math.min(...log.slice(-14).map(h => h.distanceTo(e)))); if (!q && low < .6) up ||= i * DT;
      if (pic && i % 32 === 4 && shots < N) { for (const [k, who] of [[0, A.group], [1, c.group]]) pic.draw(who, [shots * CW, (row * 2 + k) * CH, CW, CH], { at: [b.x, .8, b.z], angle: 90, span: 2.2 }); shots++; }
    }
    say(low < .45 && off < .25 && up > 2 && r.max < .12, `${push < 0 ? 'on the back' : 'on the face'}: head down to ${F(low)} m (own screen ${F(lowA)}), at most ${F(off * 100, 0)} cm from the true way, up after ${F(up)} s, hips at most ${F(r.max * 100, 1)} cm a frame (at ${F(r.at)} s)`);
  }
  if (pic) pic.save(out);
}
say(JSON.stringify(S.checkFall([0, NaN, 1e9, -4, 'x', 1])) === '{"rg":[0,0,1.5,0,0,1]}' && !S.checkFall({ a: 1 }).rg && !S.checkFall(undefined).rg, 'nonsense from the line is cut to size');
console.log(bad ? `${bad} BAD` : 'all limits met');
