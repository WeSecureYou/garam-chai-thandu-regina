// BMW cabins (f80, m4c): the door light lines sit on the real door surface instead of half inside it, the lower lines get
// their own second colour, and the inside of the mirror housing is black.
// usage: node lines_bmw.mjs <in.glb> <out.glb> <door line height>
import { THREE, openCabin, saveCabin, tubeG } from './cab_kit.mjs';
const [src, out, h] = process.argv.slice(2), c = await openCabin(src);
let off = 0, blue = 0;
c.remapNode('cabin', (x, y, z, nx, ny, nz, m, i0, i1, i2, b) => {
  // one thin blue thread on the passenger seat reads as a loose wire: seat colour instead
  if (z < .1 && y > -.6 && b.col[i0 * 4 + 2] > .12 && b.col[i0 * 4 + 2] > b.col[i0 * 4] * 2.5) return blue++, { col: [.02, .021, .024] };
  if (m === 'amb') { if (y > -.35 && z < .545 && (x > .2 || x < -1)) return off++, false; return y < -.35 ? { mat: 'amb2' } : null; }
  return m === 'paint' ? { mat: 'gloss', col: [.012, .012, .014] } : null;
});
for (const s of [1, -1]) {
  let l = Array.from({ length: 27 }, (_, i) => c.hit([s > 0 ? .1 : -.84, +h, -.1 + i * .022], [s, 0, 0], .6)).map(q => q && q.p.addScaledVector(new THREE.Vector3(-s, 0, 0), .0012));
  // keep the longest run without a jump
  let best = [], run = []; for (const p of l) { if (p && (!run.length || Math.abs(p.x - run.at(-1).x) < .012)) run.push(p); else run = p ? [p] : []; if (run.length > best.length) best = [...run]; }
  console.log(out.split('/').pop(), s, 'dropped', off, 'blue', blue, 'line', best.length, best[0]?.z.toFixed(2), best.at(-1)?.z.toFixed(2));
  if (best.length > 3) { const q = best.map((p, i) => i && i < best.length - 1 ? p.clone().multiplyScalar(2).add(best[i - 1]).add(best[i + 1]).multiplyScalar(.25) : p); c.addGeo('cabin', 'amb', tubeG(q, .0014, 5, q.length * 3)); }
}
await saveCabin(c, out);
