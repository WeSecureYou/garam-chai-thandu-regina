// The streets come in squares of 750 m, six layers each, all with one material: a hundred draws a frame that differ in nothing
// but their numbers. Here all squares share one set of buffers and each layer is one draw with a list of the squares in view,
// in the order three.js would have drawn them, so the picture stays the same. Needs WEBGL_multi_draw; without it, and on
// phones, the squares stay as they are. vite.config.js asks pieces() where three.js would draw the whole buffer.
import * as THREE from 'three';

// which stretches of a long array are free: [start, length], in order
class Room {
  constructor(n) { this.free = [[0, n]]; this.size = n; }
  take(n) { for (let i = 0; i < this.free.length; i++) { const f = this.free[i]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) this.free.splice(i, 1); return at; } return -1; }
  give(at, n) {
    const F = this.free; let i = 0; while (i < F.length && F[i][0] < at) i++; F.splice(i, 0, [at, n]);
    if (i + 1 < F.length && F[i][0] + F[i][1] === F[i + 1][0]) { F[i][1] += F[i + 1][1]; F.splice(i + 1, 1); }
    if (i && F[i - 1][0] + F[i - 1][1] === F[i][0]) { F[i - 1][1] += F[i][1]; F.splice(i, 1); }
  }
  grow(n) { const was = this.size; this.size = n; this.give(was, n - was); }
}
const KINDS = [['position', Float32Array, 3, false], ['normal', Int8Array, 3, true], ['a1', Float32Array, 4, false], ['a2', Float32Array, 4, false]], LAYERS = [0, .3, .6, 1, 2, 3], DROP = -.02;

export class GroundPool {
  constructor(group, mat, V = 1 << 18, I = 5 << 18) {
    this.v = new Room(V); this.i = new Room(I); this.squares = new Set(); this.top = false;
    this.frustum = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.seen = [];
    this.arrays = KINDS.map(([, A, n]) => new A(V * n)); this.index = new Uint32Array(I);
    this.meshes = LAYERS.map((l, k) => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrix.makeTranslation(0, DROP, 0); m.name = 'streets'; m.renderOrder = 5 + l * .1;
      const R = { starts: new Int32Array(64), counts: new Int32Array(64), length: 0 }; m.pieces = camera => this.list(k, R, camera); group.add(m); return m;
    });
    this.hang();
  }
  // the buffers on the six meshes; again when they had to grow
  hang() {
    const at = this.attrs = KINDS.map(([, , n, norm], i) => new THREE.BufferAttribute(this.arrays[i], n, norm)), ix = this.ix = new THREE.BufferAttribute(this.index, 1);
    for (const m of this.meshes) { m.geometry.dispose(); const g = m.geometry = new THREE.BufferGeometry(); KINDS.forEach(([name], i) => g.setAttribute(name, at[i])); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); }
  }
  // G: a square as groundPart() makes it. Its numbers move in here and it is not needed any more
  put(G) {
    let nv = 0, ni = 0; for (const m of G.children) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
    const S = { v: 0, i: 0, nv, ni, parts: LAYERS.map(() => null) }; if (!ni) return S;
    let v = this.v.take(nv), i = this.i.take(ni), wide = false;
    if (v < 0) { this.v.grow(Math.max(this.v.size * 2, this.v.size + nv)); v = this.v.take(nv); this.arrays = this.arrays.map((a, k) => { const b = new a.constructor(this.v.size * KINDS[k][2]); b.set(a); return b; }); wide = true; }
    if (i < 0) { this.i.grow(Math.max(this.i.size * 2, this.i.size + ni)); i = this.i.take(ni); const b = new Uint32Array(this.i.size); b.set(this.index); this.index = b; wide = true; }
    S.v = v; S.i = i;
    for (const m of G.children) {
      const g = m.geometry, n = g.attributes.position.count, ix = g.index.array;
      KINDS.forEach(([name, , size], k) => this.arrays[k].set(g.attributes[name].array, v * size));
      for (let q = 0; q < ix.length; q++) this.index[i + q] = ix[q] + v;
      const s = g.boundingSphere; S.parts[LAYERS.indexOf(m.userData.layer)] = { at: i, n: m.userData.tris, x: s.center.x, y: s.center.y + DROP, z: s.center.z, r: s.radius };
      v += n; i += ix.length;
    }
    if (wide) this.hang(); else { KINDS.forEach(([, , size], k) => { this.attrs[k].addUpdateRange(S.v * size, nv * size); this.attrs[k].needsUpdate = true; }); this.ix.addUpdateRange(S.i, ni); this.ix.needsUpdate = true; }
    this.squares.add(S); return S;
  }
  drop(S) { if (this.squares.delete(S)) { this.v.give(S.v, S.nv); this.i.give(S.i, S.ni); } }
  front(on) { this.top = on; this.meshes.forEach((m, k) => { m.renderOrder = on ? 5.3 - LAYERS[k] * .1 : 5 + LAYERS[k] * .1; }); }
  // the squares of one layer that this camera sees, near ones first
  list(k, R, camera) {
    const P = this.pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), e = P.elements, seen = this.seen, turn = camera.reversedDepth === true ? -1 : 1, F = this.frustum.setFromProjectionMatrix(P, THREE.WebGLCoordinateSystem, camera.reversedDepth).planes; let n = 0;
    for (const S of this.squares) {
      const p = S.parts[k]; if (!p) continue; let out = false;
      for (let i = 0; i < 6; i++) { const q = F[i], a = q.normal; if (a.x * p.x + a.y * p.y + a.z * p.z + q.constant < -p.r) { out = true; break; } } if (out) continue;
      p.far = turn * (e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]); let j = n++; while (j > 0 && seen[j - 1].far > p.far) { seen[j] = seen[j - 1]; j--; } seen[j] = p;
    }
    if (n > R.starts.length) { R.starts = new Int32Array(n * 2); R.counts = new Int32Array(n * 2); }
    for (let j = 0; j < n; j++) { const p = seen[j]; R.starts[j] = (this.top ? p.at : p.at + p.n) * 4; R.counts[j] = p.n; }
    R.length = n; return R;
  }
}
