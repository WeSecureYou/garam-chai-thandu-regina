// The CP main line through Regina: track near the player, freight and passenger trains, level crossings and a station.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Inside } from './inside.js';
import { LEAN, leanModel, leanLoad } from './lean.js';
import { knock } from './ragdoll.js';
import { UI } from './story.js';

const X = (gu, en) => ({ gu, en });
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const RAIL = .18, GAUGE = .72, CELL = 200, STOPS = [6, 8, 10, 12, 14, 16, 18, 20, 22], PV = 17;
const TICKETS = [[3, X('સેકન્ડ સિટિંગ', 'Second sitting')], [7, X('AC ચેર કાર', 'AC chair car')], [12, X('ફર્સ્ટ ક્લાસ, બારી વાળી સીટ', 'First class window seat')]];
const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0), COL = new THREE.Color();
const A = { x: 0, z: 0, dx: 1, dz: 0 }, B = { x: 0, z: 0, dx: 1, dz: 0 };

// ---------- lines
function makeLine(p) { const n = p.length / 2, cum = new Float32Array(n); for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); return { p, cum, len: cum[n - 1] }; }
// position and direction at s; runs straight on past either end so trains can come and go off the map
function at(L, s, o) {
  const c = L.cum, p = L.p; let lo = 1, hi = c.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] < s) lo = m + 1; else hi = m; }
  const i = lo, x0 = p[i * 2 - 2], z0 = p[i * 2 - 1], l = c[i] - c[i - 1] || 1, dx = (p[i * 2] - x0) / l, dz = (p[i * 2 + 1] - z0) / l, t = s - c[i - 1];
  o.x = x0 + dx * t; o.z = z0 + dz * t; o.dx = dx; o.dz = dz; return o;
}
function nearest(L, x, z) { let bd = 1e18, bs = 0; const p = L.p; for (let i = 1; i < L.cum.length; i++) { const x0 = p[i * 2 - 2], z0 = p[i * 2 - 1], dx = p[i * 2] - x0, dz = p[i * 2 + 1] - z0, l = dx * dx + dz * dz || 1, t = clamp(((x - x0) * dx + (z - z0) * dz) / l, 0, 1), d = (x - x0 - dx * t) ** 2 + (z - z0 - dz * t) ** 2; if (d < bd) { bd = d; bs = L.cum[i - 1] + (L.cum[i] - L.cum[i - 1]) * t; } } return { d: Math.sqrt(bd), s: bs }; }
// join the map's short pieces end to end, always taking the straightest way on
function joinLines(rails) {
  const segs = rails.filter(r => r.length >= 4).map(r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push([r[i], r[i + 1]]); return a; });
  const len = a => a.reduce((s, p, i) => i ? s + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0, 0);
  segs.sort((a, b) => len(b) - len(a));
  const used = new Set(), out = [], dir = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
  for (const s of segs) {
    if (used.has(s)) continue; used.add(s); let c = s.slice();
    for (let side = 0; side < 2; side++) {
      for (;;) {
        const e = c.at(-1), h = dir(c.at(-2), e); let best = null, bs = .6;
        for (const o of segs) { if (used.has(o)) continue; for (const r of [false, true]) { const q = r ? o.slice().reverse() : o; if (Math.hypot(q[0][0] - e[0], q[0][1] - e[1]) > 6) continue; const turn = Math.abs(Math.atan2(Math.sin(dir(q[0], q[1]) - h), Math.cos(dir(q[0], q[1]) - h))); if (turn < bs) { bs = turn; best = [o, q]; } } }
        if (!best) break; used.add(best[0]); c.push(...best[1].filter((p, i) => i || Math.hypot(p[0] - e[0], p[1] - e[1]) > .3));
      }
      c.reverse();
    }
    out.push(makeLine(Float32Array.from(c.flat())));
  }
  return out;
}

// ---------- geometry helpers: everything is vertex coloured so one material draws it all
function paint(g, c) { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); COL.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([COL.r, COL.g, COL.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const box = (l, w, h, d, x, y, z, c, rz = 0, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z); l.push(paint(g, c)); };
const cyl = (l, r, h, x, y, z, c, axis = 'y', n = 12, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, h, n); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); l.push(paint(g, c)); };
const merge = l => { const g = mergeGeometries(l); for (const q of l) q.dispose(); return g; };
function bogie(b, z, axles = 2) {
  const half = (axles - 1) * .95;
  for (const sx of [-1, 1]) { box(b, .14, .34, half * 2 + 1.1, sx * .98, .6, z, '#2a2826'); box(b, .2, .2, .7, sx * 1.02, .82, z, '#4a3f36'); }
  box(b, 1.9, .2, .6, 0, .8, z, '#26231f');
  for (let i = 0; i < axles; i++) { const q = z - half + i * 1.9; cyl(b, .09, 1.9, 0, .46, q, '#3a342e', 'x', 8); for (const sx of [-1, 1]) { cyl(b, .46, .12, sx * GAUGE, .46, q, '#4d453d', 'x', 14); cyl(b, .14, .08, sx * 1.07, .46, q, '#7a6a58', 'x', 8); } }
}
const couplers = (b, len) => { for (const s of [-1, 1]) box(b, .3, .24, .8, 0, 1.05, s * (len / 2 - .1), '#24211e'); };

// ---------- one canvas for all lettering and graffiti
let ART = null;
const R = { cp: [0, 0, 640, 80], num: [640, 0, 200, 80], ve: [0, 80, 640, 80], tag: [0, 160, 256, 160], wm: [0, 320, 320, 96] };
function art() {
  if (ART) return ART;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  const say = (t, x, y, px, col, w) => { g.font = `800 ${px}px "Baloo Bhai 2", sans-serif`; g.fillStyle = col; g.fillText(t, x, y, w); };
  say('CANADIAN PACIFIC', 320, 42, 62, '#f4f1e8', 620);
  g.fillStyle = '#f4f1e8'; g.fillRect(645, 5, 190, 70); say('8642', 740, 42, 58, '#141414', 180);
  g.fillStyle = '#f2e6c4'; g.fillRect(4, 84, 632, 72); say('વડોદરા એક્સપ્રેસ · VADODARA EXPRESS', 320, 122, 40, '#1d3a6b', 610);
  [['ZAPO', '#ff4f9a', '#111'], ['JIGO', '#7cf05a', '#123'], ['કેમ છો', '#ffd23e', '#5a1680'], ['YQR', '#46d6ff', '#161616']].forEach(([t, f, s], i) => { g.save(); g.translate(128 + i * 256, 240); g.rotate(-.08 + i * .05); g.font = 'italic 900 90px "Baloo Bhai 2", sans-serif'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = s; g.strokeText(t, 0, 0, 225); g.fillStyle = f; g.fillText(t, 0, 0, 225); g.restore(); });
  say('GARAM GRAIN', 160, 368, 52, '#e9e4d8', 300);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return ART = t;
}
// a flat label on a car side, showing one region of the art canvas
function decal(l, [u, v, w, h], width, height, x, y, z, ry) { const g = new THREE.PlaneGeometry(width, height), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (u + a.getX(i) * w) / 1024, 1 - (v + h - a.getY(i) * h) / 512); g.rotateY(ry); g.translate(x, y, z); l.push(g); }
const sides = (l, reg, w, h, x, y, z = 0) => { for (const s of [-1, 1]) decal(l, reg, w, h, s * x, y, z, s * Math.PI / 2); };

// ---------- rolling stock, nose towards +z, wheels on y = 0
const BUILD = {
  loco(b, g, d) {
    const red = '#b3151f', dk = '#1c1d1f', wh = '#e8e6e0', glass = '#16242e';
    bogie(b, 6.2, 3); bogie(b, -6.2, 3); couplers(b, 20);
    box(b, 3.05, .3, 19, 0, 1.3, 0, dk); box(b, 2.6, .8, 6, 0, .75, 0, '#2b2a28'); cyl(b, .28, 5.6, 1.2, .7, 0, '#55514a', 'z');
    box(b, 2.1, 2.6, 13, 0, 2.75, -2.6, red); box(b, 1.85, .25, 12.6, 0, 4.15, -2.6, '#8f1019'); // long hood
    for (let z = -8.6; z < 3.4; z += 1.15) for (const s of [-1, 1]) box(b, .04, 2.2, .06, s * 1.07, 2.75, z, '#7c0d15');
    for (const z of [-8, -6.4, -4.8]) { cyl(b, .72, .22, 0, 4.36, z, '#4b4d50', 'y', 18); cyl(b, .62, .04, 0, 4.48, z, dk, 'y', 18); box(b, 1.3, .03, .09, 0, 4.52, z, '#777a7e'); box(b, .09, .03, 1.3, 0, 4.52, z, '#777a7e'); }
    for (const s of [-1, 1]) box(b, .35, 1.3, 3.4, s * 1.18, 3.3, -6.9, '#33302e'); // radiator wings
    cyl(b, .22, .5, 0, 4.45, -1, '#2c2a28'); box(b, .8, .3, 1.4, 0, 4.4, 1.2, dk);
    box(b, 3.0, 2.95, 2.8, 0, 2.95, 5.3, red); box(b, 3.06, .16, 2.95, 0, 4.5, 5.3, dk); // cab
    box(b, 2.9, 1.7, 2.3, 0, 2.3, 7.85, red); box(b, 3.02, .28, 2.4, 0, 2.3, 7.85, wh); // short nose
    for (const x of [-.72, .72]) box(b, 1.05, .85, .06, x, 3.7, 6.72, glass);
    for (const s of [-1, 1]) { for (const z of [4.55, 5.75]) box(b, .05, .8, .9, s * 1.52, 3.65, z, glass); box(b, .06, .22, 13.2, s * 1.07, 2.05, -2.6, wh); box(b, .05, .28, .5, s * 1.56, 3.2, 6.45, dk); }
    for (const s of [-1, 1]) { box(b, .05, .05, 17, s * 1.48, 2.55, -.6, '#e8b923'); for (let z = -9; z <= 8; z += 1.7) box(b, .05, 1.1, .05, s * 1.48, 2, z, '#e8b923'); for (let y = .6; y < 1.4; y += .3) for (const z of [-9.2, 9.2]) box(b, .5, .06, .3, s * 1.3, y, z, '#c9c4b8'); }
    for (const z of [-9.5, 9.5]) { box(b, 2.9, .06, .06, 0, 2.3, z, '#e8b923'); for (const x of [-1.4, -.45, .45, 1.4]) box(b, .06, .85, .06, x, 1.88, z, '#e8b923'); }
    box(b, 2.9, .6, .25, 0, .75, 9.7, dk); box(b, 1.2, .08, .12, 0, .5, 9.82, '#e8b923');
    for (const x of [-.95, .95]) box(g, .26, .2, .06, x, 1.95, 9.02, '#fff4cf'); box(g, .5, .2, .06, 0, 3.05, 9.02, '#fff8e0'); for (const x of [-.95, .95]) box(g, .14, .12, .05, x, 1.55, -9.52, '#ff3a2a');
    sides(d, R.cp, 8.2, 1.02, 1.09, 3.05, -2.4); sides(d, R.num, .8, .32, 1.54, 4.18, 6.1);
    for (const x of [-1, 1]) decal(d, R.num, .62, .25, x * .95, 4.3, 6.74, 0);
  },
  hopper(b, g, d) {
    const c = '#b9b2a2'; bogie(b, 6.3); bogie(b, -6.3); couplers(b, 18);
    box(b, 2.7, .25, 17.2, 0, 1.2, 0, '#6d675c'); box(b, 3.05, 2.25, 16.4, 0, 3.05, 0, c);
    for (const s of [-1, 1]) { box(b, .55, 1.1, 16.4, s * 1.25, 1.75, 0, c, s * .62); box(b, .1, .2, 16.6, s * 1.5, 4.22, 0, '#8e877a'); for (let z = -7.8; z <= 7.9; z += 1.3) box(b, .1, 2.3, .12, s * 1.56, 3.05, z, '#9c9586'); }
    for (const z of [-3.6, 0, 3.6]) box(b, 1.7, .9, 2.2, 0, 1.55, z, '#7d766a', 0, .0);
    for (let z = -6.6; z <= 6.6; z += 2.2) cyl(b, .45, .14, 0, 4.24, z, '#777064');
    for (let y = 1.6; y < 4.3; y += .45) box(b, .5, .05, .05, 1.3, y, 8.28, '#3a362f');
    sides(d, R.wm, 4.6, 1.4, 1.63, 3.35, 2.6); sides(d, R.tag, 3.4, 2.1, 1.64, 2.75, -4);
  },
  box(b, g, d) {
    const c = '#8a4a2e'; bogie(b, 5.8); bogie(b, -5.8); couplers(b, 17);
    box(b, 3.05, 3.0, 16.2, 0, 2.75, 0, c); box(b, 3.12, .18, 16.3, 0, 4.3, 0, '#5c3523'); box(b, 3.1, .25, 16.3, 0, 1.25, 0, '#3b2a20');
    for (const s of [-1, 1]) { for (let z = -7.9; z <= 8; z += 1.1) if (Math.abs(z) > 2) box(b, .06, 2.9, .12, s * 1.55, 2.75, z, '#74402a'); box(b, .1, 2.8, 3.4, s * 1.56, 2.7, 0, '#9d5a3a'); for (const z of [-1.7, 0, 1.7]) box(b, .06, 2.8, .08, s * 1.63, 2.7, z, '#5c3523'); }
    sides(d, R.tag, 4.2, 2.5, 1.66, 2.5, -4.7); sides(d, R.wm, 3.6, 1.1, 1.62, 3.4, 4.8);
  },
  tank(b, g, d) {
    const c = '#2c2e30'; bogie(b, 5.4); bogie(b, -5.4); couplers(b, 16);
    box(b, 2.4, .22, 15.2, 0, 1.15, 0, '#1d1d1c'); cyl(b, 1.45, 13.4, 0, 2.75, 0, c, 'z', 20);
    for (const z of [-6.7, 6.7]) { const s = new THREE.SphereGeometry(1.45, 20, 10).scale(1, 1, .4).translate(0, 2.75, z); b.push(paint(s, c)); }
    cyl(b, .55, .5, 0, 4.3, 0, '#3a3d40'); for (const z of [-4, 4]) box(b, 2.95, .1, .3, 0, 2.75, z, '#8a8d90');
    for (const s of [-1, 1]) { for (const z of [-.3, .3]) box(b, .05, 3.2, .05, s * 1.52, 2.7, z, '#c9b23a'); for (let y = 1.3; y < 4.3; y += .35) box(b, .05, .04, .6, s * 1.52, y, 0, '#c9b23a'); }
    sides(d, R.tag, 2.4, 1.5, 1.5, 2.6, -3.5);
  },
  well(b) {
    bogie(b, 6.8); bogie(b, -6.8); couplers(b, 19);
    for (const s of [-1, 1]) { box(b, .2, .95, 12.6, s * 1.38, .95, 0, '#c2a02c'); for (const e of [-1, 1]) { box(b, .2, .35, 3, s * 1.38, 1.45, e * 7.4, '#c2a02c'); box(b, .2, 1.2, .25, s * 1.38, 1.2, e * 6.2, '#9d8223'); } }
    box(b, 2.7, .18, 12.4, 0, .5, 0, '#57491c'); for (const e of [-1, 1]) box(b, 2.7, .25, 2.6, 0, 1.3, e * 7.8, '#57491c');
  },
  can(b) {
    box(b, 2.45, 2.6, 12.2, 0, 1.3, 0, '#ffffff'); for (const s of [-1, 1]) for (let z = -5.8; z <= 5.9; z += .58) box(b, .05, 2.35, .22, s * 1.245, 1.3, z, '#cfcfcf');
    for (const z of [-6.13, 6.13]) { for (const x of [-.75, -.25, .25, .75]) box(b, .06, 2.4, .04, x, 1.3, z, '#8f8f8f'); }
  },
  wap(b, g, d) {
    const c = '#e9e6de', red = '#b3262c'; bogie(b, 5.6, 3); bogie(b, -5.6, 3); couplers(b, 19);
    box(b, 3.0, .35, 17.8, 0, 1.35, 0, '#2a2a2c'); box(b, 2.4, .7, 5, 0, .85, 0, '#35332f');
    box(b, 3.1, 2.55, 15.4, 0, 2.8, 0, c); box(b, 3.14, .55, 15.5, 0, 2.3, 0, red); box(b, 2.8, .3, 15, 0, 4.22, 0, '#8d9095');
    for (const e of [-1, 1]) {
      box(b, 3.06, 1.35, 1.7, 0, 2.2, e * 8.4, red); box(b, 3.0, 1.55, 1.1, 0, 3.4, e * 8.0, c, 0, -e * .34);
      for (const x of [-.7, .7]) box(g, 1.15, .72, .05, x, 3.5, e * 8.58, '#1b2b38'); for (const x of [-1, 1]) box(g, .28, .2, .06, x, 1.95, e * 9.27, e > 0 ? '#fff2c6' : '#ff3b2e');
      box(b, 3.0, .5, .25, 0, .9, e * 9.3, '#2a2a2c');
    }
    for (const s of [-1, 1]) for (let z = -5.4; z <= 5.5; z += 1.8) box(b, .05, .75, 1.3, s * 1.57, 3.35, z, '#3b3f45');
    for (const z of [-4.6, 4.6]) { box(b, 1.6, .1, 1.1, 0, 4.45, z, '#6a2a2a'); box(b, .07, 1.3, .07, 0, 4.95, z - .3, '#3a3d40', 0, .55); box(b, .07, 1.3, .07, 0, 5.85, z - .3, '#3a3d40', 0, -.55); box(b, 1.9, .06, .12, 0, 6.4, z + .05, '#2a2c2e'); }
    sides(d, R.ve, 8, 1, 1.59, 2.72);
  },
  coach(b, g, d) {
    const c = '#1f4a86', band = '#8fc3e8'; bogie(b, 7.6); bogie(b, -7.6); couplers(b, 22);
    box(b, 2.9, .25, 21.2, 0, 1.2, 0, '#1b2430'); box(b, 2.2, .5, 7, 0, .85, 0, '#2b2b2d');
    box(b, 3.1, 2.55, 21.4, 0, 2.6, 0, c); box(b, 3.14, 1.0, 21.42, 0, 2.95, 0, band); box(b, 3.15, .08, 21.43, 0, 1.6, 0, '#f2c94c');
    const roof = new THREE.CylinderGeometry(1.55, 1.55, 21.4, 16, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, .42, 1).translate(0, 3.87, 0); b.push(paint(roof, '#7d8791'));
    for (const s of [-1, 1]) {
      for (let z = -7.7; z <= 7.8; z += 1.4) { box(g, .05, .72, 1.0, s * 1.58, 2.95, z, '#2a3b48'); for (const y of [2.82, 3.02]) box(b, .03, .03, 1.0, s * 1.62, y, z, '#c8ced4'); }
      for (const z of [-9.7, 9.7]) { box(b, .05, 2.2, .95, s * 1.57, 2.45, z, '#16335c'); box(g, .04, .5, .5, s * 1.6, 3.05, z, '#2a3b48'); for (const q of [-.56, .56]) box(b, .05, 1.6, .05, s * 1.62, 2.2, z + q, '#d9dde0'); box(b, .4, .08, 1, s * 1.45, .95, z, '#3a3f45'); }
    }
    for (const z of [-10.95, 10.95]) box(b, 1.4, 2.4, .45, 0, 2.5, z, '#15181c');
    sides(d, R.ve, 6.4, .8, 1.6, 2.05);
  },
};
const LENS = { loco: 20, hopper: 18, box: 17, tank: 16, well: 19, can: 12.2, wap: 19.4, coach: 22.4 };
const GLB = { loco: 'loco', coach: 'coach' };

export class Rail {
  constructor(G) {
    this.G = G; this.lines = joinLines(G.M.rails); this.trains = []; this.riding = null; this.cells = new Map(); this.types = {}; this.models = {};
    this.freightIn = rnd(12, 25); this.lastTime = G.sky?.time ?? 10; this.tick = 0; this.shut = [];
    this.bodyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .3 });
    this.matteM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 });
    this.shineM = new THREE.MeshStandardMaterial({ color: '#b9bfc6', roughness: .22, metalness: .85 });
    this.glowM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, emissive: '#ffcf8a', emissiveIntensity: 0 });
    // the main line is the longest one that passes downtown
    this.main = this.lines.filter(L => nearest(L, 268, -619).d < 40).sort((a, b) => b.len - a.len)[0] || this.lines.slice().sort((a, b) => b.len - a.len)[0];
    this.index();
    this.crossings = this.findCrossings();
    this.station = this.placeStation();
    if (this.station) { const s = this.station; for (let x = -36; x <= 36; x += 12) { const [wx, wz] = s.w(x, 5); G.zones.push([wx, wz, 7]); } }
  }

  // ---------- track, streamed in cells round the player
  index() {
    this.grid = new Map(); const o = {};
    this.lines.forEach(L => { for (let s = 0; s < L.len; s += 4) { at(L, s + 2, o); const k = Math.floor(o.x / CELL) + ',' + Math.floor(o.z / CELL); (this.grid.get(k) || this.grid.set(k, []).get(k)).push([L, s]); } });
  }
  // the paved part of a crossing hides the sleepers under it
  onRoad(x, z) { for (const c of this.crossings || []) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 60 || Math.abs(dz) > 60) continue; const a = dx * c.dx + dz * c.dz; if (Math.abs(dx * c.dz - dz * c.dx) < c.w / 2 + .9 && a > c.t0 - 4 && a < c.t1 + 4) return true; } return false; }
  buildCell(list) {
    const group = new THREE.Group(), sl = [], bal = [], col = [], rails = [], o = {}, p = {};
    const quad = (v, a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
    const st = this.station, taken = (L, s) => { if (!st || L === this.main) return false; at(L, s, o); const dx = o.x - st.x, dz = o.z - st.z, a = dx * st.nz - dz * st.nx, b = dx * st.nx + dz * st.nz; return Math.abs(a) < st.half + 5 && b > .5 && b < 15; };
    for (const [L, s] of list) {
      if (taken(L, s + 2)) continue;
      const e = Math.min(L.len, s + 4); at(L, s, o); at(L, e, p); const nx = -o.dz, nz = o.dx, mx = -p.dz, mz = p.dx;
      const P = (u, y, far) => far ? [p.x + mx * u, y, p.z + mz * u] : [o.x + nx * u, y, o.z + nz * u];
      // ballast shoulder, crown, shoulder
      for (const [u0, y0, u1, y1, shade] of [[2.3, .01, 1.55, .09, .8], [1.55, .09, -1.55, .09, 1], [-1.55, .09, -2.3, .01, .8]]) { quad(bal, P(u0, y0), P(u1, y1), P(u1, y1, 1), P(u0, y0, 1)); for (let i = 0; i < 6; i++) col.push(.17 * shade, .15 * shade, .135 * shade); }
      for (const u of [-GAUGE, GAUGE]) { quad(rails, P(u + .04, RAIL), P(u - .04, RAIL), P(u - .04, RAIL, 1), P(u + .04, RAIL, 1)); quad(rails, P(u + .04, .1), P(u + .04, RAIL), P(u + .04, RAIL, 1), P(u + .04, .1, 1)); quad(rails, P(u - .04, RAIL), P(u - .04, .1), P(u - .04, .1, 1), P(u - .04, RAIL, 1)); }
      for (let d = .33; d < e - s; d += LEAN ? .8 : .65) { at(L, s + d, o); if (!this.onRoad(o.x, o.z)) sl.push(o.x, o.z, Math.atan2(o.dx, o.dz)); }
      at(L, s, o);
    }
    const geo = (v, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
    const ballast = new THREE.Mesh(geo(bal, col), this.matteM), steel = new THREE.Mesh(geo(rails), this.shineM);
    ballast.material.side = this.shineM.side = THREE.DoubleSide;
    this.sleeperG ||= (() => { const l = []; box(l, 2.6, .09, .24, 0, .11, 0, '#3c2e22'); return merge(l); })();
    const ties = new THREE.InstancedMesh(this.sleeperG, this.matteM, sl.length / 3);
    for (let i = 0; i < ties.count; i++) { Q.setFromAxisAngle(UP, sl[i * 3 + 2]); M4.compose(V.set(sl[i * 3], 0, sl[i * 3 + 1]), Q, S1); ties.setMatrixAt(i, M4); }
    ties.computeBoundingSphere();
    for (const m of [ballast, ties, steel]) { m.receiveShadow = true; group.add(m); }
    this.G.scene.add(group);
    return { group, free: () => { this.G.scene.remove(group); ballast.geometry.dispose(); steel.geometry.dispose(); ties.dispose(); } };
  }
  stream(x, z) {
    const R0 = LEAN ? 220 : 300; let built = false;
    for (const [k, c] of this.cells) { const [i, j] = k.split(','); if (Math.hypot((+i + .5) * CELL - x, (+j + .5) * CELL - z) > R0 + 210) { c.free(); this.cells.delete(k); } }
    const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    for (let i = ci - 2; i <= ci + 2 && !built; i++) for (let j = cj - 2; j <= cj + 2 && !built; j++) {
      const k = i + ',' + j; if (this.cells.has(k) || !this.grid.has(k) || Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - z) > R0 + 140) continue;
      this.cells.set(k, this.buildCell(this.grid.get(k))); built = true;
    }
  }

  // ---------- level crossings: where a street meets a line; neighbouring tracks share one set of gates
  findCrossings() {
    const M = this.G.M, out = [], segs = new Map();
    this.lines.forEach(L => { const p = L.p; for (let i = 1; i < L.cum.length; i++) { const x0 = Math.floor(Math.min(p[i * 2 - 2], p[i * 2]) / 100), x1 = Math.floor(Math.max(p[i * 2 - 2], p[i * 2]) / 100), z0 = Math.floor(Math.min(p[i * 2 - 1], p[i * 2 + 1]) / 100), z1 = Math.floor(Math.max(p[i * 2 - 1], p[i * 2 + 1]) / 100); for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = a * 10000 + b; (segs.get(k) || segs.set(k, []).get(k)).push([L, i]); } } });
    for (const e of M.edges) {
      if (e.c > 3) continue;
      for (let i = 1; i < e.cum.length; i++) {
        const ax = e.p[i * 2 - 2], az = e.p[i * 2 - 1], rx = e.p[i * 2] - ax, rz = e.p[i * 2 + 1] - az, l = Math.hypot(rx, rz); if (l < .1) continue;
        const seen = new Set();
        for (let a = Math.floor(Math.min(ax, ax + rx) / 100); a <= Math.floor(Math.max(ax, ax + rx) / 100); a++) for (let b = Math.floor(Math.min(az, az + rz) / 100); b <= Math.floor(Math.max(az, az + rz) / 100); b++) for (const [L, j] of segs.get(a * 10000 + b) || []) {
          const p = L.p, bx = p[j * 2 - 2], bz = p[j * 2 - 1], sx = p[j * 2] - bx, sz = p[j * 2 + 1] - bz, d = rx * sz - rz * sx, id = L.cum[j] + ':' + L.len; if (Math.abs(d) < 1e-6 || seen.has(id)) continue;
          const t = ((bx - ax) * sz - (bz - az) * sx) / d, u = ((bx - ax) * rz - (bz - az) * rx) / d; if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
          const sl = Math.hypot(sx, sz); if (Math.abs(d) / (l * sl) < .35) continue; seen.add(id);
          const x = ax + rx * t, z = az + rz * t, s = L.cum[j - 1] + u * sl;
          let c = out.find(c => Math.hypot(c.x - x, c.z - z) < 45 && (c.n === e.n || Math.hypot(c.x - x, c.z - z) < 12) && Math.abs(c.dx * rx / l + c.dz * rz / l) > .8 && Math.abs((x - c.x) * c.dz - (z - c.z) * c.dx) < 7);
          if (!c) out.push(c = { x, z, dx: rx / l, dz: rz / l, w: e.w, c: e.c, n: e.n, tracks: [], t0: 0, t1: 0, shut: false, gate: 0, mesh: null });
          if (c.tracks.some(q => q.L === L && Math.abs(q.s - s) < 3)) continue;
          c.tracks.push({ L, s }); c.w = Math.max(c.w, e.w); c.c = Math.min(c.c, e.c); const along = (x - c.x) * c.dx + (z - c.z) * c.dz; c.t0 = Math.min(c.t0, along); c.t1 = Math.max(c.t1, along);
        }
      }
    }
    return out;
  }
  // how far down a road the first of these crossings begins; at(d) gives the spot d metres ahead
  edge(at, len, list = this.shut) {
    for (let d = 2; d < len + 2; d += 2) { let p = at(d); if (!this.blocked(p.x, p.z, 0, list)) continue; let lo = d - 2, hi = d; for (let k = 0; k < 4; k++) { const m = (lo + hi) / 2; p = at(m); if (this.blocked(p.x, p.z, 0, list)) hi = m; else lo = m; } return lo; }
    return null;
  }
  // is this spot inside the stop lines of a closed crossing? Traffic waits outside it.
  blocked(x, z, r = 0, list = this.shut) {
    for (const c of list) { const dx = x - c.x, dz = z - c.z, a = dx * c.dx + dz * c.dz, l = dx * c.dz - dz * c.dx; if (Math.abs(l) < c.w / 2 + 1 + r && a > c.t0 - 5 - r && a < c.t1 + 5 + r) return true; }
    return false;
  }
  crossingMesh(c) {
    const g = new THREE.Group(), l = [], gates = [], lamps = [[], []]; const hw = c.w / 2;
    // local frame: +z runs along the road, x across it
    g.position.set(c.x, 0, c.z); g.rotation.y = Math.atan2(c.dx, c.dz);
    for (const t of c.tracks) { // panels lie along each track, whatever its angle to the road
      const q = at(t.L, t.s, A), dx = q.x - c.x, dz = q.z - c.z, a = dx * c.dx + dz * c.dz, u = dx * c.dz - dz * c.dx, al = q.dx * c.dx + q.dz * c.dz, ac = q.dx * c.dz - q.dz * c.dx, r = Math.atan2(-al, ac), sn = Math.max(.35, Math.abs(ac)), len = (c.w + .6) / sn;
      const slab = (w, h, off, y, col) => { const m = []; box(m, len, h, w, 0, y, off, col); for (const g2 of m) { g2.rotateY(r); g2.translate(u, 0, a); l.push(g2); } };
      slab(4.7, .1, 0, .06, '#3f4143'); slab(1.28, .05, 0, .135, '#55514b'); for (const s of [-1, 1]) slab(.62, .05, s * 1.13, .135, '#55514b');
    }
    for (const way of [1, -1]) { // traffic heading way*z, keeping right
      const stop = way > 0 ? c.t0 - 4.6 : c.t1 + 4.6, side = -way, px = side * (hw + .9), pz = way > 0 ? c.t0 - 3.4 : c.t1 + 3.4;
      box(l, hw - .3, .02, .4, side * hw / 2, .025, stop, '#e8e8e2');
      cyl(l, .09, 3.8, px, 1.9, pz, '#c9ccce'); box(l, .5, .35, .5, px, .18, pz, '#8a8a84');
      for (const r of [.72, -.72]) { box(l, 1.7, .24, .05, px, 3.6, pz - way * .1, '#f2f2ee', r); box(l, 1.5, .05, .02, px, 3.6, pz - way * .13, '#b3202a', r); }
      box(l, 1.05, .08, .06, px, 2.7, pz - way * .1, '#1c1c1c');
      [-.4, .4].forEach((ox, i) => { cyl(l, .22, .12, px + ox, 2.7, pz - way * .14, '#151515', 'z'); const d = new THREE.CircleGeometry(.15, 12); if (way > 0) d.rotateY(Math.PI); d.translate(px + ox, 2.7, pz - way * .22); lamps[i].push(d); });
      if (c.c <= 2) {
        const arm = [], n = Math.max(3, Math.round(hw / .7)), len = hw + .5;
        for (let i = 0; i < n; i++) box(arm, len / n, .11, .09, -side * (i + .5) * len / n, 0, 0, i % 2 ? '#c4262e' : '#f4f4f0');
        box(arm, .6, .32, .18, side * .4, 0, 0, '#222');
        const m = new THREE.Mesh(merge(arm), this.bodyM); m.position.set(px - side * .15, 1.15, pz - way * .28); m.userData.side = side; g.add(m); gates.push(m);
      }
    }
    g.add(new THREE.Mesh(merge(l), this.bodyM));
    this.redM ||= new THREE.MeshStandardMaterial({ color: '#4a0c0c', emissive: '#ff1a0f', emissiveIntensity: 2.6 }); this.darkM ||= new THREE.MeshStandardMaterial({ color: '#3a0f0f', roughness: .3 });
    const lm = lamps.map(a => { const m = new THREE.Mesh(mergeGeometries(a), this.darkM); a.forEach(q => q.dispose()); g.add(m); return m; });
    this.G.scene.add(g);
    c.mesh = { g, gates, lm };
  }
  freeGroup(g) { this.G.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.map?.dispose(); o.material.dispose(); } }); }
  crossingsUpdate(dt, F) {
    const time = this.G.time; this.shut.length = 0;
    for (const c of this.crossings) {
      let shut = false;
      for (const T of this.trains) { for (const t of c.tracks) { if (t.L !== T.L) continue; const to = (t.s - T.s) * T.dir, past = -to - T.len; if (to < Math.max(40, T.v * 12) && past < 6 && (T.v > .5 || to < 12)) shut = true; } if (shut) break; }
      const near = Math.abs(c.x - F.x) < 260 && Math.abs(c.z - F.z) < 260;
      if (shut !== c.shut) { c.shut = shut; if (near || !shut) this.G.audio.crossingBell?.({ x: c.x, z: c.z }, shut); }
      c.gate = clamp(c.gate + (shut ? dt / 4 : -dt / 3), 0, 1); if (shut) this.shut.push(c);
      if (near && !c.mesh) this.crossingMesh(c); else if (c.mesh && (Math.abs(c.x - F.x) > 320 || Math.abs(c.z - F.z) > 320)) { this.freeGroup(c.mesh.g); c.mesh = null; }
      const m = c.mesh; if (!m) continue;
      for (const a of m.gates) a.rotation.z = -a.userData.side * (1 - clamp(c.gate * 1.3 - .3, 0, 1)) * 1.45;
      const beat = Math.floor(time * 2.2) % 2; m.lm.forEach((q, i) => { q.material = shut && beat === i ? this.redM : this.darkM; });
    }
  }

  // ---------- rolling stock models: own geometry, swapped for the GLB files when they load
  load(id) {
    if (id in this.models) return; this.models[id] = null;
    this.loader ||= leanLoad(new GLTFLoader()).setMeshoptDecoder(MeshoptDecoder);
    this.loader.load(import.meta.env.BASE_URL + 'models/rail/' + GLB[id] + '.glb', g => { leanModel(g.scene);
      const parts = []; g.scene.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g.scene);
      g.scene.traverse(o => { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, local: o.matrixWorld.clone() }); });
      if (!parts.length) return; this.models[id] = { parts, len: bb.max.z - bb.min.z };
      const old = this.types[id]; if (old) { this.dropType(old); delete this.types[id]; }
    }, undefined, () => {});
  }
  type(id) {
    let t = this.types[id]; if (t) return t;
    const cap = id === 'loco' || id === 'wap' ? 3 : 48; let parts = this.models[id]?.parts, own = false;
    if (!parts) {
      own = true; const b = [], g = [], d = []; BUILD[id](b, g, d); parts = [{ geo: merge(b), mat: this.bodyM }];
      if (g.length) parts.push({ geo: merge(g), mat: this.glowM });
      if (d.length) { this.decalM ||= new THREE.MeshStandardMaterial({ map: art(), transparent: false, alphaTest: .4, roughness: .7 }); parts.push({ geo: mergeGeometries(d), mat: this.decalM }); d.forEach(q => q.dispose()); }
    }
    t = this.types[id] = { own, n: 0, meshes: parts.map(p => { const m = new THREE.InstancedMesh(p.geo, p.mat, cap); m.frustumCulled = false; m.castShadow = !LEAN; m.receiveShadow = true; m.count = 0; if (p.mat === this.bodyM) m.setColorAt(0, COL.set('#ffffff')); /* the colour list exists from the start, or the first train on screen builds a new shader mid-drive */ this.G.scene.add(m); return { m, local: p.local }; }) };
    return t;
  }
  dropType(t) { for (const { m } of t.meshes) { this.G.scene.remove(m); if (t.own) m.geometry.dispose(); m.dispose(); } }
  put(id, matrix, tint) {
    const t = this.type(id), i = t.n; if (i >= t.meshes[0].m.instanceMatrix.count) return; t.n++;
    for (const { m, local } of t.meshes) { m.setMatrixAt(i, local ? M5.multiplyMatrices(matrix, local) : matrix); if (m.material === this.bodyM) m.setColorAt(i, COL.set(tint)); }
  }

  // ---------- trains
  make(kind, dir, L = this.main) {
    const cars = []; let off = 0;
    const add = (id, extra) => { const len = (this.models[id]?.len || LENS[id]) + .5; cars.push({ id, len, off: off + len / 2, tint: '#ffffff', ...extra }); off += len; };
    const worn = () => ['#ffffff', '#d8d2c8', '#c4bcb0', '#e8ded0', '#b9b4ae'][Math.floor(Math.random() * 5)];
    if (kind === 'freight') {
      for (const id in GLB) this.load(id);
      add('loco'); add('loco', { flip: true });
      const n = Math.floor(LEAN ? rnd(25, 31) : rnd(25, 46)); let id = 'hopper';
      for (let i = 0; i < n; i++) { if (i % 5 === 0) id = ['hopper', 'tank', 'box', 'well', 'hopper'][Math.floor(Math.random() * 5)]; add(id, { tint: worn(), cans: id === 'well' ? [0, 1].slice(0, Math.random() < .6 ? 2 : 1).map(() => ['#a83a2e', '#1f5f8b', '#2f6b45', '#c9822b', '#d8d6d0', '#5b3a66'][Math.floor(Math.random() * 6)]) : null }); }
    } else { this.load('coach'); add('wap'); for (let i = 0; i < (LEAN ? 5 : 7); i++) add('coach'); }
    const v = kind === 'freight' ? rnd(9.7, 15.3) : PV;
    return { kind, L, dir, s: dir > 0 ? 0 : L.len, v, top: v, len: off, cars, wait: 0, stopped: false, horn: 0 };
  }
  spawnPassenger(lead = 650) {
    if (!this.station || this.trains.some(t => t.kind === 'pass')) return null;
    const F = this.G.focus;
    this.trains = this.trains.filter(t => { if (t.kind !== 'freight') return true; at(t.L, t.s, A); return Math.hypot(A.x - F.x, A.z - F.z) < 500; });
    const T = this.make('pass', 1); T.stopAt = this.station.s + T.len / 2; T.s = T.stopAt - lead; T.wait = 60; this.trains.push(T); return T;
  }
  move(T, dt) {
    let v = T.top;
    if (T.stopAt !== undefined && T.stopAt !== null) {
      const to = (T.stopAt - T.s) * T.dir;
      v = Math.min(T.top, Math.sqrt(Math.max(0, 2 * .9 * to)) + (to > .3 ? .5 : 0));
      if (to <= .3) { v = 0; T.s = T.stopAt; T.stopped = true; if ((T.wait -= dt) <= 0) { T.stopAt = null; T.stopped = false; T.v = 0; this.horn(T); } }
    } else if (T.v < T.top) v = Math.min(T.top, T.v + .7 * dt);
    T.v = v; T.s += T.dir * v * dt;
  }
  horn(T) { at(T.L, T.s, A); const F = this.G.focus; if (Math.hypot(A.x - F.x, A.z - F.z) < 600) this.G.audio.trainHorn?.({ x: A.x, z: A.z }); }
  draw(F) {
    for (const id in this.types) this.types[id].n = 0;
    const R0 = LEAN ? 330 : 700;
    for (const T of this.trains) for (const c of T.cars) {
      const s = T.s - T.dir * c.off; at(T.L, s + T.dir * c.len * .36, A); at(T.L, s - T.dir * c.len * .36, B);
      const x = (A.x + B.x) / 2, z = (A.z + B.z) / 2, yaw = Math.atan2(A.x - B.x, A.z - B.z);
      c.x = x; c.z = z; c.yaw = yaw;
      if (Math.abs(x - F.x) > R0 || Math.abs(z - F.z) > R0) continue;
      Q.setFromAxisAngle(UP, yaw + (c.flip ? Math.PI : 0)); M4.compose(V.set(x, RAIL, z), Q, S1); this.put(c.id, M4, c.tint);
      if (c.cans) c.cans.forEach((tint, i) => { M4.setPosition(x, RAIL + .6 + i * 2.62, z); this.put('can', M4, tint); });
    }
    for (const id in this.types) for (const { m } of this.types[id].meshes) { m.count = this.types[id].n; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  // anyone on the line gets thrown clear, after a warning blast
  collide() {
    const G = this.G, P = G.player;
    for (const T of this.trains) {
      if (T.v < .5) continue;
      const me = P.car || P, q = nearest(T.L, me.x, me.z), ahead = (q.s - T.s) * T.dir;
      if (q.d < 5 && ahead > 0 && ahead < Math.max(90, T.v * 7) && !this.riding && G.time - T.horn > 6) { T.horn = G.time; this.G.audio.trainHorn?.({ x: me.x, z: me.z }); }
      for (const c of T.cars) {
        if (c.x === undefined) continue;
        const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw); at(T.L, T.s - T.dir * c.off, A); const tvx = A.dx * T.dir * T.v, tvz = A.dz * T.dir * T.v;
        const hits = (x, z, r, front) => { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) return 0; const f = dx * sn + dz * cs, l = dx * cs - dz * sn; return Math.abs(f) < c.len / 2 + front && Math.abs(l) < 1.6 + r ? (l >= 0 ? 1 : -1) : 0; };
        for (const car of G.traffic.cars) {
          const k = hits(car.x, car.z, car.r, car.spec.length * .25); if (!k || G.time - (car.trainT || 0) < 1) continue; car.trainT = G.time;
          const nx = cs * k, nz = -sn * k; car.x += nx * 1.2; car.z += nz * 1.2; car.vx = tvx * .9 + nx * 6; car.vz = tvz * .9 + nz * 6; if (car.mode === 'ai') { car.mode = 'loose'; car.t = 0; car.join = 0; }
          car.hit(14, car.x, car.z, nx, nz); car.dmg = Math.min(1, car.dmg + .55); car.v.setDamage(car.dmg);
          if (car === P.car) this.hurt(35);
        }
        if (!P.car && !this.riding && P.y < 4) { const k = hits(P.x, P.z, .4, .4); if (k && !P.rag && G.time - (this.hitT || 0) > 1.5) { this.hitT = G.time; const nx = cs * k, nz = -sn * k; P.x += nx * 1.4; P.z += nz * 1.4; knock(P, tvx * .7 + nx * 5, tvz * .7 + nz * 5); G.sfx('crash', P, 1); G.jolt?.(14, nx, nz); this.hurt(70); } }
      }
    }
  }
  hurt(n) { const G = this.G, P = G.player; if (G.can('god')) return; P.hp = Math.max(0, P.hp - n); P.hurtT = 1; if (P.hp <= 0 && !G.dying) G.hosp.whiteout(UI.wasted, UI.hospitalSub); }

  // ---------- station
  placeStation() {
    // sidings that run where the platform stands end at it, see buildCell
    const G = this.G, L = this.main, o = {}; let best = null;
    const ok = (x, z) => !G.walls.inside(G.M, x, z) && !G.walls.push({ x, z }, 1) && !(() => { const r = G.roads.near(x, z, e => e.c <= 4, 1); return r && r.d < r.e.w / 2 + .5; })();
    for (const half of [36, 24, 16]) {
      const s0 = nearest(L, 309, -600).s;
      for (let d = -500; d <= 500; d += 12) for (const side of [1, -1]) {
        const s = s0 + d; if (s < half || s > L.len - half) continue; at(L, s, o); const nx = -o.dz * side, nz = o.dx * side, x = o.x, z = o.z;
        const score = Math.hypot(x - 309, z + 550); if (best && score >= best.score) continue;
        let free = true; for (let a = -half; free && a <= half; a += 6) for (const b of [2.8, 6, 10]) if (!ok(x + a * nz + b * nx, z - a * nx + b * nz)) { free = false; break; }
        if (free) best = { score, s, x, z, nx, nz, half };
      }
      if (best) break;
    }
    if (!best) { const s = nearest(L, 309, -600).s; at(L, s, o); best = { s, x: o.x, z: o.z, nx: -o.dz, nz: o.dx, half: 16 }; }
    // local frame: x along the platform, z away from the track
    best.w = (lx, lz) => [best.x + lx * best.nz + lz * best.nx, best.z - lx * best.nx + lz * best.nz];
    const [hx, hz] = best.w(-best.half + 6, 7.2); best.door = { x: hx, z: hz, yaw: Math.atan2(-best.nx, -best.nz) };
    return best;
  }
  signMesh(w, h, draw, cw = 512, ch = 128) {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x, cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .18 })); m.userData.own = 1; return m;
  }
  buildStation() {
    const G = this.G, st = this.station, H = st.half, g = new THREE.Group(), l = [], walls = [];
    g.position.set(st.x, 0, st.z); g.rotation.y = Math.atan2(st.nx, st.nz);
    box(l, H * 2, .12, 6.4, 0, .06, 5, '#a9a59d'); box(l, H * 2, .02, .35, 0, .13, 2.15, '#e8c21c'); box(l, H * 2, .02, .1, 0, .13, 1.85, '#f0efe8');
    const can = Math.min(H - 3, 20);
    box(l, can * 2, .14, 5, 0, 3.7, 4.9, '#7a2a26'); box(l, can * 2, .3, .08, 0, 3.55, 2.42, '#efe6d0'); box(l, can * 2 + .2, .08, 5.2, 0, 3.82, 4.9, '#8f948f');
    for (let x = -can + 1; x <= can; x += 6) { cyl(l, .09, 3.6, x, 1.8, 6.4, '#2f4a3c'); box(l, .08, .08, 3, x, 3.4, 5, '#2f4a3c'); }
    for (let x = -can + 5; x < can; x += 8) { box(l, 2.2, .1, .5, x, .6, 6, '#8a5a32'); box(l, 2.2, .5, .08, x, .95, 6.28, '#8a5a32'); for (const q of [-.95, .95]) box(l, .1, .5, .45, x + q, .35, 6, '#2b2d30'); }
    // ticket hut and chai stall
    const hx = -H + 6; box(l, 6, 2.9, 2.6, hx, 1.55, 9.2, '#c9a876'); box(l, 6.5, .22, 3.1, hx, 3.1, 9.2, '#5b2d26'); box(l, 1, 2.1, .08, hx, 1.17, 7.88, '#4a3020'); for (const q of [-2, 2]) box(l, 1.2, .9, .08, hx + q, 1.75, 7.88, '#26404e');
    box(l, 2.6, .95, .8, hx + 6, .6, 8.2, '#7c3f22'); box(l, 2.8, .06, .95, hx + 6, 1.1, 8.2, '#d9c7a0'); for (const q of [-1.3, 1.3]) cyl(l, .05, 2.4, hx + 6 + q, 1.3, 8.6, '#444'); box(l, 3, .08, 1.5, hx + 6, 2.5, 8.2, '#b3452a'); for (let i = 0; i < 4; i++) cyl(l, .09, .22, hx + 5.1 + i * .3, 1.25, 8.1, '#c9ccd0'); cyl(l, .22, .34, hx + 7, 1.3, 8.2, '#9a9da2');
    const body = new THREE.Mesh(merge(l), this.matteM); body.castShadow = !LEAN; body.receiveShadow = true; g.add(body);
    const name = (x, z, ry, y = 2.9, w = 6) => { const m = this.signMesh(w, w / 4, (c, W, Hh) => { c.fillStyle = '#f1c21b'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#141414'; c.font = '800 52px "Baloo Bhai 2"'; c.fillText('રેજાઈના સ્ટેશન', W / 2, 40, W - 20); c.font = '700 40px "Hind Vadodara"'; c.fillText('Regina Station', W / 2, 96, W - 20); }); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };
    name(0, 2.4, Math.PI, 3.05, 4.4); name(H - 4, 6, Math.PI, 2, 4); name(-H + 14, 6, Math.PI, 2, 4);
    for (const [x, z, y] of [[H - 5.6, 6.06, .9], [H - 2.4, 6.06, .9], [-H + 12.4, 6.06, .9], [-H + 15.6, 6.06, .9]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, y * 1.6, .1), this.matteM.clone()); p.material.vertexColors = false; p.material.color.set('#333'); p.userData.own = 1; p.position.set(x, y * .8, z); g.add(p); }
    const stall = this.signMesh(2.6, .55, (c, W, Hh) => { c.fillStyle = '#7c1230'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#ffd76a'; c.font = '800 66px "Baloo Bhai 2"'; c.fillText('ગરમ ચા · CHAI $2', W / 2, Hh / 2, W - 20); }); stall.position.set(hx + 6, 2.25, 7.44); stall.rotation.y = Math.PI; g.add(stall);
    const tk = this.signMesh(3, .5, (c, W, Hh) => { c.fillStyle = '#14324a'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#fff'; c.font = '700 56px "Baloo Bhai 2"'; c.fillText('ટિકિટ · TICKETS', W / 2, Hh / 2, W - 20); }, 512, 90); tk.position.set(hx, 2.62, 7.86); tk.rotation.y = Math.PI; g.add(tk);
    const clock = this.signMesh(1, 1, () => {}, 128, 128); clock.position.set(6, 3.05, 2.36); clock.rotation.y = Math.PI; g.add(clock);
    G.scene.add(g);
    for (const [a, b] of [[[hx - 3, 7.9], [hx + 3, 7.9]], [[hx + 3, 7.9], [hx + 3, 10.5]], [[hx + 3, 10.5], [hx - 3, 10.5]], [[hx - 3, 10.5], [hx - 3, 7.9]], [[hx + 4.7, 7.8], [hx + 7.3, 7.8]]]) walls.push(G.walls.add(...st.w(...a), ...st.w(...b), 1.4));
    // the dry patch under the canopy
    const c = [[-can, 2.4], [can, 2.4], [-can, 7.4], [can, 7.4]].map(p => st.w(...p)), xs = c.map(p => p[0]), zs = c.map(p => p[1]);
    const skew = Math.abs(st.nx * st.nz) * can * 1.6, roof = [Math.min(...xs) + skew, Math.min(...zs) + skew, Math.max(...xs) - skew, Math.max(...zs) - skew, 3.6];
    if (roof[0] < roof[2] && roof[1] < roof[3]) G.sky.roofs?.push(roof);
    const people = []; for (let i = 0; i < (LEAN ? 3 : 7); i++) { const ch = G.takeChar(null, 700 + i * 31); const [x, z] = st.w(-can + 3 + i * (can * 2 - 6) / 7 + (i % 3), 3.4 + (i % 3) * .8); ch.group.position.set(x, .12, z); ch.group.rotation.set(0, Math.atan2(-st.nx, -st.nz) + (i % 2 ? .5 : -.3), 0); G.scene.add(ch.group); people.push(ch); }
    this.built = { g, walls, roof, people, clock, min: -1 };
  }
  freeStation() {
    const b = this.built, G = this.G; if (!b) return; this.freeGroup(b.g); for (const w of b.walls) G.walls.remove(w);
    const i = G.sky.roofs?.indexOf(b.roof); if (i >= 0) G.sky.roofs.splice(i, 1);
    for (const c of b.people) { G.scene.remove(c.group); c.group.position.y = 0; G.giveChar(c); } this.built = null;
  }
  clockFace() {
    const b = this.built, t = this.G.sky.time, min = Math.floor(t * 60); if (min === b.min) return; b.min = min;
    const tx = b.clock.material.map, g = tx.image.getContext('2d');
    g.fillStyle = '#20262c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f7f4ea'; g.beginPath(); g.arc(64, 64, 60, 0, 6.29); g.fill(); g.strokeStyle = '#1c1c1c'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; g.lineWidth = 3; g.beginPath(); g.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); g.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56); g.stroke(); }
    for (const [a, r, w] of [[t / 12 * 6.2832, 30, 7], [(t % 1) * 6.2832, 46, 4]]) { g.lineWidth = w; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * r, 64 - Math.cos(a) * r); g.stroke(); }
    tx.needsUpdate = true;
  }
  nextTime() { const t = this.G.sky.time, h = STOPS.find(h => h > t) ?? STOPS[0]; return h + ':00'; }
  get ticket() { return this.G.life.s.rail; }
  counter() {
    const G = this.G, T = this.trains.find(t => t.kind === 'pass');
    const rows = TICKETS.map(([c, t], i) => ({ t, r: '$' + c, off: this.ticket != null || !G.life.can(c), on: () => { if (G.life.spend(c, X('રેલ ટિકિટ', 'Train ticket'))) { G.life.s.rail = i; G.persist(); G.sfx('coin'); G.hud.note(X('ટિકિટ મળી ગઈ. પ્લેટફોર્મ પર ગાડી આવે ત્યારે ચડી જજે.', 'Ticket bought. Board from the platform when the train is in.'), 'ok'); } } }));
    rows.push({ t: X('ગાડીની રાહ જોઈને બેસો', 'Sit and wait for the train'), off: !!T, on: () => { this.spawnPassenger(260); G.hud.note(X('ગાડી આવી રહી છે!', 'The train is pulling in!'), 'ok'); if (G.inside) G.leave(); } });
    G.lifeui.menu(X('ટિકિટ બારી', 'Ticket counter'), G.hud.t(X(`વડોદરા એક્સપ્રેસ ${this.nextTime()} વાગ્યે આવશે`, `Vadodara Express is due at ${this.nextTime()}`), ' · '), rows);
  }

  // ---------- riding
  board(T) {
    const G = this.G, P = G.player; G.fade(() => { this.riding = { T, look: 0, lap: 0, left: false }; T.wait = 4; G.me.group.visible = false; P.vx = P.vz = 0; G.sfx('door'); G.hud.note(X('બારી પાસેની સીટ મળી. ચા પીતાં પીતાં રેજાઈના જુઓ.', 'You got the window seat. Watch Regina go by.'), 'ok'); });
  }
  alight() {
    const G = this.G, P = G.player, st = this.station; G.fade(() => { this.riding = null; G.life.s.rail = null; G.persist(); G.me.group.visible = true; [P.x, P.z] = st.w(0, 5); P.yaw = G.cy = Math.atan2(st.nx, st.nz); P.vx = P.vz = P.y = 0; G.sfx('door'); });
  }
  skip() {
    const G = this.G, R = this.riding; G.fade(() => { const T = R.T; T.stopAt = this.station.s + T.len / 2; T.s = T.stopAt - 150; T.v = PV; T.wait = 60; T.stopped = false; R.left = true; });
  }
  drive() {
    const G = this.G, P = G.player, T = this.riding.T, c = T.cars[2]; if (c.x !== undefined) { P.x = c.x; P.z = c.z; P.yaw = c.yaw; } P.vx = P.vz = P.vy = 0; P.warm = 100;
    if (G.keys.ArrowLeft || G.keys.KeyA) this.riding.look += .02; if (G.keys.ArrowRight || G.keys.KeyD) this.riding.look -= .02;
    this.riding.look = clamp(this.riding.look, -1.2, 1.2);
  }
  camera() {
    const G = this.G, C = G.cam, R = this.riding, c = R.T.cars[2]; if (c.x === undefined) return;
    const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), side = this.station ? Math.sign(cs * this.station.nx - sn * this.station.nz) || 1 : 1;
    const x = c.x + cs * side * 1.85, z = c.z - sn * side * 1.85, a = c.yaw + side * (1.15 + R.look * side);
    C.position.set(x, RAIL + 2.95, z); C.lookAt(x + Math.sin(a) * 20, RAIL + 2.2, z + Math.cos(a) * 20);
    G.cy = a; if (C.fov !== 66) { C.fov = 66; C.updateProjectionMatrix(); }
  }

  blips() {
    const o = [], st = this.station; if (st) o.push({ x: st.door.x, z: st.door.z, kind: 'place', color: '#7a2a26', label: this.G.hud.t(X('રેલવે સ્ટેશન', 'Train station'), ' · '), edge: false });
    for (const T of this.trains) { at(T.L, T.s, A); o.push({ x: A.x, z: A.z, kind: 'taxi', color: T.kind === 'freight' ? '#d3232a' : '#2f6fd0', edge: false }); }
    return o;
  }

  update(dt) {
    const G = this.G, P = G.player, F = G.focus, st = this.station; G.rainy = G.sky.rainy;
    // timetable
    const t = G.sky.time; for (const h of STOPS) { const due = (h - 1 + 24) % 24; if ((t - due + 24) % 24 < .5 && (this.lastTime - due + 24) % 24 > 12) this.spawnPassenger(); } this.lastTime = t;
    if ((this.freightIn -= dt) < 0) { if (this.trains.length) this.freightIn = 15; else { this.freightIn = rnd(110, 200); const T = this.make('freight', Math.random() < .5 ? 1 : -1), n = nearest(this.main, F.x, F.z); if (n.d < 900) T.s = clamp(n.s - T.dir * 750, 0, T.L.len); this.trains.push(T); } }
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const T = this.trains[i]; this.move(T, dt);
      const gone = T.dir > 0 ? T.s - T.len > T.L.len + 50 : T.s + T.len < -50;
      if (!gone) continue;
      if (this.riding?.T === T) { const R = this.riding; G.fade(() => { T.s = 0; R.left = true; T.stopAt = st.s + T.len / 2; T.wait = 60; }); }
      else this.trains.splice(i, 1);
    }
    this.draw(F);
    this.stream(F.x, F.z);
    this.crossingsUpdate(dt, F);
    { let best = null, bd = 400; for (const T of this.trains) for (const k of [0, .25, .5, .75, 1]) { at(T.L, T.s - T.dir * T.len * k, A); const d = Math.hypot(A.x - F.x, A.z - F.z); if (d < bd) { bd = d; best = { x: A.x, z: A.z, v: T.v || 0 }; } } if (best) G.audio.trainRun?.(best, best.v); }
    this.collide();
    const night = G.sky.U.night.value; this.glowM.emissiveIntensity = .12 + night * .9;
    if (this.riding) {
      const T = this.riding.T; if (T.stopAt === null) this.riding.left = true;
      if (!this.trains.includes(T)) { this.riding = null; G.me.group.visible = true; return; }
      if (T.stopped && this.riding.left) { G.hud.hint('E', X('સ્ટેશન આવ્યું, ઊતરો', 'Regina Station: get off')); G.act = () => this.alight(); }
      else { G.hud.hint('E', X('સીધા સ્ટેશને પહોંચો', 'Skip to the station')); G.act = () => this.skip(); }
      return;
    }
    if (!st) return;
    const d = Math.hypot(st.x - F.x, st.z - F.z);
    if (d < 250 && !this.built) this.buildStation(); else if (d > 300 && this.built) this.freeStation();
    if (!this.built) return;
    // whoever waits on the platform never waits long
    if (d < 70 && !P.car && !this.trains.some(t => t.kind === 'pass') && (this.soon = (this.soon ?? 12) - dt) < 0) { this.soon = 45; this.spawnPassenger(420); G.hud.note(X('ગાડી આવી રહી છે, પ્લેટફોર્મ પર રહેજો!', 'Train arriving, stay on the platform!')); }
    this.clockFace(); for (const c of this.built.people) c.update?.(dt, { speed: 0, state: 'idle' });
    if (G.act || G.talk || P.car || P.ride) return;
    const dx = P.x - st.x, dz = P.z - st.z, lx = dx * st.nz - dz * st.nx, lz = dx * st.nx + dz * st.nz;
    const T = this.trains.find(t => t.kind === 'pass' && t.stopped);
    if (Math.hypot(P.x - st.door.x, P.z - st.door.z) < 2.2) { G.hud.hint('E', X('સ્ટેશનમાં જાવ', 'Enter the station')); G.act = () => G.enter('station', { name: 'Regina Station', door: st.door }); }
    else if (T && Math.abs(lx) < st.half && lz > 1.5 && lz < 7) {
      if (this.ticket == null) { G.hud.hint('E', X('ટિકિટ લો', 'Buy a ticket')); G.act = () => this.counter(); }
      else { G.hud.hint('E', X('ગાડીમાં ચડો', 'Board the train')); G.act = () => this.board(T); }
    }
    else if (Math.abs(lx - (-st.half + 12)) < 2 && lz > 6 && lz < 8) { G.hud.hint('E', X('ચા પીઓ · $2', 'Have a chai · $2')); G.act = () => { if (G.life.spend(2, X('ચા', 'Chai'))) { P.warm = Math.min(100, P.warm + 25); G.consume('cup'); G.sfx('chai_pour'); } }; }
  }
}

Inside.prototype.station = function () {
  const G = this.G, rail = G.rail, w = 13, d = 9;
  this.room(w, d, { wall: '#efe3cc', accent: '#5b2d26', floor: 'tile', h: 3.8, wins: [['w', .5, 2.4, 1.8], ['e', .5, 2.4, 1.8]] });
  this.panels(3, 2, 17);
  this.counter(-3, -d / 2 + 2, 4, '#5b2d26', '#d9c7a0'); this.till(-3.4, -d / 2 + 2);
  for (let i = 0; i < 7; i++) this.cyl(.018, 1.2, this.mat('#c9a24a', .3, .9), -4.8 + i * .6, 1, -d / 2 + 2.2, .018, 6);
  this.person(-2.6, -d / 2 + 1.2, 0, { seed: 421 });
  this.spot(-3, -d / 2 + 3, 1.6, 'E', { gu: 'ટિકિટ બારી', en: 'Ticket counter' }, () => rail.counter());
  const board = document.createElement('canvas'); board.width = 512; board.height = 300; const g = board.getContext('2d');
  g.fillStyle = '#0d1116'; g.fillRect(0, 0, 512, 300); g.textBaseline = 'middle'; g.fillStyle = '#ffd35a'; g.font = '800 40px "Baloo Bhai 2"'; g.fillText('સમયપત્રક · DEPARTURES', 24, 38, 464);
  g.font = '700 30px "Hind Vadodara"';
  [0, 1].map(i => STOPS[(Math.max(0, STOPS.findIndex(h => h > G.sky.time)) + i) % STOPS.length]).forEach((h, i) => { g.fillStyle = '#e9f2ff'; g.fillText(`${h}:00  વડોદરા એક્સપ્રેસ · Vadodara Express`, 24, 110 + i * 60, 464); });
  g.fillStyle = '#7fe0b0'; g.fillText(`આવતી ગાડી · Next train ${rail.nextTime()}`, 24, 250, 464);
  const tx = new THREE.CanvasTexture(board); tx.colorSpace = THREE.SRGBColorSpace;
  this.screen(3.2, 1.9, tx, 2.6, 2.2, -d / 2 + .08, 0);
  this.counter(4.6, 1, 1.6, '#7c3f22', '#d9c7a0'); this.cyl(.18, .3, this.mat('#9a9da2', .3, .8), 4.2, 1, 1); this.person(4.6, .2, 0, { seed: 88 });
  this.spot(4.6, 2, 1.2, 'E', { gu: 'ચા · $2', en: 'Chai · $2' }, () => { if (G.life.spend(2, X('ચા', 'Chai'))) { G.consume('cup'); G.sfx('chai_pour'); } });
  for (const x of [-3, 0]) for (const z of [.4, 2.4]) { this.box(2, .1, .5, this.mat('#8a5a32', .6), x, .42, z); this.box(2, .45, .08, this.mat('#8a5a32', .6), x, .55, z + .24); for (const q of [-.85, .85]) this.box(.1, .42, .45, this.mat('#2b2d30', .5, .4), x + q, 0, z); this.hard(x, z, 2, .6); }
  this.person(-3.4, .4, Math.PI, { seed: 133, st: 'sit', y: .5 }); this.person(.4, 2.4, Math.PI, { seed: 254, st: 'sit', y: .5 });
  this.plant(-w / 2 + .6, d / 2 - .6, 1.4); this.plant(w / 2 - .6, -d / 2 + .7, 1.4);
};
