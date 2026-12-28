// Cuts real footsteps out of CC0 recordings into one small file a ground: 12 takes, left and right by turns, half a
// second apart, all equally loud. The most ordinary steps are taken, clicks and odd ones are left out.
// usage: node studio/motion/people/steps-cut.mjs <folder with 1318.mp3, 0854.mp3, 0376.mp3, snow/*.flac, ice/*.flac, hit/*.flac> [only these grounds]  (sources: public/models/CREDITS.md)
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2], R = 44100, SLOT = .6, TAKES = 12, OUT = new URL('../../../public/engine/steps/', import.meta.url);
const load = (f, af) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', R, '-af', af, '-f', 'f32le', '-'], { maxBuffer: 1e9 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3))); };
const H = R / 100, env = x => { const n = x.length / H | 0, e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < H; j++) s += x[i * H + j] ** 2; e[i] = Math.sqrt(s / H); } return e; };
const tone = x => { let d = 0, s = 1e-12; for (let i = 1; i < x.length; i++) { d += (x[i] - x[i - 1]) ** 2; s += x[i] ** 2; } return Math.sqrt(d / s) * R / 6.283; };
function cut(x, from, to) { // one step: soft edges, nothing before the first touch
  const y = x.slice(Math.max(0, from), Math.min(x.length, to)), a = R * .004, z = R * .09; for (let i = 0; i < y.length; i++) y[i] *= Math.min(1, i / a) * Math.min(1, (y.length - i) / z) ** 1.5; return y;
}
function walk(f, af, long, space) { // a long walk: every rise after a quiet moment is the next foot
  const x = load(f, af), e = env(x), so = [...e].sort((a, b) => a - b), floor = so[e.length * .1 | 0], top = so[e.length * .97 | 0], th = Math.sqrt(floor * top) * 1.25, L = []; let last = -99;
  for (let i = 1; i < e.length; i++) if (e[i] > th && e[i - 1] <= th && i - last > space * 100) { L.push(i); last = i; }
  return L.slice(1, -1).map((i, n) => ({ foot: n & 1, y: cut(x, i * H - R * .008, Math.min((i + long * 100) * H, (L[n + 2] - 4) * H)) }));
}
const files = (d, af, long) => fs.readdirSync(d).filter(f => f.endsWith('.flac')).sort().map((f, n) => { const x = load(path.join(d, f), af), e = env(x), m = Math.max(...e), i = e.findIndex(v => v > m * .12); return { foot: n & 1, y: cut(x, i * H - R * .008, (i + long * 100) * H) }; });
function pick(L) { // ordinary ones: usual length, tone and no sharp peak
  const q = L.map(s => { const e = env(s.y), m = Math.max(...e), p = s.y.reduce((a, v) => Math.max(a, Math.abs(v)), 0); return [s.y.length / R, Math.log(tone(s.y)), Math.log(p / m), Math.log(m), Math.log(e.reduce((a, v) => a + v * v, 0) / m / m), 4 * e.reduce((a, v, i) => a + v * v * i, 0) / e.reduce((a, v) => a + v * v, 0) / e.length]; }), mid = q[0].map((_, k) => q.map(v => v[k]).sort((a, b) => a - b)[q.length >> 1]), dev = mid.map((c, k) => q.map(v => Math.abs(v[k] - c)).sort((a, b) => a - b)[q.length >> 1] || 1);
  L.forEach((s, i) => { s.bad = q[i].reduce((a, v, k) => a + (k === 2 || k === 5 ? 2 * Math.max(0, v - mid[k] + dev[k] * (k === 5)) : Math.abs(v - mid[k])) / dev[k], 0); }); const by = f => L.filter(s => s.foot === f).sort((a, b) => a.bad - b.bad).slice(0, TAKES / 2), l = by(0), r = by(1); return l.flatMap((s, i) => [s, r[i]]);
}
const make = { snow: () => files(`${dir}/snow`, 'highpass=f=70,lowpass=f=4200', .5), ice: () => files(`${dir}/ice`, 'highpass=f=70,lowpass=f=7000', .5), floor: () => walk(`${dir}/0376.mp3`, 'highpass=f=60,lowpass=f=6500', .3, .3), asphalt: () => walk(`${dir}/1318.mp3`, 'highpass=f=60,lowpass=f=6000', .3, .35), grass: () => walk(`${dir}/0854.mp3`, 'highpass=f=70,lowpass=f=3000', .36, .35), hit: () => files(`${dir}/hit`, 'highpass=f=45,lowpass=f=2800', .36) };
for (const k of process.argv.length > 3 ? process.argv.slice(3) : Object.keys(make)) {
  const all = make[k](), L = pick(all), out = new Float32Array(R * SLOT * TAKES | 0); L.forEach((s, i) => { const m = Math.max(...env(s.y)), g = .11 / m; let p = 0; for (const v of s.y) p = Math.max(p, Math.abs(v * g)); const at = (i * SLOT + .03) * R | 0; for (let j = 0; j < s.y.length; j++) { const v = s.y[j] * g; out[at + j] = Math.tanh(v / .42) * .42; } s.peak = p; });
  const f = new URL(`walk_${k}.mp3`, OUT).pathname; execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', R, '-ac', '1', '-i', '-', '-b:a', '64k', '-map_metadata', '-1', f], { input: Buffer.from(out.buffer) });
  console.log(k.padEnd(8), 'steps found', String(all.length).padStart(3), 'taken', L.length, '| length', L.map(s => (s.y.length / R).toFixed(2)).join(' '), '| tone', L.map(s => Math.round(tone(s.y))).join(' '), '|', (fs.statSync(f).size / 1024).toFixed(0) + ' KB');
}
