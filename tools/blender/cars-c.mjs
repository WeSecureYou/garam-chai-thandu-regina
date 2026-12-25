// Open source car file -> game car (<id>.glb, <id>_m.glb), keeping as much shape as a given error allows (metres).
// node cars-c.mjs <raw dir> <out dir> <previous dir> ids…   Follow with cars-finish.mjs for tyres, rims and pipes.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [RAW, OUT, OLD, ...ids] = process.argv.slice(2);
const lum = c => Math.min(...c);
const CARS = {
  rs6: { s: .012541, z: -2.03, y: -.94, wheels: { f: 1.546, r: -1.385, R: .37, x: .64 }, err: .0012, errM: .007, drop: /^Cylinder_RIM/, dropM: /^(Cube.009|Cube.010|Curve)/, loose: /^(Cube.009|Cube.001|Circle.011|Circle.017)/, credit: '"Audi RS 6 .fbx" by Mehmet Akif ÇAKIR, CC BY 4.0, https://sketchfab.com/3d-models/e56f674a5a754db1a54548d3b75848f5',
    map: (n, m, c) => /PAINT/.test(m) ? ['paint'] : m === 'Glass' || m === 'Material.001' ? ['glass'] : /Bright_front|DRL/.test(m) ? ['head'] : /^Rear|Small_Red/.test(m) ? ['tail'] :
      m === 'MIrror' || m === 'Chrome_Light' || m === 'Material.006' ? ['chrome', [.78, .79, .8]] : m === 'RIM_BRIGHT' ? ['chrome', [.66, .66, .66]] : m === 'RIM_DARK' ? ['trim', [.035, .035, .04]] : m === 'Indisde_Front_Grill' ? ['trim', [.012, .012, .013]] :
      m === 'carbon_disk_brake' ? ['trim', [.32, .32, .33]] : m === 'Brake_Kit' ? ['trim', [.8, 0, 0]] : m === 'Mirror_Lamp' ? ['trim', [.5, .1, .02]] : ['trim', c.map(v => Math.min(v, .7))] },
  suv: { s: .1091, z: 0, y: 0, wheels: { f: 1.646, r: -1.354, R: .4, x: .68 }, err: .0016, errM: .009, vote: 1, arch: 1, as: { Object_2: ['trim', [.3, .01, .01]] }, credit: '"Ford Explorer ST" by David_Holiday, CC BY 4.0, https://sketchfab.com/3d-models/a47d2d8c83b44d348329dba8f92d1adc' },
};
const verts = (n, p) => { const M = n.getWorldMatrix(), P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), v = [], k = P.getCount(), pos = new Float32Array(k * 3), nor = new Float32Array(k * 3);
  for (let i = 0; i < k; i++) { P.getElement(i, v); for (let a = 0; a < 3; a++) pos[i * 3 + a] = M[a] * v[0] + M[4 + a] * v[1] + M[8 + a] * v[2] + M[12 + a]; N.getElement(i, v); const w = [0, 1, 2].map(a => M[a] * v[0] + M[4 + a] * v[1] + M[8 + a] * v[2]), l = Math.hypot(...w) || 1; for (let a = 0; a < 3; a++) nor[i * 3 + a] = w[a] / l; }
  const I = p.getIndices(); return { pos, nor, ix: I ? Uint32Array.from(I.getArray()) : Uint32Array.from({ length: k }, (_, i) => i) }; };
// joins corners in the same place with (nearly) the same normal, drops triangles without area
const weld = (g, q = 20000) => { const map = new Map(), pos = [], nor = [], re = new Uint32Array(g.pos.length / 3);
  for (let i = 0; i < re.length; i++) { const k = [0, 1, 2].map(a => Math.round(g.pos[i * 3 + a] * q)).join() + '|' + [0, 1, 2].map(a => Math.round(g.nor[i * 3 + a] * 12)).join(); let w = map.get(k); if (w === undefined) { map.set(k, w = pos.length / 3); for (let a = 0; a < 3; a++) pos.push(g.pos[i * 3 + a]), nor.push(g.nor[i * 3 + a]); } re[i] = w; }
  const ix = []; for (let t = 0; t < g.ix.length; t += 3) { const a = re[g.ix[t]], b = re[g.ix[t + 1]], c = re[g.ix[t + 2]]; if (a !== b && b !== c && a !== c) ix.push(a, b, c); } return { pos: Float32Array.from(pos), nor: Float32Array.from(nor), ix: Uint32Array.from(ix) }; };
const pieces = g => { const n = g.pos.length / 3, by = new Map(), par = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(a => Math.round(g.pos[i * 3 + a] * 5000)).join(), o = by.get(k); if (o === undefined) by.set(k, i); else par[f(i)] = f(o); }
  for (let t = 0; t < g.ix.length; t += 3) { par[f(g.ix[t])] = f(g.ix[t + 1]); par[f(g.ix[t + 1])] = f(g.ix[t + 2]); }
  const out = new Map(); for (let t = 0; t < g.ix.length; t += 3) { const r = f(g.ix[t]); let o = out.get(r); if (!o) out.set(r, o = { ix: [], lo: [9, 9, 9], hi: [-9, -9, -9] }); for (let j = 0; j < 3; j++) { const v = g.ix[t + j]; o.ix.push(v); for (let a = 0; a < 3; a++) { const w = g.pos[v * 3 + a]; if (w < o.lo[a]) o.lo[a] = w; if (w > o.hi[a]) o.hi[a] = w; } } } return [...out.values()]; };
const slim = (g, ix, err, loose, nw) => { ix = Uint32Array.from(ix); if (ix.length < 36) return ix; const [r] = MeshoptSimplifier.simplifyWithAttributes(ix, g.pos, 3, g.nor, 3, [nw, nw, nw], null, 0, err, loose ? ['ErrorAbsolute', 'Permissive', 'Prune'] : ['ErrorAbsolute', 'Prune']); return r; };
for (const id of ids) {
  const C = CARS[id], d = await io.read(`${RAW}/${id}.glb`), W = C.wheels, parts = [];
  let old = null; if (C.vote) { old = new Map(); const o = await io.read(`${OLD}/${id}.glb`), e = []; for (const n of o.getRoot().listNodes()) for (const p of n.getMesh()?.listPrimitives() || []) { const g = verts(n, p), col = p.getAttribute('COLOR_0'); for (let i = 0; i < g.pos.length / 3; i++) { const k = [0, 1, 2].map(a => Math.round(g.pos[i * 3 + a] * 100)).join(); if (!old.has(k)) old.set(k, []); old.get(k).push(p.getMaterial().getName() + (col ? '|' + col.getElement(i, e).slice(0, 3).map(v => v.toFixed(2)) : '')); } } }
  for (const n of d.getRoot().listNodes()) for (const p of n.getMesh()?.listPrimitives() || []) {
    let g = verts(n, p); for (let i = 0; i < g.pos.length; i += 3) { g.pos[i] *= C.s; g.pos[i + 1] = (g.pos[i + 1] + C.y) * C.s; g.pos[i + 2] = (g.pos[i + 2] + C.z) * C.s; }
    if (C.drop?.test(n.getName())) continue; const m = p.getMaterial(), c = m.getBaseColorFactor().slice(0, 3); let to;
    if (old) { const v = {}; for (let i = 0; i < g.pos.length; i += 3) for (const k of old.get([0, 1, 2].map(a => Math.round(g.pos[i + a] * 100)).join()) || []) v[k] = (v[k] || 0) + 1; const top = Object.entries(v).sort((a, b) => b[1] - a[1]); to = top[0][0].split('|'); console.log(n.getName(), m.getName().slice(-60, -37), c.map(q => q.toFixed(2)).join(), '->', top.slice(0, 3).join('  ')); to = [to[0], to[1]?.split(',').map(Number)]; } else to = C.map(n.getName(), m.getName(), c);
    to = C.as?.[n.getName()] || to; g = weld(g); for (const q of pieces(g)) { let w = 'body'; const f = q.lo[2] + q.hi[2] > 0, cz = f ? W.f : W.r, cx = (q.lo[0] + q.hi[0]) / 2;
      if (q.hi[1] < W.R * 2 + .02 && Math.abs(q.lo[2] - cz) < W.R + .02 && Math.abs(q.hi[2] - cz) < W.R + .02 && (q.lo[0] > W.x || q.hi[0] < -W.x) && to[0] !== 'paint' && Math.hypot(Math.max(Math.abs(q.lo[1] - W.R), Math.abs(q.hi[1] - W.R)), Math.max(Math.abs(q.lo[2] - cz), Math.abs(q.hi[2] - cz))) < W.R * 1.45) w = 'wheel_' + (f ? 'f' : 'r') + (cx > 0 ? 'l' : 'r');
      parts.push({ n: n.getName(), w, k: to[0], c: to[1], g, q }); }
  }
  for (const mob of [0, 1]) {
    const err = mob ? C.errM : C.err, doc = new Document(), buf = doc.createBuffer(), root = doc.createScene(), mats = {}, G = {}, heavy = {};
    const look = { paint: [[.7, .7, .72, 1], .4, .32], trim: [[1, 1, 1, 1], .05, .62], glass: [[.02, .03, .04, .5], 0, .05], chrome: [[1, 1, 1, 1], .9, .22], head: [[.92, .95, 1, 1], .3, .15], tail: [[.5, .01, .01, 1], 0, .2] };
    for (const p of parts) { const size = Math.max(...[0, 1, 2].map(a => p.q.hi[a] - p.q.lo[a])); if (mob && (size < .045 || (size < .1 && p.k === 'trim' && lum(p.c) < .02))) continue; if (size < .004 || (mob && C.dropM?.test(p.n))) continue;
      const shell = /paint|glass|head|tail/.test(p.k) || (!mob && C.arch && p.w === 'body' && size > .45 && p.k === 'trim' && p.q.lo[1] < .5 && p.q.hi[1] > .7), ix = slim(p.g, p.q.ix, Math.min(shell ? err * (mob ? .4 : .25) : err, size * .06) * (C.loose?.test(p.n) ? 2 : 1), C.loose?.test(p.n), shell ? (C.arch ? .04 : .1) : .01); if (!ix.length) continue; if (process.env.HEAVY) heavy[p.n + ' ' + p.w.slice(0, 5)] = (heavy[p.n + ' ' + p.w.slice(0, 5)] || 0) + ix.length / 3; const o = ((G[p.w] ||= {})[p.k] ||= { pos: [], nor: [], col: [], ix: [] }), re = new Map();
      for (const v of ix) { let r = re.get(v); if (r === undefined) { re.set(v, r = o.pos.length / 3); for (let a = 0; a < 3; a++) o.pos.push(p.g.pos[v * 3 + a]), o.nor.push(p.g.nor[v * 3 + a]); if (p.c) o.col.push(...p.c); } o.ix.push(r); } }
    if (process.env.HEAVY) console.log(Object.entries(heavy).sort((a, b) => b[1] - a[1]).slice(0, 22).map(q => q.join(' ')).join('\n')); let T = 0; const line = []; for (const w of ['body', 'wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) { const mesh = doc.createMesh(w), at = w === 'body' ? [0, 0, 0] : [0, 0, 0].map((_, a) => { const l = [], P = G[w].trim.pos; let lo = 9, hi = -9; for (let i = a; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } return (lo + hi) / 2; });
      for (const [k, o] of Object.entries(G[w])) { mats[k] ||= doc.createMaterial(k).setBaseColorFactor(look[k][0]).setMetallicFactor(look[k][1]).setRoughnessFactor(look[k][2]).setAlphaMode(k === 'glass' ? 'BLEND' : 'OPAQUE').setDoubleSided(true);
        const pos = Float32Array.from(o.pos, (v, i) => v - at[i % 3]), A = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), pr = doc.createPrimitive().setMaterial(mats[k]).setAttribute('POSITION', A('VEC3', pos)).setAttribute('NORMAL', A('VEC3', Float32Array.from(o.nor))).setIndices(A('SCALAR', Uint32Array.from(o.ix)));
        if (o.col.length) pr.setAttribute('COLOR_0', A('VEC3', Float32Array.from(o.col))); mesh.addPrimitive(pr); T += o.ix.length / 3; line.push(w.slice(-2) + '.' + k + ' ' + o.ix.length / 3); }
      root.addChild(doc.createNode(w).setMesh(mesh).setTranslation(at)); }
    doc.getRoot().getAsset().copyright = C.credit; await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(`${OUT}/${id}${mob ? '_m' : ''}.glb`, doc); console.log(id, mob ? 'phone' : 'near', T, line.join(', '));
  }
}
