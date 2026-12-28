// Inside the Cornwall Centre and the SaskTel lobby, plus their street signs and doors.
import { saskTel, ST_BLUE, ST_NAVY } from './sasktel.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Inside, OX, OZ, inStages } from './inside.js';
import { LEAN } from './lean.js';
import { CORNWALL_DOORS } from './landmarks.js';
import { word } from './brands.js';
import { angd } from './actors.js';

const X = (gu, en) => ({ gu, en });
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), SV = new THREE.Vector3(), E = new THREE.Euler(), COL = new THREE.Color();
const F = '"Baloo Bhai 2", sans-serif';
const SANS = '"Helvetica Neue", Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

function canvas(w, h, draw, k = 1, alpha = false) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d');
  g.scale(k, k);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (!alpha) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- vertex coloured parts, merged into one mesh per material
function paint(g, c) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  COL.set(c);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([COL.r, COL.g, COL.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const box = (l, w, h, d, x, y, z, c, ry = 0, rz = 0, rx = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  l.push(paint(g, c));
};
const cyl = (l, r, h, x, y, z, c, r2 = r, n = 12, rx = 0, rz = 0) => {
  const g = new THREE.CylinderGeometry(r2, r, h, n);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  l.push(paint(g, c));
};
function card(l, [u, v, w, h], W, H, width, height, x, y, z, ry = 0, rx = 0) {
  const g = new THREE.PlaneGeometry(width, height), a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, (u + a.getX(i) * w) / W, 1 - (v + h - a.getY(i) * h) / H);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  l.push(g);
}
function flatQuad(l, w, d, x, y, z, ry = 0) {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  l.push(g);
}

// name, sign ground, lettering, window art, the kind of room behind the door
const SHOPS = [
  ['H&M', '#ffffff', '#c8102e', 0, 'wear'], ['Bootlegger', '#1d1d1f', '#f2efe6', 0, 'wear'], ['Sport Chek', '#111114', '#ffffff', 5, 'wear'], ['Shoppers Drug Mart', '#c8102e', '#ffffff', 6, 'pharm'], ['TELUS', '#f7f5f2', '#4b286d', 2, 'tech'], ['Coles', '#111114', '#ffffff', 3, 'mart'],
  ['SaskTel', '#ffffff', '#000000', 2, 'sasktel'], ['Ardene', '#111114', '#ffffff', 1, 'wear'], ['EB Games', '#151518', '#ffffff', 4, 'tech'], ['Rogers', '#da291c', '#ffffff', 2, 'tech'], ['Dollar Store', '#1e6e35', '#ffe14a', 6, 'mart'], ['Warehouse One', '#1e2228', '#f0b429', 0, 'wear'],
  ['H&M', '#ffffff', '#c8102e', 1, 'wear'], ['Roots', '#3a2618', '#f3e9d6', 0], ['Urban Planet', '#0f1012', '#64f5d2', 1], ["Claire's", '#542480', '#ffffff', 7], ['Peoples Jewellers', '#0c1f3d', '#e8d59c', 7], ['Mappins', '#f4efe4', '#2c1f10', 7],
  ['La Senza', '#2a0c1b', '#ffcbd9', 1], ['Bell', '#00549a', '#ffffff', 2], ['Showcase', '#f2b728', '#181610', 4, 'mart'], ['કેમ છો ગિફ્ટ્સ · Gifts', '#6e102a', '#ffd76a', 3], ['Cornwall Barber', '#f6f3ea', '#9e1f1c', 6], ['Optical', '#0a6366', '#ffffff', 7],
];
const COURT = [
  ['વડોદરા સેવ ઉસળ', '#b3451a', '#fff3cf'], ['Tim Hortons', '#9e1422', '#ffffff', 'cafe'],
  ['A&W', '#f26a21', '#ffffff'], ['Subway', '#0a6b3d', '#ffd200'],
  ['New York Fries', '#111114', '#ffd200'], ['Edo Japan', '#8d1018', '#ffffff'],
  ['Taco Time', '#1f4fa0', '#ffffff'], ['Thai Express', '#c8102e', '#ffffff'],
];
const USAL = [
  { ...X('સેવ ઉસળ, પાઉં સાથે', 'Sev usal with pav'), c: 9, h: 50, w: 35, m: 10 },
  { ...X('વધારાની તરી અને સેવ', 'Extra tari and sev'), c: 3, h: 12, w: 20 },
  { ...X('મસાલા છાશ', 'Masala chaas'), c: 3, e: 6, m: 4 },
];

const W2 = 70 / 6, UP = 4.4, TOP = 10;
// escalators and the stair share the middle of the street: [x0, x1, z0, z1, height at x0, height at x1]
const RAMPS = [[-5, 6, 1, 2.8, 0, UP], [-5, 6, -2.8, -1, 0, UP], [9, 20, -1.3, 1.3, UP, 0]];
const upperFloor = (x, z) => x > -34.8 && x < 35 && Math.abs(z) < 7.8 && (Math.abs(z) > 5.15 || (x > 6 && x < 9) || (x > -32 && x < -29));
const TREE_POS = [-26.8, 0];
const PLANTERS = [[-21, 3.85], [-21, -3.85], [-10.5, 3.85], [-10.5, -3.85], [23, 3.85], [23, -3.85]];
const BINS = [[-24.2, 4.7], [-12.5, -4.7], [8.5, 4.7], [20.5, -4.7], [34.2, 7.2], [34.2, -7.2]];
const KIOSK_PHONE = [-16, 0];
const KIOSK_PRETZEL = [25.2, 0];
const DIR_POS = [31.2, 0];

const OBST = [
  [TREE_POS[0] - 1.3, TREE_POS[0] + 1.3, TREE_POS[1] - 1.3, TREE_POS[1] + 1.3],
  ...PLANTERS.map(([x, z]) => [x - .9, x + .9, z - 1.25, z + 1.25]),
  [KIOSK_PHONE[0] - 1.7, KIOSK_PHONE[0] + 1.7, -1.1, 1.1],
  [KIOSK_PRETZEL[0] - 1.5, KIOSK_PRETZEL[0] + 1.5, -1.0, 1.0],
  [DIR_POS[0] - .55, DIR_POS[0] + .55, -1.05, 1.05],
  [46.2, 47.4, -11, 11],
];
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
  const x = -35 + W2 * i + .1;
  if (i) OBST.push([x - .3, x + .3, s * 5.3 - .3, s * 5.3 + .3]);
}
const TABLES = [];
for (const x of [38.2, 42.0]) for (const z of [-7.5, -3.8, 0, 3.8, 7.5]) {
  TABLES.push([x, z]);
  OBST.push([x - .55, x + .55, z - .55, z + .55]);
}

// 1 on the edge of a thing standing on the ground floor, less inside it: rounded corners, so nobody catches on them
const PAD = .26, within = (o, x, z) => {
  const u = Math.abs(x - (o[0] + o[1]) / 2) / ((o[1] - o[0]) / 2 + PAD), v = Math.abs(z - (o[2] + o[3]) / 2) / ((o[3] - o[2]) / 2 + PAD);
  return u >= 1 || v >= 1 ? 1 : o[3] - o[2] > 6 ? Math.max(u, v) : Math.sqrt(Math.sqrt(u * u * u * u + v * v * v * v));
};
// walking into a tree, kiosk or table leads you round it instead of stopping you dead
const SLID = [0, 0];
function slideRound(x, z) {
  for (const o of OBST) {
    const k = within(o, x, z); if (k >= 1 || o[3] - o[2] > 6) continue;
    const cx = (o[0] + o[1]) / 2, cz = (o[2] + o[3]) / 2; let dx = x - cx, dz = z - cz;
    if (Math.abs(dz) < .08) dz += dz < 0 ? -.03 : .03; else if (Math.abs(dx) < .08) dx += dx < 0 ? -.03 : .03;
    const q = 1.002 / Math.max(.05, k); x = cx + dx * q; z = cz + dz * q;
  }
  SLID[0] = x; SLID[1] = z;
}

// which floor is underfoot at (x, z) when coming from height y; null means you cannot step there
function floorAt(x, z, y) {
  if (x < -34.6 || x > 48.6 || Math.abs(z) > (x > 35.2 ? 10.6 : 7.6)) return null;
  let best = null, covered = false;
  const tryH = h => { if (Math.abs(h - y) < .85 && (best === null || Math.abs(h - y) < Math.abs(best - y))) best = h; };
  for (const [x0, x1, z0, z1, h0, h1] of RAMPS) {
    if (x >= x0 - .18 && x <= x1 + .18 && z > z0 && z < z1) {
      const t = clamp((x - x0) / (x1 - x0), 0, 1);
      const h = h0 + (h1 - h0) * t;
      tryH(h);
      if (x > x0 && x < x1 && h < 2.4) covered = true;
    }
  }
  if (upperFloor(x, z)) tryH(UP);
  if (!covered && Math.abs(0 - y) < .85 && !OBST.some(o => within(o, x, z) < .995)) tryH(0);
  return best;
}

// soft synth chords while you shop
function music(G) {
  const ctx = G.audio.ctx; if (!ctx) return null;
  const out = ctx.createGain(); out.gain.value = .028; out.connect(G.audio._scoreVol || ctx.destination);
  let n = 0;
  const CH = [[261.6, 329.6, 392, 493.9], [220, 261.6, 329.6, 392], [293.7, 349.2, 440, 523.3], [196, 246.9, 293.7, 349.2]];
  const play = () => CH[n++ % 4].forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .28;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .08); g.gain.exponentialRampToValueAtTime(.01, t + 2.2);
    o.connect(g).connect(out); o.start(t); o.stop(t + 2.3);
  });
  play(); const id = setInterval(() => { if (!document.hidden) play(); }, 2400);
  return () => { clearInterval(id); out.disconnect(); };
}

// ---------- authentic brand sign painters
function drawMallBrand(g, x, y, w, h, name, bg, fg) {
  g.save();
  g.fillStyle = bg;
  g.fillRect(x, y, w, h);
  const cx = x + w / 2, cy = y + h / 2;
  if (name === 'SaskTel') {
    saskTel(g, cx, cy, w * .68);
  } else if (name === 'H&M') {
    // subtle warm white glow gradient
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f3efe8');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    word(g, 'H&M', cx, cy + 4, h * .76, '#cc071e', { font: 'script', wt: 900, it: true, max: w * .7 });
  } else if (name === 'Bootlegger') {
    g.fillStyle = '#191a1d'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#d4a34a'; g.lineWidth = 2; g.strokeRect(x + 12, y + 6, w - 24, h - 12);
    word(g, 'BOOTLEGGER', cx, cy + 2, h * .46, '#f4efe2', { font: 'cond', wt: 900, track: 3, max: w * .84 });
  } else if (name === 'Sport Chek') {
    g.fillStyle = '#0f1014'; g.fillRect(x, y, w, h);
    // red angled flag accent
    g.fillStyle = '#e31937';
    g.beginPath(); g.moveTo(x + 68, y + h * .2); g.lineTo(x + 118, y + h * .38); g.lineTo(x + 102, y + h * .78); g.lineTo(x + 56, y + h * .78); g.closePath(); g.fill();
    word(g, 'SPORTCHEK', cx + 22, cy + 2, h * .52, '#ffffff', { font: 'heavy', it: true, max: w * .72 });
  } else if (name === 'Shoppers Drug Mart') {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, '#d81934'); gr.addColorStop(1, '#b10f26');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    // stylized mortar/heart emblem
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(x + 58, cy - 4, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d81934';
    g.fillRect(x + 55, cy - 11, 6, 14); g.fillRect(x + 51, cy - 7, 14, 6);
    word(g, 'SHOPPERS', cx + 18, cy - 10, h * .44, '#ffffff', { font: 'sans', wt: 900, track: 2, max: w * .72 });
    word(g, 'DRUG MART', cx + 18, cy + 16, h * .2, '#ffe8e8', { font: 'sans', wt: 700, track: 5, max: w * .6 });
  } else if (name === 'TELUS') {
    g.fillStyle = '#f8f7fa'; g.fillRect(x, y, w, h);
    word(g, 'TELUS', cx - 28, cy + 2, h * .58, '#4b286d', { font: 'sans', wt: 800, track: 2, max: w * .62 });
    // green botanical accent bar & dot
    g.fillStyle = '#66cc00';
    g.beginPath(); g.ellipse(cx + 118, cy - 6, 20, 10, -.5, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(cx + 132, cy + 10, 12, 7, .4, 0, Math.PI * 2); g.fill();
  } else if (name === 'Coles') {
    g.fillStyle = '#121316'; g.fillRect(x, y, w, h);
    g.fillStyle = '#c8102e'; g.fillRect(x + 28, y + 10, 10, h - 20);
    word(g, 'COLES', cx + 8, cy + 2, h * .6, '#ffffff', { font: 'serif', wt: 700, track: 8, max: w * .72 });
  } else if (name === 'Ardene') {
    g.fillStyle = '#101012'; g.fillRect(x, y, w, h);
    word(g, 'ARDENE', cx, cy + 2, h * .46, '#ffffff', { font: 'sans', wt: 600, track: 10, max: w * .76 });
  } else if (name === 'EB Games') {
    g.fillStyle = '#121318'; g.fillRect(x, y, w, h);
    g.fillStyle = '#e31937'; g.fillRect(x + 92, y + 10, 92, h - 20);
    word(g, 'EB', x + 138, cy + 2, h * .58, '#ffffff', { font: 'heavy', wt: 900, max: 80 });
    word(g, 'GAMES', cx + 52, cy + 2, h * .52, '#ffffff', { font: 'sans', wt: 900, track: 3, max: w * .52 });
  } else if (name === 'Rogers') {
    g.fillStyle = '#da291c'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 6;
    g.beginPath(); g.arc(x + 116, cy, 17, .6, 5.7); g.stroke();
    g.beginPath(); g.arc(x + 116, cy, 9, .8, 5.5); g.stroke();
    word(g, 'ROGERS', cx + 26, cy + 2, h * .52, '#ffffff', { font: 'sans', wt: 900, track: 2, max: w * .68 });
  } else if (name === 'Dollar Store') {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, '#22803e'); gr.addColorStop(1, '#145828');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = '#ffd200';
    g.beginPath(); g.arc(x + 76, cy, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#145828';
    word(g, '$', x + 76, cy + 1, 24, '#145828', { font: 'heavy' });
    word(g, 'DOLLAR STORE', cx + 22, cy + 2, h * .46, '#ffe14a', { font: 'round', wt: 900, max: w * .72 });
  } else if (name === 'Roots') {
    g.fillStyle = '#382417'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#d4b483'; g.lineWidth = 2; g.strokeRect(x + 18, y + 7, w - 36, h - 14);
    g.fillStyle = '#d4b483';
    g.beginPath(); g.ellipse(x + 124, cy + 2, 18, 12, 0, 0, Math.PI * 2); g.fill();
    word(g, 'Roots', cx + 18, cy + 2, h * .62, '#f5ebd6', { font: 'serif', wt: 700, max: w * .66 });
  } else if (name === 'Urban Planet') {
    g.fillStyle = '#0d0e11'; g.fillRect(x, y, w, h);
    word(g, 'URBAN PLANET', cx, cy + 2, h * .42, '#5ff5d0', { font: 'sans', wt: 800, track: 6, max: w * .84 });
  } else if (name === "Claire's") {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, '#6a2fa0'); gr.addColorStop(1, '#481b72');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    word(g, "claire's", cx, cy + 2, h * .64, '#ffffff', { font: 'round', wt: 800, max: w * .76 });
  } else if (name === 'Peoples Jewellers') {
    g.fillStyle = '#0a1c36'; g.fillRect(x, y, w, h);
    g.fillStyle = '#e8d59c';
    g.beginPath(); g.moveTo(cx, y + 8); g.lineTo(cx + 12, y + 18); g.lineTo(cx, y + 26); g.lineTo(cx - 12, y + 18); g.closePath(); g.fill();
    word(g, 'PEOPLES', cx, cy + 12, h * .38, '#e8d59c', { font: 'serif', wt: 700, track: 7, max: w * .72 });
  } else if (name === 'Mappins') {
    g.fillStyle = '#f5efe2'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#9b7b46'; g.lineWidth = 2; g.strokeRect(x + 20, y + 8, w - 40, h - 16);
    word(g, 'MAPPINS', cx, cy + 2, h * .48, '#2b1e10', { font: 'serif', wt: 700, track: 8, max: w * .76 });
  } else if (name === 'La Senza') {
    g.fillStyle = '#2c0d1c'; g.fillRect(x, y, w, h);
    word(g, 'La Senza', cx, cy + 2, h * .6, '#ffcbd9', { font: 'script', wt: 700, max: w * .76 });
  } else if (name === 'Bell') {
    g.fillStyle = '#00549a'; g.fillRect(x, y, w, h);
    word(g, 'Bell', cx, cy + 2, h * .68, '#ffffff', { font: 'sans', wt: 800, max: w * .6 });
  } else if (name === 'Showcase') {
    g.fillStyle = '#f2b728'; g.fillRect(x, y, w, h);
    word(g, 'SHOWCASE', cx, cy + 2, h * .48, '#171510', { font: 'heavy', wt: 900, track: 3, max: w * .82 });
  } else if (name === 'Tim Hortons') {
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, '#c8102e'); gr.addColorStop(1, '#8e0b20');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    word(g, 'Tim Hortons', cx, cy + 3, h * .58, '#ffffff', { font: 'script', wt: 700, max: w * .84 });
  } else if (name === 'A&W') {
    g.fillStyle = '#f26a21'; g.fillRect(x, y, w, h);
    g.fillStyle = '#5a2d0c';
    g.beginPath(); g.ellipse(cx, cy, 86, h * .42, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff8c3a';
    g.beginPath(); g.ellipse(cx, cy, 78, h * .36, 0, 0, Math.PI * 2); g.fill();
    word(g, 'A&W', cx, cy + 2, h * .54, '#ffffff', { font: 'heavy', stroke: '#5a2d0c', sw: 5, max: 130 });
  } else if (name === 'Subway') {
    g.fillStyle = '#007a3d'; g.fillRect(x, y, w, h);
    word(g, 'SUBWAY', cx, cy + 2, h * .58, '#ffd200', { font: 'heavy', wt: 900, max: w * .82 });
    // directional arrows accent
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(x + 48, cy - 10); g.lineTo(x + 28, cy); g.lineTo(x + 48, cy + 10); g.closePath(); g.fill();
    g.fillStyle = '#ffd200';
    g.beginPath(); g.moveTo(x + w - 48, cy - 10); g.lineTo(x + w - 28, cy); g.lineTo(x + w - 48, cy + 10); g.closePath(); g.fill();
  } else if (name === 'New York Fries') {
    g.fillStyle = '#141518'; g.fillRect(x, y, w, h);
    g.fillStyle = '#ffd200'; g.fillRect(x + 20, y + 6, w - 40, 4); g.fillRect(x + 20, y + h - 10, w - 40, 4);
    word(g, 'NEW YORK FRIES', cx, cy + 2, h * .42, '#ffd200', { font: 'cond', wt: 900, track: 3, max: w * .84 });
  } else if (name === 'Edo Japan') {
    g.fillStyle = '#8d1018'; g.fillRect(x, y, w, h);
    g.fillStyle = '#f2b728';
    g.beginPath(); g.arc(x + 76, cy, 15, 0, Math.PI * 2); g.fill();
    word(g, 'Edo Japan', cx + 16, cy + 2, h * .52, '#ffffff', { font: 'round', wt: 800, max: w * .72 });
  } else if (name === 'Taco Time') {
    g.fillStyle = '#1b4a9a'; g.fillRect(x, y, w, h);
    g.fillStyle = '#f58220';
    g.beginPath(); g.arc(x + 72, cy, 16, 0, Math.PI * 2); g.fill();
    word(g, 'TacoTime', cx + 18, cy + 2, h * .54, '#ffffff', { font: 'round', wt: 900, max: w * .74 });
  } else if (name === 'Thai Express') {
    g.fillStyle = '#c8102e'; g.fillRect(x, y, w, h);
    word(g, 'THAI EXPRESS', cx, cy + 2, h * .44, '#fff2c2', { font: 'sans', wt: 900, track: 4, max: w * .84 });
  } else if (name === 'Cornwall Barber') {
    g.fillStyle = '#f5f1e6'; g.fillRect(x, y, w, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? '#1a4c8a' : '#a3221f';
      g.fillRect(x + 28 + i * 10, y + 8, 7, h - 16);
      g.fillRect(x + w - 65 + i * 10, y + 8, 7, h - 16);
    }
    word(g, 'CORNWALL BARBER', cx, cy + 2, h * .4, '#1b1d20', { font: 'serif', wt: 700, track: 3, max: w * .72 });
  } else if (name === 'Optical') {
    g.fillStyle = '#095f62'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#9ef0e6'; g.lineWidth = 3;
    g.beginPath(); g.arc(x + 92, cy, 13, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(x + 122, cy, 13, 0, Math.PI * 2); g.stroke();
    word(g, 'OPTICAL', cx + 22, cy + 2, h * .5, '#ffffff', { font: 'sans', wt: 700, track: 6, max: w * .68 });
  } else {
    g.fillStyle = fg;
    g.font = `800 ${Math.round(h * .56)}px ${F}`;
    g.fillText(name, cx, cy + 2, w * .9);
  }
  // subtle edge bevel inside backlit box
  g.strokeStyle = 'rgba(0,0,0,.22)';
  g.lineWidth = 2;
  g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  g.restore();
}

// ---------- deep perspective-painted store interior mapping atlas (8 rooms, 512x512 each)
function paintInteriorCell(g, x, y, S, idx) {
  g.save();
  g.beginPath(); g.rect(x, y, S, S); g.clip();
  const themes = [
    { wall: '#e8e0d4', back: '#d4cabd', flr: '#cbbca6', ceil: '#f7f3ec', warm: '#ffe7be', kind: 'wear' },
    { wall: '#282b32', back: '#1b1e24', flr: '#3d3934', ceil: '#1e2026', warm: '#ffdfb0', kind: 'wearD' },
    { wall: '#dfe6ee', back: '#edf2f7', flr: '#d2d6dc', ceil: '#f4f7fa', warm: '#d8f0ff', kind: 'tech' },
    { wall: '#d8cbb8', back: '#bfa98a', flr: '#8c694a', ceil: '#ede5d8', warm: '#ffe0a8', kind: 'books' },
    { wall: '#1a1e30', back: '#111422', flr: '#252936', ceil: '#151828', warm: '#80e8ff', kind: 'games' },
    { wall: '#dce2e6', back: '#20262e', flr: '#9ea5ac', ceil: '#f0f3f5', warm: '#fff2d8', kind: 'sport' },
    { wall: '#f0f5f4', back: '#e2ecea', flr: '#dce2e2', ceil: '#ffffff', warm: '#fff8ec', kind: 'pharm' },
    { wall: '#221824', back: '#150f18', flr: '#2b242c', ceil: '#1a121c', warm: '#ffe4a8', kind: 'jewel' },
  ];
  const T = themes[idx % 8];
  const bx0 = x + S * .18, by0 = y + S * .16, bx1 = x + S * .82, by1 = y + S * .78;
  const bw = bx1 - bx0, bh = by1 - by0;

  // back wall
  g.fillStyle = T.back;
  g.fillRect(bx0, by0, bw, bh);
  // ceiling trapezoid
  g.fillStyle = T.ceil;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + S, y); g.lineTo(bx1, by0); g.lineTo(bx0, by0); g.closePath(); g.fill();
  // ceiling glowing track lights
  g.fillStyle = T.warm;
  for (let i = 0; i < 3; i++) {
    const px = bx0 + bw * (.22 + i * .28);
    g.fillRect(px - 18, by0 - 24, 36, 9);
    g.fillStyle = 'rgba(255,244,214,.28)';
    g.beginPath(); g.moveTo(px - 18, by0 - 15); g.lineTo(px + 18, by0 - 15); g.lineTo(px + 55, by1); g.lineTo(px - 55, by1); g.closePath(); g.fill();
    g.fillStyle = T.warm;
  }
  // floor trapezoid
  const fgr = g.createLinearGradient(0, by1, 0, y + S);
  fgr.addColorStop(0, T.flr); fgr.addColorStop(1, 'rgba(0,0,0,.22)');
  g.fillStyle = fgr;
  g.beginPath(); g.moveTo(x, y + S); g.lineTo(x + S, y + S); g.lineTo(bx1, by1); g.lineTo(bx0, by1); g.closePath(); g.fill();
  // left & right walls
  g.fillStyle = T.wall;
  g.beginPath(); g.moveTo(x, y); g.lineTo(bx0, by0); g.lineTo(bx0, by1); g.lineTo(x, y + S); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x + S, y); g.lineTo(bx1, by0); g.lineTo(bx1, by1); g.lineTo(x + S, y + S); g.closePath(); g.fill();

  const pal = ['#b63b32', '#2f5f8a', '#c99335', '#3b7352', '#5f466e', '#26292e', '#d9d3c8', '#7d4d3a'];
  if (T.kind === 'wear' || T.kind === 'wearD') {
    // back clothing rails & warm wallwash
    g.fillStyle = 'rgba(255,235,195,.22)'; g.fillRect(bx0 + 18, by0 + 14, bw - 36, bh * .7);
    g.fillStyle = '#33363c'; g.fillRect(bx0 + 26, by0 + bh * .34, bw - 52, 5);
    g.fillRect(bx0 + 26, by0 + bh * .68, bw - 52, 5);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = pal[(i + idx * 3) % pal.length];
      g.fillRect(bx0 + 30 + i * 19, by0 + bh * .35, 14, bh * .24 + (i % 3) * 5);
      g.fillStyle = pal[(i + 2 + idx) % pal.length];
      g.fillRect(bx0 + 30 + i * 19, by0 + bh * .69, 14, bh * .22);
    }
    // backlit campaign poster in center
    g.fillStyle = T.kind === 'wearD' ? '#2c3e50' : '#f2ede4';
    g.fillRect(bx0 + bw * .36, by0 + 16, bw * .28, bh * .36);
    g.fillStyle = 'rgba(255,255,255,.15)';
    g.fillRect(bx0 + bw * .4, by0 + 24, bw * .2, bh * .26);
    // side racks perspective
    for (let r = 0; r < 5; r++) {
      g.fillStyle = pal[(r + 1) % pal.length];
      g.fillRect(x + 18 + r * 14, by0 + bh * .42 + r * 6, 12, bh * .4);
      g.fillStyle = pal[(r + 4) % pal.length];
      g.fillRect(x + S - 30 - r * 14, by0 + bh * .42 + r * 6, 12, bh * .4);
    }
  } else if (T.kind === 'tech') {
    // giant bright display screens on back wall
    for (let i = 0; i < 3; i++) {
      const sx = bx0 + 18 + i * 102, sy = by0 + 34;
      g.fillStyle = '#0d1016'; g.fillRect(sx, sy, 88, 66);
      const sg = g.createLinearGradient(sx, sy, sx + 88, sy + 66);
      sg.addColorStop(0, ['#1e40af', '#581c87', '#b91c1c'][i]); sg.addColorStop(1, '#0891b2');
      g.fillStyle = sg; g.fillRect(sx + 4, sy + 4, 80, 58);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(sx + 12, sy + 18, 42, 6); g.fillRect(sx + 12, sy + 30, 28, 4);
    }
    // minimalist display counter with phones
    g.fillStyle = '#e8ecf0'; g.fillRect(bx0 + 22, by1 - 68, bw - 44, 68);
    g.fillStyle = '#8b95a2'; g.fillRect(bx0 + 22, by1 - 72, bw - 44, 5);
    for (let i = 0; i < 8; i++) { g.fillStyle = '#14171c'; g.fillRect(bx0 + 38 + i * 32, by1 - 84, 14, 12); }
  } else if (T.kind === 'books') {
    // warm timber bookshelves packed with spines
    for (let s = 0; s < 5; s++) {
      const sy = by0 + 22 + s * 54;
      g.fillStyle = '#4a311e'; g.fillRect(bx0 + 14, sy + 42, bw - 28, 8);
      for (let i = 0; i < 24; i++) {
        g.fillStyle = pal[(i * 3 + s * 5) % pal.length];
        const hh = 26 + ((i * 7 + s * 3) % 14);
        g.fillRect(bx0 + 18 + i * 12, sy + 42 - hh, 10, hh);
      }
    }
  } else if (T.kind === 'games') {
    // neon strip edge & dark display bays
    g.fillStyle = '#38bdf8'; g.fillRect(bx0 + 8, by0 + 8, bw - 16, 4);
    for (let r = 0; r < 4; r++) {
      const ry = by0 + 34 + r * 62;
      g.fillStyle = '#262b42'; g.fillRect(bx0 + 16, ry + 42, bw - 32, 6);
      for (let i = 0; i < 12; i++) { g.fillStyle = ['#e11d48', '#2563eb', '#10b981', '#f59e0b'][(i + r) % 4]; g.fillRect(bx0 + 22 + i * 24, ry + 8, 18, 32); }
    }
  } else if (T.kind === 'sport') {
    // dark sneaker display wall with illuminated horizontal shelves
    for (let r = 0; r < 4; r++) {
      const ry = by0 + 32 + r * 58;
      g.fillStyle = '#e8edf2'; g.fillRect(bx0 + 20, ry + 28, bw - 40, 4);
      for (let i = 0; i < 6; i++) {
        const sx = bx0 + 28 + i * 48;
        g.fillStyle = pal[(i + r * 2) % pal.length];
        g.fillRect(sx, ry + 12, 34, 14);
        g.fillStyle = '#ffffff'; g.fillRect(sx, ry + 22, 36, 5);
      }
    }
  } else if (T.kind === 'pharm') {
    // crisp backlit pharmacy header & clean bright shelves
    g.fillStyle = '#c8102e'; g.fillRect(bx0 + 14, by0 + 10, bw - 28, 22);
    g.fillStyle = '#ffffff'; g.font = `700 13px ${SANS}`; g.fillText('BEAUTY  ·  WELLNESS  ·  PHARMACY', bx0 + bw / 2, by0 + 22);
    for (let r = 0; r < 5; r++) {
      const ry = by0 + 46 + r * 48;
      g.fillStyle = '#cbd5d6'; g.fillRect(bx0 + 14, ry + 30, bw - 28, 5);
      for (let i = 0; i < 16; i++) { g.fillStyle = ['#ffffff', '#e8a2b0', '#7cc4b6', '#f2b728', '#d4d8dc'][(i + r) % 5]; g.fillRect(bx0 + 18 + i * 18, ry + 8, 13, 22); }
    }
  } else {
    // jewellery boutique: glowing vitrine pedestals on dark velvet
    for (let i = 0; i < 3; i++) {
      const px = bx0 + 36 + i * 98, py = by0 + bh * .48;
      g.fillStyle = 'rgba(255,230,170,.22)'; g.beginPath(); g.arc(px + 28, py + 12, 36, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1d1620'; g.fillRect(px, py + 32, 56, 78);
      g.fillStyle = '#e8d59c'; g.fillRect(px - 2, py + 28, 60, 4);
      g.fillStyle = '#eef8ff'; g.beginPath(); g.arc(px + 28, py + 18, 7, 0, Math.PI * 2); g.fill();
    }
  }

  // soft glass vignette & diagonal reflection streak
  const gr = g.createLinearGradient(x, y, x + S, y + S);
  gr.addColorStop(0, 'rgba(255,255,255,.16)');
  gr.addColorStop(.28, 'rgba(255,255,255,.02)');
  gr.addColorStop(.55, 'rgba(200,225,255,.07)');
  gr.addColorStop(1, 'rgba(0,0,0,.32)');
  g.fillStyle = gr; g.fillRect(x, y, S, S);
  // inner frame AO shadow
  g.fillStyle = 'rgba(0,0,0,.28)';
  g.fillRect(x, y, S, 18); g.fillRect(x, y + S - 16, S, 16);
  g.fillRect(x, y, 12, S); g.fillRect(x + S - 12, y, 12, S);
  g.restore();
}

// ---------- food court digital menu board atlas
const MENU_ITEMS = [
  [['Sev Usal', '$9.00'], ['Extra Tari', '$3.00'], ['Butter Pav', '$2.50'], ['Masala Chaas', '$3.00']],
  [['Double Double', '$2.09'], ['Iced Capp', '$4.19'], ['10 Timbits', '$3.99'], ['Bagel Melt', '$5.49']],
  [['Teen Burger', '$8.49'], ['Mama Burger', '$7.29'], ['Onion Rings', '$4.29'], ['Root Beer', '$2.99']],
  [['Veggie Sub', '$9.99'], ['Teriyaki Sub', '$11.49'], ['BMT Footlong', '$12.29'], ['Fresh Cookies', '$2.49']],
  [['Classic Fries', '$5.49'], ['Poutine', '$8.49'], ['Butter Chick', '$10.99'], ['Fountain Pop', '$2.99']],
  [['Teriyaki Chk', '$11.49'], ['Beef Bowl', '$12.49'], ['Noodle Box', '$10.99'], ['Veggie Roll', '$7.99']],
  [['Crisp Taco', '$3.49'], ['Burrito', '$8.49'], ['Mexi-Fries', '$4.29'], ['Nachos', '$9.99']],
  [['Pad Thai', '$13.49'], ['Green Curry', '$13.99'], ['Pad See Ew', '$13.49'], ['Spring Rolls', '$4.99']],
];

// ---------- shared texture cache (created once, kept across re-entries)
let _TEX = null;
function getMallTex(k) {
  if (_TEX) return _TEX;
  // 1. Polished large-format porcelain tile (albedo + roughness)
  const tile = canvas(512, 512, (g, w) => {
    const N = 4, S = w / N;
    g.fillStyle = '#aba499'; g.fillRect(0, 0, w, w); // subtle grout base
    const tones = ['#dad3c8', '#d4cdc1', '#dfd9ce', '#cfc8bc'];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const tx = c * S, ty = r * S;
      g.fillStyle = tones[(r * 3 + c * 5) % 4];
      g.fillRect(tx + 2, ty + 2, S - 4, S - 4);
      // delicate natural stone veining
      g.strokeStyle = 'rgba(130,120,108,.12)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(tx + 8, ty + ((r * 37 + c * 23) % 90) + 12);
      g.bezierCurveTo(tx + S * .4, ty + S * .3, tx + S * .6, ty + S * .75, tx + S - 8, ty + S * .55);
      g.stroke();
      // subtle mineral fleck
      for (let i = 0; i < 65; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,252,245,.28)' : 'rgba(110,102,92,.14)';
        g.fillRect(tx + 4 + ((i * 73 + c * 19) % (S - 8)), ty + 4 + ((i * 41 + r * 31) % (S - 8)), 2, 2);
      }
    }
  }, k);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;

  const tileRough = canvas(256, 256, (g, w) => {
    const N = 4, S = w / N;
    g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, w); // matte grout
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const v = 42 + ((r * 7 + c * 11) % 18); // glossy polished stone face ~0.16-0.23
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(c * S + 2, r * S + 2, S - 4, S - 4);
    }
  }, 1, true);
  tileRough.wrapS = tileRough.wrapT = THREE.RepeatWrapping;

  // 2. Brand sign atlas (2048 x 1024 -> 2 cols x 16 rows = 32 cells)
  const names = [...SHOPS, ...COURT];
  const signs = canvas(1024, 1024, g => {
    names.forEach(([n, bg, fg], i) => {
      drawMallBrand(g, (i % 2) * 512, (i >> 1) * 64, 512, 64, n, bg, fg);
    });
  }, k);

  // 3. Interior-mapping store window atlas (2048 x 1024 -> 4 cols x 2 rows)
  const interiors = canvas(2048, 1024, g => {
    for (let n = 0; n < 8; n++) paintInteriorCell(g, (n % 4) * 512, (n >> 2) * 512, 512, n);
  }, k);

  // 4. Food court menu board atlas (2048 x 256 -> 8 stalls x 256x256)
  const menus = canvas(2048, 256, g => {
    COURT.forEach(([name, bg], i) => {
      const x = i * 256;
      g.fillStyle = '#14161a'; g.fillRect(x, 0, 256, 256);
      g.fillStyle = bg; g.fillRect(x + 4, 4, 248, 38);
      g.fillStyle = '#ffffff'; g.font = `800 18px ${SANS}`;
      g.fillText(i === 0 ? 'VADODARA SEV USAL' : name.toUpperCase(), x + 128, 24, 232);
      g.textAlign = 'left';
      MENU_ITEMS[i].forEach(([item, price], r) => {
        const iy = 72 + r * 42;
        g.fillStyle = '#22262e'; g.fillRect(x + 12, iy - 14, 232, 32);
        g.fillStyle = '#e8eaee'; g.font = `600 15px ${SANS}`; g.fillText(item, x + 22, iy + 2, 140);
        g.fillStyle = '#ffd24d'; g.font = `800 15px ${SANS}`; g.textAlign = 'right'; g.fillText(price, x + 234, iy + 2);
        g.textAlign = 'left';
      });
      g.textAlign = 'center';
    });
  }, k);

  // 5. Soft contact shadows & floor light spill
  const shadowRect = canvas(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 12, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(18,14,10,.46)');
    gr.addColorStop(.55, 'rgba(18,14,10,.26)');
    gr.addColorStop(1, 'rgba(18,14,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }, 1);

  const spillWarm = canvas(128, 128, (g, w) => {
    const gr = g.createLinearGradient(0, 0, 0, w);
    gr.addColorStop(0, 'rgba(255,232,188,.34)');
    gr.addColorStop(.55, 'rgba(255,232,188,.11)');
    gr.addColorStop(1, 'rgba(255,232,188,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  }, 1);

  // 6. Botanical ficus leaf card (alpha-tested)
  const leafCard = canvas(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    // central twig
    g.strokeStyle = '#4e3b28'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(w / 2, w - 8); g.quadraticCurveTo(w / 2 + 8, w * .55, w / 2 - 4, 24); g.stroke();
    // lush cluster of oval glossy ficus leaves
    const leaves = [
      [128, 42, 0, 26, 42], [92, 66, -.7, 24, 38], [164, 70, .75, 24, 38],
      [64, 106, -1.0, 26, 40], [190, 108, 1.0, 25, 39], [104, 108, -.4, 25, 42],
      [152, 112, .45, 25, 42], [58, 152, -1.15, 24, 38], [198, 152, 1.15, 24, 38],
      [96, 154, -.55, 27, 42], [160, 154, .55, 27, 42], [128, 148, .1, 24, 40],
      [78, 192, -.9, 23, 36], [176, 192, .9, 23, 36], [116, 196, -.3, 24, 38],
      [146, 196, .35, 24, 38], [128, 84, -.1, 22, 34],
    ];
    leaves.forEach(([lx, ly, rot, rx, ry], i) => {
      g.save(); g.translate(lx, ly); g.rotate(rot);
      const gr = g.createLinearGradient(-rx, 0, rx, 0);
      gr.addColorStop(0, i % 2 ? '#23522b' : '#2d6634');
      gr.addColorStop(.5, i % 3 ? '#3b7e40' : '#4a8e46');
      gr.addColorStop(1, '#1d4423');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, -ry); g.bezierCurveTo(rx * 1.2, -ry * .4, rx * 1.1, ry * .5, 0, ry); g.bezierCurveTo(-rx * 1.1, ry * .5, -rx * 1.2, -ry * .4, 0, -ry); g.fill();
      g.strokeStyle = 'rgba(180,220,140,.35)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(0, -ry * .8); g.lineTo(0, ry * .8); g.stroke();
      g.restore();
    });
  }, 1);

  // 7. Evergreen spruce/pine bough card (for Christmas tree & garlands)
  const pineCard = canvas(256, 256, (g, w) => {
    g.clearRect(0, 0, w, w);
    g.strokeStyle = '#3d2a1c'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(w / 2, w - 10); g.lineTo(w / 2, 18); g.stroke();
    for (let i = 0; i < 140; i++) {
      const t = i / 140;
      const y = 26 + t * (w - 48);
      const spread = (1 - t * .32) * (w * .44);
      const side = i % 2 ? 1 : -1;
      const ang = side * (.55 + (i % 7) * .09);
      const len = spread * (.55 + ((i * 17) % 45) / 100);
      g.strokeStyle = i % 4 === 0 ? '#2b5e36' : i % 3 === 0 ? '#1b4728' : '#21522f';
      g.lineWidth = 4.2;
      g.beginPath();
      g.moveTo(w / 2, y);
      g.lineTo(w / 2 + Math.sin(ang) * len, y + Math.cos(ang) * len * .38);
      g.stroke();
    }
  }, 1);

  // 8. Ribbed aluminum escalator step texture
  const escStep = canvas(256, 256, (g, w) => {
    g.fillStyle = '#737a82'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 32; i++) {
      g.fillStyle = i % 2 ? '#525860' : '#9aa2aa';
      g.fillRect(0, i * 8, w, 4);
    }
    // crisp yellow safety demarcation lines on edges & front lip
    g.fillStyle = '#f2c22e';
    g.fillRect(0, 0, 14, w);
    g.fillRect(w - 14, 0, 14, w);
    g.fillRect(0, w - 16, w, 16);
  }, 1);

  // 9. Directory stand map & listing
  const dir = canvas(512, 640, (g, w) => {
    g.fillStyle = '#0e1924'; g.fillRect(0, 0, w, 640);
    g.fillStyle = '#182b3d'; g.fillRect(0, 0, w, 68);
    g.fillStyle = '#ffd76a'; g.font = `800 30px ${F}`; g.fillText('CORNWALL CENTRE · DIRECTORY', w / 2, 34, w - 28);
    // stylized floorplan
    g.fillStyle = '#1a2f42'; g.fillRect(28, 86, w - 56, 118);
    g.strokeStyle = '#6da7cc'; g.lineWidth = 2; g.strokeRect(28, 86, w - 56, 118);
    g.fillStyle = '#2d4d66'; g.fillRect(46, 116, 300, 58); // main promenade
    g.fillStyle = '#c85a32'; g.fillRect(346, 98, 120, 94); // food court
    g.fillStyle = '#ffd76a'; g.fillRect(160, 134, 52, 22); // escalators
    g.fillStyle = '#ffffff'; g.font = `700 13px ${SANS}`;
    g.fillText('ATRIUM', 102, 149); g.fillText('ESC', 186, 149); g.fillText('FOOD COURT', 406, 149);
    g.fillStyle = '#e63946'; g.beginPath(); g.arc(68, 145, 7, 0, 6.29); g.fill();
    g.fillStyle = '#9fe0ff'; g.font = `600 12px ${SANS}`; g.fillText('YOU ARE HERE', 100, 192);
    // store listing
    g.font = `600 20px ${F}`; g.textAlign = 'left'; g.fillStyle = '#eef4ff';
    SHOPS.forEach(([n], i) => {
      g.fillStyle = i < 12 ? '#ffd76a' : '#7fe0b0';
      g.fillText(i < 12 ? 'L1' : 'L2', 24 + (i < 12 ? 0 : 244), 238 + (i % 12) * 30);
      g.fillStyle = '#e8eef5';
      g.fillText(n, 56 + (i < 12 ? 0 : 244), 238 + (i % 12) * 30, 192);
    });
    g.textAlign = 'center';
    g.fillStyle = '#7fe0b0'; g.font = `700 17px ${SANS}`;
    g.fillText('Food Court East End · ફૂડ કોર્ટ પૂર્વ છેડે', w / 2, 616, w - 32);
  }, k);

  // 10. Anchor wing hoarding
  const hoard = canvas(1024, 256, g => {
    const gr = g.createLinearGradient(0, 0, 1024, 256);
    gr.addColorStop(0, '#133240'); gr.addColorStop(1, '#1f4e5f');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#d4a34a'; g.fillRect(0, 232, 1024, 24);
    g.fillStyle = '#ffffff'; g.font = `800 58px ${F}`; g.fillText('કંઈક નવું આવી રહ્યું છે', 512, 82, 940);
    g.fillStyle = '#f2e8cf'; g.font = `700 34px ${F}`; g.fillText('Something new is coming to the former anchor wing', 512, 152, 940);
  }, k);

  // 11. Warm wood-slat cladding (for food court back wall)
  const woodSlat = canvas(256, 256, (g, w) => {
    g.fillStyle = '#241a12'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = ['#8d5c38', '#9e6840', '#7e5030', '#a87248'][i % 4];
      g.fillRect(i * 16 + 2, 0, 12, w);
    }
  }, 1);
  woodSlat.wrapS = woodSlat.wrapT = THREE.RepeatWrapping;
  woodSlat.repeat.set(8, 2);

  _TEX = { tile, tileRough, signs, interiors, menus, shadowRect, spillWarm, leafCard, pineCard, escStep, dir, hoard, woodSlat };
  return _TEX;
}

Inside.prototype.mall = function (o) {
  const G = this.G, I = this, k = LEAN ? .5 : 1, night = this.night;
  const T = getMallTex(k);
  this.w = 70; this.d = 16; this.h = TOP;

  const matte = [], metal = [], wood = [], dark = [], glow = [], glass = [], signs = [], interiors = [], menus = [], shadows = [], spills = [];
  const add = (l, m, shadow, cast = false) => {
    if (!l.length) return;
    const g = mergeGeometries(l);
    l.forEach(q => q.dispose());
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = !!shadow;
    mesh.castShadow = cast;
    this.g.add(mesh);
    this.junk.push(g, m);
    return mesh;
  };
  const cell = i => [(i % 2) * 512, (i >> 1) * 64, 512, 64];
  const intCell = n => [(n % 4) * 512, (n >> 2) * 512, 512, 512];
  const menuCell = i => [i * 256, 0, 256, 256];

  // ---------- skylight daylight & warm shop bounce lighting hook
  const day = clamp(1 - G.sky.U.night.value, 0, 1);
  this.light = (S, scene) => {
    S.cascade.rest();
    S.sun.target.position.set(OX + 6, 0, OZ);
    S.sun.position.set(OX + 12, 22, OZ + 5);
    S.sun.color.set(night ? '#ffe1b5' : '#f4f8ff');
    S.sun.intensity = night ? .5 : 1.35;
    S.hemi.color.set(night ? '#f5d4aa' : '#dceaff');
    S.hemi.groundColor.set('#9c856b');
    S.hemi.intensity = night ? .48 : .68;
    scene.fog.density = 0;
    scene.environmentIntensity = night ? .2 : .32;
  };

  // ---------- floor: polished large-format porcelain tile + grout + border inlays
  T.tile.repeat.set(84 / 4.8, 22 / 4.8);
  T.tileRough.repeat.set(84 / 4.8, 22 / 4.8);
  const floorGeo = new THREE.PlaneGeometry(84, 22).rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({ map: T.tile, roughnessMap: T.tileRough, roughness: 1, metalness: .08 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.x = 7; floor.receiveShadow = true;
  this.g.add(floor); this.junk.push(floorGeo, floorMat);
  // dark stone inlay accent border strips along promenade
  for (const s of [-1, 1]) {
    box(dark, 70, .008, .22, 0, .004, s * 4.95, '#59534b');
    box(dark, 70, .008, .14, 0, .004, s * 3.1, '#8c8378');
  }

  // ---------- outer walls (set back .55m to create real recessed shopfront alcoves!)
  const wall = '#e4ddd2';
  for (const s of [-1, 1]) {
    box(matte, 70, TOP, .25, 0, TOP / 2, s * 8.65, wall);
    box(matte, 14.2, TOP, .25, 42, TOP / 2, s * 11.2, wall);
    box(matte, .25, TOP, 3.2, 35.1, TOP / 2, s * 9.7, wall);
    // soft AO shadow band under L2 balcony overhang & base of shopfronts
    flatQuad(shadows, 70, 2.2, 0, .009, s * 6.9);
  }
  box(matte, .25, TOP, 17.5, -35.15, TOP / 2, 0, wall);

  // warm wood-slat feature wall at the food court east end
  const fcWallGeo = new THREE.PlaneGeometry(22.4, TOP);
  const fcWallMat = new THREE.MeshStandardMaterial({ map: T.woodSlat, roughness: .72, metalness: .05 });
  const fcWall = new THREE.Mesh(fcWallGeo, fcWallMat);
  fcWall.position.set(49.05, TOP / 2, 0); fcWall.rotation.y = -Math.PI / 2; fcWall.receiveShadow = true;
  this.g.add(fcWall); this.junk.push(fcWallGeo, fcWallMat);

  // ---------- vaulted glass skylight & coffered acoustic side ceilings
  for (const s of [-1, 1]) {
    box(matte, 70, .18, 4.9, 0, TOP, s * 5.85, '#eae4d8');
    // warm wood-slat acoustic ceiling band inside the side galleries
    box(wood, 70, .06, 2.4, 0, TOP - .1, s * 6.6, '#9c734c');
  }
  box(matte, 14.2, .18, 22.4, 42, TOP, 0, '#e8e2d6');
  // skylight glowing sky pane (vaulted slightly upward)
  COL.set('#0e1c38').lerp(new THREE.Color('#c6e5ff'), day);
  const skyHex = '#' + COL.getHexString();
  box(glow, 70, .06, 3.6, 0, TOP + 1.25, 0, skyHex);
  for (const s of [-1, 1]) box(glow, 70, .06, 2.2, 0, TOP + .72, s * 2.55, skyHex, 0, 0, -s * .45);
  // arched white-steel skylight trusses & purlins
  for (let x = -34; x <= 34; x += 4) {
    box(metal, .14, .28, 6.8, x, TOP + .14, 0, '#d8dce0');
    for (const s of [-1, 1]) box(metal, .12, .22, 2.8, x, TOP + .62, s * 2.1, '#cfd4da', 0, 0, -s * .45);
  }
  for (const z of [-3.35, -1.6, 0, 1.6, 3.35]) {
    box(metal, 70, .16, .1, 0, z === 0 ? TOP + 1.1 : Math.abs(z) < 2 ? TOP + .92 : TOP + .18, z, '#cbd0d6');
  }
  // instanced recessed ceiling LED downlights
  const puckGeo = new THREE.CylinderGeometry(.14, .14, .03, 10);
  const puckMat = new THREE.MeshBasicMaterial({ color: '#fff3da' });
  const puckPos = [];
  for (let x = -32; x <= 46; x += 5.5) for (const s of [-1, 1]) puckPos.push([x, TOP - .13, s * (x > 35 ? 6.8 : 6.1)]);
  for (let x = 37; x <= 47; x += 3.5) for (const z of [-2.6, 0, 2.6]) puckPos.push([x, TOP - .13, z]);
  const pucks = new THREE.InstancedMesh(puckGeo, puckMat, puckPos.length);
  puckPos.forEach(([px, py, pz], i) => { M4.makeTranslation(px, py, pz); pucks.setMatrixAt(i, M4); });
  pucks.instanceMatrix.needsUpdate = true;
  this.g.add(pucks); this.junk.push(puckGeo, puckMat, pucks);

  // ---------- shopfronts on both levels (REAL recessed depth + raised lit channel signs + 3D displays!)
  const spots = [];
  SHOPS.forEach(([name, bg, , look, kind], i) => {
    const lv = i < 12 ? 0 : 1, side = i % 2 ? -1 : 1, n = (i % 12) >> 1;
    const x = -35 + W2 * (n + .5), y = lv * UP, z = side * 8;
    const face = side > 0 ? Math.PI : 0, out = d => z - side * d;

    // sleek architectural fascia band & pilaster columns
    box(dark, W2 - .46, 1.04, .34, x, y + 3.48, out(.02), '#242529');
    box(matte, .52, UP - .26, .66, x - W2 / 2, y + (UP - .26) / 2, out(.08), '#d6cec0');
    // raised backlit channel sign cabinet proud of fascia
    box(dark, 6.38, .86, .16, x, y + 3.5, out(.2), '#17191d');
    card(signs, cell(i), 1024, 1024, 6.24, .78, x, y + 3.5, out(.29), face);
    // subtle soffit glow bar under fascia
    box(glow, W2 - 1.2, .04, .1, x, y + 2.95, out(.16), '#ffecc4');

    // recessed display alcoves (left & right of doorway)
    for (const q of [-1, 1]) {
      const wx = x + q * 3.15;
      const artIdx = q < 0 ? look : (look + (look < 2 ? 1 - 2 * look : 0));
      // recessed backwall with perspective interior-mapping
      card(interiors, intCell(artIdx), 2048, 1024, 4.15, 2.92, wx, y + 1.46, out(-.42), face);
      // side reveals & ceiling/floor of recess
      box(matte, .08, 2.92, .62, wx - 2.05, y + 1.46, out(-.12), '#2b2d32');
      box(matte, .08, 2.92, .62, wx + 2.05, y + 1.46, out(-.12), '#2b2d32');
      box(glow, 3.8, .05, .14, wx, y + 2.86, out(-.15), '#fff1d0');
      box(dark, 4.2, .16, .68, wx, y + .08, out(-.12), bg === '#ffffff' ? '#2c2f36' : bg);

      // real 3D display props inside the window recess!
      if (look <= 1) {
        // boutique mannequin bust on white plinth
        box(matte, .55, .42, .38, wx + q * .6, y + .21, out(-.18), '#ece7de');
        cyl(matte, .15, .62, wx + q * .6, y + .73, out(-.18), q > 0 ? '#8c3b36' : '#324863', .18, 10);
        cyl(matte, .09, .18, wx + q * .6, y + 1.14, out(-.18), '#d6c6b8', .09, 10);
      } else if (look === 2) {
        // telecom demo counter & upright phone card
        box(matte, 1.4, .88, .35, wx, y + .44, out(-.2), '#eceef0');
        box(glow, .36, .52, .05, wx - .3, y + 1.18, out(-.22), '#7dd3fc');
        box(dark, .4, .56, .04, wx - .3, y + 1.18, out(-.24), '#14171c');
      } else if (look === 7) {
        // jewellery illuminated velvet pedestal
        box(dark, .46, .95, .36, wx, y + .48, out(-.2), '#1a141c');
        box(glow, .34, .06, .24, wx, y + .98, out(-.2), '#ffe8a8');
      } else {
        // retail display table with neat product stacks
        box(wood, 1.5, .66, .36, wx, y + .33, out(-.2), '#8c6642');
        for (let k_ = 0; k_ < 3; k_++) box(matte, .3, .24, .22, wx - .46 + k_ * .46, y + .78, out(-.2), ['#c94a3a', '#356a96', '#d9a441'][k_]);
      }

      // glazing, brushed mullions, transom
      box(glass, 4.1, 2.9, .025, wx, y + 1.45, out(.18), '#cde2ee');
      for (const e of [-2.05, 0, 2.05]) box(metal, .06, 2.96, .09, wx + e, y + 1.48, out(.18), '#9aa1a8');
      box(metal, 4.16, .07, .09, wx, y + 2.94, out(.18), '#9aa1a8');
      // soft warm floor-level light spill onto the mall tile floor
      if (lv === 0) flatQuad(spills, 4.1, 2.1, wx, .011, out(1.2), side > 0 ? Math.PI : 0);
    }

    // openable-looking double glass door frame with stainless pull handles
    box(glass, 1.88, 2.6, .03, x, y + 1.3, out(.12), '#b8d4e4');
    box(dark, 1.9, .32, .12, x, y + 2.78, out(.12), '#26292e');
    for (const q of [-1, 1]) {
      box(metal, .09, 2.96, .13, x + q * .98, y + 1.48, out(.14), '#b8bfc6');
      // stainless steel pull bar
      cyl(metal, .018, .75, x + q * .12, y + 1.15, out(.2), '#d8dee4', .018, 8);
    }
    box(metal, .05, 2.6, .06, x, y + 1.3, out(.13), '#b8bfc6');
    box(metal, 1.9, .12, .05, x, y + .06, out(.13), '#8a9198');
    if (lv === 0) flatQuad(spills, 2.2, 2.6, x, .012, out(1.4), side > 0 ? Math.PI : 0);

    spots.push({ x, z: out(1), lv, name, kind, i, face });
  });

  // ---------- gallery floors (with tile!), edges, glass balustrades, columns
  for (const s of [-1, 1]) {
    const gSlab = new THREE.BoxGeometry(70, .34, 3.05);
    const gMat = new THREE.MeshStandardMaterial({ map: T.tile, roughnessMap: T.tileRough, roughness: 1, metalness: .06 });
    const slab = new THREE.Mesh(gSlab, gMat);
    slab.position.set(0, UP - .17, s * 6.52); slab.receiveShadow = true;
    this.g.add(slab); this.junk.push(gSlab, gMat);
    box(metal, 70, .14, .1, 0, UP - .22, s * 4.98, '#7a8088');
    for (const [a, b] of [[-35, -32], [-29, 6], [9, 35]]) {
      box(glass, b - a, 1.02, .03, (a + b) / 2, UP + .56, s * 5.05, '#c4e0ee');
      box(metal, b - a, .07, .09, (a + b) / 2, UP + 1.09, s * 5.05, '#d4d8dc');
      for (let x = a; x <= b; x += 2.6) box(metal, .05, 1.08, .08, x, UP + .54, s * 5.05, '#9ea4aa');
    }
    for (let i = 1; i < 6; i++) {
      const cx = -35 + W2 * i + .1;
      cyl(metal, .22, UP - .34, cx, (UP - .34) / 2, s * 5.3, '#cfd3d7', .22, 16);
      cyl(dark, .28, .12, cx, .06, s * 5.3, '#484d54', .28, 16);
    }
    box(glass, .03, 1.02, 3, 34.95, UP + .56, s * 6.5, '#c4e0ee');
    box(metal, .09, .07, 3, 34.95, UP + 1.09, s * 6.5, '#d4d8dc');
  }
  for (const [x0, gaps] of [[-32, []], [-29, []], [6, [[1, 2.8], [-2.8, -1]]], [9, [[-1.3, 1.3]]]]) {
    let z = -5.05;
    for (const [a, b] of [...gaps.slice().sort((p, q) => p[0] - q[0]), [5.05, 5.05]]) {
      if (a - z > .1) {
        box(glass, .03, 1.02, a - z, x0, UP + .56, (a + z) / 2, '#c4e0ee');
        box(metal, .09, .07, a - z, x0, UP + 1.09, (a + z) / 2, '#d4d8dc');
      }
      z = b;
    }
  }
  for (const x of [-30.5, 7.5]) box(matte, 3, .34, 10, x, UP - .17, 0, '#d6cfc4');

  // ---------- detailed escalators (ribbed aluminum steps, black rubber handrail, glass sides, comb plates, LED strip)
  const slope = Math.atan2(UP, 11), run = Math.hypot(UP, 11);
  for (const [z0, z1] of [[1, 2.8], [-2.8, -1]]) {
    const mid = (z0 + z1) / 2;
    // truss belly & soffit
    box(dark, run, .44, z1 - z0, .5, UP / 2 - .36, mid, '#3a4048', 0, slope);
    // comb plates flush at both landings
    box(metal, .55, .025, z1 - z0 + .06, -5.2, .006, mid, '#9aa2aa');
    box(metal, .55, .025, z1 - z0 + .06, 6.2, UP + .006, mid, '#9aa2aa');
    for (const z of [z0 + .08, z1 - .08]) {
      // glass balustrade
      box(glass, run, .86, .04, .5, UP / 2 + .46, z, '#b8d8e8', 0, slope);
      // black rubber moving handrail + rounded newels
      box(dark, run + .5, .09, .14, .5, UP / 2 + .92, z, '#16181c', 0, slope);
      cyl(dark, .09, .14, -5.15, .92, z, '#16181c', .09, 12, Math.PI / 2);
      cyl(dark, .09, .14, 6.15, UP + .92, z, '#16181c', .09, 12, Math.PI / 2);
      // brushed steel skirt panel & glowing green/amber safety strip
      box(metal, run, .34, .12, .5, UP / 2 - .04, z, '#adb4bc', 0, slope);
      box(glow, run, .035, .03, .5, UP / 2 + .06, z + (z > mid ? -.07 : .07), z0 > 0 ? '#7fe0a0' : '#ffcf70', 0, slope);
    }
  }
  // central staircase
  for (let i = 0; i < 24; i++) {
    const h = UP * (1 - (i + .5) / 24);
    box(matte, 11 / 24 + .03, .16, 2.6, 9 + (i + .5) / 24 * 11, h - .1, 0, i % 2 ? '#b8b0a2' : '#c6beb0');
    box(dark, .04, .025, 2.6, 9 + i / 24 * 11, h - .015, 0, '#44484e');
  }
  for (const z of [-1.34, 1.34]) {
    const s = Math.atan2(-UP, 11);
    box(glass, run, .9, .04, 14.5, UP / 2 + .5, z, '#bfe0ec', 0, s);
    box(metal, run, .08, .1, 14.5, UP / 2 + .98, z, '#d4d8dc', 0, s);
    box(dark, run, .32, .12, 14.5, UP / 2 - .15, z, '#6b655c', 0, s);
  }

  // ---------- planters with slatted wood benches + alpha-tested leaf-card ficus trees
  const leafGeo = new THREE.PlaneGeometry(1.1, 1.1);
  const leafMat = new THREE.MeshStandardMaterial({ map: T.leafCard, alphaTest: .42, side: THREE.DoubleSide, roughness: .72 });
  const leafPos = [];

  for (const [x, z] of PLANTERS) {
    // stone/terrazzo curb, dark coping rim, potting soil
    box(matte, 1.72, .56, 1.72, x, .28, z, '#a89f92');
    box(dark, 1.82, .08, 1.82, x, .58, z, '#5a554e');
    box(dark, 1.56, .04, 1.56, x, .63, z, '#36271c');
    // baked soft contact shadow under planter & bench
    flatQuad(shadows, 3.3, 3.6, x, .009, z);
    // wrap-around slatted cedar wood benches with steel support legs
    for (const s of [-1, 1]) {
      const bz = z + s * 1.08;
      for (const sl of [-.15, -.05, .05, .15]) box(wood, 1.74, .05, .08, x, .46, bz + sl, '#a56e3e');
      for (const lx of [-.68, .68]) box(dark, .06, .45, .36, x + lx, .225, bz, '#22252a');
    }
    // multi-stem curved ficus trunk & branches
    cyl(wood, .08, .9, x, 1.05, z, '#523a27', .06, 10);
    for (let b = 0; b < 4; b++) {
      const a = b * 1.57 + (x % 3) * .4;
      cyl(wood, .045, .85, x + Math.cos(a) * .22, 1.55, z + Math.sin(a) * .22, '#4a3423', .022, 7, Math.sin(a) * .45, -Math.cos(a) * .45);
    }
    // lush crossed leaf-card cluster coordinates
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996 + x * .13;
      const r = .15 + ((i * 7) % 10) / 10 * .78;
      const ly = 1.65 + ((i * 11) % 10) / 10 * 1.25;
      leafPos.push([x + Math.cos(a) * r, ly, z + Math.sin(a) * r, a, (i % 3 - 1) * .35, .72 + ((i * 5) % 5) * .09, i]);
    }
  }
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafPos.length);
  leafPos.forEach(([lx, ly, lz, ry, rx, sc, i], idx) => {
    Q.setFromEuler(E.set(rx, ry, 0, 'YXZ'));
    M4.compose(V.set(lx, ly, lz), Q, SV.set(sc, sc, sc));
    leaves.setMatrixAt(idx, M4);
    leaves.setColorAt(idx, COL.set(i % 3 === 0 ? '#d8e8c8' : i % 2 === 0 ? '#c4e0bc' : '#eaf2d8'));
  });
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  this.g.add(leaves); this.junk.push(leafGeo, leafMat, leaves);

  // ---------- centerpiece atrium Christmas tree + festive garlands!
  const [tx, tz] = TREE_POS;
  // octagonal curb, red skirt, contact shadow
  cyl(dark, 1.35, .18, tx, .09, tz, '#4a433b', 1.35, 8);
  cyl(matte, 1.15, .04, tx, .19, tz, '#8f1d24', 1.1, 16);
  flatQuad(shadows, 4.2, 4.2, tx, .009, tz);
  cyl(wood, .14, 4.8, tx, 2.55, tz, '#3f2b1c', .05, 8);
  // wrapped gift boxes around tree base
  const gifts = [
    [-.65, .4, .45, .36, .4, '#b81d2c', '#f2c94c'], [.62, .45, .48, .28, .36, '#1f5e3b', '#e5e5e5'],
    [.2, -.72, .52, .38, .44, '#d9a441', '#8f1d24'], [-.55, -.58, .38, .32, .34, '#2b4c7e', '#f2c94c'],
  ];
  gifts.forEach(([gx, gz, gw, gh, gd, bc, rc]) => {
    box(matte, gw, gh, gd, tx + gx, .2 + gh / 2, tz + gz, bc, gx * .5);
    box(glow, gw + .01, gh + .01, .04, tx + gx, .2 + gh / 2, tz + gz, rc, gx * .5);
  });
  // alpha-tested layered pine bough cards
  const pineGeo = new THREE.PlaneGeometry(1.15, 1.05);
  const pineMat = new THREE.MeshStandardMaterial({ map: T.pineCard, alphaTest: .35, side: THREE.DoubleSide, roughness: .82 });
  const pineList = [];
  const tiers = 9;
  for (let t_ = 0; t_ < tiers; t_++) {
    const f = t_ / (tiers - 1);
    const y = .75 + f * 4.25;
    const rad = 1.45 * (1 - f * .82);
    const cnt = Math.max(5, Math.round(14 - f * 9));
    for (let j = 0; j < cnt; j++) {
      const a = j / cnt * Math.PI * 2 + t_ * .45;
      pineList.push([tx + Math.cos(a) * rad * .55, y, tz + Math.sin(a) * rad * .55, a + Math.PI / 2, .55 + f * .25, 1.25 - f * .58]);
    }
  }
  // continuous draped evergreen garlands along L2 balcony handrails (no floating vertical triangles!)
  const garlandPts = [];
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-29, 6], [9, 34]]) {
      for (let x = a; x < b; x += 4.5) {
        const x1 = Math.min(b, x + 4.5);
        const sag = [];
        for (let i = 0; i <= 6; i++) {
          const u = i / 6, gx = x + (x1 - x) * u, gy = UP + .98 - Math.sin(u * Math.PI) * .28;
          sag.push(new THREE.Vector3(gx, gy, s * 4.94));
        }
        const curve = new THREE.CatmullRomCurve3(sag);
        const tg = new THREE.TubeGeometry(curve, 10, .09, 6, false);
        garlandPts.push(paint(tg, '#1f4d2c'));
      }
    }
  }
  add(garlandPts, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), false);
  const pines = new THREE.InstancedMesh(pineGeo, pineMat, pineList.length);
  pineList.forEach(([px, py, pz, ry, rx, sc], i) => {
    Q.setFromEuler(E.set(rx, ry, 0, 'YXZ'));
    M4.compose(V.set(px, py, pz), Q, SV.set(sc, sc, sc));
    pines.setMatrixAt(i, M4);
  });
  pines.instanceMatrix.needsUpdate = true;
  this.g.add(pines); this.junk.push(pineGeo, pineMat, pines);

  // twinkling fairy lights & ornaments on Christmas tree + garlands
  const orbGeo = new THREE.SphereGeometry(.055, 8, 6);
  const orbMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const orbData = [];
  for (let i = 0; i < 64; i++) {
    const f = i / 64;
    const y = .75 + f * 4.35;
    const rad = 1.48 * (1 - f * .84);
    const a = i * 2.39996;
    orbData.push([tx + Math.cos(a) * rad, y, tz + Math.sin(a) * rad, i % 4 === 0 ? '#ffd24d' : i % 4 === 1 ? '#e63946' : i % 4 === 2 ? '#fff4d4' : '#d4dde8']);
  }
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-29, 6], [9, 34]]) {
      for (let x = a; x < b; x += 4.5) {
        const x1 = Math.min(b, x + 4.5);
        for (const u of [.25, .5, .75]) {
          orbData.push([x + (x1 - x) * u, UP + .92 - Math.sin(u * Math.PI) * .28, s * 4.84, u === .5 ? '#e63946' : '#ffd97a']);
        }
      }
    }
  }
  const orbs = new THREE.InstancedMesh(orbGeo, orbMat, orbData.length);
  orbData.forEach(([ox_, oy_, oz_, c], i) => {
    M4.makeTranslation(ox_, oy_, oz_);
    orbs.setMatrixAt(i, M4);
    orbs.setColorAt(i, COL.set(c));
  });
  orbs.instanceMatrix.needsUpdate = true;
  if (orbs.instanceColor) orbs.instanceColor.needsUpdate = true;
  this.g.add(orbs); this.junk.push(orbGeo, orbMat, orbs);
  // glowing star topper
  box(glow, .36, .36, .08, tx, 5.45, tz, '#ffe27a', 0, Math.PI / 4);
  box(glow, .36, .36, .08, tx, 5.45, tz, '#ffe27a', Math.PI / 2, Math.PI / 4);

  // ---------- detailed kiosks, recycling bins & digital directory
  // 1. Phone Case & Accessories Kiosk (-16, 0)
  const [kx, kz] = KIOSK_PHONE;
  flatQuad(shadows, 4.4, 3.0, kx, .009, kz);
  box(dark, 3.2, .96, 1.9, kx, .48, kz, '#1c2430');
  box(glow, 3.24, .05, 1.94, kx, .09, kz, '#9ad8ff'); // LED kick strip
  box(matte, 3.36, .08, 2.08, kx, 1.0, kz, '#f0ece4'); // quartz counter
  // glass vitrine top cases
  box(glass, 2.8, .3, 1.4, kx, 1.19, kz, '#cfe4ee');
  // central pegboard display rack with neat colorful phone cases
  box(dark, 2.5, .75, .14, kx, 1.45, kz, '#2a3038');
  for (let i = 0; i < 8; i++) for (let r = 0; r < 2; r++) {
    box(matte, .15, .26, .04, kx - 1.05 + i * .3, 1.3 + r * .33, kz + .09, ['#d9443a', '#2f7fc1', '#f0b429', '#3f9b5b', '#7b3f98', '#e87d2f'][(i + r * 2) % 6]);
    box(matte, .15, .26, .04, kx - 1.05 + i * .3, 1.3 + r * .33, kz - .09, ['#22262b', '#e3d5c5', '#3b82f6', '#ec4899'][(i + r) % 4]);
  }
  // sleek suspended canopy with glowing header
  box(dark, 3.4, .22, 2.15, kx, 2.75, kz, '#1f2937');
  box(glow, 3.1, .04, 1.85, kx, 2.63, kz, '#fff1d0');
  for (const q of [-1.45, 1.45]) for (const s of [-.85, .85]) cyl(metal, .035, 1.72, kx + q, 1.86, kz + s, '#8a929a', .035, 8);

  // 2. Pretzel & Coffee Kiosk (25.2, 0)
  const [px, pz] = KIOSK_PRETZEL;
  flatQuad(shadows, 4.0, 2.8, px, .009, pz);
  box(wood, 2.8, .98, 1.75, px, .49, pz, '#8f5f37');
  box(matte, 2.94, .08, 1.9, px, 1.02, pz, '#efe9df');
  box(glass, 1.2, .42, .65, px - .55, 1.27, pz + .42, '#d6ebf5'); // pastry case
  box(dark, .42, .52, .38, px + .85, 1.32, pz, '#23262b'); // coffee machine
  box(wood, 3.0, .24, 1.95, px, 2.72, pz, '#3b281a');
  box(glow, 2.7, .04, 1.6, px, 2.59, pz, '#ffdfa0');
  for (const q of [-1.25, 1.25]) for (const s of [-.75, .75]) cyl(dark, .035, 1.68, px + q, 1.84, pz + s, '#2b2d30', .035, 8);

  // 3. Digital Mall Map / Directory Kiosk (31.2, 0)
  const [dx, dz] = DIR_POS;
  flatQuad(shadows, 1.8, 2.6, dx, .009, dz);
  box(dark, .32, 2.26, 1.86, dx, 1.2, dz, '#1f252c');
  box(metal, .38, .14, 2.0, dx, .07, dz, '#6b727a');
  for (const s of [-1, 1]) this.pic(1.66, 2.08, T.dir, dx + s * .17, 1.24, dz, s > 0 ? Math.PI / 2 : -Math.PI / 2, .45);

  // 4. Dual Recycling / Litter Bins
  for (const [bx, bz] of BINS) {
    box(wood, .44, .78, .44, bx, .39, bz, '#7d5331');
    box(metal, .48, .08, .48, bx, .82, bz, '#a0a6ac');
    box(dark, .3, .14, .16, bx, .87, bz, '#181a1d');
    flatQuad(shadows, .85, .85, bx, .009, bz);
  }

  // ---------- closed anchor wing hoarding at the west end
  this.pic(11, 2.75, T.hoard, -35, UP + 2, 0, Math.PI / 2, .12);
  for (const z of [-4.6, 4.6]) this.pic(6, 1.5, T.hoard, -35, 1.7, z, Math.PI / 2, .12);
  box(dark, .14, 3.05, 3.4, -35.05, 1.52, 0, '#2a333c');
  box(glow, .06, 2.65, 2.8, -35, 1.35, 0, day > .5 ? '#d6ecff' : '#1b2742');
  for (const z of [-1.4, 0, 1.4]) box(metal, .14, 2.75, .08, -34.96, 1.38, z, '#8a9097');

  // ---------- food court overhaul (east end)
  box(wood, 1.05, 1.0, 22, 46.8, .5, 0, '#6e4526');
  box(matte, 1.22, .08, 22.1, 46.75, 1.04, 0, '#ece4d6');
  box(glass, .04, .34, 21.8, 46.22, 1.24, 0, '#cfe4ee'); // sneeze guard
  box(dark, .5, .85, 22, 48.65, 3.65, 0, '#1e1916');
  box(dark, .16, .62, 22, 46.28, 2.98, 0, '#222428');
  flatQuad(shadows, 2.8, 22.2, 45.8, .009, 0);
  COURT.forEach(([name], i) => {
    const z = -9.6 + i * 2.75;
    // raised stall sign on soffit
    card(signs, cell(24 + i), 1024, 1024, 2.6, .42, 46.18, 2.98, z, -Math.PI / 2);
    // real themed digital menu board raised cleanly above the soffit bar!
    card(menus, menuCell(i), 2048, 256, 2.45, 1.05, 48.35, 3.88, z, -Math.PI / 2);
    box(dark, .08, 2.6, .12, 46.36, 2.6, z - 1.37, '#222428');
    box(metal, .5, .42, .72, 48.35, 1.22, z - .5, '#adb4bc');
    box(dark, .28, .18, .26, 46.68, 1.18, z + .68, '#1a1d22');
    box(glow, .55, .05, 2.1, 47.35, 2.65, z, '#ffdfa4');
  });
  // round cafe pedestal tables + ergonomic curved chairs + contact shadows
  for (const [x, z] of TABLES) {
    cyl(wood, .58, .055, x, .76, z, '#c4a682', .58, 16);
    cyl(dark, .055, .74, x, .37, z, '#2c3036');
    cyl(dark, .32, .035, x, .018, z, '#2c3036', .32, 12);
    flatQuad(shadows, 2.2, 2.2, x, .009, z);
    for (const s of [-1, 1]) {
      const chC = (x + z) % 2 ? '#b85a32' : '#3a424c';
      box(matte, .42, .055, .42, x, .46, z + s * .85, chC);
      box(matte, .42, .38, .05, x, .68, z + s * 1.04, chC, 0, 0, s * .1);
      cyl(dark, .025, .44, x - .14, .22, z + s * .72, '#2a2d32', .025, 6);
      cyl(dark, .025, .44, x + .14, .22, z + s * .72, '#2a2d32', .025, 6);
      cyl(dark, .025, .44, x - .14, .22, z + s * .98, '#2a2d32', .025, 6);
      cyl(dark, .025, .44, x + .14, .22, z + s * .98, '#2a2d32', .025, 6);
    }
  }

  // ---------- flush merged geometry groups
  add(matte, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 }), true);
  add(wood, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .04 }), true);
  add(dark, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35 }), true);
  add(metal, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .72 }), true);
  add(glow, new THREE.MeshBasicMaterial({ vertexColors: true }));
  add(signs, new THREE.MeshBasicMaterial({ map: T.signs }));
  add(interiors, new THREE.MeshBasicMaterial({ map: T.interiors }));
  add(menus, new THREE.MeshBasicMaterial({ map: T.menus }));
  add(glass, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .04, metalness: .32, transparent: true, opacity: .16, depthWrite: false }));
  add(shadows, new THREE.MeshBasicMaterial({ map: T.shadowRect, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  add(spills, new THREE.MeshBasicMaterial({ map: T.spillWarm, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));

  // ---------- moving ribbed escalator steps (InstancedMesh)
  const sg = new THREE.BoxGeometry(.55, .18, 1.56);
  const sm = new THREE.MeshStandardMaterial({ map: T.escStep, roughness: .38, metalness: .55 });
  const N = 22, steps = new THREE.InstancedMesh(sg, sm, N * 2);
  steps.frustumCulled = false;
  this.g.add(steps); this.junk.push(sg, sm, steps);

  // ---------- real point lights at real heights
  for (const x of [-26, -10, 6, 22]) {
    this.lamp(x, 3.5, 0, '#fff0d4', 16, 18);
    this.lamp(x + 8, 8.6, 0, day > .4 ? '#dcebff' : '#ffe0b0', 14, 18);
  }
  this.lamp(42, 4.2, 0, '#ffd8a4', 20, 18);

  // outer wall collision segments
  const W = G.walls, P = [[-35, -8.2], [35, -8.2], [35, -11.1], [49, -11.1], [49, 11.1], [35, 11.1], [35, 8.2], [-35, 8.2]];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length]; this.seg.push(W.add(OX + a[0], OZ + a[1], OX + b[0], OZ + b[1], 12)); });

  // ---------- spawn, camera clipping, interaction spots
  const at = o.at || [-32.6, 0, 0]; let fy = at[2] || 0, ox = at[0], oz = at[1];
  this.floorY = fy; this.onRamp = false;
  this.start = [at[0], at[1], o.at ? Math.atan2(0, -at[1]) : Math.PI / 2];
  this.camClip = (fx, fz, dx, dz, maxD, ty) => {
    let best = maxD;
    for (let i = 1; i <= 6; i++) {
      const dist = maxD * i / 6, wx = fx + dx * dist - OX, wz = fz + dz * dist - OZ;
      if (wx < -34.6 || wx > 48.6 || Math.abs(wz) > (wx > 35.2 ? 10.6 : 7.6)) { best = Math.min(best, dist); break; }
      if (ty > .2 && ty < 2.4) for (const ob of OBST) {
        if (ob[3] - ob[2] > 10) continue;
        if (wx > ob[0] - .15 && wx < ob[1] + .15 && wz > ob[2] - .15 && wz < ob[3] + .15) { best = Math.min(best, dist); break; }
      }
    }
    return best;
  };

  const spot = (x, z, lv, r, label, act) => { this.spot(x, z, r, 'E', label, act); this.st.at(-1).lv = lv * UP; };
  spot(-33.8, 0, 0, 1.3, X('બહાર જાવ', 'Leave the mall'), () => G.leave());
  for (const s of spots) {
    if (!s.kind) {
      spot(s.x, s.z, s.lv, 1.5, X(`${s.name} જુઓ`, `Window shop at ${s.name}`), () => {
        G.life.s.mood = Math.min(100, G.life.s.mood + 2);
        G.hud.note(X('ભાવ જોઈને બસ જોઈ લીધું!', 'Saw the price tag. Just looking!'), 'ok');
      });
      continue;
    }
    spot(s.x, s.z, s.lv, 1.5, X(`${s.name}માં જાવ`, `Enter ${s.name}`), () => G.fade(async () => {
      const back = { ...o, at: [s.x, s.z, s.lv * UP] }, shop = { name: s.name, kind: s.kind, seed: 300 + s.i * 41, door: { yaw: o.door?.yaw ?? o.yaw ?? 0 }, hall: { x: OX + s.x, y: s.lv * UP, z: OZ + s.z, yaw: Math.atan2(0, -s.z) } }, I = await inStages(G, s.kind, shop);
      if (G.inside !== this) return I?.dispose();
      G.enterNow(s.kind, shop, I);
      if (G.inside) G.inside.after = () => G.enterNow('mall', back); await I?.finish();
    }));
  }

  const keeper = (x, z, yaw, seed, lv = 0) => { const n = this.person(x, z, yaw, { seed, y: lv }); n.lv = lv; return n; };
  COURT.forEach(([name, , , kind = 'food'], i) => {
    const z = -9.6 + i * 2.75, open = !LEAN || i % 2 === 0;
    const p = open ? keeper(47.9, z, -Math.PI / 2, 500 + i * 17) : keeper.last;
    if (open) keeper.last = p;
    const shop = { name, kind, seed: 40 + i };
    spot(45.6, z, 0, 1.3, X(`${name}: ઓર્ડર`, `Order at ${i ? name : 'Vadodara Sev Usal'}`), () => i ? G.lifeui.counter(shop, p) : G.lifeui.menu(X(name, 'Vadodara Sev Usal'), G.hud.t(X('તીખું કે વધારે તીખું?', 'Spicy, or very spicy?'), ' · '), USAL.map(it => ({ t: it, r: '$' + it.c, on: () => G.lifeui.use(it, p, name) }))));
  });

  // ---------- real avatars replacing capsules completely! (natural roaming + stop/look + seated shoppers)
  const guard = G.takeChar('constable', 7); G.scene.add(guard.group);
  const walkers = [{ c: guard, x: -24, z: 5.8, lv: 0, dir: 1, yaw: Math.PI / 2, targetYaw: Math.PI / 2, v: 1.05, wait: 0 }];
  const lanes = [[0, 6.2], [0, -6.2], [0, 5.5], [0, -5.5], [UP, 6.3], [UP, -6.3]];
  const shopCount = LEAN ? 6 : 12;
  for (let i = 0; i < shopCount; i++) {
    const [lv, z] = lanes[i % lanes.length];
    const dir = i % 2 ? 1 : -1;
    const c = G.takeChar(null, 800 + i * 37);
    G.scene.add(c.group);
    walkers.push({
      c, x: -30 + (i * 19 % 60), z: z + ((i % 3) - 1) * .28, lv,
      dir, yaw: dir * Math.PI / 2, targetYaw: dir * Math.PI / 2,
      v: .75 + (i % 4) * .16, wait: (i % 3) * 1.4,
    });
  }
  // seated shoppers at food court tables (y = 0.46 sits cleanly on chair seat!)
  const sitters = [[38.2, -3.8 + .84, Math.PI, 911], [42.0, 0 - .84, 0, 947]];
  if (!LEAN) sitters.push([38.2, 3.8 - .84, 0, 977], [42.0, 7.5 + .84, Math.PI, 991]);
  sitters.forEach(([sx, sz, syaw, seed]) => {
    const n = keeper(sx, sz, syaw, seed, .46);
    n.st = 'sit';
  });

  const stop = music(G);
  this.end = () => {
    stop?.();
    for (const w of walkers) { G.scene.remove(w.c.group); w.c.group.position.y = 0; G.giveChar(w.c); }
  };

  let t = 0;
  const lamps = this.lights;
  const tick = dt => {
    const P = G.player; t += dt;
    let x = P.x - OX, z = P.z - OZ; if (fy < .85) { slideRound(x, z); x = SLID[0]; z = SLID[1]; }
    let h = floorAt(x, z, fy);
    if (h === null) {
      if ((h = floorAt(x, oz, fy)) !== null) z = oz;
      else if ((h = floorAt(ox, z, fy)) !== null) x = ox;
      else { x = ox; z = oz; h = fy; }
    }
    // escalators carry whoever stands on them smoothly, keeping idle pose when not walking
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
    // building stays fixed at y = 0; player, camera, lamps, walkers, clerks, spots use real height
    I.g.position.y = 0; I.h = TOP;

    for (let i = 0; i < N * 2; i++) {
      const down = i >= N;
      const u = ((i % N) / N + (down ? -1 : 1) * t * .85 / 11 % 1 + 1) % 1;
      M4.makeTranslation(-5 + u * 11, u * UP - .12, down ? -1.9 : 1.9);
      steps.setMatrixAt(i, M4);
    }
    steps.instanceMatrix.needsUpdate = true;

    // smart natural walker roaming: stop & look at shops, smooth turning, avoid player & each other
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      if (w.wait > 0) {
        w.wait -= dt;
        // smoothly face nearest shopfront while window shopping
        w.targetYaw = w.z > 0 ? 0 : Math.PI;
        w.yaw += angd(w.yaw, w.targetYaw) * Math.min(1, dt * 3.5);
        w.c.group.position.set(OX + w.x, w.lv, OZ + w.z);
        w.c.group.rotation.set(0, w.yaw, 0);
        w.c.update(dt, { speed: 0, state: 'idle' });
        continue;
      }
      // gentle pause near shops occasionally (except guard)
      if (i > 0 && Math.random() < dt * .045 && Math.abs(w.x) < 29) {
        w.wait = 2.4 + Math.random() * 2.8;
        continue;
      }
      let vx = w.dir * w.v, vz = 0;
      // avoid walking through the player
      if (Math.abs(w.lv - fy) < 1.2) {
        const pdx = w.x - x, pdz = w.z - z, pd = Math.hypot(pdx, pdz);
        if (pd < 1.15 && pd > .01) {
          vx += pdx / pd * .8;
          vz += pdz / pd * 1.1;
        }
      }
      // separate from nearby walkers on same level
      for (let j = 0; j < walkers.length; j++) {
        if (i === j || Math.abs(walkers[j].lv - w.lv) > 1) continue;
        const dx_ = w.x - walkers[j].x, dz_ = w.z - walkers[j].z, d_ = Math.hypot(dx_, dz_);
        if (d_ < .9 && d_ > .01) {
          vx += dx_ / d_ * .55;
          vz += dz_ / d_ * .65;
        }
      }
      w.x += vx * dt;
      w.z = clamp(w.z + vz * dt, w.lv > 1 ? -7.2 : -7.1, w.lv > 1 ? 7.2 : 7.1);
      if (w.lv > 1) {
        if (w.z > 0) w.z = clamp(w.z, 5.5, 7.2); else w.z = clamp(w.z, -7.2, -5.5);
      } else {
        if (w.z > 0) w.z = clamp(w.z, 5.05, 7.1); else w.z = clamp(w.z, -7.1, -5.05);
      }
      if (w.x > 33) w.dir = -1; else if (w.x < -33) w.dir = 1;
      w.targetYaw = Math.atan2(vx, vz);
      w.yaw += angd(w.yaw, w.targetYaw) * Math.min(1, dt * 5);
      w.c.group.position.set(OX + w.x, w.lv, OZ + w.z);
      w.c.group.rotation.set(0, w.yaw, 0);
      w.c.update(dt, { speed: Math.hypot(vx, vz), state: 'walk' });
    }
    for (const n of I.npc) n.c.group.position.y = n.lv || 0;
    const L = G.pl, n = Math.min(L.length, lamps.length);
    for (let i = 0; i < n; i++) L[i].position.y = lamps[Math.floor(i * lamps.length / n)][1];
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
  this.pic(2.6, .56, canvas(768, 165, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 768, 165); saskTel(g, 384, 82, 690); }, LEAN ? .5 : 1), -2.5, .56, -.82, 0, .25);
  const gm = new THREE.MeshStandardMaterial({ color: '#bfe0ee', roughness: .04, metalness: .2, transparent: true, opacity: .18, depthWrite: false }); this.junk.push(gm);
  for (const [bw, bd, x, z] of [[4.6, .05, -6.6, 1], [.05, 1.6, -4.3, 1.8], [.05, 1.6, -4.3, 5]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 2.8, bd), gm); m.position.set(x, 1.4, z); this.g.add(m); this.junk.push(m.geometry); this.hard(x, z, Math.max(bw, .15), Math.max(bd, .15)); this.box(Math.max(bw, .06), .07, Math.max(bd, .06), this.mat('#444c55', .4, .6), x, 2.8, z, 0, 0); }
  this.table(-6.8, 3.5, 2.6, 1.2, '#e3dccf'); for (const x of [-7.6, -6]) { this.chair(x, 2.5, 0, navy); this.chair(x, 4.5, Math.PI, navy); }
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
      if (f) { const tx = f.nz, tz = -f.nx; this.signs.push({ text: 'stWhite', x: f.mx + f.nx * 3.2, y: 4.62, z: f.mz + f.nz * 3.2, nx: f.nx, nz: f.nz, w: 5.6, h: 1.12, box: '#ffffff', two: 1 }, { text: 'stWhite', x: f.mx + f.nx * 5.2 + tx * 13, y: 1.25, z: f.mz + f.nz * 5.2 + tz * 13, nx: f.nx, nz: f.nz, w: 4.5, h: .9, box: '#ffffff', foot: 1, two: 1 }); }
    }
    const ex = find('SaskTel');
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
      if (!s.box) continue;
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
