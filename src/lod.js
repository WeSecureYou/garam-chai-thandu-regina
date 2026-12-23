// Cheap generic LOD: snap vertices to a grid, merge, drop collapsed triangles. Works on any geometry, skinned too.
import * as THREE from 'three';
const cache = new WeakMap();
export function lod(geo, cell) {
  let m = cache.get(geo); if (!m) cache.set(geo, m = new Map()); if (m.has(cell)) return m.get(cell);
  const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, map = new Map(), re = new Uint32Array(n), I = geo.index, T = geo.attributes.color, W = geo.attributes.rm;
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) / cell) + '|' + Math.round(P.getY(i) / cell) + '|' + Math.round(P.getZ(i) / cell) + (N ? '|' + Math.round(N.getX(i) * 1.2) + Math.round(N.getY(i) * 1.2) + Math.round(N.getZ(i) * 1.2) : '') + (T && T.getZ(i) > 1.9 || W && Math.abs(W.getX(i) - .89) < .0008 ? 's' : ''); const q = map.get(k); if (q === undefined) { map.set(k, i); re[i] = i; } else re[i] = q; }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.morphAttributes = geo.morphAttributes; g.morphTargetsRelative = geo.morphTargetsRelative; const out = [], K = i => Math.round(P.getX(i) / cell) * 73856093 ^ Math.round(P.getY(i) / cell) * 19349663 ^ Math.round(P.getZ(i) / cell) * 83492791;
  const run = (s, c) => { const o = out.length; for (let i = s; i < s + c; i += 3) { const a = re[I ? I.getX(i) : i], b = re[I ? I.getX(i + 1) : i + 1], d = re[I ? I.getX(i + 2) : i + 2], x = K(a), y = K(b), z = K(d); if (x !== y && y !== z && x !== z) out.push(a, b, d); } return [o, out.length - o]; };
  const tot = I ? I.count : n; if (geo.groups.length) for (const q of geo.groups) { const [s, c] = run(q.start, Math.min(q.count, tot - q.start)); g.addGroup(s, c, q.materialIndex); } else run(0, tot); g.setIndex(out); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; m.set(cell, g); return g;
}
export function freeLod(geo) { const m = cache.get(geo); if (m) for (const g of m.values()) g.dispose(); cache.delete(geo); geo.dispose(); }
export function setLod(root, level, cells) { if (root.userData.lod === level) return; root.userData.lod = level; root.userData.onLod?.(level); root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.real) return; const u = o.userData; if (level < 0) { if (u.g0) o.geometry = u.g0; u.g0 = null; return; } if (!u.g0) u.g0 = o.geometry; if (u.cs0 === undefined) u.cs0 = o.castShadow; o.geometry = level === 0 || u.g0.attributes.position.count < 60 ? u.g0 : lod(u.g0, cells[level - 1]); o.castShadow = u.cs0 && level < 2; }); }
