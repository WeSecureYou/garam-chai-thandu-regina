// The AMG cabin (gt63, g63) in black and red like the AMG sport interiors: red leather on seats, doors and lower dash,
// grey contrast stitching, and thin light lines that follow the real surfaces (doors, dash, console, vent rings).
// usage: node red_gt63.mjs <source gt63.glb> <out folder>
import path from 'path';
import { THREE, openCabin, saveCabin, frameOn, tubeG, ringG, boxG } from './cab_kit.mjs';
const [src, out] = process.argv.slice(2);
const c = await openCabin(src), cab = c.nodes.cabin;

// connected pieces of the leather, so that colour always ends at a real seam
const piece = (b) => {
  const n = b.pos.length / 3, u = Int32Array.from({ length: n }, (_, i) => i), at = new Map(), id = new Int32Array(n);
  const F = i => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(q => Math.round(b.pos[i * 3 + q] * 2e4)).join(); if (!at.has(k)) at.set(k, i); id[i] = at.get(k); }
  for (let i = 0; i < b.ix.length; i += 3) { const a = F(id[b.ix[i]]); u[F(id[b.ix[i + 1]])] = a; u[F(id[b.ix[i + 2]])] = a; }
  const box = new Map(), of = i => F(id[i]);
  for (const i of b.ix) { const r = of(i); let q = box.get(r); if (!q) box.set(r, q = { a: [9, 9, 9], b: [-9, -9, -9], n: 0 }); q.n += 1 / 3; for (let k = 0; k < 3; k++) { q.a[k] = Math.min(q.a[k], b.pos[i * 3 + k]); q.b[k] = Math.max(q.b[k], b.pos[i * 3 + k]); } }
  return i => box.get(of(i));
};
const soft = cab.buckets.get('soft'), P = piece(soft), PG = piece(cab.buckets.get('gloss'));
const is = (q, a, b) => [0, 1, 2].every(k => Math.abs(q.a[k] - a[k]) < .025 && Math.abs(q.b[k] - b[k]) < .025);
const near = (q, a) => [0, 1, 2].every(k => Math.abs(q.a[k] - a[k]) < .03);
const RED = [.2, .0125, .0145];
let loose = 0, hit = { door: 0, seat: 0, dash: 0 };
c.remapNode('cabin', (x, y, z, nx, ny, nz, m, i0) => {
  // two loose sticks behind the mirror that hang in the windscreen
  if (m === 'gloss') { const q = PG(i0); return q.n < 9 && q.a[0] > -.46 && q.b[0] < -.25 && q.a[1] > .12 && q.b[1] < .17 && q.b[2] - q.a[2] > .04 ? (loose++, false) : null; }
  if (m !== 'soft') return null; const q = P(i0), red = k => (hit[k]++, { col: RED, keepAO: true, aoRef: .03 });
  // door panels: armrest and insert
  if (near(q, [.30, -.49, -.19]) || near(q, [.35, -.49, -.28]) || near(q, [-1.12, -.49, -.19]) || near(q, [-1.12, -.47, -.28])) return red('door');
  // seats: the middle of the backrests and cushions, the bolsters stay black
  const back = near(q, [-.22, -.71, -.41]) || near(q, [-1.03, -.71, -.41]), cush = near(q, [-.13, -.71, -.30]) || near(q, [-.95, -.71, -.30]);
  if (back || cush) { const cx = x > -.35 ? .05 : -.77; if (y < -.2 && Math.abs(x - cx) < .155 && (nz > .25 || ny > .35)) return red('seat'); }
  // knee panel in front of the passenger, below the trim
  if (near(q, [-1.03, -.58, .63]) && nz < .2 && y > -.5) return red('dash');
  return null;
});
console.log(hit, 'loose', loose);

// light lines: shot onto the surface, smoothed, lifted a hair off it
const line = (pts, r, m = 'amb', segs = 5) => { pts = pts.filter(Boolean); if (pts.length < 3) return console.log('no surface for', m); const s = pts.map((p, i) => i && i < pts.length - 1 ? p.clone().multiplyScalar(2).add(pts[i - 1]).add(pts[i + 1]).multiplyScalar(.25) : p); c.addGeo('cabin', m, tubeG(s, r, segs, s.length * 3)); };
const on = (o, d, far, lift) => { const h = c.hit(o, d, far); return h && h.p.addScaledVector(h.n.clone().lerp(new THREE.Vector3(...d).negate(), .5).normalize(), lift); };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// drop shots that jump to another surface
const calm = (l, ax, j = .02) => l.filter((p, i) => p && (!l[i - 1] || Math.abs(p[ax] - l[i - 1][ax]) < j * 2));
for (const s of [1, -1]) {
  const x0 = s > 0 ? .1 : -.8;
  line(calm(span(-.12, .32, 26).map(z => on([x0, -.325, z], [s, 0, 0], .5, .0012)), 'x'), .0013);
  line(calm(span(-.1, .42, 26).map(z => on([x0, -.49, z], [s, 0, 0], .5, .0012)), 'x'), .0011, 'amb2');
}
line(calm(span(-.99, -.57, 24).map(x => on([x, -.279, .3], [0, 0, 1], .7, .0014)), 'z'), .0013);
line(calm(span(-.98, -.66, 20).map(x => on([x, -.5, .3], [0, 0, 1], .8, .0014)), 'z'), .0011, 'amb2');
// glowing rings in the round vents
for (const [x, y, z, r] of [[-.365, -.295, .6, .037], [-.255, -.295, .6, .037], [-.485, -.295, .6, .037], [.26, -.26, .637, .037], [-.968, -.26, .637, .034]]) {
  const h = c.hit([x, y + r + .004, z - .12], [0, 0, 1], .3), h2 = c.hit([x, y - r - .004, z - .12], [0, 0, 1], .3); if (!h || !h2) { console.log('vent?', x); continue; }
  const up = h.p.clone().sub(h2.p).normalize(), n = new THREE.Vector3(1, 0, 0).cross(up).normalize(); if (n.z > 0) n.negate();
  console.log('vent', x, h.p.toArray().map(v => v.toFixed(3)).join(), h2.p.toArray().map(v => v.toFixed(3)).join());
  c.addGeo('cabin', 'amb', ringG(r - .004, .0009, 40), { M: frameOn(h.p.clone().add(h2.p).multiplyScalar(.5).addScaledVector(n, .0015), n) });
}
// contrast stitching: short threads along the dash top and the door tops
const stitch = (l, ax) => { for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (!a || !b || a.distanceTo(b) > .03) continue; const d = b.clone().sub(a), g = boxG(d.length() * .62, .0011, .0011, 0); c.addGeo('cabin', 'soft', g, { M: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col: [.3, .035, .035] }); } };
stitch(span(-1, .3, 118).map(x => on([x, .02, .735], [0, -1, 0], .4, .0004)));
for (const x of [.355, -1.065]) stitch(span(-.25, .6, 78).map(z => on([x, .05, z], [0, -1, 0], .35, .0004)));
await saveCabin(c, path.join(out, 'gt63.glb'));
await saveCabin(c, path.join(out, 'gt63_m.glb'), {}, { simplifyRatio: .29, wheelRatio: .4, simplifyError: .01 });
