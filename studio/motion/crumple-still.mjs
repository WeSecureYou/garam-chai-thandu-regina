// Dented cars without a browser: the real models, the game's own metal (src/crumple.js), drawn in plain node with a mirror of sky and
// ground in the paint, so that a wrong normal or a wrinkle shows. About 3 s a picture.
// usage: node studio/motion/crumple-still.mjs <out.png> [f90:m5,sedan:sedan] [20,40,60,100] [head|pole|side|rear] [az=35] [el=14]
import zlib from 'node:zlib'; import fs from 'node:fs'; import { car } from './carload.mjs';
const { metal, bendOne, crush, lidOf } = await import(process.env.CRUMPLE || '../../src/crumple.js');
const LIDS = process.env.OLD ? {} : JSON.parse(fs.readFileSync(new URL('../../src/lids.json', import.meta.url)));
const [out = 'crumple.png', cars = 'f90:m5,sedan:sedan', kmh = '20,40,60,100', kind = 'head', az = 35, el = 14] = process.argv.slice(2);
const SIZE = { m5: [4.97, 1.9, 1.47], sedan: [4.9, 1.86, 1.46], suv: [5.05, 1.98, 1.78], hatch: [3.1, 1.6, 1.65], pickup: [5.9, 2.03, 1.92] }, src = fs.readFileSync(new URL('../../src/carmodels.js', import.meta.url), 'utf8'), COWL = n => src.match(new RegExp(`\\b${n}: \\{ eye: \\[[^\\]]*\\], cowl: \\[([^\\]]*)\\]`))[1].split(',').map(Number);
const vs = fs.readFileSync(new URL('../../src/vehicles-premium.js', import.meta.url), 'utf8');
const W = 760, H = 460, V = kmh.split(','), N = cars.split(','), px = Buffer.alloc(W * V.length * H * N.length * 3, 200), full = W * V.length;
const A = az * Math.PI / 180, L = el * Math.PI / 180, D = [Math.sin(A) * Math.cos(L), Math.sin(L), Math.cos(A) * Math.cos(L)], R = [Math.cos(A), 0, -Math.sin(A)], U = [-Math.sin(A) * Math.sin(L), Math.cos(L), -Math.cos(A) * Math.sin(L)], dist = +process.env.DIST || 6.4, foc = 1.75 * H / 1.25;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const env = r => { const y = r[1]; if (y < 0) return mixc([92, 96, 90], [60, 62, 60], Math.min(1, -y * 2)); const s = mixc([225, 230, 235], [96, 128, 170], Math.min(1, y * 1.3)); const sun = Math.max(0, r[0] * .45 + y * .75 + r[2] * .48) ** 90; const trees = y < .16 && Math.sin(Math.atan2(r[0], r[2]) * 9) > -.2 ? .75 : 0; return mixc(s, [38, 52, 34], trees).map(v => v + sun * 255); };
const COL = { paint: [46, 56, 68, .42], trim: [20, 20, 22, .06], chrome: [70, 72, 76, .75], glass: [14, 18, 22, .35], head: [200, 205, 205, .4], tail: [120, 12, 10, .2], tips: [90, 90, 92, .6] };
const vh = (x, y, z) => { const q = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.55; return q - Math.floor(q); }, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, vn = (...p) => { const i = p.map(Math.floor), f = p.map((v, k) => { const t = v - i[k]; return t * t * (3 - 2 * t); }); let r = 0; for (let k = 0; k < 8; k++) r += vh(i[0] + (k & 1), i[1] + (k >> 1 & 1), i[2] + (k >> 2)) * (k & 1 ? f[0] : 1 - f[0]) * (k & 2 ? f[1] : 1 - f[1]) * (k & 4 ? f[2] : 1 - f[2]); return r; };
if (process.env.PAINT) COL.paint = process.env.PAINT.split(',').map(Number);
for (const [row, one] of N.entries()) {
  const [name, id] = one.split(':'), parts = await car(name), cowl = COWL(name), body = parts.filter(p => !p.wheel), known = LIDS[name], [len, wid, hei] = SIZE[id] || SIZE.sedan, spec = { length: len, width: wid, height: hei };
  for (const [col, v] of V.entries()) {
    const ms = v / 3.6, end = kind !== 'side', thin = kind === 'pole', q = { w: thin ? .16 : kind === 'side' ? .45 : wid / 2, k: crush(ms, end, thin), r: 0, y: 0, x: kind === 'side' ? wid / 2 : thin ? .25 : 0, z: kind === 'side' ? -.1 : kind === 'rear' ? -len / 2 : len / 2, nx: kind === 'side' ? -1 : 0, nz: kind === 'side' ? 0 : kind === 'rear' ? 1 : -1 };
    const M = +v ? metal(spec, cowl, [q]) : null, zb = new Float32Array(W * H).fill(1e9); let t0 = performance.now(), moved = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = ((row * H + y) * full + col * W + x) * 3, c = y > H * .42 ? [128, 128, 126] : [205, 214, 222]; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; }
    const order = [...parts].sort((a, b) => (a.k === 'glass') - (b.k === 'glass'));
    for (const p of order) {
      const g = p.g.clone(), P = g.attributes.position, n = g.attributes.normal, I = g.index; if (M && !p.wheel) { const t = performance.now(), lid = known && lidOf(known, body.indexOf(p), P.array, p.k); for (let i = 0; i < P.count; i++) { if (p.k === 'paint') (p.scar ||= new Float32Array(P.count))[i] = M.scar ? M.scar(P.getX(i), P.getY(i), P.getZ(i)) : 0; bendOne(M, i, P, n, 0, 0, 0, known ? lid ? lid[i] : 0 : undefined); } moved += performance.now() - t; }
      const S = new Float32Array(P.count * 3), base0 = COL[p.k] || (/carbon|black/.test(p.k) ? [22, 22, 24, .15] : /tyre|rubber/.test(p.k) ? [18, 18, 18, .02] : /drl|refl/.test(p.k) ? [215, 210, 190, .2] : [60, 60, 62, .2]); const at = [0, .62, .55 * (kind === 'rear' ? -1 : 1) * (kind === 'side' ? 0 : 1)];
      const cam = [at[0] + D[0] * dist, at[1] + D[1] * dist, at[2] + D[2] * dist];
      for (let i = 0; i < P.count; i++) { const q = [P.getX(i) - cam[0], P.getY(i) - cam[1], P.getZ(i) - cam[2]], z = -dot(q, D); S[i * 3] = W / 2 + dot(q, R) / z * foc; S[i * 3 + 1] = H * .52 - dot(q, U) / z * foc; S[i * 3 + 2] = z; }
      for (let t = 0; t < I.count; t += 3) {
        const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), x0 = S[a * 3], y0 = S[a * 3 + 1], x1 = S[b * 3], y1 = S[b * 3 + 1], x2 = S[c * 3], y2 = S[c * 3 + 1], ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(ar) < 1e-6) continue;
        for (let y = Math.max(0, Math.ceil(Math.min(y0, y1, y2))); y <= Math.min(H - 1, Math.max(y0, y1, y2)); y++) for (let x = Math.max(0, Math.ceil(Math.min(x0, x1, x2))); x <= Math.min(W - 1, Math.max(x0, x1, x2)); x++) {
          const u = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / ar, w = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / ar, s = 1 - u - w; if (u < 0 || w < 0 || s < 0) continue; const z = s * S[a * 3 + 2] + u * S[b * 3 + 2] + w * S[c * 3 + 2], k = y * W + x; if (z >= zb[k] - 1e-5) continue;
          let N3 = [0, 1, 2].map(r => s * n.array[a * 3 + r] + u * n.array[b * 3 + r] + w * n.array[c * 3 + r]); const l = Math.hypot(...N3) || 1; N3 = N3.map(q => q / l); let f = dot(N3, D); const back = f < -.05; if (f < 0) { N3 = N3.map(q => -q); f = -f; }
          let base = base0, S0 = 0; if (p.scar && !back && +v && (S0 = s * p.scar[a] + u * p.scar[b] + w * p.scar[c]) > .02) { // the same lines as in paintLook
            const C = [0, 1, 2].map(r => s * P.array[a * 3 + r] + u * P.array[b * 3 + r] + w * P.array[c * 3 + r]), line = vn(C[0] * 7, C[1] * 260, C[2] * 7), W0 = S0 * 1.25 - .42 * vn(C[0] * 8, C[1] * 14, C[2] * 8) - .3 * vn(C[0] * 3, C[1] * 70, C[2] * 3) - .34 * line, worn = sm(0, .09, W0), bare = sm(.22, .46, W0) * (.55 + .45 * line);
            base = [...mixc(base0.slice(0, 3), mixc([140, 140, 138], [78, 77, 76], bare), worn), base0[3] * (1 - worn) + .05 * worn]; }
          const r = [0, 1, 2].map(i => 2 * f * N3[i] - D[i]), e = env(r), fr = base[3] + (1 - base[3]) * (1 - f) ** 5 * .6, li = .35 + .75 * Math.max(0, N3[0] * .45 + N3[1] * .75 + N3[2] * .48), cc = back && p.k === 'paint' ? [8, 8, 8] : [0, 1, 2].map(i => base[i] * li * 1.15 * (1 - fr) + e[i] * fr); const o = ((row * H + y) * full + col * W + x) * 3, al = p.k === 'glass' ? .6 : 1; if (p.k !== 'glass') zb[k] = z; for (let i = 0; i < 3; i++) px[o + i] = Math.min(255, px[o + i] * (1 - al) + cc[i] * al);
        }
      }
    }
    console.log(one, kind, v + ' km/h', 'pushed in', (q.k * 100).toFixed(1), 'cm, bending', moved.toFixed(1), 'ms');
  }
}
const raw = Buffer.alloc((full * 3 + 1) * H * N.length); for (let y = 0; y < H * N.length; y++) px.copy(raw, y * (full * 3 + 1) + 1, y * full * 3, (y + 1) * full * 3);
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; }, chunk = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; }, ih = Buffer.alloc(13); ih.writeUInt32BE(full); ih.writeUInt32BE(H * N.length, 4); ih[8] = 8; ih[9] = 2;
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
