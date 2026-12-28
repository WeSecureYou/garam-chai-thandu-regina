// Which corners of each car model belong to the bonnet and which to the front bumper, so that in a crash the one can lift and fold and
// the other can sag and hang askew, each as one stiff panel, and real gaps open along the shut lines. The panel is found by walking over the metal from the middle of the bonnet until the surface turns down into the
// gap around it. Only a panel of believable size and symmetry is kept; a model without one bends as a whole, as before.
// usage: node tools/lids.mjs [write] [names]    writes src/lids.json: model -> { part number: [bonnet, bumper], g: grille [half width, from z, y from, y to, ...] }, each [skip, take, skip, take, ...] corners
import fs from 'node:fs'; import { car } from '../studio/motion/carload.mjs';
const src = fs.readFileSync(new URL('../src/carmodels.js', import.meta.url), 'utf8'), COWL = n => src.match(new RegExp('\\b' + n + ': \\{ eye: \\[[^\\]]*\\], cowl: \\[([^\\]]*)\\]'))?.[1].split(',').map(Number);
export function panel(P, I, zN, cw, hw, low) {
  const T = I.length / 3, id = new Map(), w = new Int32Array(P.length / 3), ed = new Map(), N = new Float32Array(T * 3), C = new Float32Array(T * 3), ar = new Float32Array(T);
  for (let i = 0; i < w.length; i++) { const k = Math.round(P[i * 3] * 1000) * 7e7 + Math.round(P[i * 3 + 1] * 1000) * 9e3 + Math.round((P[i * 3 + 2] + 4) * 1000), v = id.get(k); if (v === undefined) id.set(k, w[i] = i); else w[i] = v; }
  for (let t = 0; t < T; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, e = [0, 1, 2].map(k => P[b + k] - P[a + k]), f = [0, 1, 2].map(k => P[c + k] - P[a + k]), m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...m) || 1e-9;
    N.set(m.map(v => v / l), t * 3); ar[t] = l / 2; for (let k = 0; k < 3; k++) { C[t * 3 + k] = (P[a + k] + P[b + k] + P[c + k]) / 3; const u = w[I[t * 3 + k]], v = w[I[t * 3 + (k + 1) % 3]], key = u < v ? u * 2e6 + v : v * 2e6 + u, q = ed.get(key); if (q) q.push(t); else ed.set(key, [t]); }
  }
  const walk = (seed, bend, both) => {
    const seen = new Uint8Array(T), st = []; for (let t = 0; t < T; t++) if (seed(t)) { seen[t] = 1; st.push(t); }
    while (st.length) { const t = st.pop(); for (let k = 0; k < 3; k++) { const u = w[I[t * 3 + k]], v = w[I[t * 3 + (k + 1) % 3]]; for (const o of ed.get(u < v ? u * 2e6 + v : v * 2e6 + u)) { const d = N[t * 3] * N[o * 3] + N[t * 3 + 1] * N[o * 3 + 1] + N[t * 3 + 2] * N[o * 3 + 2]; if (!seen[o] && ar[o] > 0 && (both ? Math.abs(d) : d) > bend) { seen[o] = 1; st.push(o); } } } }
    return seen;
  };
  if (low) { // the bumper: from the nose below the lamps back to the wheel arches
    for (const bend of [.3, .6, .8, .9, .95]) { const seen = walk(t => C[t * 3 + 2] > zN - .3 && C[t * 3 + 1] < cw[0] * .55 && C[t * 3 + 1] > .2 && N[t * 3 + 2] > .3, bend); let A = 0, z0 = 9, y1 = -9, x0 = 9, x1 = -9; for (let t = 0; t < T; t++) if (seen[t]) { A += ar[t]; z0 = Math.min(z0, C[t * 3 + 2]); y1 = Math.max(y1, C[t * 3 + 1]); x0 = Math.min(x0, C[t * 3]); x1 = Math.max(x1, C[t * 3]); } if (A > .7 && z0 > zN - .95 && y1 < cw[0] * .86 && x1 > hw * .8 && Math.abs(x0 + x1) < .06) return { bend, A, z0, y1, seen }; }
    return null;
  }
  for (const bend of [.4, .55, .7, .8, .88, .92, .95, .97, .98, .985, .99]) {
    const seen = walk(t => Math.abs(C[t * 3]) < .35 && Math.abs(N[t * 3 + 1]) > .8 && C[t * 3 + 2] > cw[1] + .2 && C[t * 3 + 2] < zN - .45 && C[t * 3 + 1] > cw[0] * .72, bend, true);
    let A = 0, x0 = 9, x1 = -9, y0 = 9, z0 = 9, z1 = -9; for (let t = 0; t < T; t++) if (seen[t]) { A += ar[t]; for (let k = 0; k < 3; k++) { const i = I[t * 3 + k] * 3; x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); } }
    const ok = A > .55 && x1 - x0 > hw * .95 && x1 < hw * .97 && Math.abs(x0 + x1) < .05 && y0 > cw[0] * .52 && z0 > cw[1] - .35 && z1 - z0 > .5;
    if (ok || bend === .99) return { ok, bend, A, x0, x1, y0, z0, z1, seen };
  }
}
if (process.argv[1]?.endsWith('lids.mjs')) {
  const [, , mode, only] = process.argv, names = only ? only.split(',') : fs.readdirSync(new URL('../public/models/cars/', import.meta.url)).filter(f => /\.glb$/.test(f)).map(f => f.slice(0, -4)), out = {};
  for (const n of names) {
    const cw = COWL(n.replace(/_m$/, '')); if (!cw) { console.log(n, 'no cowl'); continue; } let L; try { L = await car(n); } catch (e) { console.log(n, String(e).slice(0, 60)); continue; }
    const B = L.filter(q => !q.wheel); let zN = -9, hw = 0; for (const q of B) { const p = q.g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { zN = Math.max(zN, p[i + 2]); if (Math.abs(p[i + 2]) < .6 && p[i + 1] < .8 && q.k === 'paint') hw = Math.max(hw, Math.abs(p[i])); } }
    let done = 0; for (const [j, q] of B.entries()) if (q.k === 'paint') {
      const P = q.g.attributes.position.array, I = q.g.index.array, r = panel(P, I, zN, cw, hw); if (!r || r.A < .2) continue;
      console.log(n.padEnd(12), r.ok ? 'BONNET' : 'no    ', 'part', j, 'bend', r.bend, 'area', r.A.toFixed(2), 'x', r.x0.toFixed(2), r.x1.toFixed(2), 'of', hw.toFixed(2), 'y', r.y0.toFixed(2), 'z', r.z0.toFixed(2), r.z1.toFixed(2), 'cowl', cw.join('/'), 'nose', zN.toFixed(2)); if (!r.ok) continue; done = 1;
      const m = new Uint8Array(P.length / 3); for (let t = 0; t < r.seen.length; t++) if (r.seen[t]) for (let k = 0; k < 3; k++) m[I[t * 3 + k]] = 1; q.m = m;
      // how high the panel lies above each 2 cm square, to find what is fixed to it: badge, bright strips, vents
      const top = q.top = new Map(); for (let t = 0; t < r.seen.length; t++) if (r.seen[t]) { const c = [0, 1, 2].map(k => I[t * 3 + k] * 3), n = Math.max(2, Math.ceil(Math.hypot(P[c[0]] - P[c[1]], P[c[0] + 2] - P[c[1] + 2]) / .015), Math.ceil(Math.hypot(P[c[0]] - P[c[2]], P[c[0] + 2] - P[c[2] + 2]) / .015)); for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) { const u = a / n, v = b / n, w = 1 - u - v, at = k => P[c[0] + k] * w + P[c[1] + k] * u + P[c[2] + k] * v, key = Math.round(at(0) * 50) * 1000 + Math.round(at(2) * 50), y = at(1), o = top.get(key); if (o === undefined || y > o) top.set(key, y); } }
    }
    let bum = null; for (const q of B) if (q.k === 'paint') { const P = q.g.attributes.position.array, I = q.g.index.array, r = panel(P, I, zN, cw, hw, true); if (!r) continue; bum = r; for (let t = 0; t < r.seen.length; t++) if (r.seen[t]) for (let k = 0; k < 3; k++) { const i = I[t * 3 + k]; if (!q.m?.[i]) (q.m ||= new Uint8Array(P.length / 3))[i] = 2; } console.log(n.padEnd(12), 'BUMPER bend', r.bend, 'area', r.A.toFixed(2), 'back to', (zN - r.z0).toFixed(2), 'up to', r.y1.toFixed(2)); }
    const lid = B.find(q => q.top) || { top: new Map() }; if (lid.top.size || bum) for (const q of B) if (!/glass|head/.test(q.k)) {
      const P = q.g.attributes.position.array, I = q.g.index.array, up = new Map(), par = new Int32Array(P.length / 3), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }; for (let i = 0; i < par.length; i++) { const key = [0, 1, 2].map(k => Math.round(P[i * 3 + k] * 2000)).join(), v = up.get(key); par[i] = v ?? i; if (v === undefined) up.set(key, i); }
      for (let t = 0; t < I.length; t += 3) { const a = find(I[t]), b = find(I[t + 1]), c = find(I[t + 2]); par[b] = a; par[find(c)] = find(a); }
      const all = new Map(); for (let i = 0; i < par.length; i++) { const r = find(i), e = all.get(r) || all.set(r, [0, 0, 0]).get(r), y = lid.top.get(Math.round(P[i * 3] * 50) * 1000 + Math.round(P[i * 3 + 2] * 50)); e[0]++; if (y !== undefined && P[i * 3 + 1] > y - .045 && P[i * 3 + 1] < y + .03) e[1]++; if (bum && P[i * 3 + 2] > bum.z0 - .02 && P[i * 3 + 1] < bum.y1 + .02) e[2]++; }
      let n = 0; for (let i = 0; i < par.length; i++) { const e = all.get(find(i)); const to = e[1] > e[0] * .9 ? 1 : e[2] === e[0] ? 2 : 0; if (to && !q.m?.[i]) { (q.m ||= new Uint8Array(par.length))[i] = to; n++; } } if (n) console.log(' '.repeat(12), 'with it:', n, 'of', par.length, q.k);
    }
    // A grille is often one large flat sheet with fine bars before it. Bent corner by corner the bars would sink through the sheet, so
    // everything in the middle of the nose that lies where such a sheet is goes back in one piece.
    const S = []; for (const q of B) if (!/paint|glass|head/.test(q.k)) { const P = q.g.attributes.position.array, I = q.g.index.array; for (let t = 0; t < I.length; t += 3) { const c = [0, 1, 2].map(k => I[t + k] * 3), x = c.map(i => P[i]), y = c.map(i => P[i + 1]), z = Math.min(...c.map(i => P[i + 2])); if (z > zN - .45 && Math.max(...x) - Math.min(...x) > .16 && Math.max(...x.map(Math.abs)) < hw * .72) S.push([Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]); } }
    if (S.length) { const f = v => +v.toFixed(3), Y = S.map(s => [s[2] - .03, s[3] + .03]).sort((a, b) => a[0] - b[0]), M = []; for (const y of Y) { const l = M.at(-1); if (l && y[0] <= l[1]) l[1] = Math.max(l[1], y[1]); else M.push(y); } (out[n] ||= {}).g = [f(Math.max(...S.map(s => s[1])) + .03), f(zN - .45), ...M.flat().map(f)]; console.log(' '.repeat(12), 'grille', out[n].g.join(' ')); }
    for (const [j, q] of B.entries()) if (q.m) (out[n] ||= {})[j] = [1, 2].map(w => { const R = []; let on = false, c = 0; for (const v of q.m) { if ((v === w) === on) c++; else { R.push(c); on = !on; c = 1; } } R.push(c); return R.length > 1 ? R : 0; });
    if (!done) console.log(n.padEnd(12), 'none');
  }
  const s = JSON.stringify(out); console.log(Object.keys(out).length, 'models,', (s.length / 1024).toFixed(1), 'KB'); if (mode === 'write') fs.writeFileSync(new URL('../src/lids.json', import.meta.url), s);
}
