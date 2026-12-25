// Inside the Cornwall Centre and the SaskTel lobby, plus their street signs and doors.
import { saskTel, ST_BLUE, ST_NAVY } from './sasktel.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Inside, OX, OZ } from './inside.js';
import { LEAN } from './lean.js';
import { CORNWALL_DOORS } from './landmarks.js';

const X = (gu, en) => ({ gu, en });
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), E = new THREE.Euler(), COL = new THREE.Color();
const F = '"Baloo Bhai 2", sans-serif';
function canvas(w, h, draw, k = 1) { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- vertex coloured parts, merged into one mesh per material
function paint(g, c) { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); COL.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([COL.r, COL.g, COL.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const box = (l, w, h, d, x, y, z, c, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); l.push(paint(g, c)); };
const cyl = (l, r, h, x, y, z, c, r2 = r, n = 12) => { const g = new THREE.CylinderGeometry(r2, r, h, n); g.translate(x, y, z); l.push(paint(g, c)); };
// a flat card showing one cell of an atlas
function card(l, [u, v, w, h], W, H, width, height, x, y, z, ry) { const g = new THREE.PlaneGeometry(width, height), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (u + a.getX(i) * w) / W, 1 - (v + h - a.getY(i) * h) / H); g.rotateY(ry); g.translate(x, y, z); l.push(g); }

// name, sign ground, lettering, window art, the kind of room behind the door
const SHOPS = [
  ['H&M', '#ffffff', '#c8102e', 0, 'wear'], ['Bootlegger', '#1d1d1f', '#f2efe6', 0, 'wear'], ['Sport Chek', '#d3112a', '#ffffff', 5, 'wear'], ['Shoppers Drug Mart', '#c8102e', '#ffffff', 6, 'pharm'], ['TELUS', '#ffffff', '#4b286d', 2, 'tech'], ['Coles', '#111111', '#ffffff', 3, 'mart'],
  ['SaskTel', '#ffffff', '#000000', 2, 'sasktel'], ['Ardene', '#111111', '#ffffff', 1, 'wear'], ['EB Games', '#d0202c', '#ffffff', 4, 'tech'], ['Rogers', '#da291c', '#ffffff', 2, 'tech'], ['Dollar Store', '#2a7a3b', '#ffe14a', 6, 'mart'], ['Warehouse One', '#22262b', '#f0b429', 0, 'wear'],
  ['H&M', '#ffffff', '#c8102e', 1, 'wear'], ['Roots', '#5a3a22', '#f3e9d6', 0], ['Urban Planet', '#0f0f10', '#7fffd0', 1], ["Claire's", '#5b2a86', '#ffffff', 7], ['Peoples Jewellers', '#0e2240', '#e8d9a8', 7], ['Mappins', '#f4efe4', '#3a2a12', 7],
  ['La Senza', '#2a0f1c', '#ffd1e0', 1], ['Bell', '#00549a', '#ffffff', 2], ['Showcase', '#f0b429', '#1c1a12', 4, 'mart'], ['કેમ છો ગિફ્ટ્સ · Gifts', '#7c1230', '#ffd76a', 3], ['Cornwall Barber', '#f6f3ea', '#a3221f', 6], ['Optical', '#0d6e6e', '#ffffff', 7],
];
const COURT = [['વડોદરા સેવ ઉસળ', '#b3451a', '#fff3cf'], ['Tim Hortons', '#8a1420', '#ffffff', 'cafe'], ['A&W', '#f26a21', '#ffffff'], ['Subway', '#0a6b3d', '#ffd200'], ['New York Fries', '#111111', '#ffd200'], ['Edo Japan', '#8d1018', '#ffffff'], ['Taco Time', '#1f4fa0', '#ffffff'], ['Thai Express', '#c8102e', '#ffffff']];
const USAL = [{ ...X('સેવ ઉસળ, પાઉં સાથે', 'Sev usal with pav'), c: 9, h: 50, w: 35, m: 10 }, { ...X('વધારાની તરી અને સેવ', 'Extra tari and sev'), c: 3, h: 12, w: 20 }, { ...X('મસાલા છાશ', 'Masala chaas'), c: 3, e: 6, m: 4 }];

const W2 = 70 / 6, UP = 4.4, TOP = 10;
// escalators and the stair share the middle of the street: [x0, x1, z0, z1, height at x0, height at x1]
const RAMPS = [[-5, 6, 1, 2.8, 0, UP], [-5, 6, -2.8, -1, 0, UP], [9, 20, -1.3, 1.3, UP, 0]];
const upperFloor = (x, z) => x > -34.8 && x < 35 && Math.abs(z) < 7.8 && (Math.abs(z) > 5.15 || x > 6 && x < 9 || x > -32 && x < -29);
const PLANTERS = [[-23, 3.4], [-23, -3.4], [-11, 3.9], [-11, -3.9], [23, 3.4], [23, -3.4], [32, 0]];
const OBST = [...PLANTERS.map(([x, z]) => [x - .8, x + .8, z - .8, z + .8]), [-18.5, -15.5, -1, 1], [27, 29, -.4, .4], [46.3, 47.3, -11, 11]];
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = -35 + W2 * i + .1; if (i) OBST.push([x - .25, x + .25, s * 5.3 - .25, s * 5.3 + .25]); }
const TABLES = []; for (const x of [38, 41.5]) for (const z of [-7.5, -3.8, 0, 3.8, 7.5]) { TABLES.push([x, z]); OBST.push([x - .5, x + .5, z - .5, z + .5]); }

// which floor is underfoot at (x, z) when coming from height y; null means you cannot step there
function floorAt(x, z, y) {
  if (x < -34.6 || x > 48.6 || Math.abs(z) > (x > 35.2 ? 10.6 : 7.6)) return null;
  let best = null, covered = false;
  const tryH = h => { if (Math.abs(h - y) < .85 && (best === null || Math.abs(h - y) < Math.abs(best - y))) best = h; };
  for (const [x0, x1, z0, z1, h0, h1] of RAMPS) {
    if (x >= x0 - .15 && x <= x1 + .15 && z > z0 && z < z1) {
      const t = clamp((x - x0) / (x1 - x0), 0, 1);
      const h = h0 + (h1 - h0) * t;
      tryH(h);
      if (x > x0 && x < x1 && h < 2.4) covered = true;
    }
  }
  if (upperFloor(x, z)) tryH(UP);
  if (!covered && Math.abs(0 - y) < .85 && !OBST.some(o => x > o[0] - .25 && x < o[1] + .25 && z > o[2] - .25 && z < o[3] + .25)) tryH(0);
  return best;
}

// soft synth chords while you shop
function music(G) {
  const ctx = G.audio.ctx; if (!ctx) return null; const out = ctx.createGain(); out.gain.value = .03; out.connect(G.audio._scoreVol || ctx.destination); let n = 0;
  const CH = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [293.7, 349.2, 440, 523.3], [196, 246.9, 293.7, 349.2]];
  const play = () => CH[n++ % 4].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .28; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .08); g.gain.exponentialRampToValueAtTime(.01, t + 2.2); o.connect(g).connect(out); o.start(t); o.stop(t + 2.3); });
  play(); const id = setInterval(() => { if (!document.hidden) play(); }, 2400);
  return () => { clearInterval(id); out.disconnect(); };
}

Inside.prototype.mall = function (o) {
  const G = this.G, I = this, k = LEAN ? .5 : 1, night = this.night;
  this.w = 70; this.d = 16; this.h = TOP;
  const matte = [], metal = [], glass = [], glow = [], signs = [], arts = [];
  const add = (l, m, shadow) => { if (!l.length) return; const g = mergeGeometries(l); l.forEach(q => q.dispose()); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = !!shadow; this.g.add(mesh); this.junk.push(g, m); if (m.map) this.junk.push(m.map); return mesh; };

  // sign and window art atlases
  const names = [...SHOPS, ...COURT];
  const atlas = canvas(1024, 1024, g => names.forEach(([n, bg, fg], i) => { const x = (i % 2) * 512, y = (i >> 1) * 64; g.fillStyle = bg; g.fillRect(x, y, 512, 64); if (n === 'SaskTel') return saskTel(g, x + 256, y + 32, 270); g.fillStyle = fg; g.font = `800 42px ${F}`; g.fillText(n, x + 256, y + 34, 480); }), k);
  const cell = i => [(i % 2) * 512, (i >> 1) * 64, 512, 64];
  const art = canvas(1024, 512, g => {
    const pal = ['#e8ddd0', '#2a2d34', '#dfe9f5', '#efe2c4', '#1b1f3a', '#dde8e2', '#eef4f4', '#2b1c2e'];
    for (let n = 0; n < 8; n++) {
      const x = (n % 4) * 256, y = (n >> 2) * 256, grad = g.createLinearGradient(x, y, x, y + 256); grad.addColorStop(0, '#fffaf0'); grad.addColorStop(.25, pal[n]); grad.addColorStop(1, pal[n]); g.fillStyle = grad; g.fillRect(x, y, 256, 256);
      const col = i => ['#c0392b', '#2e6da4', '#e0a02a', '#3f8a5c', '#7a3f8f', '#22262b'][(i + n) % 6], R = (px, py, w, h, c) => { g.fillStyle = c; g.fillRect(x + px, y + py, w, h); }, dot = (px, py, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x + px, y + py, r, 0, 6.29); g.fill(); };
      if (n < 2) for (let i = 0; i < 3; i++) { const px = 45 + i * 82; dot(px, 64, 17, '#d8b99a'); R(px - 28, 84, 56, 76, col(i)); R(px - 36, 86, 10, 58, col(i)); R(px + 26, 86, 10, 58, col(i)); R(px - 22, 160, 18, 66, col(i + 3)); R(px + 4, 160, 18, 66, col(i + 3)); R(px - 30, 228, 60, 8, '#777'); }
      else if (n === 2) for (let i = 0; i < 3; i++) { const px = 30 + i * 74; R(px, 70, 50, 100, '#14161a'); R(px + 4, 78, 42, 82, col(i)); R(px + 10, 86, 30, 6, '#fff'); R(px - 4, 176, 58, 40, '#cfd5da'); }
      else if (n === 3 || n === 4) for (let r = 0; r < 3; r++) { R(12, 74 + r * 62, 232, 6, '#7a5a3a'); for (let i = 0; i < 10; i++) R(18 + i * 22, 30 + r * 62 + (i * 7 % 9), 17, 44 - (i * 7 % 9), col(i + r)); }
      else if (n === 5) { for (let i = 0; i < 3; i++) { dot(50 + i * 76, 90, 26, col(i)); R(20 + i * 76, 160, 62, 24, col(i + 2)); R(20 + i * 76, 182, 66, 8, '#fff'); } R(20, 220, 216, 10, '#888'); }
      else if (n === 6) for (let r = 0; r < 4; r++) { R(12, 70 + r * 48, 232, 5, '#aaa'); for (let i = 0; i < 9; i++) R(16 + i * 26, 42 + r * 48, 18, 28, col(i * 2 + r)); }
      else for (let i = 0; i < 6; i++) { const px = 50 + (i % 3) * 78, py = 90 + (i / 3 | 0) * 80; R(px - 30, py + 14, 60, 30, '#181018'); g.strokeStyle = '#f0d67a'; g.lineWidth = 5; g.beginPath(); g.arc(x + px, y + py, 17, 0, 6.29); g.stroke(); dot(px, py - 19, 6, '#dff6ff'); }
    }
  }, k);
  const artCell = n => [(n % 4) * 256, (n >> 2) * 256, 256, 256];

  // floor, outer walls, ceiling and the long skylight
  const terrazzo = canvas(512, 512, (g, w) => { g.fillStyle = '#d9d3c8'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#8d867a', '#f6f2ea', '#b59a7c', '#6f7b80'][i % 4]; g.globalAlpha = .55; g.fillRect((i * 137.3) % w, (i * 91.7 + i * i * .013) % w, 2 + i % 3, 2 + i % 2); } g.globalAlpha = 1; g.strokeStyle = '#a9a092'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }, k);
  terrazzo.wrapS = terrazzo.wrapT = THREE.RepeatWrapping; terrazzo.repeat.set(84 / 4, 22 / 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(84, 22).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: terrazzo, roughness: .16, metalness: .1 }));
  floor.position.x = 7; floor.receiveShadow = true; this.g.add(floor); this.junk.push(floor.geometry, floor.material, terrazzo);
  const wall = '#ece6da';
  for (const s of [-1, 1]) { box(matte, 70, TOP, .2, 0, TOP / 2, s * 8.15, wall); box(matte, 14.2, TOP, .2, 42, TOP / 2, s * 11.15, wall); box(matte, .2, TOP, 3.2, 35.1, TOP / 2, s * 9.6, wall); }
  box(matte, .2, TOP, 16.2, -35.15, TOP / 2, 0, wall); box(matte, .2, TOP, 22.4, 49.15, TOP / 2, 0, '#8d4a32');
  for (const s of [-1, 1]) box(matte, 70, .15, 5, 0, TOP, s * 5.5, '#f4f1ea'); box(matte, 14, .15, 22, 42, TOP, 0, '#f4f1ea');
  const day = clamp(1 - G.sky.U.night.value, 0, 1); COL.set('#0c1630').lerp(new THREE.Color('#bfe2ff'), day);
  box(glow, 70, .05, 6, 0, TOP + .25, 0, '#' + COL.getHexString());
  for (let x = -35; x <= 35; x += 2.5) box(metal, .09, .28, 6, x, TOP + .05, 0, '#d9dde0'); for (const z of [-3, 0, 3]) box(metal, 70, .28, .1, 0, TOP + .05, z, '#d9dde0');
  for (let x = -30; x <= 46; x += 7) for (const s of [-1, 1]) box(glow, 1.2, .04, .35, x, TOP - .1, s * (x > 35 ? 7 : 5.8), '#fff3da');

  // shopfronts on both levels
  const spots = [];
  SHOPS.forEach(([name, bg, , look, kind], i) => {
    const lv = i < 12 ? 0 : 1, side = i % 2 ? -1 : 1, n = (i % 12) >> 1, x = -35 + W2 * (n + .5), y = lv * UP, z = side * 8, face = side > 0 ? Math.PI : 0, out = d => z - side * d;
    box(matte, W2 - .5, .95, .12, x, y + 3.5, out(.06), '#2c2a28'); card(signs, cell(i), 1024, 1024, 6.2, .76, x, y + 3.52, out(.14), face);
    for (const q of [-1, 1]) { card(arts, artCell(q < 0 ? look : (look + (look < 2 ? 1 - 2 * look : 0))), 1024, 512, 4, 2.9, x + q * 3.1, y + 1.5, out(.04), face); box(glass, 4, 2.9, .03, x + q * 3.1, y + 1.5, out(.18), '#cfe4ee'); for (const e of [-2, 0, 2]) box(metal, .07, 3, .1, x + q * 3.1 + e, y + 1.5, out(.18), '#b9bec4'); box(matte, 4.2, .14, .35, x + q * 3.1, y + .07, out(.18), bg); }
    box(matte, 1.9, 2.9, .05, x, y + 1.45, out(.03), '#3a302a'); box(glow, 1.2, .08, .06, x, y + 2.75, out(.07), '#ffe7c0'); for (const q of [-1, 1]) box(metal, .1, 3, .14, x + q * .98, y + 1.5, out(.1), '#d0d4d8');
    box(matte, .5, UP - .35, .5, x - W2 / 2, y + (UP - .35) / 2, out(.2), '#d8cfc0');
    spots.push({ x, z: out(1), lv, name, kind, i, face });
  });
  // gallery floors, their edges, glass balustrades and columns
  for (const s of [-1, 1]) {
    box(matte, 70, .34, 3, 0, UP - .17, s * 6.5, '#e4ded2'); box(metal, 70, .1, .08, 0, UP - .2, s * 4.98, '#8a9097');
    for (const [a, b] of [[-35, -32], [-29, 6], [9, 35]]) { box(glass, b - a, 1, .03, (a + b) / 2, UP + .55, s * 5.05, '#bfe0ec'); box(metal, b - a, .07, .09, (a + b) / 2, UP + 1.08, s * 5.05, '#e0e3e6'); for (let x = a; x <= b; x += 2.6) box(metal, .05, 1.08, .07, x, UP + .54, s * 5.05, '#aeb4ba'); }
    for (let i = 1; i < 6; i++) cyl(metal, .2, UP - .34, -35 + W2 * i + .1, (UP - .34) / 2, s * 5.3, '#cfd3d7', .2, 14);
    box(glass, .03, 1, 3, 34.95, UP + .55, s * 6.5, '#bfe0ec'); box(metal, .09, .07, 3, 34.95, UP + 1.08, s * 6.5, '#e0e3e6');
  }
  for (const [x0, gaps] of [[-32, []], [-29, []], [6, [[1, 2.8], [-2.8, -1]]], [9, [[-1.3, 1.3]]]]) {
    let z = -5.05; for (const [a, b] of [...gaps.slice().sort((p, q) => p[0] - q[0]), [5.05, 5.05]]) { if (a - z > .1) { box(glass, .03, 1, a - z, x0, UP + .55, (a + z) / 2, '#bfe0ec'); box(metal, .09, .07, a - z, x0, UP + 1.08, (a + z) / 2, '#e0e3e6'); } z = b; }
  }
  for (const x of [-30.5, 7.5]) box(matte, 3, .34, 10, x, UP - .17, 0, '#e4ded2');
  // escalators and stairs
  const slope = Math.atan2(UP, 11), run = Math.hypot(UP, 11);
  for (const [z0, z1] of [[1, 2.8], [-2.8, -1]]) {
    const mid = (z0 + z1) / 2; box(metal, run, .35, z1 - z0, .5, UP / 2 - .32, mid, '#5a6068', 0, slope);
    for (const z of [z0 + .08, z1 - .08]) { box(glass, run, .85, .05, .5, UP / 2 + .42, z, '#bfe0ec', 0, slope); box(metal, run, .09, .14, .5, UP / 2 + .9, z, '#1b1d20', 0, slope); box(metal, run, .3, .12, .5, UP / 2 - .05, z, '#c3c8cd', 0, slope); }
  }
  for (let i = 0; i < 24; i++) { const h = UP * (1 - (i + .5) / 24); box(matte, 11 / 24 + .02, .16, 2.6, 9 + (i + .5) / 24 * 11, h - .1, 0, i % 2 ? '#bcb4a6' : '#c9c1b3'); }
  for (const z of [-1.34, 1.34]) { const s = Math.atan2(-UP, 11); box(glass, run, .9, .04, 14.5, UP / 2 + .5, z, '#bfe0ec', 0, s); box(metal, run, .08, .1, 14.5, UP / 2 + .98, z, '#e0e3e6', 0, s); box(matte, run, .3, .12, 14.5, UP / 2 - .15, z, '#8f877a', 0, s); }

  // planters, benches, kiosk and directory
  for (const [x, z] of PLANTERS) { box(matte, 1.5, .6, 1.5, x, .3, z, '#8d7a68'); box(matte, 1.3, .05, 1.3, x, .62, z, '#4a3a2a'); cyl(matte, .07, 1, x, 1.1, z, '#6a4a30'); for (let i = 0; i < 9; i++) { const a = i * 2.4, g = new THREE.IcosahedronGeometry(.34, 0).translate(x + Math.cos(a) * .35, 1.5 + (i % 4) * .2, z + Math.sin(a) * .35); matte.push(paint(g, i % 2 ? '#3f7d4c' : '#5a9a58')); } for (const s of [-1, 1]) box(matte, 1.5, .09, .4, x, .46, z + s * .95, '#a9713f'); }
  box(matte, 3, 1, 2, -17, .5, 0, '#22303f'); box(matte, 3.2, .07, 2.2, -17, 1.04, 0, '#d9c7a0'); for (let i = 0; i < 8; i++) box(matte, .16, .3, .05, -18.1 + i * .31, 1.25, .4, ['#c0392b', '#2e6da4', '#e0a02a', '#3f8a5c'][i % 4]); box(metal, 3.2, .08, 2.2, -17, 2.7, 0, '#2f6a55'); for (const q of [-1.45, 1.45]) cyl(metal, .04, 1.7, -17 + q, 1.85, .95, '#999');
  box(metal, 2, 2.2, .18, 28, 1.3, 0, '#2b3138');
  const dir = canvas(512, 560, (g, w) => { g.fillStyle = '#10202e'; g.fillRect(0, 0, w, 560); g.fillStyle = '#ffd76a'; g.font = `800 34px ${F}`; g.fillText('કોર્નવોલ સેન્ટર · Directory', w / 2, 34, w - 20); g.font = `600 22px ${F}`; g.textAlign = 'left'; g.fillStyle = '#eef4ff'; SHOPS.forEach(([n], i) => g.fillText(`${i < 12 ? 'L1' : 'L2'}  ${n}`, 20 + (i < 12 ? 0 : 250), 90 + (i % 12) * 34, 225)); g.fillStyle = '#7fe0b0'; g.fillText('ફૂડ કોર્ટ પૂર્વ છેડે · Food court at the east end', 20, 530, 470); }, k);
  for (const s of [-1, 1]) this.pic(1.8, 1.97, dir, 28, 1.35, s * .1, s > 0 ? 0 : Math.PI, .5);
  // closed anchor wing behind hoarding at the west end
  const hoard = canvas(1024, 256, g => { g.fillStyle = '#1f4e5f'; g.fillRect(0, 0, 1024, 256); for (let i = 0; i < 14; i++) { g.fillStyle = ['#2f6f73', '#d99a2b', '#c8553d'][i % 3]; g.globalAlpha = .55; g.beginPath(); g.arc(70 + i * 68, 150 + (i % 3) * 38, 46, 0, 6.29); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = `800 64px ${F}`; g.fillText('કંઈક નવું આવી રહ્યું છે', 512, 76, 960); g.font = `700 40px ${F}`; g.fillText('Something new is coming to the former anchor wing', 512, 150, 960); }, k);
  this.pic(11, 2.75, hoard, -35, UP + 2, 0, Math.PI / 2, .15); for (const z of [-4.6, 4.6]) this.pic(6, 1.5, hoard, -35, 1.7, z, Math.PI / 2, .15);
  box(matte, .1, 3, 3.2, -35.05, 1.5, 0, '#31404a'); box(glow, .06, 2.6, 2.6, -35, 1.35, 0, day > .5 ? '#d6ecff' : '#1b2742'); for (const z of [-1.3, 0, 1.3]) box(metal, .12, 2.7, .08, -34.97, 1.35, z, '#8a9097');

  // food court
  box(matte, 1, 1, 22, 46.8, .5, 0, '#6d3424'); box(matte, 1.15, .07, 22.1, 46.75, 1.04, 0, '#e9dcc6'); box(matte, .4, .9, 22, 48.8, 3.7, 0, '#241b16');
  COURT.forEach(([name], i) => { const z = -9.6 + i * 2.75; card(signs, cell(24 + i), 1024, 1024, 2.6, .42, 46.25, 3, z, -Math.PI / 2); card(arts, artCell(6), 1024, 512, 2.4, 1.1, 48.55, 3.7, z, -Math.PI / 2); box(matte, .08, 2.6, .12, 46.4, 2.6, z - 1.37, '#2c2a28'); box(metal, .5, .4, .7, 48.4, 1.2, z - .5, '#b9bec4'); box(metal, .28, .18, .26, 46.7, 1.17, z + .7, '#22262b'); box(glow, .5, .05, 2, 47.4, 2.75, z, '#ffd9a0'); });
  box(matte, .12, .5, 22, 46.35, 3, 0, '#2c2a28');
  for (const [x, z] of TABLES) { cyl(matte, .55, .06, x, .76, z, '#e8dcc4', .55, 16); cyl(metal, .06, .74, x, .37, z, '#777'); for (const s of [-1, 1]) { box(matte, .42, .07, .42, x, .46, z + s * .85, '#c0662f'); box(matte, .42, .45, .05, x, .72, z + s * 1.05, '#c0662f'); cyl(metal, .04, .44, x, .22, z + s * .85, '#666'); } }

  add(matte, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), true);
  add(metal, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .65 }));
  add(glow, new THREE.MeshBasicMaterial({ vertexColors: true }));
  add(signs, new THREE.MeshBasicMaterial({ map: atlas }));
  add(arts, new THREE.MeshBasicMaterial({ map: art, color: '#d8d8d8' }));
  add(glass, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .05, metalness: .2, transparent: true, opacity: .2, depthWrite: false }));

  // moving escalator steps
  const sg = new THREE.BoxGeometry(.55, .18, 1.5), sm = new THREE.MeshStandardMaterial({ color: '#8b9299', roughness: .35, metalness: .6 }), N = 22, steps = new THREE.InstancedMesh(sg, sm, N * 2); steps.frustumCulled = false; this.g.add(steps); this.junk.push(sg, sm, steps);

  // lamps and the room's outer walls
  for (const x of [-26, -10, 6, 22]) { this.lamp(x, 3.6, 0, '#fff2dc', 16, 18); this.lamp(x + 8, 8.6, 0, day > .4 ? '#dcebff' : '#ffe0b0', 14, 18); } this.lamp(42, 4, 0, '#ffd9a8', 18, 16);
  const W = G.walls, P = [[-35, -8], [35, -8], [35, -11], [49, -11], [49, 11], [35, 11], [35, 8], [-35, 8]];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length]; this.seg.push(W.add(OX + a[0], OZ + a[1], OX + b[0], OZ + b[1], 12)); });

  // where you arrive: the west doors, or back outside the shop you were in
  const at = o.at || [-32.6, 0, 0]; let fy = at[2] || 0, ox = at[0], oz = at[1];
  this.floorY = fy; this.onRamp = false;
  this.start = [at[0], at[1], o.at ? Math.atan2(0, -at[1]) : Math.PI / 2];
  this.camClip = (fx, fz, dx, dz, maxD, ty) => {
    let best = maxD;
    // keep camera from clipping below upper slab when on ground, or through planters/kiosks
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const dist = maxD * i / steps, wx = fx + dx * dist - OX, wz = fz + dz * dist - OZ;
      if (wx < -34.6 || wx > 48.6 || Math.abs(wz) > (wx > 35.2 ? 10.6 : 7.6)) { best = Math.min(best, dist); break; }
      if (ty < UP + 2.5 && ty > 0.2) for (const o of OBST) {
        if (o[3] - o[2] > 10) continue; // ignore food court counter wall
        if (wx > o[0] - .15 && wx < o[1] + .15 && wz > o[2] - .15 && wz < o[3] + .15 && ty < 2.2) { best = Math.min(best, dist); break; }
      }
    }
    return best;
  };
  const spot = (x, z, lv, r, label, act) => { this.spot(x, z, r, 'E', label, act); this.st.at(-1).lv = lv * UP; };
  spot(-33.8, 0, 0, 1.3, X('બહાર જાવ', 'Leave the mall'), () => G.leave());
  for (const s of spots) {
    if (!s.kind) { spot(s.x, s.z, s.lv, 1.5, X(`${s.name} જુઓ`, `Window shop at ${s.name}`), () => { G.life.s.mood = Math.min(100, G.life.s.mood + 2); G.hud.note(X('ભાવ જોઈને બસ જોઈ લીધું!', 'Saw the price tag. Just looking!'), 'ok'); }); continue; }
    spot(s.x, s.z, s.lv, 1.5, X(`${s.name}માં જાવ`, `Enter ${s.name}`), () => G.fade(() => {
      const back = { ...o, at: [s.x, s.z, s.lv * UP] };
      G.enterNow(s.kind, { name: s.name, kind: s.kind, seed: 300 + s.i * 41, door: { yaw: o.door?.yaw ?? o.yaw ?? 0 } });
      if (G.inside) G.inside.after = () => G.enterNow('mall', back);
    }));
  }
  const keeper = (x, z, yaw, seed, lv = 0) => { const n = this.person(x, z, yaw, { seed, y: lv }); n.lv = lv; return n; };
  COURT.forEach(([name, , , kind = 'food'], i) => {
    const z = -9.6 + i * 2.75, open = !LEAN || i % 2 === 0, p = open ? keeper(47.9, z, -Math.PI / 2, 500 + i * 17) : keeper.last;
    if (open) keeper.last = p;
    const shop = { name, kind, seed: 40 + i };
    spot(45.6, z, 0, 1.3, X(`${name}: ઓર્ડર`, `Order at ${i ? name : 'Vadodara Sev Usal'}`), () => i ? G.lifeui.counter(shop, p) : G.lifeui.menu(X(name, 'Vadodara Sev Usal'), G.hud.t(X('તીખું કે વધારે તીખું?', 'Spicy, or very spicy?'), ' · '), USAL.map(it => ({ t: it, r: '$' + it.c, on: () => G.lifeui.use(it, p, name) }))));
  });

  // the guard on rounds, shoppers with full bodies, and a cheaper crowd further off
  const guard = G.takeChar('constable', 7); G.scene.add(guard.group);
  const walkers = [{ c: guard, x: -28, z: 4, lv: 0, dir: 1, v: 1 }];
  const lanes = [[0, 4.3], [0, -4.3], [0, 6.6], [0, -6.6], [UP, 6.3], [UP, -6.3]];
  for (let i = 0; i < (LEAN ? 4 : 9); i++) { const [lv, z] = lanes[i % 6], c = G.takeChar(null, 800 + i * 37); G.scene.add(c.group); walkers.push({ c, x: -30 + (i * 23 % 62), z: z + (i % 3 - 1) * .3, lv, dir: i % 2 ? 1 : -1, v: .8 + (i % 4) * .2 }); }
  const fig = mergeGeometries([new THREE.CapsuleGeometry(.22, .6, 3, 8).translate(0, 1.05, 0), new THREE.SphereGeometry(.15, 10, 8).translate(0, 1.73, 0), new THREE.BoxGeometry(.28, .7, .2).translate(0, .35, 0)]);
  const fm = new THREE.MeshStandardMaterial({ roughness: .9 }), extra = LEAN ? 8 : 16, crowd = new THREE.InstancedMesh(fig, fm, extra);
  const far = Array.from({ length: extra }, (_, i) => { crowd.setColorAt(i, COL.set(['#3b4a6b', '#7a3030', '#2f5d45', '#8a7a5a', '#4a4a50', '#a05a2c'][i % 6])); const [lv, z] = lanes[(i + 3) % 6]; return { x: -33 + (i * 31 % 66), z: z + (i % 2 ? .6 : -.6), lv, dir: i % 3 ? 1 : -1, v: .7 + (i % 3) * .25 }; });
  crowd.frustumCulled = false; this.g.add(crowd); this.junk.push(fig, fm, crowd);
  const stride = (w, dt) => { w.x += w.dir * w.v * dt; if (w.x > 33) w.dir = -1; else if (w.x < -33) w.dir = 1; };

  const stop = music(G);
  this.end = () => { stop?.(); for (const w of walkers) { G.scene.remove(w.c.group); w.c.group.position.y = 0; G.giveChar(w.c); } };
  let t = 0;
  const lamps = this.lights;
  const tick = dt => {
    const P = G.player; t += dt;
    let x = P.x - OX, z = P.z - OZ, h = floorAt(x, z, fy);
    if (h === null) { if ((h = floorAt(x, oz, fy)) !== null) z = oz; else if ((h = floorAt(ox, z, fy)) !== null) x = ox; else { x = ox; z = oz; h = fy; } }
    // escalators carry whoever stands on them smoothly, keeping idle pose if not walking
    let onRamp = false;
    for (let i = 0; i < 2; i++) {
      const [x0, x1, z0, z1, h0, h1] = RAMPS[i];
      if (x >= x0 - .1 && x <= x1 + .1 && z > z0 && z < z1) {
        const rh = h0 + (h1 - h0) * clamp((x - x0) / (x1 - x0), 0, 1);
        if (Math.abs(h - rh) < .35) {
          onRamp = true;
          const nx = x + (i ? -.85 : .85) * dt, nh = floorAt(nx, z, h);
          if (nh !== null) { x = nx; h = nh; }
        }
      }
    }
    if (!onRamp) {
      const [x0, x1, z0, z1, h0, h1] = RAMPS[2];
      if (x >= x0 - .1 && x <= x1 + .1 && z > z0 && z < z1) {
        const rh = h0 + (h1 - h0) * clamp((x - x0) / (x1 - x0), 0, 1);
        if (Math.abs(h - rh) < .35) onRamp = true;
      }
    }
    fy = h; ox = x; oz = z;
    I.floorY = fy; I.onRamp = onRamp;
    P.x = OX + x; P.z = OZ + z;
    if (P.y < fy || (P.vy <= 0 && Math.abs(P.y - fy) < .45)) { P.y = fy; P.vy = 0; }
    G.me.group.position.set(P.x, P.y, P.z);
    // building stays fixed at y = 0; player, camera, walkers, clerks, and spots use real height
    I.g.position.y = 0; I.h = TOP;
    for (let i = 0; i < N * 2; i++) { const down = i >= N, u = ((i % N) / N + (down ? -1 : 1) * t * .85 / 11 % 1 + 1) % 1; M4.makeTranslation(-5 + u * 11, u * UP - .12, down ? -1.9 : 1.9); steps.setMatrixAt(i, M4); }
    steps.instanceMatrix.needsUpdate = true;
    for (const w of walkers) { stride(w, dt); w.c.group.position.set(OX + w.x, w.lv, OZ + w.z); w.c.group.rotation.set(0, w.dir * Math.PI / 2, 0); w.c.update(dt, { speed: w.v, state: 'walk' }); }
    far.forEach((w, i) => { stride(w, dt); Q.setFromEuler(E.set(0, w.dir * Math.PI / 2, 0)); M4.compose(V.set(w.x, w.lv + Math.abs(Math.sin(t * w.v * 5 + i)) * .04, w.z), Q, S1); crowd.setMatrixAt(i, M4); });
    crowd.instanceMatrix.needsUpdate = true;
    for (const n of I.npc) n.c.group.position.y = n.lv || 0;
    const L = G.pl, n = Math.min(L.length, lamps.length); for (let i = 0; i < n; i++) L[i].position.y = lamps[Math.floor(i * lamps.length / n)][1];
    for (const s of I.st) s.gone = s.lv !== undefined && Math.abs(s.lv - fy) > 1.5;
  };
  this.update = dt => { tick(dt); Inside.prototype.update.call(this, dt); };
};

// ---------- SaskTel head office lobby
const PLANS = [[25, X('ટોક એન્ડ ટેક્સ્ટ', 'Talk and text'), X('ફોન અને મેસેજ', 'Calls and messages')], [45, X('૫૦ GB પ્લાન', '50 GB plan'), X('રોજ વાપરવા માટે', 'For everyday use')], [75, X('અનલિમિટેડ 5G+', 'Unlimited 5G+'), X('ઘેર વાત કરવા ભરપૂર', 'Plenty for long calls home')]];
function plans() {
  const G = this, s = G.life.s;
  G.lifeui.menu(X('SaskTel ફોન પ્લાન', 'SaskTel phone plans'), G.hud.t(X(`હમણાં $${s.plan} નો પ્લાન. બિલ દર અઠવાડિયે.`, `You are on the $${s.plan} plan. Billed weekly.`), ' · '), PLANS.map(([c, t, d]) => ({ t, d, r: '$' + c, off: s.plan === c, on: () => { s.plan = c; G.persist(); G.sfx('coin'); G.hud.note(X('પ્લાન બદલાઈ ગયો.', 'Plan changed. It shows on your next bill.'), 'ok'); } })));
}

Inside.prototype.sasktel = function () {
  const G = this.G, w = 18, d = 13, h = 5.2, navy = ST_NAVY;
  this.room(w, d, { wall: '#d9dde2', accent: navy, floor: 'carpet', h, trim: '#9aa3ad', wins: [['w', 1.5, 4.5, 2.6], ['e', -3, 3, 2.6]] });
  for (const x of [-6, 0, 6]) for (const z of [-3, 3]) this.lamp(x, 4.2, z, '#eef4ff', 14, 11);
  // hexagon lines of light across the ceiling
  const led = this.mat('#e8f4ff', 1, 0, 1.6), R = 1.15;
  for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
    if ((i * 5 + j * 3 + 40) % 4 === 0) continue;
    const cx = i * R * 1.75, cz = j * R * 2.02 + (i & 1) * R;
    if (Math.abs(cx) > w / 2 - R || Math.abs(cz) > d / 2 - R) continue;
    for (let k = 0; k < 6; k += 1) { const a = k * Math.PI / 3 + Math.PI / 6, ap = R * .866 * .92; this.box(R * .9, .03, .05, led, cx + Math.cos(a) * ap, h - .05, cz + Math.sin(a) * ap, -a - Math.PI / 2, 0); }
  }
  // reception, video wall and security gates
  this.counter(-2.5, -1.2, 3.4, navy, '#eef1f4'); this.person(-2.5, -2, 0, { seed: 611 }); this.person(3.4, -1, 0, { seed: 77, who: 'constable' });
  const wallArt = canvas(1024, 360, (g, cw, ch) => { const gr = g.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, ST_NAVY); gr.addColorStop(.6, ST_BLUE); gr.addColorStop(1, '#4f86b8'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = (i * 167) % cw, y = (i * 89) % ch; g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(x + Math.cos(k * 1.047) * 46, y + Math.sin(k * 1.047) * 46); g.stroke(); } saskTel(g, cw / 2, 140, 700, '#fff'); g.fillStyle = '#fff'; g.font = `600 44px ${F}`; g.fillText('જોડાયેલા રહો · Stay connected, Saskatchewan', cw / 2, 270, cw - 40); }, LEAN ? .5 : 1);
  this.screen(6.4, 2.25, wallArt, -3, 3, -d / 2 + .08, 0);
  for (let x = -.2; x < w / 2 - .5; x += 1.3) { if (Math.abs(x - 2.4) < .1) continue; this.box(.18, 1.05, .9, this.mat('#c5ccd3', .25, .8), x, 0, -2.6, 0, .03); this.box(.14, .05, .5, this.mat('#39d98a', 1, 0, 1.2), x, 1.06, -2.6, 0, .01); this.hard(x, -2.6, .25, .9); }
  this.box(1.6, 2.6, .1, this.mat('#aeb6be', .25, .85), 5.6, 0, -d / 2 + .08, 0, .01); this.spot(5.6, -d / 2 + 1, 1.1, 'E', { gu: 'લિફ્ટ', en: 'Elevator' }, () => G.hud.note(X('ઉપર જવા માટે સ્ટાફ કાર્ડ જોઈએ.', 'You need a staff pass for the floors above.'), 'warn'));
  // the logo on the reception desk, facing the door
  this.pic(2.6, .56, canvas(768, 165, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 768, 165); saskTel(g, 384, 82, 690); }, LEAN ? .5 : 1), -2.5, .56, -.82, 0, .25);
  // glass meeting room
  const gm = new THREE.MeshStandardMaterial({ color: '#bfe0ee', roughness: .04, metalness: .2, transparent: true, opacity: .18, depthWrite: false }); this.junk.push(gm);
  for (const [bw, bd, x, z] of [[4.6, .05, -6.6, 1], [.05, 1.6, -4.3, 1.8], [.05, 1.6, -4.3, 5]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 2.8, bd), gm); m.position.set(x, 1.4, z); this.g.add(m); this.junk.push(m.geometry); this.hard(x, z, Math.max(bw, .15), Math.max(bd, .15)); this.box(Math.max(bw, .06), .07, Math.max(bd, .06), this.mat('#444c55', .4, .6), x, 2.8, z, 0, 0); }
  this.table(-6.8, 3.5, 2.6, 1.2, '#e3dccf'); for (const x of [-7.6, -6, ]) { this.chair(x, 2.5, 0, navy); this.chair(x, 4.5, Math.PI, navy); }
  // phone shop corner
  this.counter(6.4, 2.6, 2.6, ST_BLUE, '#ffffff'); this.till(6.9, 2.6); for (let i = 0; i < 4; i++) { this.box(.09, .19, .02, this.mat('#14161a', .2, .4), 5.4 + i * .35, 1.01, 2.7, 0, .008); }
  this.shelf(w / 2 - .3, 3, 4, -Math.PI / 2, 3, [ST_NAVY, ST_BLUE, '#e9ecef', '#22262b']); this.person(6.4, 1.8, 0, { seed: 902 });
  this.pic(3, 1.05, canvas(512, 180, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 180); saskTel(g, 256, 62, 400); g.fillStyle = ST_BLUE; g.font = `700 40px ${F}`; g.fillText('ફોન પ્લાન · Phones', 256, 145, 490); }), 6.4, 3.2, d / 2 - .06, Math.PI, .4);
  this.spot(6.4, 3.8, 1.5, 'E', { gu: 'ફોન પ્લાન જુઓ', en: 'See phone plans' }, () => plans.call(G));
  this.plant(-w / 2 + .6, -d / 2 + .7, 1.6); this.plant(w / 2 - .6, -d / 2 + .7, 1.6); this.plant(3, d / 2 - .6, 1.3);
  for (const x of [1.4]) { this.sofa(x, 2.8, Math.PI / 2, navy); this.sofa(x - 2.4, 2.8, -Math.PI / 2, '#5a6472'); }
};

// ---------- street signs and doors, built only when near
export class Downtown {
  constructor(G) {
    this.G = G; this.g = null; this.doors = []; this.signs = [];
    const find = n => G.M.blds.find(b => b.n >= 0 && G.M.names[b.n] === n);
    // the nearest wall of a footprint that faces (nx, nz), and a point on it
    const wallAt = (b, x, z, nx, nz) => {
      const p = b.p, n = p.length / 2; let A = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
      const s = A < 0 ? -1 : 1; let best = null;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az, l = Math.hypot(dx, dz); if (l < 5) continue; const ex = dz / l * s, ez = -dx / l * s; if (ex * nx + ez * nz < .7) continue; const t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l), .1, .9), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(qx - x, qz - z); if (!best || d < best.d) best = { d, x: qx, z: qz, nx: ex, nz: ez, mx: ax + dx / 2, mz: az + dz / 2, len: l }; }
      return best;
    };
    const hq = find('Sasktel');
    if (hq) {
      for (const [nx, nz] of [[0, -1], [1, 0]]) { const e = wallAt(hq, hq.x + nx * 90, hq.z + nz * 90, nx, nz); if (e) { const w = Math.min(24, e.len * .6); this.signs.push({ text: 'stNavy', x: e.mx + e.nx * .35, y: 51.9 - w * .1, z: e.mz + e.nz * .35, nx: e.nx, nz: e.nz, w, h: w * .2, box: ST_NAVY }); } }
      const f = wallAt(hq, hq.x, hq.z - 90, 0, -1); if (f) this.doors.push({ x: f.mx + f.nx * 1.6, z: f.mz + f.nz * 1.6, yaw: Math.atan2(f.nx, f.nz), kind: 'sasktel', name: 'SaskTel', label: X('SaskTel લોબીમાં જાવ', 'Enter the SaskTel lobby') });
      // over the canopy, and a low sign beside the forecourt
      if (f) { const tx = f.nz, tz = -f.nx; this.signs.push({ text: 'stWhite', x: f.mx + f.nx * 3.2, y: 4.62, z: f.mz + f.nz * 3.2, nx: f.nx, nz: f.nz, w: 5.6, h: 1.12, box: '#ffffff', two: 1 }, { text: 'stWhite', x: f.mx + f.nx * 5.2 + tx * 13, y: 1.25, z: f.mz + f.nz * 5.2 + tz * 13, nx: f.nx, nz: f.nz, w: 4.5, h: .9, box: '#ffffff', foot: 1, two: 1 }); }
    }
    const ex = find('SaskTel'); // the exchange building on the next block
    if (ex) for (const [nx, nz] of [[-1, 0], [0, -1]]) { const e = wallAt(ex, ex.x + nx * 60, ex.z + nz * 60, nx, nz); if (e) { const w = Math.min(11, e.len * .6); this.signs.push({ text: 'stWhite', x: e.mx + e.nx * .55, y: ex.h - 1.2 - w * .1, z: e.mz + e.nz * .55, nx: e.nx, nz: e.nz, w, h: w * .2, box: '#ffffff' }); } }
    const cc = find('Cornwall Centre');
    if (cc) for (const [x, z, nx, nz] of CORNWALL_DOORS) {
      const e = wallAt(cc, x, z, nx, nz); if (!e || e.d > 30) continue;
      this.signs.push({ text: 'cornwall', x: e.x + e.nx * .9, y: 4.18, z: e.z + e.nz * .9, nx: e.nx, nz: e.nz, w: Math.min(9, e.len * .8), h: 1 });
      this.doors.push({ x: e.x + e.nx * 1.8, z: e.z + e.nz * 1.8, yaw: Math.atan2(e.nx, e.nz), kind: 'mall', name: 'Cornwall Centre', label: X('કોર્નવોલ સેન્ટરમાં જાવ', 'Enter the Cornwall Centre') });
    }
    for (const d of this.doors) G.zones.push([d.x, d.z, 2.5]);
    this.center = hq || cc;
  }
  build() {
    const g = this.g = new THREE.Group(); this.mats = []; this.solid = [];
    const tex = {
      stNavy: canvas(1024, 205, g => { g.fillStyle = ST_NAVY; g.fillRect(0, 0, 1024, 205); saskTel(g, 512, 102, 930, '#fff'); }),
      stWhite: canvas(1024, 205, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 205); saskTel(g, 512, 102, 930); }),
      cornwall: canvas(1024, 114, g => { g.fillStyle = '#f7f3e8'; g.font = `800 78px ${F}`; g.fillText('CORNWALL CENTRE', 512, 60, 990); }),
    };
    for (const s of this.signs) {
      const t = tex[s.text], m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .3, roughness: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12 }), q = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), m);
      q.position.set(s.x, s.y, s.z); q.rotation.y = Math.atan2(s.nx, s.nz); g.add(q); this.mats.push(m);
      if (!s.box) continue; // a lit sign cabinet: flat faces with a body behind them
      const D = .24, bm = new THREE.MeshStandardMaterial({ color: '#c9ced3', roughness: .45, metalness: .5 }), put = (geo, y) => { const b = new THREE.Mesh(geo, bm); b.position.set(s.x - s.nx * (D / 2 + .012), y, s.z - s.nz * (D / 2 + .012)); b.rotation.y = q.rotation.y; b.castShadow = true; g.add(b); };
      if (s.box !== '#ffffff') bm.color.set(s.box); this.solid.push(bm); put(new THREE.BoxGeometry(s.w + .1, s.h + .1, D), s.y);
      if (s.foot) { const y = s.y - s.h / 2 - .05; put(new THREE.BoxGeometry(s.w * .86, y, D * 1.5), y / 2); }
      if (s.two) { const r = q.clone(); r.position.set(s.x - s.nx * (D + .024), s.y, s.z - s.nz * (D + .024)); r.rotation.y += Math.PI; g.add(r); }
    }
    this.tex = tex; this.G.scene.add(g);
  }
  free() { if (!this.g) return; this.G.scene.remove(this.g); for (const q of this.g.children) q.geometry.dispose(); this.mats.forEach(m => m.dispose()); this.solid.forEach(m => m.dispose()); Object.values(this.tex).forEach(t => t.dispose()); this.g = null; }
  update() {
    const G = this.G, F_ = G.focus, P = G.player, c = this.center; if (!c) return;
    const d = Math.hypot(c.x - F_.x, c.z - F_.z), R = LEAN ? 380 : 650;
    if (d < R && !this.g) this.build(); else if (d > R + 80 && this.g) this.free();
    if (this.g) { const v = .12 + G.sky.U.night.value * 1.3; for (const m of this.mats) m.emissiveIntensity = v; }
    if (G.act || G.talk || P.car || P.ride) return;
    for (const q of this.doors) if (Math.hypot(q.x - P.x, q.z - P.z) < 2.6) { G.hud.hint('E', q.label); G.act = () => G.enter(q.kind, { name: q.name, door: q }); return; }
  }
}
