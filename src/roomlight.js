// Light inside the walk-in rooms. When a room is built its lamps are traced through its own furniture into a small
// 3D picture (light from where, how much, what colour); every surface reads that, so shelves shade what is under
// them, corners go dark and floors get the pools of the lamps you see. Polished floors also mirror those lamps.
// Costs the graphics chip two small lookups per pixel; nothing is traced while playing.
import * as THREE from 'three';

const tex3 = (d, x, y, z) => { const t = new THREE.Data3DTexture(d, x, y, z); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const flat = (...c) => tex3(new Uint8Array(c), 1, 1, 1), dark = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };
const NONE = { a: flat(128, 128, 128, 0), b: flat(128, 128, 128, 0), c: dark() };
// one room at a time, so every material shares these
const U = { rlA: { value: NONE.a }, rlB: { value: NONE.b }, rlC: { value: NONE.c }, rlO: { value: new THREE.Vector3() }, rlS: { value: new THREE.Vector3(1, 1, 1) }, rlK: { value: new THREE.Vector4(1, 3, .2, 1) }, rlQ: { value: 0 } };

const VERT = '\n#ifndef RL_V\n#define RL_V\nvarying vec3 vRP;\n#endif\n';
const FRAG = `
varying vec3 vRP; uniform highp sampler3D rlA, rlB; uniform sampler2D rlC; uniform vec3 rlO, rlS; uniform vec4 rlK; uniform float rlQ;
vec3 rlLight(vec3 p, vec3 n) { vec3 q = (p - rlO + n * rlK.z) * rlS, a = texture(rlA, q).rgb, d = texture(rlB, q).xyz * 2. - 1.; float k = dot(n, d), l = min(1., length(d)); return a * a * rlK.x * ((1. - l) * .8 + max(0., l * .45 + k * .55)); }
// what a shiny surface sees: the room's own light a little way off, and the lamps in the ceiling where nothing stands between
vec3 rlMirror(vec3 p, vec3 r, float rough) {
  vec3 q = (p - rlO + r * .9) * rlS, a = texture(rlA, q).rgb; vec3 c = a * a * rlK.x * .15;
  if (r.y > .04) {
    float t = (rlK.y - p.y) / r.y, open = 1.; vec2 uv = (p.xz + r.xz * t - rlO.xz) * rlS.xz; float lod = log2(1. + rough * rough * t * 90.);
    if (rlQ > .5 && rough < .5) for (int i = 1; i < 7; i++) { float s = min(t, 6.) * (float(i) - .5) / 6.; open *= 1. - texture(rlB, (p - rlO + r * s) * rlS).a; }
    vec2 e = smoothstep(vec2(0.), vec2(.02), uv) * smoothstep(vec2(0.), vec2(.02), 1. - uv); c = c * (.35 + .65 * open) + textureLod(rlC, uv, lod).rgb * rlK.w * open * e.x * e.y;
  }
  return c;
}
`;
// makes a standard material read the room's light instead of the sky's
export function roomLit(m) {
  if (m.userData.lit) return m; m.userData.lit = 1; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() || '';
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT).replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vRP = (modelMatrix * w).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FRAG).replace('#include <lights_fragment_maps>', `{
      vec3 rn = inverseTransformDirection(normal, viewMatrix), rv = normalize(cameraPosition - vRP); irradiance = rlLight(vRP, rn); radiance = rlMirror(vRP + rn * rlK.z, reflect(-rv, rn), material.roughness);
      #ifdef USE_CLEARCOAT
        clearcoatRadiance = rlMirror(vRP + rn * rlK.z, reflect(-rv, rn), .05);
      #endif
    }`);
  };
  m.customProgramCacheKey = () => key + '|room'; return m;
}

export class LightGrid {
  constructor(w, h, d, cell) {
    this.c = cell; this.nx = Math.ceil(w / cell) + 2; this.ny = Math.ceil(h / cell) + 2; this.nz = Math.ceil(d / cell) + 2; this.w = w; this.h = h; this.d = d;
    this.x0 = -this.nx * cell / 2; this.y0 = -cell; this.z0 = -this.nz * cell / 2; this.solid = new Float32Array(this.nx * this.ny * this.nz); this.lamps = [];
  }
  // something that stands in the way of light; y is its underside. Thin boards count as whole ones.
  block(w, h, d, x, y, z, ry = 0) {
    const s = [w, h, d].sort((a, b) => b - a); if (s[1] < .14 || s[0] < .2 || h < .22 && y + h > this.h - .3 && y < this.h - .01) return; const { c, nx, ny, nz } = this, cs = Math.cos(ry), sn = Math.sin(ry), ex = (Math.abs(cs) * w + Math.abs(sn) * d) / 2, ez = (Math.abs(sn) * w + Math.abs(cs) * d) / 2;
    const i0 = Math.max(0, (x - ex - this.x0) / c | 0), i1 = Math.min(nx - 1, (x + ex - this.x0) / c | 0), j0 = Math.max(0, (y - this.y0) / c | 0), j1 = Math.min(ny - 1, (y + h - this.y0) / c | 0), k0 = Math.max(0, (z - ez - this.z0) / c | 0), k1 = Math.min(nz - 1, (z + ez - this.z0) / c | 0);
    const thin = Math.min(w, h, d), over = (a, b, lo) => Math.max(0, Math.min(b, lo + c) - Math.max(a, lo)) / c, turned = Math.abs(sn * cs) > .02;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const cx = this.x0 + i * c, cy = this.y0 + j * c, cz = this.z0 + k * c; let a, b, e = h === thin ? 1 : over(y, y + h, cy);
      if (turned) { const u = cx + c / 2 - x, v = cz + c / 2 - z, lx = u * cs - v * sn, lz = u * sn + v * cs; a = Math.min(1, Math.max(0, w / 2 - Math.abs(lx) + c / 2) / c); b = Math.min(1, Math.max(0, d / 2 - Math.abs(lz) + c / 2) / c); if (thin === w && a) a = 1; else if (thin === d && b) b = 1; } else { a = w === thin ? 1 : over(x - w / 2, x + w / 2, cx); b = d === thin ? 1 : over(z - d / 2, z + d / 2, cz); }
      const n = i + nx * (j + ny * k); this.solid[n] = Math.min(1, this.solid[n] + a * b * e);
    }
  }
  // a lamp: strength in the room's own scale; down 1 shines like a ceiling panel, 0 like a bare bulb; n is the way it faces
  lamp(x, y, z, color, i, down = 1, n) { const k = new THREE.Color(color); this.lamps.push([x, y, z, k.r * i, k.g * i, k.b * i, down, ...(n || [0, -1, 0])]); }
  *bake({ level = 3, bounce = .55, tint = '#ffffff' } = {}) {
    const { c, nx, ny, nz, solid } = this, N = nx * ny * nz, L = this.lamps, D = new Float32Array(N * 3), F = new Float32Array(N * 3), S = nx * ny; let n = 0;
    // cells that the walls, floor and ceiling cut through hold no light of their own: lamps set into them shine from the first free cell
    const lo = [-this.w / 2, 0, -this.d / 2].map((v, q) => Math.ceil((v - [this.x0, this.y0, this.z0][q]) / c - .02)), hi = [this.w / 2, this.h, this.d / 2].map((v, q) => Math.floor((v - [this.x0, this.y0, this.z0][q]) / c + .02) - 1);
    for (const l of L) [this.x0, this.y0, this.z0].forEach((v, q) => { l[q] = Math.min(v + (hi[q] + .5) * c, Math.max(v + (lo[q] + .5) * c, l[q])); });
    for (let k = 0; k < nz; k++) {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) {
        if (solid[n] > .85) continue; const px = this.x0 + (i + .5) * c, py = this.y0 + (j + .5) * c, pz = this.z0 + (k + .5) * c;
        for (const l of L) {
          const dx = l[0] - px, dy = l[1] - py, dz = l[2] - pz, q = dx * dx + dy * dy + dz * dz, r = Math.sqrt(q) + 1e-4; let e = 1 / (q + .12); const f = -(dx * l[7] + dy * l[8] + dz * l[9]) / r; e *= 1 - l[6] + l[6] * Math.max(0, f); if (e * (l[3] + l[4] + l[5]) < .004) continue;
          // walk to the lamp, one cell at a time
          const m = Math.ceil(r / c), sx = dx / r, sy = dy / r, sz = dz / r; let T = 1; for (let s = 1; s < m - 1 && T > .03; s++) { const u = i + .5 + sx * s | 0, v = j + .5 + sy * s | 0, w = k + .5 + sz * s | 0; T *= 1 - solid[u + nx * (v + ny * w)]; }
          e *= T; if (e < 1e-4) continue; const o = n * 3, g = e * (l[3] * .3 + l[4] * .5 + l[5] * .2); D[o] += e * l[3]; D[o + 1] += e * l[4]; D[o + 2] += e * l[5]; F[o] += g * sx; F[o + 1] += g * sy; F[o + 2] += g * sz;
        }
      }
      if (k % 2) yield;
    }
    // one cell's rounding must not show as a stripe on a wall: average each free cell with its free neighbours
    for (const T of [D, F]) for (const [st, len, a, na, b, nb] of [[1, nx, nx, ny, S, nz], [nx, ny, 1, nx, S, nz], [S, nz, 1, nx, nx, ny]]) { for (let q = 0; q < nb; q++) for (let p = 0; p < na; p++) for (let h = 0; h < 3; h++) { let was = 0, on = 0; for (let t = 0, o = p * a + q * b; t < len; t++, o += st) { const w = solid[o] > .85 ? 0 : 1, v = T[o * 3 + h], nx1 = t + 1 < len && solid[o + st] <= .85; if (w) T[o * 3 + h] = (v * 2 + (on ? was : v) + (nx1 ? T[(o + st) * 3 + h] : v)) / 4; was = v; on = w; } } yield; }
    // what the walls, floor and goods throw back: the direct light spread wide, little of it reaching closed corners
    // and what has bounced round the whole room, which is what lights a ceiling
    const all = [0, 0, 0]; let free = 0; for (let o = 0; o < N; o++) if (solid[o] < .3) { free++; for (let h = 0; h < 3; h++) all[h] += D[o * 3 + h]; } const shell = (i, j, k) => i < lo[0] || i > hi[0] || j < lo[1] || j > hi[1] || k < lo[2] || k > hi[2];
    let A = D.slice(), B = new Float32Array(N * 3); for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) { const g = shell(i, j, k) ? 1.15 : .75 * (1 - solid[o]); for (let h = 0; h < 3; h++) A[o * 3 + h] += all[h] / free * g; }
     const R = Math.max(2, Math.round(.75 / c));
    for (let pass = 0; pass < 2; pass++) for (const [st, len, a, na, b, nb] of [[1, nx, nx, ny, S, nz], [nx, ny, 1, nx, S, nz], [S, nz, 1, nx, nx, ny]]) {
      for (let q = 0; q < nb; q++) for (let p = 0; p < na; p++) { const base = p * a + q * b; for (let h = 0; h < 3; h++) { let sum = 0; for (let t = -R; t <= R; t++) if (t >= 0 && t < len) sum += A[(base + t * st) * 3 + h]; for (let t = 0; t < len; t++) { const o = base + t * st; B[o * 3 + h] = sum / (2 * R + 1) * (1 - .8 * solid[o]); if (t + R + 1 < len) sum += A[(o + (R + 1) * st) * 3 + h]; if (t - R >= 0) sum -= A[(o - R * st) * 3 + h]; } } }
      [A, B] = [B, A]; yield;
    }
    const tn = new THREE.Color(tint), P = new Float32Array(N * 3); for (let o = 0; o < N; o++) { P[o * 3] = D[o * 3] + A[o * 3] * bounce * tn.r; P[o * 3 + 1] = D[o * 3 + 1] + A[o * 3 + 1] * bounce * tn.g; P[o * 3 + 2] = D[o * 3 + 2] + A[o * 3 + 2] * bounce * tn.b; }
    // inside a solid there is no light, but its surface is read from right beside it: carry the neighbour's light in
    for (let pass = 0; pass < 2; pass++) { const done = []; for (let k = 1, o; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { o = i + nx * (j + ny * k); if (solid[o] <= .85 || P[o * 3 + 1] > 1e-3 && F[o * 3] + F[o * 3 + 1] + F[o * 3 + 2]) continue; let r = 0, g = 0, b = 0, x = 0, y = 0, z = 0, m = 0; for (const s of [1, -1, nx, -nx, S, -S]) { const q = (o + s) * 3; if (solid[o + s] > .85 && !(pass && (F[q] || F[q + 1]))) continue; r += P[q]; g += P[q + 1]; b += P[q + 2]; x += F[q]; y += F[q + 1]; z += F[q + 2]; m++; } if (m) done.push([o * 3, r / m, g / m, b / m, x / m, y / m, z / m]); } for (const [q, r, g, b, x, y, z] of done) { P[q] = r; P[q + 1] = g; P[q + 2] = b; F[q] = x; F[q + 1] = y; F[q + 2] = z; } yield; }
    // the edge cells lie in the walls
    const cl = (v, m) => v < 1 ? 1 : v > m - 2 ? m - 2 : v; for (let k = 0, o = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, o++) { const q = cl(i, nx) + nx * (cl(j, ny) + ny * cl(k, nz)); if (q !== o) for (let h = 0; h < 3; h++) { P[o * 3 + h] = P[q * 3 + h]; F[o * 3 + h] = F[q * 3 + h]; } }
    // the eye adapts: at the height of a counter the brighter part of the room lands on the same level
    const at = [], jy = Math.min(ny - 2, Math.round((1.1 - this.y0) / c)); for (let k = 2; k < nz - 2; k++) for (let i = 2; i < nx - 2; i++) { const o = i + nx * (jy + ny * k); if (solid[o] < .3) at.push(P[o * 3] * .3 + P[o * 3 + 1] * .5 + P[o * 3 + 2] * .2); } at.sort((a, b) => a - b);
    const k = level / (at[at.length * .75 | 0] || 1), top = level * 5, a = new Uint8Array(N * 4), b = new Uint8Array(N * 4); this.k = k;
    for (let o = 0; o < N; o++) { const s = P[o * 3] * .3 + P[o * 3 + 1] * .5 + P[o * 3 + 2] * .2 + 1e-5; for (let h = 0; h < 3; h++) { a[o * 4 + h] = Math.min(255, Math.sqrt(P[o * 3 + h] * k / top) * 255); b[o * 4 + h] = Math.max(0, Math.min(255, 127.5 + 127.5 * F[o * 3 + h] / s)); } a[o * 4 + 3] = 255; b[o * 4 + 3] = Math.min(1, solid[o]) * 255; }
    yield; this.a = tex3(a, nx, ny, nz); this.b = tex3(b, nx, ny, nz); this.top = top;
  }
  // the ceiling from below, lamps only, for the mirror: draw(g, X, Z, px per metre)
  ceiling(draw) { const W = 256, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), tw = this.nx * this.c, td = this.nz * this.c; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); draw(g, x => (x - this.x0) / tw * W, z => (z - this.z0) / td * H, W / tw, H / td); const t = this.ct = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; }
  use(O, shine = 6, fine = true) { U.rlA.value = this.a; U.rlB.value = this.b; U.rlC.value = this.ct || NONE.c; U.rlO.value.set(O.x + this.x0, this.y0, O.z + this.z0); U.rlS.value.set(1 / (this.nx * this.c), 1 / (this.ny * this.c), 1 / (this.nz * this.c)); U.rlK.value.set(this.top, this.h, this.c * .75, shine); U.rlQ.value = fine ? 1 : 0; }
  dispose() { U.rlA.value = NONE.a; U.rlB.value = NONE.b; U.rlC.value = NONE.c; this.a?.dispose(); this.b?.dispose(); this.ct?.dispose(); }
}
