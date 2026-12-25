// The Blender file -> the two game files. node g63-pack.mjs in.glb <cars dir>
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { meshopt } from '@gltf-transform/functions'; import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), [IN, OUT] = process.argv.slice(2), d = await io.read(IN);
const look = { paint: [[.7, .7, .72, 1], .4, .32], trim: [[1, 1, 1, 1], .05, .62], glass: [[.02, .03, .04, .5], 0, .05], chrome: [[1, 1, 1, 1], .9, .22], tips: [[1, 1, 1, 1], .9, .22], head: [[.92, .95, 1, 1], .3, .15], tail: [[.5, .01, .01, 1], 0, .2] };
for (const mob of [0, 1]) {
  const doc = new Document(), buf = doc.createBuffer(), root = doc.createScene(), mats = {}, line = []; let T = 0;
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const G = {}, M = n.getWorldMatrix();
    for (const p of m.listPrimitives()) {
      const [k, c] = p.getMaterial().getName().split('#'), col = c ? c.split(',').map(Number).slice(0, 3) : [.8, .81, .83], P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), v = [], np = P.getCount(), pos = new Float32Array(np * 3), nor = new Float32Array(np * 3); let ix = Uint32Array.from(p.getIndices().getArray());
      for (let i = 0; i < np; i++) { P.getElement(i, v); for (let a = 0; a < 3; a++) pos[i * 3 + a] = M[a] * v[0] + M[4 + a] * v[1] + M[8 + a] * v[2] + M[12 + a]; N.getElement(i, v); for (let a = 0; a < 3; a++) nor[i * 3 + a] = M[a] * v[0] + M[4 + a] * v[1] + M[8 + a] * v[2]; }
      // the light one for phones and passing traffic: coarser curves, small loose parts pruned away
      if (mob) { const w = n.getName() !== 'body'; [ix] = MeshoptSimplifier.simplifyWithAttributes(ix, pos, 3, nor, 3, [.02, .02, .02], null, 0, w ? .006 : k === 'paint' || k === 'glass' ? .0025 : .006, ['ErrorAbsolute', 'Prune', 'Permissive']); if (!ix.length) continue; }
      const o = G[k] ||= { pos: [], nor: [], col: [], ix: [] }, re = new Map(); for (const i of ix) { let r = re.get(i); if (r === undefined) { re.set(i, r = o.pos.length / 3); for (let a = 0; a < 3; a++) { o.pos.push(pos[i * 3 + a]); o.nor.push(nor[i * 3 + a]); o.col.push(col[a]); } } o.ix.push(r); }
    }
    const mesh = doc.createMesh(n.getName()), at = n.getName() === 'body' ? [0, 0, 0] : [0, 1, 2].map(a => { let lo = 9, hi = -9; for (const o of Object.values(G)) for (let i = a; i < o.pos.length; i += 3) { lo = Math.min(lo, o.pos[i]); hi = Math.max(hi, o.pos[i]); } return (lo + hi) / 2; });
    for (const [k, o] of Object.entries(G)) { const L = look[k]; mats[k] ||= doc.createMaterial(k).setBaseColorFactor(L[0]).setMetallicFactor(L[1]).setRoughnessFactor(L[2]).setAlphaMode(k === 'glass' ? 'BLEND' : 'OPAQUE').setDoubleSided(true); const A = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf), pr = doc.createPrimitive().setMaterial(mats[k]).setAttribute('POSITION', A('VEC3', Float32Array.from(o.pos, (v, i) => v - at[i % 3]))).setAttribute('NORMAL', A('VEC3', Float32Array.from(o.nor))).setIndices(A('SCALAR', Uint32Array.from(o.ix)));
      if (/trim|chrome|tips/.test(k)) pr.setAttribute('COLOR_0', A('VEC3', Float32Array.from(o.col))); mesh.addPrimitive(pr); T += o.ix.length / 3; line.push(n.getName().slice(-2) + '.' + k + ' ' + o.ix.length / 3); }
    root.addChild(doc.createNode(n.getName()).setMesh(mesh).setTranslation(at)); }
  doc.getRoot().getAsset().copyright = 'Own work, built with tools/blender/g63_build.py'; await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(`${OUT}/g63${mob ? '_m' : ''}.glb`, doc); console.log(mob ? 'light' : 'full', T, line.join(', '));
}
