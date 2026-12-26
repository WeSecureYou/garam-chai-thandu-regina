// Cheap generic LOD: snap vertices to a grid, merge, drop collapsed triangles. Works on any geometry, skinned too.
import * as THREE from 'three';
const cache = new WeakMap();
export function lod(geo, cell) {
  let m = cache.get(geo); if (!m) cache.set(geo, m = new Map()); if (m.has(cell)) return m.get(cell);
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, I = geo.index, T = geo.attributes.color, W = geo.attributes.rm;
  const inv = 1 / cell;
  const pa = !P.isInterleavedBufferAttribute ? P.array : null, ps = P.itemSize;
  const na = N && !N.isInterleavedBufferAttribute ? N.array : null, ns = N ? N.itemSize : 0;
  const ta = T && !T.isInterleavedBufferAttribute ? T.array : null, ts = T ? T.itemSize : 0;
  const wa = W && !W.isInterleavedBufferAttribute ? W.array : null, ws = W ? W.itemSize : 0;
  const re = new Uint32Array(n), qx = new Int32Array(n), qy = new Int32Array(n), qz = new Int32Array(n), kh = new Int32Array(n);
  const buckets = new Map();
  const nx = N ? new Int8Array(n) : null, ny = N ? new Int8Array(n) : null, nz = N ? new Int8Array(n) : null, sf = T || W ? new Uint8Array(n) : null;
  for (let i = 0; i < n; i++) {
    const x = Math.round((pa ? pa[i * ps] : P.getX(i)) * inv) | 0;
    const y = Math.round((pa ? pa[i * ps + 1] : P.getY(i)) * inv) | 0;
    const z = Math.round((pa ? pa[i * ps + 2] : P.getZ(i)) * inv) | 0;
    qx[i] = x; qy[i] = y; qz[i] = z;
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    kh[i] = h;
    let bnx = 0, bny = 0, bnz = 0, bs = 0;
    if (N) {
      bnx = Math.round((na ? na[i * ns] : N.getX(i)) * 1.2);
      bny = Math.round((na ? na[i * ns + 1] : N.getY(i)) * 1.2);
      bnz = Math.round((na ? na[i * ns + 2] : N.getZ(i)) * 1.2);
      nx[i] = bnx; ny[i] = bny; nz[i] = bnz;
      h ^= Math.imul(bnx * 9 + bny * 3 + bnz, 2654435761);
    }
    if (sf) {
      bs = (T && (ta ? ta[i * ts + 2] : T.getZ(i)) > 1.9) || (W && Math.abs((wa ? wa[i * ws] : W.getX(i)) - .89) < .0008) ? 1 : 0;
      sf[i] = bs;
      if (bs) h ^= 0x5f3759df;
    }
    const prev = buckets.get(h);
    if (prev === undefined) {
      buckets.set(h, i);
      re[i] = i;
    } else if (typeof prev === 'number') {
      if (qx[prev] === x && qy[prev] === y && qz[prev] === z && (!N || (nx[prev] === bnx && ny[prev] === bny && nz[prev] === bnz)) && (!sf || sf[prev] === bs)) {
        re[i] = prev;
      } else {
        buckets.set(h, [prev, i]);
        re[i] = i;
      }
    } else {
      let found = -1;
      for (let j = 0; j < prev.length; j++) {
        const p = prev[j];
        if (qx[p] === x && qy[p] === y && qz[p] === z && (!N || (nx[p] === bnx && ny[p] === bny && nz[p] === bnz)) && (!sf || sf[p] === bs)) { found = p; break; }
      }
      if (found >= 0) re[i] = found;
      else { prev.push(i); re[i] = i; }
    }
  }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.morphAttributes = geo.morphAttributes; g.morphTargetsRelative = geo.morphTargetsRelative; const out = [];
  const ia = I ? I.array : null;
  const run = (s, c) => {
    const o = out.length;
    for (let i = s; i < s + c; i += 3) {
      const a = re[ia ? ia[i] : i], b = re[ia ? ia[i + 1] : i + 1], d = re[ia ? ia[i + 2] : i + 2];
      const hx = kh[a], hy = kh[b], hz = kh[d];
      if ((hx !== hy || qx[a] !== qx[b] || qy[a] !== qy[b] || qz[a] !== qz[b]) &&
          (hy !== hz || qx[b] !== qx[d] || qy[b] !== qy[d] || qz[b] !== qz[d]) &&
          (hx !== hz || qx[a] !== qx[d] || qy[a] !== qy[d] || qz[a] !== qz[d])) {
        out.push(a, b, d);
      }
    }
    return [o, out.length - o];
  };
  const tot = I ? I.count : n; if (geo.groups.length) for (const q of geo.groups) { const [s, c] = run(q.start, Math.min(q.count, tot - q.start)); g.addGroup(s, c, q.materialIndex); } else run(0, tot); g.setIndex(out); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; m.set(cell, g); return g;
}
export function freeLod(geo) { const m = cache.get(geo); if (m) for (const g of m.values()) g.dispose(); cache.delete(geo); geo.dispose(); }
export function setLod(root, level, cells) { if (root.userData.lod === level) return; root.userData.lod = level; root.userData.onLod?.(level); root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.real) return; const u = o.userData; if (level < 0) { if (u.g0) o.geometry = u.g0; u.g0 = null; return; } if (!u.g0) u.g0 = u.whole || o.geometry; if (u.cs0 === undefined) u.cs0 = o.castShadow; o.geometry = level === 0 || u.g0.attributes.position.count < 60 ? u.g0 : lod(u.g0, cells[level - 1]); o.castShadow = u.cs0 && level < 2; }); }
