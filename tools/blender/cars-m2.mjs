// M2 (raw m2.glb, "BMW M2" by Manuel Contento, CC BY 4.0) -> public/models/cars/m2c(_m).glb.
// The raw mesh is clean; what damaged it before was splitting it by texture colour and simplifying each piece loosely.
// Here: hidden inner skin is dropped, borders are locked while simplifying, the raw normals are kept, and everything but
// paint, glass and the lit parts of the lamps keeps the raw picture. `node cars-m2.mjs`
import path from 'path';
import { fileURLToPath } from 'url';
import { THREE, MeshBVH, MeshoptSimplifier, MeshoptEncoder, NodeIO, ALL_EXTENSIONS, Document, makeIO, sharp, meshopt } from './cabins/cab_kit.mjs';

const S = process.env.CAB_SCRATCH || '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';
const HQ = +process.env.HQ || 1, OUT = process.env.OUT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/models/cars');
const io = await makeIO();
const raw = await io.read(`${S}/gt/raw/m2.glb`);

const prims = {}, textures = {};
for (const n of raw.getRoot().listNodes()) {
  const me = n.getMesh(); if (!me) continue;
  const M = new THREE.Matrix4().fromArray(n.getWorldMatrix()), NM = new THREE.Matrix3().getNormalMatrix(M);
  for (const p of me.listPrimitives()) {
    const mn = p.getMaterial().getName(); if (mn === 'Piano') continue;
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices();
    const small = mn === 'MAT_LIVERY' && I.getCount() <= 6000 && Math.max(...p.getAttribute('POSITION').getMax([]).map((v, i) => v - p.getAttribute('POSITION').getMin([])[i])) < .05;
    const o = prims[small ? 'BADGE' : mn] ||= { pos: [], nor: [], uv: [], ix: [] }, base = o.pos.length, e = [];
    for (let i = 0; i < P.getCount(); i++) {
      o.pos.push(new THREE.Vector3().fromArray(P.getElement(i, e)).applyMatrix4(M));
      o.nor.push(new THREE.Vector3().fromArray(N.getElement(i, e)).applyMatrix3(NM).normalize());
      o.uv.push(U.getElement(i, []));
    }
    for (let i = 0; i < I.getCount(); i++) o.ix.push(base + I.getScalar(i));
    const t = p.getMaterial().getBaseColorTexture(); if (t) textures[mn] = textures[small ? 'BADGE' : mn] = t.getImage();
  }
}
// metres, nose +z, tyres on y = 0
const box = new THREE.Box3(); for (const o of Object.values(prims)) for (const v of o.pos) box.expandByPoint(v);
const rawMin = box.min.clone(), ctr = box.getCenter(new THREE.Vector3()), s = 4.468 / (box.max.z - box.min.z);
const glassTop = Math.max(...prims.MAT_GLASS.pos.map(v => v.y));
for (const o of Object.values(prims)) for (const v of o.pos) v.set((v.x - ctr.x) * s, (v.y - rawMin.y) * s, (v.z - ctr.z) * s);

// ---- sort the triangles
const img = {}; for (const [k, b] of Object.entries(textures)) img[k] = await sharp(Buffer.from(b)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const sample = (k, u) => { const { data, info } = img[k], x = ((u[0] % 1 + 1) % 1 * info.width) | 0, y = ((u[1] % 1 + 1) % 1 * info.height) | 0, i = (y * info.width + x) * info.channels; return [data[i], data[i + 1], data[i + 2]]; };
const parts = {}; // name -> { src, ix }
const put = (name, src, a, b, c) => (parts[name] ||= { src, ix: [] }).ix.push(a, b, c);
const glassCut = (.06 - rawMin.y) * s;
for (const [mn, o] of Object.entries(prims)) {
  for (let i = 0; i < o.ix.length; i += 3) {
    const [a, b, c] = o.ix.slice(i, i + 3);
    const u = [0, 1].map(k => (o.uv[a][k] + o.uv[b][k] + o.uv[c][k]) / 3);
    if (mn === 'MAT_LIVERY') put('paint', o, a, b, c);
    else if (mn === 'BADGE') put('tex_badge', o, a, b, c);
    else if (mn === 'MAT_GLASS') { if (Math.max(o.pos[a].y, o.pos[b].y, o.pos[c].y) > glassCut) put('glass', o, a, b, c); }
    else if (mn === 'MAT_FRONTLIGHT') { const [r, g, bl] = sample(mn, u); put(.2126 * r + .7152 * g + .0722 * bl > 195 ? 'head' : 'tex_front', o, a, b, c); }
    else if (mn === 'MAT_BACKLIGHT') { const [r, g, bl] = sample(mn, u); put(r > 110 && r > g * 1.6 && r > bl * 1.6 ? 'tail' : 'tex_back', o, a, b, c); }
    else if (mn === 'MAT_RIM1') { const g = o.pos[a]; put(`wheel_${g.z > 0 ? 'f' : 'r'}${g.x > 0 ? 'l' : 'r'}`, o, a, b, c); }
    else put('tex_mech', o, a, b, c);
  }
}

// ---- drop paint nobody can see from outside (inner skins that would poke through once simplified)
{
  const all = [];
  for (const [name, q] of Object.entries(parts)) if (name !== 'glass') for (const i of q.ix) all.push(q.src.pos[i].x, q.src.pos[i].y, q.src.pos[i].z);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(all, 3));
  const bvh = new MeshBVH(g);
  const dirs = Array.from({ length: 96 }, (_, i) => { const y = 1 - (i + .5) / 96 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); }).filter(d => d.y > -.35);
  const q = parts.paint, P = q.src.pos, keep = [], ray = new THREE.Ray();
  for (let i = 0; i < q.ix.length; i += 3) {
    const [a, b, c] = q.ix.slice(i, i + 3);
    const n = q.src.nor[a].clone().add(q.src.nor[b]).add(q.src.nor[c]).normalize();
    const pts = [[1 / 3, 1 / 3], [.8, .1], [.1, .8], [.1, .1]].map(([x, y]) => P[a].clone().multiplyScalar(x).addScaledVector(P[b], y).addScaledVector(P[c], 1 - x - y));
    const seen = dirs.some(d => d.dot(n) > .12 && pts.some(p => { ray.origin.copy(p).addScaledVector(d, .006); ray.direction.copy(d); return !bvh.raycastFirst(ray, THREE.DoubleSide); }));
    if (seen) keep.push(a, b, c);
  }
  console.log('paint', q.ix.length / 3, '-> visible', keep.length / 3);
  q.ix = keep;
}

// ---- simplify and write
const wheels = {};
for (const k of ['fl', 'fr', 'rl', 'rr']) { const q = parts['wheel_' + k], b = new THREE.Box3(); for (const i of q.ix) b.expandByPoint(q.src.pos[i]); wheels[k] = b.getCenter(new THREE.Vector3()); }

function reduce(q, target, textured, err) {
  // weld by position (and by picture coordinate where there is a picture)
  const key = new Map(), verts = [], of = [], list = new Map();
  const ix = q.ix.map(i => {
    const p = q.src.pos[i], u = q.src.uv[i];
    const k = `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}` + (textured ? `,${u[0].toFixed(3)},${u[1].toFixed(3)}` : '');
    let j = key.get(k); if (j === undefined) { key.set(k, j = verts.length); verts.push(i); list.set(j, new Set()); }
    list.get(j).add(i); return j;
  });
  const pos = new Float32Array(verts.length * 3); verts.forEach((i, j) => pos.set(q.src.pos[i].toArray(), j * 3));
  let out = new Uint32Array(ix);
  if (ix.length / 3 > target) {
    const attr = new Float32Array(verts.length * 3); verts.forEach((i, j) => attr.set(q.src.nor[i].toArray(), j * 3));
    for (let e = err, t = 0; t < 4 && out.length / 3 > target * 1.08; t++, e *= 1.6) {
      [out] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(ix), pos, 3, attr, 3, [.3, .3, .3], null, target * 3, e, textured ? ['ErrorAbsolute', 'Permissive'] : ['ErrorAbsolute', 'LockBorder']);
    }
  }
  // each corner takes the raw normal at that spot that agrees best with its face
  const P = [], N = [], U = [], I = [], seen = new Map();
  for (let t = 0; t < out.length; t += 3) {
    const [a, b, c] = [out[t], out[t + 1], out[t + 2]].map(j => q.src.pos[verts[j]]);
    const fn = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    for (let k = 0; k < 3; k++) {
      const j = out[t + k]; let best = verts[j], bd = -9;
      for (const i of list.get(j)) { const d = q.src.nor[i].dot(fn); if (d > bd) { bd = d; best = i; } }
      let v = seen.get(best);
      if (v === undefined) { seen.set(best, v = P.length / 3); P.push(...q.src.pos[best].toArray()); N.push(...q.src.nor[best].toArray()); U.push(...q.src.uv[best]); }
      I.push(v);
    }
  }
  return { P, N, U, I };
}

const FLAT = { paint: [[.7, .7, .72, 1], .4, .32], glass: [[.02, .03, .035, .5], 0, .05], head: [[.92, .95, 1, 1], .3, .15], tail: [[.5, .01, .01, 1], 0, .2], trim: [[.012, .012, .013, 1], .05, .7] };
const srcOf = { tex_front: 'MAT_FRONTLIGHT', tex_back: 'MAT_BACKLIGHT', tex_mech: 'MAT_MECHS', tex_rim: 'MAT_RIM1', tex_badge: 'BADGE' };

for (const lite of [false, true]) {
  const want = lite ? { paint: 8000, glass: 700, head: 500, tail: 400, tex_front: 800, tex_back: 600, tex_mech: 2000, wheel: 800 } : { paint: 30000, glass: 1600, head: 1800, tail: 1400, tex_front: 3200, tex_back: 2400, tex_mech: 11000, wheel: 2800 };
  if (HQ > 1) { if (lite) break; for (const k in want) want[k] = k === 'wheel' ? 1e6 : want[k] * HQ; }
  const doc = new Document(), buf = doc.createBuffer(), sc = doc.createScene('scene'), mats = {};
  const mat = async name => {
    if (mats[name]) return mats[name];
    const m = doc.createMaterial(name); mats[name] = m;
    if (FLAT[name]) { const [c, metal, rough] = FLAT[name]; m.setBaseColorFactor(c).setMetallicFactor(metal).setRoughnessFactor(rough); if (name === 'glass') m.setAlphaMode('BLEND'); }
    else {
      const size = lite ? 256 : name === 'tex_rim' || name === 'tex_mech' ? 1024 : 512;
      const b = await sharp(Buffer.from(textures[srcOf[name]])).removeAlpha().resize(size, size).webp({ quality: lite ? 72 : 82 }).toBuffer();
      m.setBaseColorTexture(doc.createTexture(name).setImage(b).setMimeType('image/webp')).setMetallicFactor(name === 'tex_rim' ? .5 : .25).setRoughnessFactor(.38);
    }
    return m;
  };
  const acc = (a, t) => doc.createAccessor().setArray(a).setType(t).setBuffer(buf);
  const prim = async (me, name, r) => {
    if (!r.I.length) return 0;
    const p = doc.createPrimitive().setMaterial(await mat(name)).setIndices(acc(new Uint32Array(r.I), 'SCALAR')).setAttribute('POSITION', acc(new Float32Array(r.P), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(r.N), 'VEC3'));
    if (name.startsWith('tex_')) p.setAttribute('TEXCOORD_0', acc(new Float32Array(r.U), 'VEC2'));
    if (name === 'trim') p.setAttribute('COLOR_0', acc(new Float32Array(r.P.length).fill(.012), 'VEC3'));
    me.addPrimitive(p); return r.I.length / 3;
  };
  const body = doc.createMesh('body'); sc.addChild(doc.createNode('body').setMesh(body));
  const count = {};
  for (const name of ['paint', 'glass', 'head', 'tail', 'tex_front', 'tex_back', 'tex_mech', 'tex_badge']) if (parts[name]) count[name] = await prim(body, name, reduce(parts[name], want[name] ?? 400, name.startsWith('tex_'), name === 'paint' ? (lite ? .016 : .0025) : lite ? .012 : .006));
  { // dark floor and cabin core, so nothing shows through from below or across the windows
    const P = [], N = [], I = [];
    for (const [w, h, d, x, y, z] of [[1.3, .04, 2.3, 0, .3, 0], [1.15, .36, 1.5, 0, .55, -.25]]) {
      const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), base = P.length / 3;
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); I.push(...Array.from(g.index.array, i => i + base));
    }
    count.trim = await prim(body, 'trim', { P, N, U: [], I });
  }
  for (const [k, c] of Object.entries(wheels)) {
    const me = doc.createMesh('wheel_' + k); sc.addChild(doc.createNode('wheel_' + k).setMesh(me).setTranslation(c.toArray()));
    const r = reduce(parts['wheel_' + k], want.wheel, true, lite ? .012 : .006);
    for (let i = 0; i < r.P.length; i += 3) { r.P[i] -= c.x; r.P[i + 1] -= c.y; r.P[i + 2] -= c.z; }
    count['wheel_' + k] = await prim(me, 'tex_rim', r);
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const file = path.join(OUT, `m2c${lite ? '_m' : ''}.glb`);
  await io.write(file, doc);
  const { statSync } = await import('fs');
  console.log(path.basename(file), Math.round(Object.values(count).reduce((a, b) => a + b, 0)), 'tris', (statSync(file).size / 1024).toFixed(0), 'KB', JSON.stringify(count));
}
