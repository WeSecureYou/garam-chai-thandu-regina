// Street-level irradiance, in metres. The world-aligned probe idea comes from RaySynapse
// (MIT, see public/models/CREDITS.md). This implementation traces the map's 2D wall segments.
// Compute outside the render thread. No meshes, shadow-map readbacks or additional draws.
const rays = Array.from({ length: 16 }, (_, i) => {
  const a = (i + .5) * 2 * Math.PI / 16;
  return [Math.cos(a), Math.sin(a)];
});
const clamp = x => Math.max(0, Math.min(1, x));
const reach = 18, pad = 14;

// Store the height of the highest shadow over each point. A single projection covers
// both the snow at street level and the patches of wall a few metres above it.
function shadows(edges, n, step, sx, sy, sz) {
  const shade = new Float32Array(n * n), length = Math.hypot(sx, sz) || 1;
  sx /= length; sz /= length; const rise = sy / length;
  for (const { x, z, dx, dz, h } of edges) {
    const det = sx * dz - sz * dx;
    if (Math.abs(det) < 1e-6) continue;
    const end = Math.min(90, h / rise), ex = -sx * end, ez = -sz * end;
    const i0 = Math.max(0, Math.ceil((x + Math.min(0, dx) + Math.min(0, ex)) / step));
    const i1 = Math.min(n - 1, Math.floor((x + Math.max(0, dx) + Math.max(0, ex)) / step));
    const j0 = Math.max(0, Math.ceil((z + Math.min(0, dz) + Math.min(0, ez)) / step));
    const j1 = Math.min(n - 1, Math.floor((z + Math.max(0, dz) + Math.max(0, ez)) / step));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = x - i * step, v = z - j * step, t = (u * dz - v * dx) / det, f = (u * sz - v * sx) / det;
      if (f >= 0 && f <= 1 && t > 0 && t <= end) shade[j * n + i] = Math.max(shade[j * n + i], h - t * rise);
    }
  }
  return shade;
}

export function bake({ x, z, size, step, buildings, roads, sun, sky, dir, snow, grass, wet }) {
  const n = size + pad * 2, x0 = x - (n - 1) * step / 2, z0 = z - (n - 1) * step / 2;
  const edges = [], solid = new Uint8Array(n * n), road = new Uint8Array(n * n);
  const near = Array.from({ length: n * n }, () => []);
  for (const { p, h, col } of buildings) {
    const sides = [];
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const x = p[j] - x0, z = p[j + 1] - z0, dx = p[i] - p[j], dz = p[i + 1] - p[j + 1];
      const len = Math.hypot(dx, dz);
      if (!len) continue;
      const edge = { x, z, dx, dz, h, col, nx: dz / len, nz: -dx / len };
      edges.push(edge); sides.push(edge);
      const i0 = Math.max(pad, Math.ceil((x + Math.min(0, dx) - reach) / step));
      const i1 = Math.min(n - pad - 1, Math.floor((x + Math.max(0, dx) + reach) / step));
      const j0 = Math.max(pad, Math.ceil((z + Math.min(0, dz) - reach) / step));
      const j1 = Math.min(n - pad - 1, Math.floor((z + Math.max(0, dz) + reach) / step));
      for (let v = j0; v <= j1; v++) for (let u = i0; u <= i1; u++) near[v * n + u].push(edge);
    }
    // Scan convert each footprint separately so overlapping buildings stay solid.
    const crossings = [];
    for (let j = 0; j < n; j++) {
      crossings.length = 0;
      for (const s of sides) if ((s.z > j * step) !== (s.z + s.dz > j * step))
        crossings.push(Math.ceil((s.x + (j * step - s.z) * s.dx / s.dz) / step));
      crossings.sort((a,b) => a - b);
      for (let k = 1; k < crossings.length; k += 2) for (let i = Math.max(0, crossings[k - 1]); i < Math.min(n, crossings[k]); i++) solid[j * n + i] = 1;
    }
  }
  for (const [a, b, c, d, r] of roads) {
    const dx = c - a, dz = d - b, l2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.ceil((Math.min(a,c) - x0 - r) / step)), i1 = Math.min(n - 1, (Math.max(a,c) - x0 + r) / step);
    const j0 = Math.max(0, Math.ceil((Math.min(b,d) - z0 - r) / step)), j1 = Math.min(n - 1, (Math.max(b,d) - z0 + r) / step);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const u = i * step + x0 - a, v = j * step + z0 - b, t = clamp((u * dx + v * dz) / l2);
      if ((u - t * dx) ** 2 + (v - t * dz) ** 2 < r * r) road[j * n + i] = 1;
    }
  }
  const [sx, sy, sz] = dir, shade = shadows(edges, n, step, sx, sy, sz);
  const ground = new Float32Array(n * n * 3), snowRGB = [.76, .82, .9];
  for (let k = 0; k < n * n; k++) for (let c = 0; c < 3; c++) {
    // The ploughed roadway has far less snow than the kerb and verges.
    const albedo = road[k] ? .085 + .16 * snow : grass[c] * (1 - snow) + snowRGB[c] * snow;
    ground[3*k+c] = albedo * (1 - .38 * wet) * (sky[c] + sun[c] * sy * clamp(1 - shade[k] * 1.8));
  }
  const data = new Uint8ClampedArray(size * size * 8);
  for (let j = pad; j < n - pad; j++) for (let i = pad; i < n - pad; i++) {
    const k = j * n + i;
    if (solid[k]) continue;
    let gr = 0, gg = 0, gb = 0, wr = 0, wg = 0, wb = 0, cover = 0;
    for (const [rx, rz] of rays) {
      let dist = reach, hit = null;
      for (const e of near[k]) {
        const det = rx * e.dz - rz * e.dx;
        if (Math.abs(det) < 1e-6) continue;
        const u = e.x - i * step, v = e.z - j * step, t = (u * e.dz - v * e.dx) / det;
        if (t <= 0 || t >= dist) continue;
        const f = (u * rz - v * rx) / det;
        if (f >= 0 && f <= 1) { dist = t; hit = e; }
      }
      // Two rings on the lower hemisphere. A wall stops both the gather and the sun.
      if (dist > 1.6) {
        const a = k + Math.round(rx * 1.6 / step) + Math.round(rz * 1.6 / step) * n;
        if (!solid[a]) { gr += ground[3*a] * .58; gg += ground[3*a+1] * .58; gb += ground[3*a+2] * .58; }
      }
      if (dist > 5) {
        const a = k + Math.round(rx * 5 / step) + Math.round(rz * 5 / step) * n;
        if (!solid[a]) { gr += ground[3*a] * .42; gg += ground[3*a+1] * .42; gb += ground[3*a+2] * .42; }
      }
      if (!hit) continue;
      const { nx, nz, h, col } = hit, side = rx * nx + rz * nz < 0 ? 1 : -1;
      const w = (1 - dist / reach) * h / Math.sqrt(h * h + dist * dist);
      const u = i + Math.round((rx * dist + nx * side * 1.25) / step);
      const v = j + Math.round((rz * dist + nz * side * 1.25) / step);
      const lit = clamp((Math.min(h, 4 + dist * .5) - shade[v * n + u]) / Math.min(h, 3 + dist * .5));
      // A wall cannot bounce into itself. Attenuate its contribution to adjacent probes.
      const light = lit * Math.max(0, (nx * sx + nz * sz) * side) * clamp((dist - .8) / 2.2);
      wr += w * col[0] * (sky[0] * .5 + sun[0] * light);
      wg += w * col[1] * (sky[1] * .5 + sun[1] * light);
      wb += w * col[2] * (sky[2] * .5 + sun[2] * light);
      cover += w;
    }
    const a = ((j - pad) * size * 2 + i - pad) * 4, b = a + size * 4;
    const scale = 255 / rays.length;
    data[a] = gr * scale / 4; data[a+1] = gg * scale / 4; data[a+2] = gb * scale / 4; data[a+3] = 255;
    data[b] = wr * scale / 2; data[b+1] = wg * scale / 2; data[b+2] = wb * scale / 2; data[b+3] = cover * scale;
  }
  return new Uint8Array(data.buffer);
}

if (typeof self !== 'undefined') self.onmessage = ({ data }) => {
  const pixels = bake(data);
  self.postMessage({ x: data.x, z: data.z, pixels }, [pixels.buffer]);
};
