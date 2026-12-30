// The light that sunlit snow, streets and walls throw back into the shade, worked out away from the picture's own thread.
// The idea of a world-aligned field of light probes comes from RaySynapse (MIT, see public/models/CREDITS.md); this tracer over
// the map's building outlines is our own. Every probe looks 16 ways round and 8 ways up and down. What it meets is a wall, the
// ground or the sky; it keeps the light that arrives on each of six faces (+x -x +z -z up down) and how much sky each one sees.
const AZ = 16, EL = 8, REACH = 48, PAD = 13;
export const FACES = 6, NY = 5, HEIGHT = Array.from({ length: NY }, (_, k) => 2 * 2 ** k - 1.5); // .5, 2.5, 6.5, 14.5, 30.5 m
const DIR = Array.from({ length: AZ }, (_, i) => { const a = (i + .5) * 2 * Math.PI / AZ; return [Math.cos(a), Math.sin(a)]; });
const ELEV = Array.from({ length: EL }, (_, i) => { const s = (i + .5) / EL * 2 - 1, c = Math.sqrt(1 - s * s); return [s, c, s / c]; });
const pin = (i, n) => i < 0 ? 0 : i >= n ? n - 1 : i;
// each ray meets three of the six faces, never the ones turned away: how squarely, and which (times 4, as they lie in E)
const RAYS = DIR.map(([x, z]) => ELEV.map(([s, c]) => ({ wx: Math.abs(c * x), wz: Math.abs(c * z), wy: Math.abs(s), fx: x > 0 ? 0 : 4, fz: z > 0 ? 8 : 12, fy: s > 0 ? 16 : 20 })));
// half steps along each way round, in whole points, and how many half steps are safe where nothing solid is nearer than so many points
const HALF = 256, GOX = DIR.map(([x]) => Int16Array.from({ length: HALF }, (_, s) => Math.round(x * s / 2))), GOZ = DIR.map(([, z]) => Int16Array.from({ length: HALF }, (_, s) => Math.round(z * s / 2)));
const LEAP = DIR.map(([x, z]) => Int16Array.from({ length: 256 }, (_, d) => d < 3 ? 1 : Math.floor((d - 2) * 2 / Math.max(Math.abs(x), Math.abs(z))) + 1));
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;

// how high the shadow of the buildings stands over each point of the ground: one sweep serves the snow and the walls above it
function shadows(edges, n, step, sx, sy, sz) {
  const shade = new Float32Array(n * n), length = Math.hypot(sx, sz) || 1;
  sx /= length; sz /= length; const rise = Math.max(sy, .02) / length;
  for (const { x, z, dx, dz, h } of edges) {
    const det = sx * dz - sz * dx;
    if (Math.abs(det) < 1e-6) continue;
    const end = Math.min(260, h / rise), ex = -sx * end, ez = -sz * end;
    const i0 = Math.max(0, Math.ceil((x + Math.min(0, dx) + Math.min(0, ex)) / step)), i1 = Math.min(n - 1, Math.floor((x + Math.max(0, dx) + Math.max(0, ex)) / step));
    const j0 = Math.max(0, Math.ceil((z + Math.min(0, dz) + Math.min(0, ez)) / step)), j1 = Math.min(n - 1, Math.floor((z + Math.max(0, dz) + Math.max(0, ez)) / step));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = x - i * step, v = z - j * step, t = (u * dz - v * dx) / det, f = (u * sz - v * sx) / det;
      if (f >= 0 && f <= 1 && t > 0 && t <= end) { const k = j * n + i, y = h - t * rise; if (y > shade[k]) shade[k] = y; }
    }
  }
  return shade;
}

// how many points away the nearest solid one is, counted like a king's moves: two sweeps
function clearance(solid, n) {
  const d = new Uint8Array(n * n);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    if (solid[k]) continue; let v = 254;
    if (i && d[k - 1] < v) v = d[k - 1]; if (j) { if (d[k - n] < v) v = d[k - n]; if (i && d[k - n - 1] < v) v = d[k - n - 1]; if (i < n - 1 && d[k - n + 1] < v) v = d[k - n + 1]; } d[k] = v + 1;
  }
  for (let j = n - 1, k = n * n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--, k--) {
    if (solid[k]) continue; let v = d[k] - 1;
    if (i < n - 1 && d[k + 1] < v) v = d[k + 1]; if (j < n - 1) { if (d[k + n] < v) v = d[k + n]; if (i < n - 1 && d[k + n + 1] < v) v = d[k + n + 1]; if (i && d[k + n - 1] < v) v = d[k + n - 1]; } d[k] = v + 1;
  }
  return d;
}

// x, z: middle of the field. sun, sky: light on a surface that faces them. scale: the light that a full byte stands for
export function bake({ x, z, size, step, buildings, roads, sun, sky, dir, snow, grass, wet, scale }) {
  const n = size + PAD * 2, x0 = x - (n - 1) * step / 2, z0 = z - (n - 1) * step / 2;
  const edges = [], solid = new Int32Array(n * n), road = new Uint8Array(n * n), sides = [null];
  for (const { p, h, col } of buildings) {
    const own = [];
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], len = Math.hypot(dx, dz);
      if (len) own.push({ x: p[j] - x0, z: p[j + 1] - z0, dx, dz, h, col, nx: dz / len, nz: -dx / len });
    }
    edges.push(...own); const id = sides.push(own) - 1, cross = [];
    const lo = Math.max(0, Math.floor(Math.min(...own.map(s => Math.min(s.z, s.z + s.dz))) / step)), hi = Math.min(n - 1, Math.ceil(Math.max(...own.map(s => Math.max(s.z, s.z + s.dz))) / step));
    for (let j = lo; j <= hi; j++) {
      cross.length = 0;
      for (const s of own) if ((s.z > j * step) !== (s.z + s.dz > j * step)) cross.push(Math.ceil((s.x + (j * step - s.z) * s.dx / s.dz) / step));
      cross.sort((a, b) => a - b);
      for (let k = 1; k < cross.length; k += 2) for (let i = Math.max(0, cross[k - 1]); i < Math.min(n, cross[k]); i++) { const o = solid[j * n + i]; if (!o || sides[o][0].h < h) solid[j * n + i] = id; }
    }
  }
  for (const [a, b, c, d, r] of roads) {
    const dx = c - a, dz = d - b, l2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.ceil((Math.min(a, c) - x0 - r - 4) / step)), i1 = Math.min(n - 1, (Math.max(a, c) - x0 + r + 4) / step);
    const j0 = Math.max(0, Math.ceil((Math.min(b, d) - z0 - r - 4) / step)), j1 = Math.min(n - 1, (Math.max(b, d) - z0 + r + 4) / step);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = i * step + x0 - a, v = j * step + z0 - b, t = clamp((u * dx + v * dz) / l2);
      const q = (u - t * dx) ** 2 + (v - t * dz) ** 2; if (q < r * r) road[j * n + i] = 1; else if (q < (r + 4) ** 2 && !road[j * n + i]) road[j * n + i] = 2;
    }
  }
  const [sx, sy, sz] = dir, shade = shadows(edges, n, step, sx, sy, sz);

  // the first wall each way round, and how open the ground is to the sky
  const far = new Float32Array(n * n * AZ).fill(REACH), wall = new Array(n * n * AZ), open = new Float32Array(n * n).fill(1);
  const near = clearance(solid, n), halves = Math.min(HALF, Math.ceil(REACH / step * 2));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i; if (solid[k]) continue;
    let seen = 0;
    for (let a = 0; a < AZ; a++) {
      const [rx, rz] = DIR[a], gox = GOX[a], goz = GOZ[a], leap = LEAP[a];
      for (let s = leap[near[k]]; s < halves;) { // empty air is crossed in one leap
        const u = i + gox[s], v = j + goz[s]; if (u < 0 || v < 0 || u >= n || v >= n) break;
        const c = v * n + u, id = solid[c]; if (!id) { s += leap[near[c]]; continue; } s++;
        let best = REACH, hit = null;
        for (const e of sides[id]) {
          const det = rx * e.dz - rz * e.dx; if (Math.abs(det) < 1e-6) continue;
          const p = e.x - i * step, q = e.z - j * step, s = (p * e.dz - q * e.dx) / det, f = (p * rz - q * rx) / det;
          if (s > 0 && s < best && f >= -.001 && f <= 1.001) { best = s; hit = e; }
        }
        if (hit) { far[k * AZ + a] = best; wall[k * AZ + a] = hit; break; }
      }
      const e = wall[k * AZ + a]; if (!e) seen++; else { const d = far[k * AZ + a]; seen += d * d / (d * d + e.h * e.h); }
    }
    open[k] = seen / AZ;
  }
  // what the ground sends back up: the ploughed road keeps far less snow than the verge, and the pavement beside it is pale concrete
  const ground = new Float32Array(n * n * 3), SNOW = [.80, .84, .9];
  for (let k = 0; k < n * n; k++) if (!solid[k]) for (let c = 0; c < 3; c++) {
    const albedo = road[k] === 1 ? .16 + .2 * snow : road[k] ? .34 + .3 * snow : (grass[c] * .6 + .09) * (1 - snow) + SNOW[c] * snow;
    ground[3 * k + c] = albedo * (1 - .38 * wet) * (sky[c] * open[k] + sun[c] * Math.max(0, sy) * clamp(1 - shade[k] * 1.4));
  }

  const W = size * FACES, out = new Uint8Array(W * size * NY * 4), E = new Float32Array(FACES * 4), GAIN = 4 / (AZ * EL), LIFT = 1.5; // LIFT stands for the second and third bounce, which are not traced
  const air = new Uint8Array(size * size);
  // where a ray that looks down meets the ground: the same for every point of a layer
  const fall = HEIGHT.map(y => ELEV.map(([sn, , tn]) => sn < 0 ? -y / tn : Infinity)), fx = HEIGHT.map((_, l) => DIR.map(([x]) => fall[l].map(t => t < REACH ? Math.round(x * (t / step)) : 0))), fz = HEIGHT.map((_, l) => DIR.map(([, z]) => fall[l].map(t => t < REACH ? Math.round(z * (t / step)) : 0)));
  const WR = new Float64Array(AZ), WG = new Float64Array(AZ), WB = new Float64Array(AZ), SR = new Float64Array(AZ), SG = new Float64Array(AZ), SB = new Float64Array(AZ), LIT = new Float64Array(AZ), TOP = new Float64Array(AZ);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const gi = i + PAD, gj = j + PAD, k = gj * n + gi; if (solid[k]) continue;
    air[j * size + i] = 1;
    for (let a = 0; a < AZ; a++) { // the wall in each direction, the same for all heights
      const e = wall[k * AZ + a]; if (!e) continue; const [rx, rz] = DIR[a], d = far[k * AZ + a];
      const side = rx * e.nx + rz * e.nz < 0 ? 1 : -1, f = pin(Math.round(gj + (rz * d + e.nz * side * step) / step), n) * n + pin(Math.round(gi + (rx * d + e.nx * side * step) / step), n);
      const o = solid[f] ? .4 : open[f], foot = 3 * f; TOP[a] = shade[f]; LIT[a] = Math.max(0, (e.nx * sx + e.nz * sz) * side);
      WR[a] = e.col[0] * (sky[0] * .5 * o + ground[foot] * .4); WG[a] = e.col[1] * (sky[1] * .5 * o + ground[foot + 1] * .4); WB[a] = e.col[2] * (sky[2] * .5 * o + ground[foot + 2] * .4);
      SR[a] = e.col[0] * sun[0]; SG[a] = e.col[1] * sun[1]; SB[a] = e.col[2] * sun[2];
    }
    for (let l = 0; l < NY; l++) {
      const y = HEIGHT[l], down = fall[l]; E.fill(0);
      for (let a = 0; a < AZ; a++) {
        const d = far[k * AZ + a], e = wall[k * AZ + a], rays = RAYS[a], gx = fx[l][a], gz = fz[l][a];
        for (let b = 0; b < EL; b++) {
          const ray = rays[b], { wx, wy, wz } = ray, x = ray.fx, yy = ray.fy, z = ray.fz;
          let r = 0, g = 0, bl = 0;
          if (down[b] < d) { // the ground comes first
            const q = 3 * (pin(gj + gz[b], n) * n + pin(gi + gx[b], n)); r = ground[q]; g = ground[q + 1]; bl = ground[q + 2];
          } else {
            const sn = ELEV[b][0]; let c = 0;
            if (e) { const hy = y + d * ELEV[b][2]; c = clamp((e.h - hy) / (1 + d * .22) + .5); // the soft top edge keeps the field free of steps
              if (c) { const s = LIT[a] * clamp((hy - TOP[a]) / (1 + d * .12) + .5); r = c * (WR[a] + SR[a] * s); g = c * (WG[a] + SG[a] * s); bl = c * (WB[a] + SB[a] * s); } }
            if (sn > 0) { const vis = 1 - c; if (vis) { E[x + 3] += vis * wx; E[z + 3] += vis * wz; E[yy + 3] += vis * wy; } }
            if (!c) continue;
          }
          E[x] += r * wx; E[x + 1] += g * wx; E[x + 2] += bl * wx; E[z] += r * wz; E[z + 1] += g * wz; E[z + 2] += bl * wz; E[yy] += r * wy; E[yy + 1] += g * wy; E[yy + 2] += bl * wy;
        }
      }
      // a side face sees a quarter of the globe's sky: brought to 0..1
      for (let f = 0; f < FACES; f++) {
        const o = ((l * size + j) * W + f * size + i) * 4, q = f * 4, g = GAIN * LIFT / scale;
        out[o] = 255 * Math.sqrt(clamp(E[q] * g)) + .5; out[o + 1] = 255 * Math.sqrt(clamp(E[q + 1] * g)) + .5; out[o + 2] = 255 * Math.sqrt(clamp(E[q + 2] * g)) + .5;
        out[o + 3] = 255 * clamp(E[q + 3] * GAIN * (f < 4 ? 2 : 1)) + .5;
      }
    }
  }
  // Points inside a building take the light of the open air beside them, two steps deep, so that a wall never blends with a black
  // point behind it. Deeper ones stay black: nothing passes from one side of a house to the other.
  for (let ring = 0; ring < 2; ring++) {
    const was = air.slice();
    for (let j = 1; j < size - 1; j++) for (let i = 1; i < size - 1; i++) {
      const c = j * size + i; if (was[c]) continue;
      const near = []; for (const [a, b, w] of [[-1, 0, 2], [1, 0, 2], [0, -1, 2], [0, 1, 2], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]]) if (was[c + b * size + a]) near.push([b * W + a, w]);
      if (!near.length) continue;
      air[c] = 1; const sum = near.reduce((s, q) => s + q[1], 0);
      for (let l = 0; l < NY; l++) for (let f = 0; f < FACES; f++) for (let ch = 0; ch < 4; ch++) {
        const o = (l * size + j) * W + f * size + i; let v = 0; for (const [q, w] of near) v += out[(o + q) * 4 + ch] * w; out[o * 4 + ch] = v / sum + .5;
      }
    }
  }
  return out;
}

// (the game reads FACES and NY from this file too: only the worker listens)
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = ({ data }) => {
  const t = performance.now(), pixels = bake(data);
  self.postMessage({ x: data.x, z: data.z, scale: data.scale, pixels, took: performance.now() - t }, [pixels.buffer]);
};
