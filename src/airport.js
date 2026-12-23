// Regina Airport (YQR), Garba Air cabin, arrivals halls and Flights phone app.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Inside, OX, OZ } from './inside.js';
import { sampleEdge } from './world.js';
import { X } from './lifeui.js';
import { money } from './life.js';
import { esc } from './hud.js';
import { clamp, pick } from './actors.js';

const AIRLINE = X('ગરબા એર', 'Garba Air');
const REBOOK_FEE = 25;
const HEAVY_FEE = 35;

export const DESTS = [
  { id: 'vadodara', code: 'BDQ', flight: 'GA 108', gate: 'G1', econ: 420, biz: 980, freq: 60, off: 10, hrs: 16.5, gu: 'વડોદરા', en: 'Vadodara', c: '#b8421b', sky: ['#f2a65a', '#f9d8a7', '#a85a32'] },
  { id: 'toronto', code: 'YYZ', flight: 'GA 204', gate: 'G2', econ: 180, biz: 420, freq: 45, off: 5, hrs: 3.5, gu: 'ટોરોન્ટો', en: 'Toronto', c: '#1c3e66', sky: ['#6ba3d6', '#cfe3f5', '#52657a'] },
  { id: 'calgary', code: 'YYC', flight: 'GA 302', gate: 'G3', econ: 110, biz: 260, freq: 30, off: 15, hrs: 1.5, gu: 'કેલ્ગરી', en: 'Calgary', c: '#8c2d2d', sky: ['#7ab0e0', '#e4eef8', '#7d8a96'] },
  { id: 'vancouver', code: 'YVR', flight: 'GA 410', gate: 'G4', econ: 165, biz: 390, freq: 50, off: 22, hrs: 2.5, gu: 'વેન્કુવર', en: 'Vancouver', c: '#1b5e4f', sky: ['#688d9c', '#c3d5db', '#345e53'] },
  { id: 'saskatoon', code: 'YXE', flight: 'GA 506', gate: 'G5', econ: 75, biz: 165, freq: 35, off: 8, hrs: 0.8, gu: 'સસ્કેટૂન', en: 'Saskatoon', c: '#2a5c6b', sky: ['#8bbde3', '#eef4f8', '#c8c4b0'] },
  { id: 'scenic', code: 'YQR', flight: 'GA 007', gate: 'G6', econ: 55, biz: 120, freq: 30, off: 0, hrs: 0.5, gu: 'રેજાઈના ઉપર લટાર', en: 'Scenic over Regina', c: '#d17b1f', sky: ['#80b9eb', '#e8f4fc', '#f2f5f7'], scenic: true },
];
const BAGS = [
  { id: 0, kg: 7, fee: 0, gu: 'હેન્ડ બેગ (૭ કિલો)', en: 'Carry-on (7 kg)' },
  { id: 1, kg: 18, fee: 0, gu: 'સામાન્ય બેગ (૧૮ કિલો)', en: 'Standard bag (18 kg)' },
  { id: 2, kg: 28, fee: HEAVY_FEE, gu: 'ભારે બેગ (૨૮ કિલો · ખાખરા!)', en: 'Heavy bag (28 kg · khakhra!)' },
];
const CHAI_MENU = [
  { ...X('મસાલા ચા', 'Masala chai'), c: 4, w: 45, e: 12, m: 6 },
  { ...X('ગરમ સમોસું', 'Hot samosa'), c: 5, h: 26, w: 18, m: 4 },
  { ...X('મેથી ખાખરા પેકેટ', 'Methi khakhra pack'), c: 6, h: 22, m: 6 },
  { ...X('ખમણ ઢોકળા પ્લેટ', 'Khaman dhokla plate'), c: 9, h: 42, m: 10 },
  { ...X('એરપોર્ટ કોફી', 'Airport coffee'), c: 4, e: 18, w: 30 },
];
const DUTY_MENU = [
  { ...X('મેપલ સિરપ', 'Maple syrup'), c: 18, m: 10 },
  { ...X('ગરબા એર મિની પ્લેન', 'Garba Air mini plane'), c: 22, m: 14 },
  { ...X('ટ્રાવેલ નેક પિલો', 'Travel neck pillow'), c: 14, e: 20, m: 6 },
  { ...X('વડોદરા મીઠાઈ બોક્સ', 'Vadodara mithai box'), c: 20, h: 28, m: 14 },
  { ...X('સસ્કેચવન સ્કાર્ફ', 'Saskatchewan scarf'), c: 24, w: 50, m: 8 },
];

const destBy = id => DESTS.find(d => d.id === id) || DESTS[0];
const fmtClock = min => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const nowMin = G => Math.floor((G.life.s.d || 0) * 1440 + (G.sky?.time || 10) * 60);
const nextDep = (d, now, extra = 0) => {
  const base = Math.ceil((now + extra - d.off) / d.freq) * d.freq + d.off;
  return Math.max(now + 4, base);
};
const pickSeat = (cls, pref) => {
  const row = cls === 'biz' ? (1 + Math.floor(Math.random() * 2)) : (3 + Math.floor(Math.random() * 4));
  const col = pref === 'aisle' ? (Math.random() < .5 ? 'B' : 'C') : (Math.random() < .5 ? 'A' : 'D');
  return `${row}${col}`;
};
const seatCoords = seat => {
  const row = clamp((parseInt(seat, 10) || 3) - 1, 0, 5);
  const col = (seat || 'A').slice(-1);
  const x = col === 'A' ? -1.45 : col === 'B' ? -.82 : col === 'C' ? .82 : 1.45;
  const mateX = col === 'A' ? -.82 : col === 'B' ? -1.45 : col === 'C' ? 1.45 : .82;
  return { row, col, x, mateX, z: -4.2 + row * 1.5 };
};
const mkCanvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.min(512, w);
  c.height = Math.min(512, h);
  return c;
};
const mkTex = (w, h, fn) => {
  const c = mkCanvas(w, h);
  fn(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const signTex = (lines, bg, fg, w = 512, h = 160) => mkTex(w, h, (g, W, H) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach(([t, sz, wt = 700, col], i) => {
    g.font = `${wt} ${sz}px "Hind Vadodara","Baloo Bhai 2",sans-serif`;
    if (col) g.fillStyle = col;
    const m = g.measureText(t).width;
    g.save();
    g.translate(W / 2, H * (i + 1) / (lines.length + 1));
    if (m > W - 28) g.scale((W - 28) / m, 1);
    g.fillText(t, 0, 0);
    g.restore();
    g.fillStyle = fg;
  });
});

// Simple drawn posters (all <= 512 px)
const drawApron = (g, w, h, night) => {
  const q = g.createLinearGradient(0, 0, 0, h);
  if (night) { q.addColorStop(0, '#0a1428'); q.addColorStop(.62, '#1d2d4a'); q.addColorStop(1, '#313946'); }
  else { q.addColorStop(0, '#6fb1e6'); q.addColorStop(.62, '#d9ebf7'); q.addColorStop(1, '#e8ecee'); }
  g.fillStyle = q; g.fillRect(0, 0, w, h);
  // Runway tarmac
  g.fillStyle = night ? '#1b2029' : '#677079';
  g.fillRect(0, h * .68, w, h * .32);
  g.fillStyle = '#f2c14e';
  for (let x = 20; x < w; x += 56) g.fillRect(x, h * .82, 28, 4);
  // Garba Air plane silhouette
  g.fillStyle = '#f8f9fa';
  g.beginPath(); g.ellipse(w * .55, h * .57, 74, 15, -.03, 0, 7); g.fill();
  g.fillStyle = '#0f5c6e';
  g.fillRect(w * .42, h * .56, 128, 7);
  g.fillStyle = '#e07b1a';
  g.beginPath(); g.moveTo(w * .39, h * .55); g.lineTo(w * .34, h * .36); g.lineTo(w * .42, h * .36); g.lineTo(w * .45, h * .55); g.fill();
  g.fillStyle = '#1b354d';
  for (let i = 0; i < 9; i++) g.fillRect(w * .44 + i * 13, h * .53, 6, 4);
  // Runway lights
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 ? '#ffe082' : '#80e5ff';
    g.beginPath(); g.arc(28 + i * 50, h * .72, night ? 3.5 : 2, 0, 7); g.fill();
  }
};
const drawCityPoster = (id) => mkTex(512, 256, (g, w, h) => {
  const d = destBy(id);
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, d.sky[0]); q.addColorStop(.7, d.sky[1]); q.addColorStop(1, d.sky[2]);
  g.fillStyle = q; g.fillRect(0, 0, w, h);
  if (id === 'vadodara') {
    // Sunset sun & simple Laxmi Vilas Palace silhouette
    g.fillStyle = '#ffd166'; g.beginPath(); g.arc(w * .8, h * .28, 28, 0, 7); g.fill();
    g.fillStyle = '#a84426';
    g.fillRect(88, 126, 336, 94);
    g.fillRect(150, 96, 212, 34);
    // Central dome & side chhatris
    g.fillStyle = '#c85a32';
    g.beginPath(); g.arc(256, 96, 42, Math.PI, 0); g.fill();
    g.beginPath(); g.arc(124, 126, 22, Math.PI, 0); g.fill();
    g.beginPath(); g.arc(388, 126, 22, Math.PI, 0); g.fill();
    g.fillStyle = '#732914';
    g.fillRect(249, 40, 14, 18); g.fillRect(119, 96, 10, 12); g.fillRect(383, 96, 10, 12);
    // Arches
    g.fillStyle = '#2d1a14';
    for (let x = 114; x < 395; x += 34) {
      g.beginPath(); g.arc(x + 11, 178, 11, Math.PI, 0); g.fill();
      g.fillRect(x, 178, 22, 42);
    }
    g.fillStyle = '#4e7a3b'; g.fillRect(0, 212, w, 44);
    g.fillStyle = '#fff5e0'; g.font = '700 22px "Hind Vadodara",sans-serif'; g.textAlign = 'center';
    g.fillText('લક્ષ્મી વિલાસ પેલેસ · Laxmi Vilas Palace', w / 2, 240);
  } else if (id === 'toronto') {
    // CN Tower & skyline
    g.fillStyle = '#1f2f46';
    [[60, 140, 42], [112, 112, 38], [160, 150, 48], [290, 130, 50], [350, 96, 44], [404, 145, 52]].forEach(([x, y, bw]) => g.fillRect(x, y, bw, 220 - y));
    g.fillStyle = '#334d6e'; g.fillRect(248, 36, 12, 184);
    g.fillStyle = '#e6eef7'; g.beginPath(); g.ellipse(254, 88, 28, 10, 0, 0, 7); g.fill();
    g.fillRect(252, 14, 4, 24);
    g.fillStyle = '#12314f'; g.fillRect(0, 216, w, 40);
    g.fillStyle = '#fff'; g.font = '700 22px "Hind Vadodara",sans-serif'; g.textAlign = 'center';
    g.fillText('ટોરોન્ટો · CN Tower Skyline', w / 2, 242);
  } else if (id === 'calgary') {
    // Rockies + cowboy sun
    g.fillStyle = '#4c6278';
    [[0, 180, 120, 68, 220, 180], [90, 190, 225, 54, 360, 190], [260, 190, 390, 70, 520, 190]].forEach(([a, b, c, d1, e, f]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d1); g.lineTo(e, f); g.fill(); });
    g.fillStyle = '#f5f8fa';
    [[120, 68, 92, 112, 148, 112], [225, 54, 190, 108, 260, 108], [390, 70, 355, 118, 425, 118]].forEach(([a, b, c, d1, e, f]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d1); g.lineTo(e, f); g.fill(); });
    g.fillStyle = '#8c2d2d'; g.fillRect(0, 206, w, 50);
    g.fillStyle = '#fff'; g.font = '700 22px "Hind Vadodara",sans-serif'; g.textAlign = 'center';
    g.fillText('કેલ્ગરી · Rockies & Stampede', w / 2, 238);
  } else if (id === 'vancouver') {
    // Ocean, bridge, evergreens
    g.fillStyle = '#2d4a53';
    g.beginPath(); g.moveTo(0, 170); g.lineTo(140, 74); g.lineTo(290, 160); g.lineTo(430, 82); g.lineTo(520, 170); g.fill();
    g.fillStyle = '#236477'; g.fillRect(0, 168, w, 88);
    g.strokeStyle = '#dde7ea'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(80, 168); g.quadraticCurveTo(256, 98, 432, 168); g.stroke();
    g.fillStyle = '#cfdadd'; g.fillRect(156, 116, 10, 56); g.fillRect(346, 116, 10, 56);
    g.fillStyle = '#fff'; g.font = '700 22px "Hind Vadodara",sans-serif'; g.textAlign = 'center';
    g.fillText('વેન્કુવર · Mountains & Ocean', w / 2, 238);
  } else {
    // Saskatoon bridge & wheat
    g.fillStyle = '#3a6f82'; g.fillRect(0, 166, w, 50);
    g.fillStyle = '#d4c8b8';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(92 + i * 108, 170, 44, Math.PI, 0); g.fill(); }
    g.fillStyle = '#e0b84c'; g.fillRect(0, 210, w, 46);
    g.fillStyle = '#1b3640'; g.font = '700 22px "Hind Vadodara",sans-serif'; g.textAlign = 'center';
    g.fillText('સસ્કેટૂન · City of Bridges', w / 2, 240);
  }
});

// Draws the cabin window view for phase t in [0, 1] (0 = runway, 0.5 = clouds, 1 = arrival)
const drawCabinWin = (g, w, h, d, t) => {
  const alt = Math.sin(clamp(t, 0, 1) * Math.PI); // 0 ground -> 1 cruise -> 0 ground
  const q = g.createLinearGradient(0, 0, 0, h);
  if (alt > .35) {
    q.addColorStop(0, '#1e63b0'); q.addColorStop(.58, '#7ab8ed'); q.addColorStop(1, '#e8f4fc');
  } else if (t < .5) {
    q.addColorStop(0, '#72aee0'); q.addColorStop(.68, '#d9ebf8'); q.addColorStop(1, '#eef2f4');
  } else {
    q.addColorStop(0, d.sky[0]); q.addColorStop(.65, d.sky[1]); q.addColorStop(1, d.sky[2]);
  }
  g.fillStyle = q; g.fillRect(0, 0, w, h);
  // Sun
  g.fillStyle = 'rgba(255,244,200,.9)';
  g.beginPath(); g.arc(w * .78, h * (.25 + (1 - alt) * .12), 20, 0, 7); g.fill();
  // Ground / runway layer
  if (alt < .65) {
    const gy = h * (.66 + alt * .52);
    g.fillStyle = t < .5 ? '#cfd8dc' : d.id === 'vadodara' ? '#c89b6e' : d.id === 'vancouver' ? '#3d6e5c' : '#d5d9c6';
    g.fillRect(0, gy, w, h);
    if (t < .5) {
      g.fillStyle = '#5c6670'; g.fillRect(0, gy + 14, w, 26);
      g.fillStyle = '#f2c14e';
      for (let x = ((t * 900) % 60) - 60; x < w; x += 60) g.fillRect(x, gy + 26, 28, 3);
    } else if (d.id === 'vadodara') {
      g.fillStyle = '#b45a36';
      for (let i = 0; i < 8; i++) g.fillRect(30 + i * 62, gy - 12, 26, 18);
    } else {
      g.fillStyle = '#47596b';
      for (let i = 0; i < 9; i++) g.fillRect(24 + i * 54, gy - 10 - (i % 3) * 10, 24, 24);
    }
  }
  // Fluffy drifting clouds
  const drift = (t * 260) % (w + 180);
  g.fillStyle = `rgba(255,255,255,${.4 + alt * .5})`;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 115 - drift) % (w + 180) + (w + 180)) % (w + 180) - 90;
    const cy = h * (.5 + (i % 3) * .12 + (1 - alt) * .25);
    g.beginPath(); g.ellipse(cx, cy, 48 + (i % 2) * 18, 16 + (i % 2) * 6, 0, 0, 7); g.fill();
  }
  // Wingtip hint on lower edge
  g.fillStyle = '#dce2e7';
  g.beginPath(); g.moveTo(0, h); g.lineTo(w * .35, h * .78); g.lineTo(w * .45, h * .8); g.lineTo(w * .14, h); g.fill();
  g.fillStyle = '#e07b1a';
  g.fillRect(w * .35, h * .77, 14, 6);
};

// Draws the live departure board canvas
const drawBoard = (g, w, h, G, pass, now) => {
  g.fillStyle = '#0d1824'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#14344d'; g.fillRect(0, 0, w, 38);
  g.fillStyle = '#ffd166'; g.font = '700 20px "Hind Vadodara",sans-serif'; g.textAlign = 'left';
  g.fillText('✈  ગરબા એર · YQR DEPARTURES', 16, 25);
  g.textAlign = 'right'; g.fillStyle = '#cfe8f5'; g.font = '600 16px "Hind Vadodara",sans-serif';
  g.fillText(fmtClock(now), w - 16, 25);
  DESTS.forEach((d, i) => {
    const y = 62 + i * 31;
    const mine = pass && pass.to === d.id && !pass.ret;
    const dep = mine ? pass.dep : nextDep(d, now);
    const diff = dep - now;
    const st = mine && pass.boarded ? 'BOARDED' : mine && diff < -8 ? 'MISSED' : diff <= 12 ? 'BOARDING' : 'ON TIME';
    const col = st === 'BOARDING' ? '#5ef28d' : st === 'MISSED' ? '#ff7b72' : '#ffd166';
    if (mine) { g.fillStyle = '#1f4260'; g.fillRect(8, y - 19, w - 16, 27); }
    g.textAlign = 'left';
    g.fillStyle = '#9fe0ff'; g.font = '700 15px monospace'; g.fillText(d.flight, 16, y);
    g.fillStyle = '#fff'; g.font = '600 15px "Hind Vadodara",sans-serif'; g.fillText(`${d.code}  ${d.en}`, 88, y);
    g.fillStyle = '#cfe0eb'; g.font = '600 14px monospace'; g.fillText(d.gate, 300, y);
    g.fillText(fmtClock(dep), 344, y);
    g.textAlign = 'right'; g.fillStyle = col; g.font = '700 13px monospace'; g.fillText(st, w - 16, y);
  });
};

// Build reusable outdoor terminal entrance model
function makeTerminalFront() {
  const g = new THREE.Group();
  const junk = [];
  const add = (geo, mat, x, y, z, ry = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = shadow; m.receiveShadow = true;
    g.add(m); junk.push(geo, mat);
    return m;
  };
  const steel = new THREE.MeshStandardMaterial({ color: '#cfd8de', roughness: .35, metalness: .65 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1b2c3b', roughness: .5, metalness: .4 });
  const teal = new THREE.MeshStandardMaterial({ color: '#0f5c6e', roughness: .4, metalness: .2 });
  const saff = new THREE.MeshStandardMaterial({ color: '#e07b1a', roughness: .45 });
  const glass = new THREE.MeshStandardMaterial({ color: '#7db7d9', roughness: .08, metalness: .25, transparent: true, opacity: .78 });
  const glow = new THREE.MeshBasicMaterial({ color: '#fff0cc' });
  junk.push(steel, dark, teal, saff, glass, glow);

  const box = (w, h, d, m, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, .03), m);
    mesh.position.set(x, y + h / 2, z); mesh.rotation.y = ry;
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh); junk.push(mesh.geometry);
    return mesh;
  };
  // Main terminal glass facade box
  box(13.5, 5.2, 4.4, dark, 0, 0, -2.6);
  box(13.9, .45, 4.8, teal, 0, 5.1, -2.5);
  box(14.1, .16, 5.0, saff, 0, 5.55, -2.45);
  // Wide blue glass wall & warm lobby backing
  add(new THREE.PlaneGeometry(12.2, 3.8), glow, 0, 2.2, -.45, 0, false);
  add(new THREE.PlaneGeometry(12.6, 4.2), glass, 0, 2.2, -.35, 0, false);
  // Mullions & sliding doors
  for (let i = -3; i <= 3; i++) box(.14, 4.4, .18, steel, i * 2, 0, -.32);
  box(2.8, 2.7, .12, steel, 0, 0, -.26);
  const doorM = new THREE.MeshStandardMaterial({ color: '#274f6b', roughness: .08, metalness: .35 });
  add(new THREE.PlaneGeometry(2.3, 2.45), doorM, 0, 1.25, -.18, 0, false);
  // Canopy awning out front
  box(9.6, .28, 3.2, teal, 0, 3.5, 1.15);
  box(9.8, .08, 3.3, saff, 0, 3.78, 1.15);
  for (const x of [-4.1, 4.1]) box(.2, 3.5, .2, steel, x, 0, 2.4);
  // Bollards
  for (const x of [-3.2, -1.8, 1.8, 3.2]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .1, .85, 10), steel);
    c.position.set(x, .42, 2.95); c.castShadow = true; g.add(c); junk.push(c.geometry);
  }
  // Main bilingual sign
  const st = signTex([['રેજાઈના એરપોર્ટ · YQR', 48, 800, '#ffd166'], ['GARBA AIR · REGINA TERMINAL', 28, 700, '#ffffff']], '#0f364a', '#ffffff', 512, 128);
  const sm = new THREE.MeshStandardMaterial({ map: st, roughness: .4, emissive: '#ffd166', emissiveMap: st, emissiveIntensity: .35 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.65), sm);
  sign.position.set(0, 4.55, 2.78);
  g.add(sign); junk.push(st, sm, sign.geometry);
  // Side tower fin
  box(1.4, 7.6, 1.4, steel, 6.2, 0, -3.1);
  box(1.9, .9, 1.9, teal, 6.2, 7.5, -3.1);
  box(1.6, .5, 1.6, glass, 6.2, 6.9, -3.1);
  g.userData.dispose = () => {
    for (const j of junk) j.dispose?.();
    junk.length = 0;
  };
  return g;
}

// Keep I.from pointing at the outdoor entrance when moving between linked interiors
function safeFrom(I, ent) {
  let v = { x: ent.x, z: ent.z, yaw: ent.yaw };
  Object.defineProperty(I, 'from', {
    get: () => v,
    set: p => { if (p && Math.hypot(p.x - OX, p.z - OZ) > 500) v = p; },
    configurable: true,
  });
}

// ---------- Boarding pass HTML helper (no side accent borders!)
function passCardHtml(b, p, now) {
  const d = destBy(p.to);
  const diff = p.dep - now;
  const st = p.boarded ? X('બોર્ડ થઈ ગયા', 'Boarded')
    : diff < -8 ? X('ફ્લાઇટ ચૂકાઈ', 'Missed')
    : diff <= 12 ? X('બોર્ડિંગ ચાલુ!', 'Boarding now!')
    : p.securityDone ? X('ગેટ પર રાહ જોવો', 'At gate')
    : p.checkedIn ? X('સિક્યુરિટી બાકી', 'Security next')
    : X('ચેક-ઇન બાકી', 'Check-in next');
  return `<div class="hero" style="border:1px solid rgba(128,128,128,.28)">
    <small>${b(AIRLINE)} · ${esc(p.flight)} · ${b(st)}</small>
    <b>YQR → ${esc(p.code)} · ${b(d)}</b>
    <p>${esc(p.name)} · ${b(p.cls === 'biz' ? X('બિઝનેસ', 'Business') : X('ઇકોનોમી', 'Economy'))}</p>
    <div class="tags">
      <span>${b(X('સીટ', 'Seat'))} ${esc(p.seat)}</span>
      <span>${b(X('ગેટ', 'Gate'))} ${esc(p.gate)}</span>
      <span>${fmtClock(p.dep)}</span>
      <span>${BAGS[p.bag || 0].kg} kg</span>
    </div>
  </div>`;
}

// ============================================================
// INTERIORS on Inside.prototype
// ============================================================

Inside.prototype.airport = function () {
  const G = this.G, A = G.airport, S = A.s;
  safeFrom(this, A.ent);
  if (S.pass?.boarded) { S.pass.boarded = false; S.pass.inFlight = false; G.persist(); }
  const w = 24, d = 18, h = 4.6;
  this.start = [0, d / 2 - 1.5, Math.PI];
  this.room(w, d, { wall: '#eef3f6', accent: '#12465e', floor: 'tile', h, trim: '#d1dce3', wins: [] });
  this.panels(4, 3, 18);
  this.lamp(0, 4.1, 0, '#fff7e6', 20, 16);
  this.lamp(-7.5, 3.8, 3, '#dff4ff', 14, 12);
  this.lamp(7.5, 3.8, 2, '#ffe9c6', 14, 12);

  // North apron windows with aircraft silhouette
  const apTex = mkTex(512, 224, (g, cw, ch) => drawApron(g, cw, ch, this.night));
  this.pic(6.2, 2.5, apTex, -6.2, 2.2, -d / 2 + .04, 0, this.night ? .65 : .95);
  this.pic(6.2, 2.5, apTex, 6.2, 2.2, -d / 2 + .04, 0, this.night ? .65 : .95);
  // Subtle frames around apron windows
  const F = this.mat('#cbd5dc', .4, .4);
  for (const wx of [-6.2, 6.2]) {
    this.box(6.4, .12, .08, F, wx, 3.45, -d / 2 + .05, 0, 0);
    this.box(6.4, .12, .08, F, wx, .92, -d / 2 + .05, 0, 0);
  }

  // Live Departure Board in center north wall
  const bCanvas = mkCanvas(512, 256);
  const bCtx = bCanvas.getContext('2d');
  drawBoard(bCtx, bCanvas.width, bCanvas.height, G, S.pass, nowMin(G));
  const bTex = new THREE.CanvasTexture(bCanvas);
  bTex.colorSpace = THREE.SRGBColorSpace;
  bTex.anisotropy = 4;
  this.screen(5.6, 2.6, bTex, 0, 2.65, -d / 2 + .08, 0);
  this.pic(6.8, .72, signTex([['રેજાઈના એરપોર્ટ · YQR', 46, 800, '#ffd166'], ['ગરબા એર · GARBA AIR', 28, 600, '#e3f2fa']], '#0f364a', '#ffffff', 512, 112), 0, 4.18, -d / 2 + .06, 0, .2);
  this.spot(0, -d / 2 + 2.2, 1.8, 'E', X('ફ્લાઇટ બોર્ડ જુઓ', 'Check departure board'), () => A.openBoard());

  // ---- WEST: Booking & Check-In desks
  this.counter(-7.2, 3.2, 6.8, '#0f5c6e', '#f4f1ea');
  this.till(-9.0, 3.2);
  this.till(-5.4, 3.2);
  this.pic(5.8, .72, signTex([['બુકિંગ · ચેક-ઇન', 46, 800, '#ffd166'], ['BOOKING & CHECK-IN', 26, 700, '#fff']], '#0f4759', '#fff', 512, 112), -7.2, 2.75, 2.85, 0, .25);
  // Luggage scale box
  this.box(1.1, .1, .8, this.mat('#3a454f', .5, .5), -5.4, 0, 4.3);
  this.box(.26, .35, .14, this.mat('#e07b1a', .5), -5.4, .1, 4.3);
  const clerk1 = this.person(-8.8, 2.2, 0, { seed: 211, name: 'Booking' });
  const clerk2 = this.person(-5.4, 2.2, 0, { seed: 224, name: 'Check-In' });
  this.spot(-8.8, 4.25, 1.5, 'E', X('ટિકિટ બુકિંગ કાઉન્ટર', 'Booking counter'), () => A.openBooking(clerk1));
  this.spot(-5.4, 4.25, 1.5, 'E', X('ચેક-ઇન કાઉન્ટર', 'Check-in counter'), () => A.openCheckIn(clerk2));

  // ---- CENTER: Security Checkpoint
  const SMat = this.mat('#32414f', .45, .5), AMat = this.mat('#d9e3e8', .4, .3);
  // X-ray belt tunnel (left of walkthrough arch)
  this.box(1.15, .85, 3.2, SMat, -1.7, 0, .6, 0, .03);
  this.box(1.18, .62, 1.1, this.mat('#1a242e', .4, .6), -1.7, .85, .6, 0, .02);
  this.hard(-1.7, .6, 1.25, 3.2);
  // Tray stack
  this.box(.5, .28, .38, this.mat('#e0a02a', .5), -1.7, .85, 1.9, 0, .02);
  // Walk-through metal detector arch (open in middle)
  this.box(.18, 2.35, .65, AMat, .25, 0, .6, 0, .02);
  this.box(.18, 2.35, .65, AMat, 1.45, 0, .6, 0, .02);
  this.box(1.4, .22, .68, this.mat('#0f5c6e', .4), .85, 2.25, .6, 0, .02);
  this.box(.18, .08, .12, this.mat('#48e05a', 1, 0, 1.5), .85, 2.32, .92, 0, .01);
  this.pic(4.0, .66, signTex([['સિક્યુરિટી તપાસ · SECURITY', 38, 800, '#ffd166'], ['ટ્રેમાં ફોન, બેલ્ટ અને લેપટોપ મૂકો', 24, 600, '#fff']], '#1f2d3b', '#fff', 512, 112), -.3, 3.25, -.4, 0, .2);
  // Queue stanchions
  for (const [qx, qz] of [[-1.6, 3.4], [0, 3.4], [1.6, 3.4]]) {
    this.cyl(.13, .03, this.mat('#c9a24a', .3, .9), qx, 0, qz);
    this.cyl(.025, .92, this.mat('#c9a24a', .3, .9), qx, 0, qz);
  }
  this.box(3.2, .05, .03, this.mat('#8d123f', .8), 0, .82, 3.4, 0, .01);
  const officer = this.person(2.1, .9, -1.2, { who: 'constable', seed: 303, name: 'Officer' });
  this.spot(-1.7, 2.45, 1.4, 'E', X('સિક્યુરિટી ટ્રેમાં સામાન મૂકો', 'Put items in security tray'), () => A.openTray(officer));
  this.spot(.85, 1.65, 1.5, 'E', X('સિક્યુરિટી ગેટમાંથી જાઓ', 'Pass through security'), () => A.openScanner(officer));

  // ---- EAST: Chai & Snack Stall + Duty-Free Shelf
  this.counter(7.4, 3.6, 4.4, '#8d2f35', '#f3e7d3');
  this.till(8.4, 3.6);
  this.pic(4.2, .68, signTex([['ચા અને નાસ્તો સ્ટોલ', 46, 800, '#ffd166'], ['CHAI & SNACKS', 26, 700, '#fff']], '#6e1f27', '#fff', 512, 112), 7.4, 2.75, 3.25, 0, .25);
  const chaiGuy = this.person(7.2, 2.65, 0, { seed: 412 });
  this.spot(7.2, 4.65, 1.5, 'E', X('ચા અને નાસ્તો', 'Chai & snack stall'), () => A.openStall(X('ચા અને નાસ્તો', 'Chai & snacks'), CHAI_MENU, chaiGuy));

  this.shelf(9.4, -1.2, 4.2, -Math.PI / 2, 19, ['#c8553d', '#f0b429', '#1f6f8b', '#4d8b55', '#e8dfd1']);
  this.pic(3.4, .58, signTex([['ડ્યૂટી-ફ્રી શોપ · DUTY-FREE', 36, 800, '#ffd166']], '#1b354d', '#fff', 512, 96), 11.9, 2.65, -1.2, -Math.PI / 2, .2);
  this.spot(8.35, -1.2, 1.6, 'E', X('ડ્યૂટી-ફ્રી ખરીદી', 'Duty-free shelf'), () => A.openStall(X('ડ્યૂટી-ફ્રી', 'Duty-free'), DUTY_MENU));

  // ---- NORTH: Gate Seating & Boarding Desk
  for (const gx of [-5.8, -3.4, -1.0]) {
    for (const gz of [-4.4, -2.8]) {
      this.chair(gx, gz, Math.PI, '#295470');
      this.chair(gx + .58, gz, Math.PI, '#295470');
    }
  }
  this.person(-5.8, -4.38, Math.PI, { seed: 501, st: 'sit', y: .46 });
  this.person(-3.4 + .58, -2.78, Math.PI, { seed: 508, st: 'sit', y: .46 });
  this.person(-1.0, -4.38, Math.PI, { seed: 515, st: 'sit', y: .46 });
  this.spot(-3.1, -3.6, 1.8, 'E', X('ગેટ પર બેસો / રાહ જુઓ', 'Wait at the gate'), () => A.openWait());

  // Gate desk
  this.counter(5.2, -5.6, 3.2, '#143b52', '#eef2f5');
  const gateClerk = this.person(5.2, -6.5, 0, { seed: 602 });
  const gateSign = signTex([['બોર્ડિંગ ગેટ · GATE', 44, 800, '#5ef28d'], ['PASS SCAN HERE', 26, 700, '#fff']], '#102b3d', '#fff', 512, 112);
  this.pic(3.4, .68, gateSign, 5.2, 2.75, -5.9, 0, .3);
  this.spot(5.2, -4.5, 1.8, 'E', X('બોર્ડિંગ પાસ સ્કેન કરો', 'Scan boarding pass'), () => A.openGate(gateClerk));

  // Flying club: rent a plane and fly it yourself
  this.counter(-9.6, -.9, 2.8, '#7a192e', '#f4f1ea');
  this.pic(3.6, .64, signTex([['ફ્લાઇંગ ક્લબ · FLYING CLUB', 38, 800, '#ffd166'], ['જાતે વિમાન ઉડાવ', 26, 700, '#fff']], '#5a1022', '#fff', 512, 100), -9.6, 2.75, -1.25, 0, .25);
  const captain = this.person(-9.6, -1.9, 0, { seed: 733, name: 'Captain' });
  this.spot(-9.6, .25, 1.6, 'E', X('જાતે વિમાન ઉડાવ', 'Fly a plane yourself'), () => A.openClub(captain));

  this.plant(-w / 2 + .7, d / 2 - .7, 1.3);
  this.plant(w / 2 - .7, d / 2 - .7, 1.3);

  // Track board updates & objective line cleanly without blocking Inside.update
  this.junk.push(bTex);
  let boardT = 0, objT = 0;
  const baseUpd = this.update.bind(this);
  this.update = dt => {
    baseUpd(dt);
    const now = nowMin(G);
    boardT -= dt;
    if (boardT <= 0) {
      boardT = 1.2;
      drawBoard(bCtx, bCanvas.width, bCanvas.height, G, S.pass, now);
      bTex.needsUpdate = true;
    }
    objT -= dt;
    if (objT <= 0) {
      objT = .35;
      A.terminalHud(now);
    }
  };
};

// ============================================================
// CABIN Interior
// ============================================================
Inside.prototype.cabin = function (o) {
  const G = this.G, A = G.airport, S = A.s;
  safeFrom(this, A.ent);
  const pass = S.pass || { to: o.to || 'vadodara', seat: o.seat || '3A', cls: 'econ', dep: nowMin(G) };
  const dest = destBy(pass.to);
  const w = 4.6, d = 15, h = 2.65;
  this.start = [0, d / 2 - 1.5, Math.PI];
  this.room(w, d, { wall: '#e8eef2', accent: '#0f4c64', floor: 'carpet', h, trim: '#cbd5dc', wins: [] });
  this.panels(1, 5, 14);
  this.lamp(0, 2.25, -2, '#fff5e2', 14, 10);
  this.lamp(0, 2.25, 3, '#fff5e2', 12, 9);

  // Override south wall door so leaving the cabin always returns you to the terminal with your pass intact
  const exitSpot = this.st[0];
  if (exitSpot) {
    exitSpot.label = X('ટર્મિનલમાં પાછા', 'Back to terminal');
    exitSpot.act = () => {
      if (this.flying) return A.openFlightMenu(this, dest, pass);
      G.enter('airport', { name: 'Regina Airport', door: A.ent });
    };
  }

  // Overhead bins
  const binM = this.mat('#dfe6eb', .5);
  for (const sx of [-1.55, 1.55]) {
    this.box(1.15, .44, d - 1.6, binM, sx, 2.0, -.4, 0, .06);
  }
  // Cockpit bulkhead & seat belt sign
  this.box(1.2, 2.1, .08, this.mat('#243847', .5), 0, 0, -d / 2 + .18, 0, .02);
  const beltCanvas = mkCanvas(256, 64);
  const beltCtx = beltCanvas.getContext('2d');
  const drawBelt = on => {
    beltCtx.fillStyle = '#0c151c'; beltCtx.fillRect(0, 0, 256, 64);
    beltCtx.fillStyle = on ? '#ffb020' : '#4ee48a';
    beltCtx.font = '700 22px "Hind Vadodara",sans-serif';
    beltCtx.textAlign = 'center'; beltCtx.textBaseline = 'middle';
    beltCtx.fillText(on ? '● સીટ બેલ્ટ બાંધો' : '● બેલ્ટ ખુલ્લો રાખી શકો', 128, 32);
  };
  drawBelt(true);
  const beltTex = new THREE.CanvasTexture(beltCanvas);
  beltTex.colorSpace = THREE.SRGBColorSpace;
  this.pic(1.5, .36, beltTex, 0, 2.28, -d / 2 + .24, 0, 1.1);
  this.junk.push(beltTex);

  // Shared dynamic cabin window texture
  const winCanvas = mkCanvas(512, 256);
  const winCtx = winCanvas.getContext('2d');
  drawCabinWin(winCtx, winCanvas.width, winCanvas.height, dest, 0);
  const winTex = new THREE.CanvasTexture(winCanvas);
  winTex.colorSpace = THREE.SRGBColorSpace;
  winTex.anisotropy = 4;
  this.junk.push(winTex);
  for (let i = 0; i < 6; i++) {
    const z = -4.2 + i * 1.5;
    this.pic(.82, .56, winTex, -w / 2 + .04, 1.38, z, Math.PI / 2, .95);
    this.pic(.82, .56, winTex, w / 2 - .04, 1.38, z, -Math.PI / 2, .95);
  }

  // Seats (2 left, 2 right, clear aisle down x=0)
  const sc = seatCoords(pass.seat);
  const seatM = this.mat('#18536e', .82);
  const bizM = this.mat('#7d1e42', .75);
  const myM = this.mat('#e09b28', .7);
  for (let r = 0; r < 6; r++) {
    const z = -4.2 + r * 1.5;
    for (const [col, sx] of [['A', -1.45], ['B', -.82], ['C', .82], ['D', 1.45]]) {
      const mine = r === sc.row && col === sc.col;
      const m = mine ? myM : r < 2 ? bizM : seatM;
      this.box(.5, .1, .52, m, sx, .4, z, 0, .04);
      this.box(.48, .58, .1, m, sx, .46, z + .24, 0, .04);
      this.box(.44, .1, .08, this.mat('#f4f1ea', .9), sx, .96, z + .22, 0, .03);
    }
    this.hard(-1.14, z, 1.25, .62);
    this.hard(1.14, z, 1.25, .62);
  }
  // Overhead indicator above player's seat
  this.cyl(.11, .04, this.mat('#ffd166', 1, 0, 2.2), sc.x, 1.92, sc.z);

  // Flight attendant & passengers
  const att = this.person(.5, -5.6, 0, { seed: 707, name: 'Attendant' });
  const mate = this.person(sc.mateX, sc.z, Math.PI, { seed: 719 + sc.row * 7, st: 'sit', y: .42, name: 'Passenger' });
  for (let r = 0; r < 6; r++) {
    const z = -4.2 + r * 1.5;
    if (r === sc.row) continue;
    const px = r % 2 ? -1.45 : 1.45;
    this.person(px, z, Math.PI, { seed: 730 + r * 13, st: 'sit', y: .42 });
  }

  // Spots (seat right beside aisle so E sits first; mate slightly forward on seat side)
  this.spot(sc.x > 0 ? .18 : -.18, sc.z, 1.15, 'E', X(`સીટ ${pass.seat} પર બેસો`, `Sit in seat ${pass.seat}`), () => {
    if (this.flying) return A.openFlightMenu(this, dest, pass);
    this.seated = true;
    G.player.x = OX + sc.x * .3;
    G.player.z = OZ + sc.z;
    G.player.yaw = Math.PI;
    // Hand off to src/plane.js if present
    if (typeof G.plane?.passenger === 'function') {
      let doneOnce = false;
      const done = () => {
        if (doneOnce) return;
        doneOnce = true;
        A.finishFlight(pass);
      };
      this.flying = true;
      pass.inFlight = true;
      G.persist();
      G.hud.note(X(`${dest.gu} માટે ઉડાન શરૂ!`, `Taking off for ${dest.en}!`), 'ok');
      try {
        G.plane.passenger({ to: dest, seat: pass.seat, done });
      } catch (e) {
        console.warn('plane.passenger failed, using cabin fallback', e);
        this.flying = false;
        this.startFallback(dest, pass, beltCtx, beltTex, drawBelt, winCtx, winCanvas, winTex, att);
      }
      return;
    }
    this.startFallback(dest, pass, beltCtx, beltTex, drawBelt, winCtx, winCanvas, winTex, att);
  });

  this.spot(sc.mateX > 0 ? .25 : -.25, sc.z - 1.0, .95, 'E', X('બાજુના મુસાફર સાથે વાત', 'Chat with seatmate'), () => A.chatSeatmate(mate, dest));
  this.spot(.2, -5.2, 1.45, 'E', X('એટેન્ડન્ટ · ચા સેવા', 'Attendant · tea service'), () => A.teaService(att, pass));

  this.startFallback = (dest, pass, beltCtx, beltTex, drawBelt, winCtx, winCanvas, winTex, att) => {
    if (this.flying) return;
    this.flying = true;
    this.ft = 0;
    this.dur = 40;
    this.teaOffered = false;
    this.beltState = null;
    this.att = att;
    pass.inFlight = true;
    G.persist();
    G.sfx('bell');
    G.hud.big(X('શુભ યાત્રા!', 'Have a great flight!'), `${dest.code} · ${esc(pass.seat)}`);
    drawBelt(true); beltTex.needsUpdate = true;
  };

  let winT = 0;
  const baseUpd = this.update.bind(this);
  this.update = dt => {
    baseUpd(dt);
    if (!this.flying) {
      G.hud.objective(X(`ગરબા એર · ${dest.flight}`, `Garba Air · ${dest.flight}`), X(`સીટ ${pass.seat} સુધી ચાલો અને બેસો`, `Walk to seat ${pass.seat} and sit down`));
      return;
    }
    if (this.dur) {
      this.ft += dt;
      const p = clamp(this.ft / this.dur, 0, 1);
      const beltOn = p < .2 || p > .76;
      if (this.beltState !== beltOn) {
        this.beltState = beltOn;
        drawBelt(beltOn); beltTex.needsUpdate = true;
        G.sfx('bell');
        G.hud.note(beltOn ? X('સીટ બેલ્ટ બાંધી રાખજો', 'Fasten your seat belt') : X('હવે ચા-નાસ્તાની સેવા!', 'Cruising! Tea service open'), 'ok');
      }
      if (!this.teaOffered && p > .36) {
        this.teaOffered = true;
        if (this.att) this.att.talk = 4;
        G.hud.say(G.hud.lang() === 'en' ? 'Garba Air Crew' : 'ગરબા એર ક્રૂ', X('ગરમ ચા કે ખાખરા જોઈએ, બકા?', 'Would you like hot chai or khakhra?'));
      }
      winT -= dt;
      if (winT <= 0) {
        winT = .15;
        drawCabinWin(winCtx, winCanvas.width, winCanvas.height, dest, p);
        winTex.needsUpdate = true;
      }
      const left = Math.max(0, Math.ceil(this.dur - this.ft));
      G.hud.objective(X(`${dest.gu} તરફ ઉડાન`, `Flying to ${dest.en}`), X('E દબાવીને ચા, વાત કે Skip કરો', 'Press E for tea, chat or Skip'), `${left}s`);
      // Always allow touch/keyboard menu to skip at any time while seated
      if (!G.talk) {
        G.hud.hint('E', X('ફ્લાઇટ મેનુ (ચા / Skip)', 'Flight menu (tea / Skip)'));
        G.act = () => A.openFlightMenu(this, dest, pass);
      }
      if (this.ft >= this.dur) {
        this.flying = false;
        this.dur = 0;
        A.finishFlight(pass);
      }
    }
  };
};

// ============================================================
// ARRIVALS Hall (Vadodara + 4 Canadian cities)
// ============================================================
Inside.prototype.arrivals = function (o) {
  const G = this.G, A = G.airport;
  safeFrom(this, A.ent);
  const dest = destBy(o.to || A.s.at || 'vadodara');
  const vad = dest.id === 'vadodara';
  const w = vad ? 16 : 13, d = vad ? 12 : 10, h = 4.0;
  this.start = [0, d / 2 - 1.5, Math.PI];
  this.room(w, d, {
    wall: vad ? '#f7ece0' : dest.id === 'toronto' ? '#e8eef5' : dest.id === 'calgary' ? '#f0ece4' : dest.id === 'vancouver' ? '#e5efec' : '#eef1e9',
    accent: dest.c, floor: 'tile', h, trim: '#e6e1d8', wins: [],
  });
  this.panels(3, 2, 18);
  this.lamp(0, 3.5, 0, vad ? '#ffdfb3' : '#edf6ff', 18, 14);

  // Override south exit so it never strands the player
  const exitSpot = this.st[0];
  if (exitSpot) {
    exitSpot.label = X('રેજાઈના પાછા ફરો', 'Head back to Regina');
    exitSpot.act = () => A.openReturnCounter(dest);
  }

  // City welcome banner
  this.pic(vad ? 7.4 : 5.8, 1.0, signTex(
    vad ? [['વડોદરા એરપોર્ટ · BDQ · સ્વાગત છે!', 40, 800, '#ffd166'], ['WELCOME TO VADODARA · SANSAKRINAGARI', 24, 600, '#fff']]
      : [[`${dest.gu} · ${dest.code}`, 44, 800, '#ffd166'], [`WELCOME TO ${dest.en.toUpperCase()}`, 26, 700, '#fff']],
    dest.c, '#fff', 512, 128
  ), 0, 3.25, -d / 2 + .06, 0, .2);

  // Drawn city poster
  this.pic(4.6, 2.3, drawCityPoster(dest.id), -w / 2 + .05, 1.95, -1.2, Math.PI / 2, .12);

  if (vad) {
    // Marigold garland across the north arrival wall
    const mar = this.mat('#ff941a', .8), yel = this.mat('#ffd13b', .8);
    for (let i = -8; i <= 8; i++) {
      this.put(new THREE.SphereGeometry(.12, 8, 6), i % 2 ? mar : yel, i * .58, 2.55 - Math.abs(Math.sin(i * .6)) * .32, -d / 2 + .24);
    }
    // Family waiting with welcome name board
    const nm = G.myName();
    this.pic(2.8, .92, signTex([['સ્વાગત છે ' + nm + '!', 42, 800, '#7a1220'], ['WELCOME HOME ' + nm.toUpperCase(), 24, 700, '#1a1a1a']], '#ffe08a', '#7a1220', 512, 128), -2.2, 1.95, -.8, 0, .15);
    const mum = this.person(-2.9, -1.6, 0, { seed: 801, name: 'Mum' });
    const kaka = this.person(-1.5, -1.6, 0, { seed: 814, name: 'Uncle' });
    this.spot(-2.9, -.5, 1.5, 'E', X('મમ્મી સાથે વાત કરો', 'Talk to Mum'), () => A.talkCity(mum, 'vad_mum'));
    this.spot(-1.5, -.5, 1.5, 'E', X('કાકા સાથે વાત કરો', 'Talk to Uncle'), () => A.talkCity(kaka, 'vad_kaka'));
    // Chai & Sev Usal stall
    this.counter(4.0, -.8, 3.6, '#b8421b', '#f7e6cf');
    this.pic(3.2, .62, signTex([['સેવ ઉસળ અને મસાલા ચા', 38, 800, '#ffd166'], ['SEV USAL & CHAI', 22, 600, '#fff']], '#7a2510', '#fff', 512, 108), 4.0, 2.2, -1.1, 0, .2);
    const sevGuy = this.person(4.0, -1.7, 0, { seed: 822 });
    this.spot(4.0, .2, 1.6, 'E', X('સેવ ઉસળ અને ચા', 'Sev usal & chai'), () => A.openStall(X('વડોદરા નાસ્તો', 'Vadodara snacks'), [
      { ...X('ગરમાગરમ સેવ ઉસળ', 'Hot sev usal'), c: 0, h: 60, w: 30, m: 18, free: true },
      { ...X('કટિંગ મસાલા ચા', 'Cutting masala chai'), c: 0, w: 45, e: 22, m: 14, free: true },
      { ...X('ફાફડા-જલેબી', 'Fafda-jalebi'), c: 4, h: 52, m: 16 },
    ], sevGuy));
  } else {
    // Canadian city local touch & one person
    const local = {
      toronto: { stall: X('ટોરોન્ટો કોફી અને શાવરમા', 'Toronto coffee & shawarma'), items: [{ ...X('શાવરમા રૅપ', 'Shawarma wrap'), c: 9, h: 55, m: 10 }, { ...X('મેપલ લાટે', 'Maple latte'), c: 5, e: 18, w: 28 }], who: X('કઝિન પાર્થ', 'Cousin Parth'), key: 'toronto' },
      calgary: { stall: X('સ્ટેમ્પીડ પેનકેક કાર્ટ', 'Stampede pancake cart'), items: [{ ...X('પેનકેક અને સિરપ', 'Pancakes & syrup'), c: 7, h: 52, m: 12 }, { ...X('હોટ કોફી', 'Hot coffee'), c: 4, w: 32, e: 14 }], who: X('દોસ્ત મિત', 'Friend Mit'), key: 'calgary' },
      vancouver: { stall: X('રેઈની માચા અને છત્રી', 'Rainy matcha & tea'), items: [{ ...X('ગરમ માચા લાટે', 'Hot matcha latte'), c: 6, w: 28, e: 20, m: 10 }, { ...X('ડમ્પ્લિંગ્સ', 'Steamed dumplings'), c: 8, h: 48, m: 8 }], who: X('બેન પ્રિયા', 'Sister Priya'), key: 'vancouver' },
      saskatoon: { stall: X('સસ્કેટૂન બેરી પાઈ', 'Saskatoon berry pie'), items: [{ ...X('બેરી પાઈ સ્લાઇસ', 'Berry pie slice'), c: 5, h: 35, m: 14 }, { ...X('ફિલ્ટર કોફી', 'Hot coffee'), c: 3, w: 35, e: 12 }], who: X('ભાઈબંધ કેવલ', 'Buddy Keval'), key: 'saskatoon' },
    }[dest.id];
    this.counter(3.0, -.9, 3.0, dest.c, '#f1ece2');
    const clerk = this.person(3.0, -1.8, 0, { seed: 845 });
    this.spot(3.0, .1, 1.5, 'E', local.stall, () => A.openStall(local.stall, local.items, clerk));
    const friend = this.person(-2.2, -1.4, 0, { seed: 860 });
    this.spot(-2.2, -.3, 1.5, 'E', local.who, () => A.talkCity(friend, local.key));
  }

  // Return-home ticket counter (always guarantees a way back to Regina!)
  this.counter(0, -d / 2 + 2.0, 3.8, '#0f5c6e', '#f5f2ec');
  const desk = this.person(0, -d / 2 + 1.15, 0, { seed: 890 });
  this.spot(0, -d / 2 + 3.0, 1.9, 'E', X('રેજાઈનાની રિટર્ન ટિકિટ', 'Return flight to Regina'), () => A.openReturnCounter(dest, desk));
  this.plant(-w / 2 + .6, d / 2 - .6);
  this.plant(w / 2 - .6, d / 2 - .6);

  const baseUpd = this.update.bind(this);
  this.update = dt => {
    baseUpd(dt);
    G.hud.objective(X(`${dest.gu} એરપોર્ટ`, `${dest.en} Arrivals`), X('ફરો અથવા કાઉન્ટર પરથી રેજાઈના પાછા જાવ', 'Explore, then book your flight home at the counter'));
  };
};

// ============================================================
// Airport controller class
// ============================================================
export class Airport {
  constructor(G) {
    this.G = G;
    this.cls = 'econ';
    this.seatPref = 'win';
    this.model = null;
    this.ent = this.findEntrance();
  }
  get s() {
    const L = this.G.life.s;
    return L.air ||= { pass: null, trips: 0, at: null, visited: {}, loan: 0, bag: 1 };
  }
  blip() { return { x: this.ent.x, z: this.ent.z }; }

  // Find a spot near the west end of Regina Avenue, off the road and inside bounds
  findEntrance() {
    const G = this.G, M = G.M;
    const [x0, z0, x1, z1] = M.bounds;
    const inB = (x, z) => x > x0 + 18 && x < x1 - 18 && z > z0 + 18 && z < z1 - 18;
    const ni = M.names.indexOf('Regina Avenue');
    const cands = [];
    for (const e of M.edges) {
      if (ni >= 0 ? e.n !== ni : !e.main) continue;
      for (let s = 0; s <= e.len; s += 8) {
        const q = sampleEdge(e, s, {});
        if (inB(q.x, q.z)) cands.push({ ...q, w: e.w });
      }
    }
    cands.sort((a, b) => a.x - b.x);
    for (const p of cands.slice(0, 60)) {
      const nx = -p.dz, nz = p.dx;
      for (const dOff of [p.w / 2 + 5.5, p.w / 2 + 8.5, p.w / 2 + 12]) {
        for (const sd of [1, -1]) {
          const x = p.x + nx * sd * dOff;
          const z = p.z + nz * sd * dOff;
          if (!inB(x, z)) continue;
          if (G.clear(x, z, 2.8, .5)) {
            return { x, z, rx: p.x, rz: p.z, yaw: Math.atan2(-nx * sd, -nz * sd), road: 'Regina Avenue' };
          }
        }
      }
    }
    // Defensive fallback if west Regina Avenue is tightly built
    if (cands.length) {
      const p = cands[0];
      return { x: p.x, z: p.z - (p.w / 2 + 5), rx: p.x, rz: p.z, yaw: 0, road: 'Regina Avenue' };
    }
    const fb = G.places?.cathedral || { x: -240, z: 100, yaw: 0 };
    return { x: fb.x, z: fb.z, rx: fb.x, rz: fb.z, yaw: fb.yaw || 0, road: 'Regina Avenue' };
  }

  // Outdoors update: spawn/despawn terminal front model and show E hint
  update() {
    const G = this.G, F = G.focus, P = G.player, e = this.ent;
    if (!G.inside) {
      const df = Math.hypot(e.x - F.x, e.z - F.z);
      if (df < 260 && !this.model) {
        const m = this.model = makeTerminalFront();
        m.position.set(e.x - Math.sin(e.yaw) * 2.4, 0, e.z - Math.cos(e.yaw) * 2.4);
        m.rotation.y = e.yaw;
        G.scene.add(m);
      } else if (df > 320 && this.model) {
        G.scene.remove(this.model);
        this.model.userData.dispose?.();
        this.model = null;
      }
    }
    if (G.inside || G.act || G.talk || G.race?.on || P.ride) return;
    const d = Math.hypot(e.x - P.x, e.z - P.z);
    const maxD = P.car ? 11 : 4.5;
    if (d < maxD && (!P.car || Math.abs(P.car.speed) < 5)) {
      G.hud.hint('E', X('રેજાઈના એરપોર્ટમાં જાવ', 'Enter Regina Airport'));
      G.act = () => {
        if (this.s.at) return G.enter('arrivals', { to: this.s.at, name: destBy(this.s.at).en, door: this.ent });
        G.enter('airport', { name: 'Regina Airport', door: this.ent });
      };
    }
  }

  dispose() {
    if (this.model) {
      this.G.scene.remove(this.model);
      this.model.userData.dispose?.();
      this.model = null;
    }
  }

  // ---------- HUD status line inside terminal
  terminalHud(now) {
    const G = this.G, p = this.s.pass;
    if (!p) {
      return G.hud.objective(X('રેજાઈના એરપોર્ટ · YQR', 'Regina Airport · YQR'), X('કાઉન્ટર પરથી કે ફોનથી ફ્લાઇટ બુક કરો', 'Book a flight at the counter or on your phone'));
    }
    const d = destBy(p.to), diff = p.dep - now;
    if (diff < -8 && !p.boarded) {
      return G.hud.objective(X(`${d.flight} ચૂકાઈ ગઈ`, `${d.flight} missed`), X('ચેક-ઇન કાઉન્ટર કે ફોનથી આગલી ફ્લાઇટમાં બદલો', 'Rebook to the next departure at Check-in or Phone'));
    }
    if (!p.checkedIn) {
      return G.hud.objective(X(`${d.flight} · ${d.gu}`, `${d.flight} · ${d.en}`), X('ચેક-ઇન કાઉન્ટર પર જાઓ', 'Go to the Check-In counter'), fmtClock(p.dep));
    }
    if (!p.trayDone) {
      return G.hud.objective(X('સિક્યુરિટી · ૧/૨', 'Security · 1/2'), X('ટ્રેમાં ફોન, બેલ્ટ અને લેપટોપ મૂકો', 'Put phone, belt & laptop in the security tray'), p.gate);
    }
    if (!p.securityDone) {
      return G.hud.objective(X('સિક્યુરિટી · ૨/૨', 'Security · 2/2'), X('સિક્યુરિટી ગેટમાંથી પસાર થાઓ', 'Walk through the security scanner'), p.gate);
    }
    if (diff > 12) {
      return G.hud.objective(X(`ગેટ ${p.gate} પર રાહ જુઓ`, `Wait at Gate ${p.gate}`), X(`બોર્ડિંગ ${Math.ceil(diff - 12)} મિનિટમાં`, `Boarding opens in ${Math.ceil(diff - 12)} min`), fmtClock(p.dep));
    }
    if (!p.called) {
      p.called = true;
      G.sfx('bell');
      G.hud.big(X('બોર્ડિંગ ચાલુ!', 'Now boarding!'), `${d.flight} · ${p.gate} · ${esc(p.name)}`);
      G.hud.say(G.hud.lang() === 'en' ? 'Garba Air PA' : 'ગરબા એર જાહેરાત', X(`મહેમાન ${p.name}, ફ્લાઇટ ${d.flight} ${d.gu} માટે ગેટ ${p.gate} પર આવો!`, `Passenger ${p.name}, flight ${d.flight} to ${d.en} is boarding at gate ${p.gate}!`));
      G.persist();
    }
    G.hud.objective(X('બોર્ડિંગ ચાલુ!', 'Now boarding!'), X(`ગેટ ${p.gate} પર પાસ સ્કેન કરો`, `Scan your boarding pass at gate ${p.gate}`), p.seat);
  }

  // ---------- Core booking / cancel / rebook actions
  book(id, cls = 'econ') {
    const G = this.G, S = this.s, d = destBy(id);
    if (S.pass && !S.pass.boarded) {
      G.hud.note(X('પહેલાંથી જ એક ટિકિટ બુક છે. પહેલાં એ રદ કરો.', 'You already have a ticket. Cancel it first.'), 'warn');
      return false;
    }
    const price = cls === 'biz' ? d.biz : d.econ;
    if (!G.life.spend(price, X(`${d.gu} ફ્લાઇટ`, `Flight to ${d.en}`))) return false;
    const now = nowMin(G);
    const dep = nextDep(d, now, 18); // enough time to check in & clear security
    S.pass = {
      id: `${d.code}-${dep}`,
      to: d.id,
      flight: d.flight,
      code: d.code,
      cls,
      paid: price,
      bag: S.bag ?? 1,
      bagPaid: 0,
      seat: pickSeat(cls, this.seatPref),
      seatPref: this.seatPref,
      gate: d.gate,
      dep,
      name: G.myName(),
      checkedIn: false,
      securityDone: false,
      trayDone: false,
      extraCheck: false,
      called: false,
      boarded: false,
      missed: 0,
      ret: false,
      inFlight: false,
    };
    G.sfx('mission_pass');
    G.hud.big(X('ટિકિટ બુક થઈ ગઈ!', 'Flight booked!'), `${d.flight} · ${d.code} · ${fmtClock(dep)}`);
    G.persist();
    return true;
  }

  cancelPass() {
    const G = this.G, S = this.s, p = S.pass;
    if (!p) return false;
    if (p.boarded) {
      G.hud.note(X('બોર્ડિંગ થઈ ગયું છે, હવે રદ ન થાય.', 'Already boarded; cannot cancel now.'), 'warn');
      return false;
    }
    if (nowMin(G) >= p.dep) {
      G.hud.note(X('ફ્લાઇટ ઉપડી ગઈ, રિફંડ નહીં મળે. રીબુક કરો.', 'Past departure; no refund. Rebook instead.'), 'warn');
      return false;
    }
    const refund = Math.round((p.paid + (p.bagPaid || 0)) * .8);
    G.life.earn(refund, X('ટિકિટ રદ · ૮૦% રિફંડ', 'Flight cancel · 80% refund'));
    S.pass = null;
    G.hud.note(X(`ટિકિટ રદ થઈ. ${money(refund)} પાછા મળ્યા.`, `Cancelled. Refunded ${money(refund)}.`), 'ok');
    G.persist();
    return true;
  }

  rebookMissed() {
    const G = this.G, S = this.s, p = S.pass;
    if (!p) return false;
    const d = destBy(p.to);
    const paid = G.life.can(REBOOK_FEE) ? G.life.spend(REBOOK_FEE, X('રીબુકિંગ ફી', 'Rebooking fee')) : false;
    if (!paid && G.life.can(REBOOK_FEE)) return false;
    if (!paid) G.hud.note(X('આ વખતે ગરબા એરે ફી માફ કરી!', 'Garba Air covered the rebooking fee this time!'), 'ok');
    p.dep = nextDep(d, nowMin(G), 18);
    p.missed = (p.missed || 0) + 1;
    p.called = false;
    p.boarded = false;
    G.sfx('bell');
    G.hud.note(X(`નવો સમય: ${fmtClock(p.dep)} · ગેટ ${p.gate}`, `Moved to ${fmtClock(p.dep)} · Gate ${p.gate}`), 'ok');
    G.persist();
    return true;
  }

  // ---------- Terminal menus
  openBoard() {
    const G = this.G, now = nowMin(G), p = this.s.pass;
    const rows = DESTS.map(d => {
      const mine = p && p.to === d.id && !p.ret;
      const dep = mine ? p.dep : nextDep(d, now);
      const st = dep - now < -8 ? X('ચૂકાઈ', 'Missed') : dep - now <= 12 ? X('બોર્ડિંગ!', 'Boarding!') : X('સમયસર', 'On time');
      return {
        k: mine ? 'hot' : '',
        t: X(`${d.flight} · ${d.gu}`, `${d.flight} · ${d.en}`),
        d: X(`ગેટ ${d.gate} · ${st.gu}`, `Gate ${d.gate} · ${st.en}`),
        r: fmtClock(dep),
        on: () => !p && this.openBooking(),
      };
    });
    G.lifeui.menu(X('ફ્લાઇટ ડિપાર્ચર બોર્ડ', 'Departures'), `${esc(fmtClock(now))} · YQR`, rows);
  }

  openBooking(clerk) {
    if (clerk) clerk.talk = 3;
    const G = this.G, p = this.s.pass;
    if (p) {
      const now = nowMin(G), missed = now - p.dep > 8;
      const rows = [
        ...(missed ? [{ k: 'hot', t: X('આગલી ફ્લાઇટમાં બદલો', 'Move to next departure'), r: money(REBOOK_FEE), on: () => this.rebookMissed() }] : []),
        { t: X('બોર્ડિંગ પાસ જુઓ', 'View boarding pass'), on: () => this.showPass() },
        { t: X('ટિકિટ રદ કરો (૮૦% રિફંડ)', 'Cancel flight (80% refund)'), r: money(Math.round((p.paid + (p.bagPaid || 0)) * .8)), off: p.boarded || now >= p.dep, on: () => this.cancelPass() },
      ];
      return G.lifeui.menu(X('ગરબા એર · બુકિંગ', 'Garba Air · Booking'), passCardHtml(o => G.lifeui.b(o), p, now), rows);
    }
    const rows = DESTS.map(d => ({
      t: X(`${d.gu} (${d.code})`, `${d.en} (${d.code})`),
      d: X(`${d.flight} · દર ${d.freq} મિ.`, `${d.flight} · every ${d.freq} min`),
      r: `${money(d.econ)} / ${money(d.biz)}`,
      on: () => this.pickFare(d),
    }));
    G.lifeui.menu(X('ગરબા એર · ક્યાં જવું છે?', 'Garba Air · Where to?'), G.lifeui.t(X('બુકિંગ કાઉન્ટર · ગેટ અને સીટ સાથે', 'Book your flight with gate & seat')), rows);
  }

  pickFare(d) {
    const G = this.G;
    G.lifeui.menu(X(`${d.gu} (${d.code})`, `${d.en} (${d.code})`), `${esc(d.flight)} · ${d.hrs} h`, [
      { t: X('ઇકોનોમી ક્લાસ', 'Economy class'), d: X('મફત મસાલા ચા અને બિસ્કિટ', 'Free masala chai & biscuit'), r: money(d.econ), off: !G.life.can(d.econ), on: () => this.book(d.id, 'econ') },
      { k: 'hot', t: X('બિઝનેસ ક્લાસ', 'Business class'), d: X('આગળની સીટ, મોટો થેલો, ગરમ નાસ્તો', 'Front row, extra comfort, hot snacks'), r: money(d.biz), off: !G.life.can(d.biz), on: () => this.book(d.id, 'biz') },
    ]);
  }

  showPass() {
    const G = this.G, p = this.s.pass;
    if (!p) return;
    G.hud.card({
      title: X('બોર્ડિંગ પાસ', 'Boarding pass'),
      sub: `${esc(p.flight)} · ${esc(p.name)}`,
      body: passCardHtml(o => G.lifeui.b(o), p, nowMin(G)),
    });
  }

  openClub(who) {
    const G = this.G, L = G.life; if (who) who.talk = 3;
    const go = (kind, fee, name) => ({ t: name, d: kind === 'jet' ? X('ઝડપી અને ભારે, અનુભવી માટે', 'Fast and heavy. Try the small one first') : X('સહેલું, શીખવા માટે સારું', 'Easy to fly, good for learning'), r: money(fee), off: !L.can(fee), on: () => { if (L.spend(fee, X('વિમાન ભાડે', 'Aircraft rental'))) { G.sfx('bell'); G.plane.pilot(kind); } } });
    G.lifeui.menu(X('ફ્લાઇંગ ક્લબ', 'Flying club'), esc(G.hud.t(X('કેપ્ટન: રનવે પરથી ઉડ, શહેર જો અને પાછો રનવે પર ઉતાર.', 'Captain: take off, see the city, and land back on the runway.'), ' · ')), [go('prop', 60, X('નાનું વિમાન', 'Small propeller plane')), go('jet', 240, X('ગરબા એર જેટ', 'Garba Air jet'))]);
  }

  openCheckIn(clerk) {
    if (clerk) clerk.talk = 3;
    const G = this.G, p = this.s.pass;
    if (!p) return G.hud.note(X('પહેલાં ટિકિટ બુક કરો!', 'Book a flight first!'), 'warn');
    if (nowMin(G) - p.dep > 8) {
      return G.lifeui.menu(X('ફ્લાઇટ ચૂકાઈ ગઈ!', 'Flight missed!'), G.lifeui.t(X('ચિંતા નહીં, આગલી ફ્લાઇટમાં ગોઠવી દઈએ.', 'No worries, we can move you to the next one.')), [
        { k: 'hot', t: X('આગલી ફ્લાઇટમાં બદલો', 'Move to next departure'), r: money(REBOOK_FEE), on: () => this.rebookMissed() },
      ]);
    }
    if (p.checkedIn) {
      return G.lifeui.menu(X('ચેક-ઇન થઈ ગયું', 'Already checked in'), passCardHtml(o => G.lifeui.b(o), p, nowMin(G)), [
        { t: X('બારીની સીટ લો', 'Switch to window seat'), off: p.seatPref === 'win', on: () => { p.seatPref = 'win'; p.seat = pickSeat(p.cls, 'win'); G.persist(); this.showPass(); } },
        { t: X('આઇલ સીટ લો', 'Switch to aisle seat'), off: p.seatPref === 'aisle', on: () => { p.seatPref = 'aisle'; p.seat = pickSeat(p.cls, 'aisle'); G.persist(); this.showPass(); } },
        { t: X('બોર્ડિંગ પાસ જુઓ', 'View boarding pass'), on: () => this.showPass() },
      ]);
    }
    // Step 1: ID + Bag Weight
    const curBag = p.bag ?? this.s.bag ?? 1;
    const rows = BAGS.map(b => ({
      k: curBag === b.id ? 'hot' : '',
      t: X(b.gu, b.en),
      d: b.fee ? X('વધારાના વજનની ફી', 'Heavy bag fee') : X('મફત', 'Included'),
      r: b.fee ? `+${money(b.fee)}` : '✓',
      off: b.fee > 0 && !G.life.can(b.fee),
      on: () => this.finishCheckInStep2(p, b),
    }));
    G.lifeui.menu(X('ચેક-ઇન · આઈડી અને બેગ', 'Check-in · ID & bag'), G.lifeui.t(X(`આઈડી: ${G.myName()} · બેગ કેટલી ભારે છે?`, `ID verified: ${G.myName()} · Choose bag weight:`)), rows);
  }

  finishCheckInStep2(p, bag) {
    const G = this.G;
    if (bag.fee && !G.life.spend(bag.fee, X('ભારે બેગ ફી', 'Heavy bag fee'))) return;
    p.bag = bag.id;
    p.bagPaid = bag.fee || 0;
    this.s.bag = bag.id;
    G.lifeui.menu(X('સીટ પસંદ કરો', 'Choose your seat'), G.lifeui.t(X('બારી પાસે વાદળો જોશો કે આઇલ?', 'Window view or easy aisle access?')), [
      { k: 'hot', t: X('બારીની સીટ (Window)', 'Window seat'), d: X('વાદળ અને શહેર સરસ દેખાશે', 'Best view of clouds & cities'), on: () => this.completeCheckIn(p, 'win') },
      { t: X('આઇલ સીટ (Aisle)', 'Aisle seat'), d: X('પગ લાંબા કરવા સહેલું', 'Easy legroom & quick exit'), on: () => this.completeCheckIn(p, 'aisle') },
    ]);
  }

  completeCheckIn(p, pref) {
    const G = this.G;
    p.seatPref = pref;
    p.seat = pickSeat(p.cls, pref);
    p.checkedIn = true;
    G.sfx('bell');
    G.persist();
    G.hud.say(G.hud.lang() === 'en' ? 'Garba Air Desk' : 'ગરબા એર કાઉન્ટર', X(`આઈડી બરાબર! સીટ ${p.seat}, ગેટ ${p.gate}. હવે સિક્યુરિટી પર જાઓ.`, `All set! Seat ${p.seat}, Gate ${p.gate}. Head to security.`));
    this.showPass();
  }

  openTray(officer) {
    const G = this.G, p = this.s.pass;
    if (!p) return G.hud.note(X('પહેલાં ટિકિટ બુક કરો અને ચેક-ઇન કરો.', 'Book and check in first.'), 'warn');
    if (!p.checkedIn) return G.hud.note(X('પહેલાં ચેક-ઇન કાઉન્ટર પર જાઓ.', 'Check in at the desk first.'), 'warn');
    if (p.trayDone) return G.hud.note(X('સામાન ટ્રેમાં મુકાઈ ગયો છે. હવે ગેટમાંથી જાઓ!', 'Items already in tray. Walk through the scanner!'), 'ok');
    if (officer) officer.talk = 3;
    G.lifeui.menu(X('સિક્યુરિટી ટ્રે', 'Security tray'), G.lifeui.t(X('ફોન, બેલ્ટ અને લેપટોપ બહાર કાઢો.', 'Take out phone, belt and laptop.')), [
      { k: 'hot', t: X('ફોન, બેલ્ટ અને લેપટોપ ટ્રેમાં મૂકો', 'Put phone, belt & laptop in tray'), d: X('સ્ટીલનો ડબ્બો પણ મૂકી દઉં!', 'Plus my chai thermos!'), on: () => {
        p.trayDone = true;
        G.sfx('coin');
        G.persist();
        G.hud.say(G.hud.lang() === 'en' ? 'Security Officer' : 'સિક્યુરિટી ઓફિસર', X('શાબાશ! હવે આ ગેટમાંથી સીધા નીકળી જાઓ.', 'Nice and easy. Step through the scanner!'));
      } },
    ]);
  }

  openScanner(officer) {
    const G = this.G, p = this.s.pass, S = G.life.s;
    if (!p) return G.hud.note(X('પહેલાં ટિકિટ બુક કરો.', 'Book a flight first.'), 'warn');
    if (!p.checkedIn) return G.hud.note(X('પહેલાં ચેક-ઇન કરો.', 'Check in first.'), 'warn');
    if (!p.trayDone) return G.hud.note(X('પહેલાં ટ્રેમાં ફોન, બેલ્ટ અને લેપટોપ મૂકો!', 'Put phone, belt & laptop in the tray first!'), 'warn');
    if (p.securityDone) return G.hud.note(X(`સિક્યુરિટી થઈ ગઈ. ગેટ ${p.gate} પર જાઓ.`, `Cleared! Head to gate ${p.gate}.`), 'ok');
    if (officer) officer.talk = 4;

    // Real risk if carrying stolen dirty cash from a heist / till robbery
    const dirty = S.dirty || 0;
    const risk = Math.min(.85, .32 + dirty / 3500);
    if (dirty > 0 && Math.random() < risk) {
      G.sfx('siren_start'); setTimeout(() => G.sfx('siren_stop'), 900);
      return G.lifeui.menu(
        X('ઓફિસરને શંકા ગઈ!', 'Officer spotted dirty cash!'),
        G.lifeui.t(X(`ઓહો! બેગમાં ${money(dirty)}નાં નોટોનાં બંડલ? ચા-નાસ્તાનો ધંધો આટલો મોટો છે?`, `Whoa! ${money(dirty)} in bundled cash? Good chai business, huh?`)),
        [
          { k: 'hot', t: X('કાળા પૈસા આપીને વાત પતાવો', 'Hand over dirty cash'), d: X('ટિકિટ બચી જશે, પૈસા જશે', 'Lose dirty cash, keep your flight'), on: () => {
            S.dirty = 0; p.securityDone = true; G.persist();
            G.hud.note(X('નોટો જપ્ત! હવે સીધા ગેટ પર જાઓ.', 'Cash seized. Proceed to your gate.'), 'warn');
          } },
          { t: X('મજાક કરીને નીકળવાનો ટ્રાય કરો', 'Bluff your way through'), d: X('જોખમી છે!', 'Risky!'), on: () => {
            if (dirty < 600 && Math.random() < .42) {
              p.securityDone = true; G.persist();
              G.hud.note(X('ઓફિસર હસી પડ્યા! જવા દીધા.', 'He bought the joke! You are through.'), 'ok');
            } else {
              S.dirty = Math.floor(dirty * .5);
              G.hud.note(X('પકડાઈ ગયા! અડધા પૈસા ગયા, ભાગો!', 'Caught! Half the loot gone — run!'), 'bad');
              G.persist();
              G.leave();
              setTimeout(() => G.police.set(2), 450);
            }
          } },
          { t: X('બહાર ભાગી જાઓ!', 'Bolt for the exit!'), d: X('પોલીસ પાછળ પડશે', 'Police will chase you'), on: () => {
            G.leave();
            setTimeout(() => G.police.set(3), 450);
          } },
        ],
        { lock: true }
      );
    }

    // Random friendly extra check with a funny-but-professional officer
    if (!p.extraCheck && (S.heist || Math.random() < .38)) {
      p.extraCheck = true;
      const lines = S.heist ? [
        X('બકા, બેગમાં વૉલ્ટના નકશા છે કે ગરબાના પાસ? મજાક કરું છું, જલદી બતાવ!', 'Are those vault blueprints or garba passes in your bag? Kidding—quick peek!'),
      ] : [
        X('બકા, ગેટે "ટીં-ટીં" કર્યું! ખિસ્સામાં દાંડિયા છે કે છુટ્ટા સિક્કા?', 'Beep-beep! Are those dandiya sticks or loose coins in your pocket?'),
        X('સર, ખાખરાનો ડબ્બો સ્કેનરમાં UFO જેવો દેખાયો!', 'Sir, your khakhra tin looked like a UFO on the X-ray!'),
        X('રેજાઈનાની ઠંડીમાં બધાના બૂટમાં બરફ બોલે છે. એક મિનિટ!', 'In Regina winters, even snow boots set this off. Quick check!'),
      ];
      return G.lifeui.menu(X('સિક્યુરિટી એક્સ્ટ્રા ચેક', 'Friendly extra check'), G.lifeui.t(pick(lines)), [
        { k: 'hot', t: X('હસીને ખાખરા બતાવો', 'Smile & show khakhra'), on: () => this.clearSecurity(p, X('વાહ! સિક્યુરિટી પણ ચા પીવા આવી જશે. જાઓ!', 'Classic! Save one for the night shift. All clear!'), 5) },
        { t: X('મજાકમાં જવાબ આપો', 'Crack a Regina winter joke'), on: () => this.clearSecurity(p, X('બરાબર કીધું! −૩૦°C માં તો મશીન પણ ઠરી ગયું છે.', 'Fair point! Even the scanner is freezing at -30°C.'), 6) },
        { t: X('નમ્રતાથી સહકાર આપો', 'Cooperate politely'), on: () => this.clearSecurity(p, X('આભાર! શુભ યાત્રા, ગેટ પર જાઓ.', 'Thank you for cooperating. Have a safe flight!'), 3) },
      ]);
    }
    this.clearSecurity(p, X('એકદમ ક્લિયર! ગરબા એર તરફથી શુભ યાત્રા.', 'All clear! Safe travels with Garba Air.'), 2);
  }

  clearSecurity(p, line, mood) {
    const G = this.G;
    p.securityDone = true;
    G.life.s.mood = clamp(G.life.s.mood + mood, 0, 100);
    G.sfx('mission_pass');
    G.hud.say(G.hud.lang() === 'en' ? 'Security Officer' : 'સિક્યુરિટી ઓફિસર', line);
    G.hud.note(X(`ગેટ ${p.gate} પર જાઓ!`, `Cleared! Head to gate ${p.gate}.`), 'ok');
    G.persist();
  }

  openWait() {
    const G = this.G, p = this.s.pass;
    if (!p) return G.hud.note(X('શાંતિથી બેઠા છો. ફ્લાઇટ બુક કરશો?', 'Nice quiet seats. Ready to book a flight?'), 'ok');
    const diff = p.dep - nowMin(G);
    if (diff < -8) return this.openBooking();
    const waitMin = Math.max(0, Math.ceil(diff - 10));
    G.lifeui.menu(X(`ગેટ ${p.gate} વેઇટિંગ`, `Waiting at Gate ${p.gate}`), G.lifeui.t(waitMin > 0 ? X(`બોર્ડિંગમાં ${waitMin} મિનિટ બાકી.`, `Boarding starts in ${waitMin} min.`) : X('બોર્ડિંગ ચાલુ થઈ ગયું છે!', 'Boarding is open now!')), [
      ...(waitMin > 0 ? [{ k: 'hot', t: X('બોર્ડિંગ સુધી રાહ જુઓ', 'Wait until boarding call'), d: `${waitMin} min`, on: () => {
        G.life.pass?.(waitMin / 60);
        G.life.s.energy = clamp(G.life.s.energy + 6, 0, 100);
        G.hud.note(X('તમારું નામ બોલાઈ ગયું! ગેટ પર જાઓ.', 'Your name was just called! Head to the gate.'), 'ok');
      } }] : []),
      { t: X('બોર્ડિંગ પાસ જુઓ', 'View boarding pass'), on: () => this.showPass() },
    ]);
  }

  openGate(clerk) {
    if (clerk) clerk.talk = 3;
    const G = this.G, p = this.s.pass;
    if (!p) return G.hud.note(X('પહેલાં ટિકિટ બુક કરો.', 'Book a flight first.'), 'warn');
    if (!p.checkedIn) return G.hud.note(X('પહેલાં ચેક-ઇન કરો.', 'Check in first.'), 'warn');
    if (!p.securityDone) return G.hud.note(X('પહેલાં સિક્યુરિટી તપાસ પૂરી કરો!', 'Clear security first!'), 'warn');
    const diff = p.dep - nowMin(G);
    if (diff < -8) return this.openCheckIn();
    if (diff > 12) {
      return G.lifeui.menu(X(`ગેટ ${p.gate} હજી ખૂલ્યું નથી`, `Gate ${p.gate} opens soon`), G.lifeui.t(X(`બોર્ડિંગમાં હજી ${Math.ceil(diff - 12)} મિનિટ બાકી છે.`, `Boarding opens in ${Math.ceil(diff - 12)} minutes.`)), [
        { k: 'hot', t: X('રાહ જોઈને તરત બોર્ડ કરો', 'Wait until boarding & scan'), on: () => {
          G.life.pass?.((diff - 10) / 60);
          this.boardCabin(p);
        } },
      ]);
    }
    this.boardCabin(p);
  }

  boardCabin(p) {
    const G = this.G, d = destBy(p.to);
    p.boarded = true;
    G.sfx('bell');
    G.persist();
    G.hud.note(X(`બોર્ડિંગ પાસ સ્કેન! સીટ ${p.seat} પર જાઓ.`, `Pass scanned! Find seat ${p.seat}.`), 'ok');
    G.enter('cabin', { to: d.id, seat: p.seat, name: `${d.flight} · ${d.en}`, door: this.ent });
  }

  // ---------- Stall & Duty-Free helper
  openStall(title, items, who) {
    if (who) who.talk = 3;
    const G = this.G, L = G.life, s = L.s;
    G.lifeui.menu(title, null, items.map(it => ({
      t: X(it.gu, it.en),
      r: it.free ? 'FREE' : money(it.c),
      off: !it.free && !L.can(it.c),
      on: () => {
        if (!it.free && !L.spend(it.c, it)) return;
        if (it.h) L.eat(it.h, 0);
        if (it.w) G.player.warm = clamp(G.player.warm + it.w, 0, 100);
        if (it.e) s.energy = clamp(s.energy + it.e, 0, 100);
        if (it.m) s.mood = clamp(s.mood + it.m, 0, 100);
        G.consume?.(it.h ? 'bite' : 'cup');
        G.hud.note(X(`${it.gu} લીધું!`, `Enjoy your ${it.en.toLowerCase()}!`), 'ok');
        G.persist();
      },
    })));
  }

  // ---------- Cabin menus
  teaService(att, pass) {
    if (att) att.talk = 3;
    const biz = pass.cls === 'biz';
    this.openStall(X('ગરબા એર ચા સેવા', 'Garba Air tea service'), [
      { ...X('મસાલા ચા', 'Masala chai'), c: 0, w: 40, e: 12, m: 10, free: true },
      { ...X('પારલે-જી બિસ્કિટ', 'Glucose biscuits'), c: 0, h: 16, m: 6, free: true },
      { ...X('ગરમ સમોસું', 'Hot samosa'), c: biz ? 0 : 4, h: 28, m: 8, free: biz },
      { ...X('પાણી', 'Water'), c: 0, e: 10, free: true },
    ], att);
  }

  chatSeatmate(mate, dest) {
    if (mate) mate.talk = 4;
    const lines = [
      X(`રેજાઈનામાં આટલી ઠંડી છે, અહીં ${dest.gu} પહોંચીએ એટલે ગરમાગરમ ચા!`, `Regina is freezing! First stop in ${dest.en}: hot chai!`),
      X('તમે પણ બારી પાસે બેસવા માગો છો? વાદળ સરસ લાગે છે ને!', 'Window views always beat scrolling on your phone!'),
      X('હું તો સૂટકેસમાં બે કિલો ખાખરા લાવ્યો છું. ઓફિસર પણ હસ્યા!', 'I packed two kilos of khakhra. Even security laughed!'),
    ];
    this.G.hud.say(this.G.hud.lang() === 'en' ? 'Seatmate' : 'બાજુના મુસાફર', pick(lines));
    this.G.life.s.mood = clamp(this.G.life.s.mood + 5, 0, 100);
  }

  openFlightMenu(I, dest, pass) {
    const G = this.G;
    G.lifeui.menu(X(`${dest.gu} તરફ ઉડાન`, `Flight to ${dest.en}`), `${esc(dest.flight)} · ${esc(pass.seat)}`, [
      { k: 'hot', t: X('ફ્લાઇટ Skip કરો (સીધા ઉતરો)', 'Skip flight & land now'), on: () => { I.flying = false; I.dur = 0; this.finishFlight(pass); } },
      { t: X('ચા અને નાસ્તો લો', 'Order tea & snacks'), on: () => this.teaService(I.att, pass) },
      { t: X('બાજુના મુસાફર સાથે વાત', 'Chat with seatmate'), on: () => this.chatSeatmate(null, dest) },
    ]);
  }

  finishFlight(pass) {
    const G = this.G, S = this.s, d = destBy(pass.to);
    G.life.pass?.(d.hrs);
    S.trips = (S.trips || 0) + 1;
    S.visited[d.id] = 1;
    G.life.s.mood = clamp(G.life.s.mood + 14, 0, 100);
    G.sfx('mission_pass');
    if (d.scenic) {
      S.pass = null; S.at = null; G.persist();
      G.leave(true);
      this.placeAtEntrance();
      G.hud.big(X('રેજાઈના ઉપર લટાર પૂરી!', 'Scenic flight complete!'), X('કેવું લાગ્યું ઉપરથી આપણું શહેર?', 'What a view of Regina!'));
      return;
    }
    S.pass = null;
    S.at = d.id;
    G.persist();
    G.enterNow('arrivals', { to: d.id, name: d.en, door: this.ent });
    G.hud.big(X(`${d.gu}માં સ્વાગત છે!`, `Welcome to ${d.en}!`), `${d.code} · ${esc(d.flight)}`);
  }

  // ---------- Arrivals dialogue & guaranteed way home
  talkCity(npc, key) {
    if (npc) npc.talk = 4;
    const data = {
      vad_mum: [X('મમ્મી', 'Mum'), X('અરે મારો દીકરો આવ્યો! પાતળો થઈ ગયો છે ને? પહેલાં સેવ ઉસળ ખા!', 'You are home! You look thin—go eat sev usal right now!')],
      vad_kaka: [X('કાકા', 'Uncle'), X('કેનેડામાં બરફ પડે તો વડોદરા આવી જવાનું! ટિકિટની ચિંતા નહીં કરતો.', 'Whenever Regina freezes, come home to Vadodara! Never worry about the ticket.')],
      toronto: [X('કઝિન પાર્થ', 'Cousin Parth'), X('અહીં ટ્રાફિક એટલો છે કે બ્રેમ્પટનથી આવતાં ચા ઠંડી થઈ જાય!', '401 traffic is so wild my chai goes cold between exits!')],
      calgary: [X('દોસ્ત મિત', 'Friend Mit'), X('ચાલ Banff આંટો મારી આવીએ, રેજાઈના કરતાં પહાડો ઊંચા છે!', 'Let us hit Banff—a little taller than anything in Regina!')],
      vancouver: [X('બેન પ્રિયા', 'Sister Priya'), X('છત્રી રાખજે, પણ −૩૦°C તો નથી ને! મસ્ત હવા છે.', 'Bring an umbrella, sure, but at least it is not -30°C!')],
      saskatoon: [X('ભાઈબંધ કેવલ', 'Buddy Keval'), X('સસ્કેટૂન બેરી પાઈ ખા! પણ સાચું કહેજે, આપણું રેજાઈના પણ મસ્ત છે ને.', 'Try the berry pie! Still, Regina has the better garba night.')],
    }[key] || [X('દોસ્ત', 'Local'), X('કેમ છો!', 'Welcome!')];
    this.G.hud.say(this.G.hud.lang() === 'en' ? data[0].en : data[0].gu, data[1]);
    this.G.life.s.mood = clamp(this.G.life.s.mood + 8, 0, 100);
  }

  openReturnCounter(dest, desk) {
    if (desk) desk.talk = 3;
    const G = this.G, L = G.life, fare = dest.econ;
    const lender = dest.id === 'vadodara' ? X('કાકા', 'Uncle') : AIRLINE;
    const can = L.can(fare);
    G.lifeui.menu(
      X('રેજાઈના (YQR) રિટર્ન ટિકિટ', 'Return flight to Regina (YQR)'),
      G.lifeui.t(can ? X(`${dest.gu}થી સીધી ફ્લાઇટ`, `Direct flight back from ${dest.en}`) : X(`પૈસા ઓછા છે? ${lender.gu} ટિકિટ ઉધાર આપશે!`, `Short on cash? ${lender.en} will lend your ticket home!`)),
      [
        {
          k: 'hot',
          t: can ? X('રેજાઈના પાછા ઉડો', 'Fly back to Regina') : X(`${lender.gu} પાસેથી ટિકિટ લો`, `Borrow ticket from ${lender.en}`),
          d: can ? `${dest.hrs} h` : X('કોઈ ક્યારેય અટવાય નહીં', 'Always a way home'),
          r: can ? money(fare) : 'LOAN',
          on: () => this.returnHome(dest, !can, lender),
        },
        ...(dest.id !== 'vadodara' || G.inside?.kind === 'arrivals' ? [{ t: X('હજી થોડી વાર રોકાવું છે', 'Stay a bit longer'), on: () => {} }] : []),
      ]
    );
  }

  returnHome(dest, lent, lender) {
    const G = this.G, S = this.s;
    if (lent) {
      S.loan = (S.loan || 0) + 1;
      G.hud.note(X(`${lender.gu}એ રિટર્ન ટિકિટ ઉધાર આપી!`, `${lender.en} lent your ticket home!`), 'ok');
    } else if (!G.life.spend(dest.econ, X('રેજાઈના રિટર્ન ફ્લાઇટ', 'Return flight to Regina'))) {
      // Safety net so player can never be stuck
      S.loan = (S.loan || 0) + 1;
    }
    G.life.pass?.(dest.hrs);
    S.at = null;
    S.pass = null;
    S.trips = (S.trips || 0) + 1;
    G.persist();
    G.leave(true);
    this.placeAtEntrance();
    G.sfx('mission_pass');
    G.hud.big(X('રેજાઈનામાં પાછા!', 'Back in Regina!'), X('રેજાઈના એરપોર્ટ · YQR', 'Regina Airport · YQR'));
  }

  placeAtEntrance() {
    const G = this.G, P = G.player, e = this.ent;
    P.x = e.x; P.z = e.z; P.yaw = G.cy = e.yaw;
    P.vx = P.vz = P.vy = P.y = 0;
    P.warm = Math.max(P.warm, 75);
  }

  // ============================================================
  // Phone app: Flights (every action starts with "air")
  // ============================================================
  page(ph) {
    const G = this.G, S = this.s, b = o => ph.b(o), now = nowMin(G), p = S.pass;
    if (S.at) {
      const d = destBy(S.at);
      return ph.head('ફ્લાઇટ્સ', 'Flights')
        + `<div class="hero"><small>${b(AIRLINE)}</small><b>${b(d)} (${esc(d.code)})</b><p>${b(X('તમે હમણાં અહીં છો.', 'You are currently here.'))}</p></div>`
        + ph.btn('રેજાઈના પાછા ઉડો', 'Fly home to Regina', 'airhome');
    }
    let html = ph.head('ગરબા એર', 'Flights', `<span class="rt">YQR</span>`);
    if (p) {
      const missed = now - p.dep > 8 && !p.boarded;
      html += passCardHtml(b, p, now)
        + (missed ? ph.btn(`આગલી ફ્લાઇટ (${money(REBOOK_FEE)})`, `Rebook next (${money(REBOOK_FEE)})`, 'airrebook') : '')
        + (!p.checkedIn ? `<h4>${b(X('બેગ અને સીટ પસંદગી', 'Bag & seat preference'))}</h4><div class="chips">${BAGS.map(bg => `<button class="${(S.bag ?? 1) === bg.id ? 'on' : ''}" data-a="airbag:${bg.id}">${bg.kg}kg${bg.fee ? ` +$${bg.fee}` : ''}</button>`).join('')}</div><div class="chips">${[['win', 'બારી', 'Window'], ['aisle', 'આઇલ', 'Aisle']].map(([k, gu, en]) => `<button class="${this.seatPref === k ? 'on' : ''}" data-a="airseat:${k}">${b(X(gu, en))}</button>`).join('')}</div>` : '')
        + ph.btn('એરપોર્ટનો રસ્તો', 'Directions to YQR', 'airgo', { k: 'cta alt' })
        + (!p.boarded && now < p.dep ? ph.btn('રદ કરો (૮૦% રિફંડ)', 'Cancel (80% refund)', 'aircancel', { k: 'cta alt red' }) : '');
      if (G.inside?.kind === 'cabin' && G.inside.dur) {
        html += ph.btn('ફ્લાઇટ Skip કરો', 'Skip flight', 'airskip');
      }
      return html + `<p class="fine">${b(X('કાલ્પનિક એરલાઇન · ગરબા એર.', 'Made-up airline · Garba Air.'))}</p>`;
    }
    html += `<div class="chips">${[['econ', 'ઇકોનોમી', 'Economy'], ['biz', 'બિઝનેસ', 'Business']].map(([k, gu, en]) => `<button class="${this.cls === k ? 'on' : ''}" data-a="aircls:${k}">${b(X(gu, en))}</button>`).join('')}</div>`
      + ph.btn('એરપોર્ટનો રસ્તો', 'Directions to YQR', 'airgo', { k: 'cta alt' })
      + `<h4>${b(X('ઉપલબ્ધ ફ્લાઇટ્સ', 'Departures from YQR'))}</h4><div class="cell">`
      + DESTS.map(d => {
        const price = this.cls === 'biz' ? d.biz : d.econ;
        const dep = nextDep(d, now, 18);
        return ph.row(
          b(X(`${d.gu} (${d.code})`, `${d.en} (${d.code})`)),
          `${esc(d.flight)} · ${fmtClock(dep)} · ${b(X('ગેટ', 'Gate'))} ${esc(d.gate)}`,
          money(price),
          `airbook:${d.id}:${this.cls}`,
          { off: !ph.L.can(price) }
        );
      }).join('')
      + `</div><p class="fine">${b(X(`કુલ ઉડાન: ${S.trips || 0} · ગરબા એર · કાલ્પનિક ભાવ.`, `Flights taken: ${S.trips || 0} · Garba Air · game fares only.`))}</p>`;
    return html;
  }

  do(ph, f, a) {
    const G = this.G;
    if (f === 'airgo') {
      if (G.inside) G.leave(true);
      return ph.way(this.ent);
    }
    if (f === 'airbook') {
      this.book(a[0], a[1] || this.cls);
    } else if (f === 'aircancel') {
      this.cancelPass();
    } else if (f === 'airrebook') {
      this.rebookMissed();
    } else if (f === 'airbag') {
      this.s.bag = +a[0] || 0;
      if (this.s.pass && !this.s.pass.checkedIn) this.s.pass.bag = this.s.bag;
      G.persist();
    } else if (f === 'airseat') {
      this.seatPref = a[0] === 'aisle' ? 'aisle' : 'win';
      if (this.s.pass && !this.s.pass.checkedIn) {
        this.s.pass.seatPref = this.seatPref;
        this.s.pass.seat = pickSeat(this.s.pass.cls, this.seatPref);
      }
    } else if (f === 'aircls') {
      this.cls = a[0] === 'biz' ? 'biz' : 'econ';
    } else if (f === 'airhome') {
      const dest = destBy(this.s.at || 'vadodara');
      ph.close();
      return this.openReturnCounter(dest);
    } else if (f === 'airskip') {
      if (G.inside?.kind === 'cabin' && G.inside.dur && this.s.pass) {
        G.inside.flying = false; G.inside.dur = 0;
        ph.close();
        return this.finishFlight(this.s.pass);
      }
    }
    ph.keep = 1;
    ph.render();
  }
}
