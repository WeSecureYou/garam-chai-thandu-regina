// Three more cabins made from the real ones already in the game: same shapes, their own leather, trim, badge and light lines.
//   ghost  <- acc20 (cream leather, walnut, dark dash top)     gtr <- f80 (black and dark red)     c7 <- m4c (black and bright red)
// usage: node themes.mjs <folder with acc20/f80/m4c .glb and _m.glb> <out folder>
import path from 'path';
import { THREE, openCabin, saveCabin, frameOn, shiftM, tubeG, ringG, cylG, discG, boxG, svgToWebp, sharp } from './cab_kit.mjs';
const [dir, out] = process.argv.slice(2);

const piece = b => { // box of the connected piece a corner belongs to
  const n = b.pos.length / 3, u = Int32Array.from({ length: n }, (_, i) => i), at = new Map(), id = new Int32Array(n), F = i => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(q => Math.round(b.pos[i * 3 + q] * 2e4)).join(); if (!at.has(k)) at.set(k, i); id[i] = at.get(k); }
  for (let i = 0; i < b.ix.length; i += 3) { const a = F(id[b.ix[i]]); u[F(id[b.ix[i + 1]])] = a; u[F(id[b.ix[i + 2]])] = a; }
  const box = new Map(); for (const i of b.ix) { const r = F(id[i]); let q = box.get(r); if (!q) box.set(r, q = { a: [9, 9, 9], b: [-9, -9, -9] }); for (let k = 0; k < 3; k++) { q.a[k] = Math.min(q.a[k], b.pos[i * 3 + k]); q.b[k] = Math.max(q.b[k], b.pos[i * 3 + k]); } }
  return i => box.get(F(id[i]));
};
// cuts the triangles of a part along a flat plane, so that a colour ends in a straight seam and not in a saw edge
const cut = (b, k, v, inside) => {
  const add = (i, j) => { const f = (v - b.pos[i * 3 + k]) / (b.pos[j * 3 + k] - b.pos[i * 3 + k]), n = b.pos.length / 3; for (const [a, w] of [['pos', 3], ['nor', 3], ['uv', 2], ['col', 4]]) for (let q = 0; q < w; q++) b[a].push(b[a][i * w + q] + (b[a][j * w + q] - b[a][i * w + q]) * f); return n; }, out = [], done = new Map();
  const mid = (i, j) => { const key = i < j ? i + '_' + j : j + '_' + i; if (!done.has(key)) done.set(key, i < j ? add(i, j) : add(j, i)); return done.get(key); };
  for (let i = 0; i < b.ix.length; i += 3) {
    const T = [b.ix[i], b.ix[i + 1], b.ix[i + 2]], s = T.map(q => b.pos[q * 3 + k] > v), n = s[0] + s[1] + s[2], c = [0, 1, 2].map(q => (b.pos[T[0] * 3 + q] + b.pos[T[1] * 3 + q] + b.pos[T[2] * 3 + q]) / 3);
    if (n === 0 || n === 3 || !inside(...c)) { out.push(...T); continue; }
    const o = s.findIndex(q => q === (n === 1)), A = T[o], B = T[(o + 1) % 3], C = T[(o + 2) % 3], p = mid(A, B), q = mid(A, C); out.push(A, p, q, p, B, C, p, C, q);
  }
  b.ix = out;
};
// walnut: long wavy grain with fine pores
async function walnut(w = 512, h = 128) {
  const d = Buffer.alloc(w * h * 3), N = (x, y, s) => { const f = (a, b) => { const q = Math.sin(((a % 64 + 64) % 64) * 127.1 + b * 311.7 + s) * 43758.5453; return q - Math.floor(q); }, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, S = t => t * t * (3 - 2 * t); return (f(i, j) * (1 - S(u)) + f(i + 1, j) * S(u)) * (1 - S(v)) + (f(i, j + 1) * (1 - S(u)) + f(i + 1, j + 1) * S(u)) * S(v); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x / w * 64, bend = N(X / 8, y / 40, 3) * 5 + N(X / 2, y / 20, 9), g = .5 + .5 * Math.sin((y / h * 9 + bend) * 6.283), p = N(X, y / 1.3, 5), k = .42 + .4 * g + .22 * (p - .5); [124, 66, 30].forEach((c, q) => d[(y * w + x) * 3 + q] = Math.max(0, Math.min(255, c * k))); }
  return sharp(d, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 84 }).toBuffer();
}
const badge = inner => svgToWebp(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="Helvetica Neue,Helvetica,Arial,sans-serif"><rect width="256" height="256" fill="#0b0c0e"/>${inner}</svg>`);
const BADGE = {
  gtr: () => badge('<rect x="26" y="76" width="204" height="104" rx="14" fill="#15171a" stroke="#cfd4d9" stroke-width="7"/><text x="92" y="153" font-size="72" font-weight="800" fill="#e8ecef" text-anchor="middle" letter-spacing="-3">GT</text><rect x="140" y="123" width="18" height="9" fill="#e8ecef"/><text x="190" y="153" font-size="72" font-weight="800" fill="#d3121d" text-anchor="middle">R</text>'),
  c7: () => badge('<g transform="translate(128,132)"><path d="M-6 62L-92 -46L-70 -66Q-40 -40 -4 -40L10 -22Q-24 -14 -52 -26Z" fill="#f2f4f6"/><path d="M-78 -40l14 -13 12 12 -14 12zM-52 -42l12 -8 12 11 -14 9z" fill="#15171a"/><path d="M6 62L92 -46L70 -66Q40 -40 4 -40L-10 -22Q24 -14 52 -26Z" fill="#d3121d"/><path d="M-8 66L8 66L6 40L-6 40Z" fill="#c9ced2"/></g>'),
  ghost: () => badge('<rect x="66" y="34" width="124" height="188" rx="12" fill="none" stroke="#d9dde1" stroke-width="8"/><g font-family="Times New Roman,Times,serif" font-size="112" fill="#e8ecef" text-anchor="middle"><text x="112" y="140">R</text><text x="144" y="186">R</text></g>'),
};
const wood = { image: await walnut(), mime: 'image/webp', rough: .22, metal: 0 };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

const CX = [0, -.735], DOOR = { y: [-.45, -.31], z: [.02, .6] };
const inSeat = (x, y, z, w, top) => z < .5 && z > -.42 && y < top && CX.some(c => Math.abs(x - c) < w), inDoor = (x, y, z, z0 = DOOR.z[0]) => (x > .28 || x < -1.0) && z > z0 && z < DOOR.z[1] && y > DOOR.y[0] && y < DOOR.y[1];
const T = {
  ghost: { from: 'acc20', tex: { tex_wood: wood }, paint(q, x, y, z, nx, ny, nz) {
    const cream = { col: [.34, .29, .225], keepAO: true, aoRef: .035 }, dark = { col: [.034, .024, .018], keepAO: true, aoRef: .035 }, w = q.b.map((v, i) => v - q.a[i]);
    if (z > .7 && w[0] > .6 && w[1] < .2 && y < -.24 && y > -.43) return { mat: 'tex_wood', col: [.62, .62, .62], uv: (x, y, z) => [x * 1.7, y * 4.5] };
    if (Math.abs(nx) > .5 && (x > .3 || x < -1.05) && w[2] > .4 && w[1] < .17 && q.b[1] < -.2 && z > .02) return { mat: 'tex_wood', col: [.62, .62, .62], uv: (x, y, z) => [z * 1.7, y * 4.5] };
    if (y > .02 && z < 1.3 && w[1] > .3) return ny < .3 && z < .75 ? { col: [.26, .23, .185], keepAO: true, aoRef: .035 } : null;
    const seat = ((x > -.27 && x < .28) || (x > -1.03 && x < -.47)) && z < (y > -.7 ? .6 : .25); if (seat && y > -.8 && y < .1) return cream;
    if ((x > .28 || x < -1.02) && z < 1 && y < -.2) return cream;
    if (z > .5 && y < -.4) return cream;
    if (z > .4 && y > -.3) return dark;
    return z > -.5 && y < -.4 && w[0] < .35 ? dark : null;
  }, lines: { door: -.215, dash: -.262, kind: 'amb' } },
  gtr: { from: 'f80', drop: /^emi_/, seat: [.125, -.21], paint(q, x, y, z, nx, ny, nz, m) {
    if (m !== 'soft') return null; const red = { col: [.105, .0085, .0095], keepAO: true, aoRef: .03 }, w = q.b.map((v, i) => v - q.a[i]);
    if (inSeat(x, y, z, .125, -.21) && w[1] > .06 && (z > .1 ? ny > 0 : nz > -.2)) return red;
    return inDoor(x, y, z) && Math.abs(nx) > .25 ? red : null;
  } },
  c7: { from: 'm4c', drop: /^emi_m4/, seat: [.12, -.17], door0: -.3, paint(q, x, y, z, nx, ny, nz, m) {
    if (m !== 'soft') return null; const red = { col: [.27, .011, .013], keepAO: true, aoRef: .03 };
    if (inSeat(x, y, z, .12, -.17) && (z > .1 ? ny > 0 : nz > -.2)) return red;
    if (inDoor(x, y, z, -.3) && Math.abs(nx) > .25) return red;
    return z > .5 && x < -.55 && x > -1.02 && y < -.31 && y > -.5 && nz < -.2 ? red : null;
  } },
};
for (const [name, t] of Object.entries(T)) for (const v of ['', '_m']) {
  const c = await openCabin(path.join(dir, t.from + v + '.glb')), P = new Map(), cab = c.nodes.cabin;
  if (t.seat) { const b = cab.buckets.get('soft'), [w, top] = t.seat, seat = (x, y, z) => z < .5 && z > -.42 && y < .1 && x > -1 && x < .27, door = x => x > .28 || x < -1; for (const c of CX) for (const s of [-1, 1]) cut(b, 0, c + s * w, seat); cut(b, 1, top, seat); for (const v of DOOR.y) cut(b, 1, v, door); for (const v of [t.door0 ?? DOOR.z[0], DOOR.z[1]]) cut(b, 2, v, door); }
  for (const [k, b] of cab.buckets) P.set(b, piece(b));
  c.remapNode('cabin', (x, y, z, nx, ny, nz, m, i0, i1, i2, b) => { if (t.drop?.test(m) && !/ui/.test(m)) return false; if (name === 'ghost' && m !== 'soft') return null; const q = t.paint(P.get(b)(i0), x, y, z, nx, ny, nz, m); return name === 'ghost' && q?.keepAO && b.col[i0 * 4 + 1] < .022 ? { col: q.col.map(v => v * .8) } : q; }); // parts that were black have no shading to keep
  if (t.drop) c.remapNode('wheel', (x, y, z, nx, ny, nz, m) => t.drop.test(m) && !/ui/.test(m) ? false : null);
  if (name === 'c7') c.remapNode('wheel', (x, y, z, nx, ny, nz, m) => /^(emi|tex)_ui/.test(m) && y > -.19 && Math.abs(x) > .06 ? (console.log('M button', x.toFixed(3), y.toFixed(3)), { mat: 'gloss', col: [.2, .01, .012] }) : null);
  if (name === 'ghost') c.remapNode('wheel', (x, y, z, nx, ny, nz, m) => { const e = c.nodes.wheel.extras, r = Math.hypot(x - e.c[0], (y - e.c[1]) / Math.cos(e.tilt)); return m === 'soft' ? { col: r > e.r * .86 ? [.03, .021, .016] : [.3, .26, .2], keepAO: true, aoRef: .035 } : null; });
  // light lines on the real surfaces
  const line = (l, ax, r, k) => { let best = [], run = []; for (const p of l) { if (p && (!run.length || Math.abs(p[ax] - run.at(-1)[ax]) < .014)) run.push(p); else run = p ? [p] : []; if (run.length > best.length) best = [...run]; } if (best.length < 5) return 0; const q = best.map((p, i) => i && i < best.length - 1 ? p.clone().multiplyScalar(2).add(best[i - 1]).add(best[i + 1]).multiplyScalar(.25) : p); c.addGeo('cabin', k, tubeG(q, r, 5, q.length * 3)); return best.length; };
  const on = (o, d, far) => { const h = c.hit(o, d, far); return h && h.p.addScaledVector(new THREE.Vector3(...d), -.0013); };
  const L = []; if (t.lines) { for (const s of [1, -1]) L.push(line(span(-.1, .7, 40).map(z => on([s > 0 ? .1 : -.84, t.lines.door, z], [s, 0, 0], .5)), 'x', .0013, 'amb')); L.push(line(span(-1.0, -.55, 26).map(x => on([x, t.lines.dash, .3], [0, 0, 1], .8)), 'z', .0013, 'amb')); for (const s of [1, -1]) L.push(line(span(0, .6, 30).map(z => on([s > 0 ? .1 : -.84, -.5, z], [s, 0, 0], .5)), 'x', .0011, 'amb2')); }
  // the badge in the middle of the steering wheel
  const e = c.nodes.wheel.extras, ax = new THREE.Vector3(0, Math.sin(e.tilt), -Math.cos(e.tilt)), o = new THREE.Vector3(...e.c), h = c.hit(o.clone().addScaledVector(ax, .25), ax.clone().negate(), .4, 'wheel'), r = .031;
  if (h) { const M = frameOn(h.p.clone().addScaledVector(ax, .002), ax); c.addGeo('wheel', 'gloss', cylG(r, .007, 36), { M, col: [.012, .012, .014] }); c.addGeo('wheel', 'metal', ringG(r, .0014, 36), { M: shiftM(M, 0, 0, .0034), col: [.5, .5, .52] }); c.addGeo('wheel', 'tex_badge', discG(r - .001, 36), { M: shiftM(M, 0, 0, .0038), col: [.75, .75, .75] }); }
  console.log(name + v, 'lines', L.join(), 'badge', !!h);
  await saveCabin(c, path.join(out, name + v + '.glb'), { ...t.tex, tex_badge: { image: await BADGE[name](), mime: 'image/webp', rough: .3, metal: .2 } });
}
