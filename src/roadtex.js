// Two small maps drawn once while the game loads, worn by every road and pavement.
// grit: 2.4 m of crushed stone in tar. r = stone tone (.5 is the mean), gb = surface tilt, a = height (0 pore, 1 stone top).
// wear: 16 m of damage. r = metres to the nearest crack / .25, g = metres to the nearest tar seam / .25,
//       b = signed metres to the edge of a repair patch (.5 on the edge, under it inside), a = how old that patch is.
import * as THREE from 'three';
import { LEAN } from './lean.js';

const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

function texture(data, size, aniso) {
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

function grit(size, aniso) {
  const R = rnd(4111), h = new Float32Array(size * size), tone = new Float32Array(size * size);
  // binder and sand: two octaves of fine noise
  const noise = f => { const g = Float32Array.from({ length: f * f }, R); return (x, y) => { const u = x / size * f, v = y / size * f, i = u | 0, j = v | 0, a = u - i, b = v - j, i1 = (i + 1) % f, j1 = (j + 1) % f; return (g[j * f + i] * (1 - a) + g[j * f + i1] * a) * (1 - b) + (g[j1 * f + i] * (1 - a) + g[j1 * f + i1] * a) * b; }; };
  const sand = noise(size / 2), clump = noise(48);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x, s = sand(x, y); h[i] = .16 + s * .22; tone[i] = .50 + s * .34 + (clump(x, y) - .5) * .22; }
  // stones: angular chips, a few big ones standing proud
  const stone = (n, rMin, rMax, top) => {
    for (let k = 0; k < n; k++) {
      const cx = R() * size, cy = R() * size, r = (rMin + (rMax - rMin) * R() * R()) * size / 2.4, a = R() * 6.2832, sq = .6 + .4 * R(), ca = Math.cos(a), sa = Math.sin(a);
      const q = R(), t = q < .13 ? 1.75 + .5 * R() : q < .42 ? .55 + .2 * R() : .85 + .55 * R(), phase = R() * 6.2832, sides = 3 + (R() * 3 | 0), lift = top * (.7 + .3 * R()), tx = (R() - .5) * .5, ty = (R() - .5) * .5, m = Math.ceil(r) + 1;
      for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
        const u = i * ca + j * sa, v = (j * ca - i * sa) / sq, d = Math.sqrt(u * u + v * v) / r * (1 + .16 * Math.cos(sides * Math.atan2(v, u) + phase));
        const cover = clamp((1 - d) * r * .75 + .25); if (cover <= 0) continue;
        const p = (((cy + j | 0) % size + size) % size) * size + (((cx + i | 0) % size + size) % size);
        const hh = lift * (1 - .38 * d * d) + (i * tx + j * ty) / r * .14;
        if (hh * cover + h[p] * (1 - cover) <= h[p]) continue;
        h[p] += (hh - h[p]) * cover; tone[p] += (t * (.9 + .2 * sand((cx + i + size * 2) % size, (cy + j + size * 2) % size)) - tone[p]) * cover;
      }
    }
  };
  stone(15000, .0045, .010, .72); stone(5200, .008, .017, .88); stone(520, .016, .028, 1);
  let mean = 0; for (let i = 0; i < tone.length; i++) mean += tone[i]; mean /= tone.length;
  const d = new Uint8Array(size * size * 4), k = 2.1 * size / 1024;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, o = i * 4;
    const hx = h[y * size + (x + 1) % size] - h[y * size + (x + size - 1) % size], hy = h[((y + 1) % size) * size + x] - h[((y + size - 1) % size) * size + x];
    d[o] = clamp(tone[i] / mean * .5) * 255; d[o + 1] = clamp(.5 - hx * k) * 255; d[o + 2] = clamp(.5 - hy * k) * 255; d[o + 3] = clamp(h[i]) * 255;
  }
  return texture(d, size, aniso);
}

function wear(size, aniso) {
  const R = rnd(90127), M = 16, px = M / size, REACH = .25;
  const crack = new Float32Array(size * size).fill(REACH), seam = new Float32Array(size * size).fill(REACH), patch = new Float32Array(size * size).fill(REACH), age = new Uint8Array(size * size).fill(128);
  const row = y => y >= 0 && y < size; // nothing may cross the top or bottom edge: every stretch of road starts afresh there
  const line = (F, ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1e-9;
    for (let j = Math.floor((Math.min(ay, by) - REACH) / px); j <= (Math.max(ay, by) + REACH) / px; j++) {
      if (!row(j)) continue; const y = (j + .5) * px;
      for (let i = Math.floor((Math.min(ax, bx) - REACH) / px); i <= (Math.max(ax, bx) + REACH) / px; i++) {
        const x = (i + .5) * px, t = clamp(((x - ax) * dx + (y - ay) * dy) / l), ex = x - ax - dx * t, ey = y - ay - dy * t, q = ex * ex + ey * ey, p = j * size + ((i % size) + size) % size;
        if (q < F[p] * F[p]) F[p] = Math.sqrt(q);
      }
    }
  };
  // a crack wanders: short steps that keep their heading loosely, with a side branch now and then
  const walk = (F, x, y, dir, len, jit, branch = 0) => {
    let a = dir;
    for (let s = 0; s < len; s += .11) {
      a += (R() - .5) * jit + (dir - a) * .25;
      const nx = x + Math.cos(a) * .11 + (R() - .5) * .03, ny = y + Math.sin(a) * .11 + (R() - .5) * .03;
      if (ny < .35 || ny > M - .35) return;
      line(F, x, y, nx, ny); x = nx; y = ny;
      if (R() < branch) walk(F, x, y, a + (R() < .5 ? 1 : -1) * (.7 + R() * .8), .2 + R() * .9, jit, 0);
    }
  };
  for (let k = 0; k < 15; k++) walk(crack, R() * M, .5 + R() * 12, Math.PI / 2 + (R() - .5) * .3, 1.2 + R() * R() * 7, .8, .035);
  for (const y of [2.6, 9.4, 13.7]) walk(crack, 0, y + R(), (R() - .5) * .2, M * (.5 + R() * .5), .9, .05);
  for (let k = 0; k < 9; k++) walk(crack, R() * M, .6 + R() * 14.5, R() * 6.28, .5 + R() * 1.6, 1.2, .08);
  for (let k = 0; k < 6; k++) walk(seam, R() * M, .5 + R() * 11, Math.PI / 2 + (R() - .5) * .35, 2 + R() * 6, .65, .02);
  for (let k = 0; k < 3; k++) walk(seam, R() * M, 2 + k * 5 + R() * 2, (R() - .5) * .3, 2 + R() * 7, .8, .03);
  // crazed patches where the bed has given way
  for (let k = 0; k < 6; k++) {
    const cx = R() * M, cy = 2 + R() * 12, rx = .5 + R() * .7, ry = .8 + R() * 1.3, cell = .17, seeds = [];
    const gx = Math.ceil(rx / cell), gy = Math.ceil(ry / cell);
    for (let j = -gy - 1; j <= gy + 1; j++) for (let i = -gx - 1; i <= gx + 1; i++) seeds.push(cx + (i + (R() - .5) * .9) * cell, cy + (j + (R() - .5) * .9) * cell);
    const w = 2 * gx + 3;
    for (let j = Math.floor((cy - ry) / px); j <= (cy + ry) / px; j++) {
      if (!row(j)) continue;
      for (let i = Math.floor((cx - rx) / px); i <= (cx + rx) / px; i++) {
        const x = (i + .5) * px, y = (j + .5) * px, e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (e > 1) continue;
        const ci = Math.round((x - cx) / cell) + gx + 1, cj = Math.round((y - cy) / cell) + gy + 1;
        let d1 = 9, d2 = 9, s1 = 0, s2 = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const n = ((cj + b) * w + ci + a) * 2; if (n < 0 || n >= seeds.length) continue; const q = Math.hypot(x - seeds[n], y - seeds[n + 1]); if (q < d1) { d2 = d1; s2 = s1; d1 = q; s1 = n; } else if (q < d2) { d2 = q; s2 = n; } }
        const sx = seeds[s2] - seeds[s1], sy = seeds[s2 + 1] - seeds[s1 + 1], edge = ((x - (seeds[s1] + seeds[s2]) / 2) * sx + (y - (seeds[s1 + 1] + seeds[s2 + 1]) / 2) * sy) / (Math.hypot(sx, sy) || 1);
        const p = j * size + ((i % size) + size) % size, v = Math.abs(edge) + Math.max(0, e - .55) * .06;
        if (v < crack[p]) crack[p] = v;
      }
    }
  }
  // repairs of another age: cut square, filled, their edges sealed. Some are long trenches where a pipe went in
  const box = (cx, cy, hx, hy, tone) => {
    const m = .3, wob = R() * 6.28;
    for (let j = Math.floor((cy - hy - m) / px); j <= (cy + hy + m) / px; j++) {
      if (!row(j)) continue; const y = (j + .5) * px - cy;
      for (let i = Math.floor((cx - hx - m) / px); i <= (cx + hx + m) / px; i++) {
        const x = (i + .5) * px - cx, qx = Math.abs(x) - hx + .08, qy = Math.abs(y) - hy + .08;
        const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - .08 + .013 * Math.sin(x * 9 + wob) * Math.sin(y * 7 - wob), p = j * size + ((i % size) + size) % size;
        if (d < patch[p]) { patch[p] = d; if (d < .06) age[p] = tone; }
        if (d < -.03) { crack[p] = seam[p] = REACH; } // fresh fill covers what was there
      }
    }
  };
  box(2.3, 3.2, .95, 1.5, 38); box(8.6, 6.1, 1.6, .8, 222); box(12.4, 11.4, .7, 2.3, 60); box(5.1, 12.6, 1.15, .7, 205);
  box(14.6, 4.3, .55, .55, 30); box(10.3, 8.0, .34, 6.6, 70);
  const d = new Uint8Array(size * size * 4);
  for (let p = 0; p < size * size; p++) { const o = p * 4; d[o] = clamp(crack[p] / REACH) * 255; d[o + 1] = clamp(seam[p] / REACH) * 255; d[o + 2] = clamp(.5 + patch[p] / (2 * REACH)) * 255; d[o + 3] = age[p]; }
  return texture(d, size, aniso);
}

let made = null;
export function roadTextures(aniso) {
  const size = LEAN ? 512 : 1024;
  return made ||= { grit: grit(size, Math.min(8, aniso || 8)), wear: wear(size, Math.min(8, aniso || 8)) };
}
