// Regina Airport (YQR): three airlines, check-in, security, passport, jet bridge, cabins, arrivals and the Flights phone app.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Inside, OX, OZ } from './inside.js';
import { sampleEdge } from './world.js';
import { X } from './lifeui.js';
import { money } from './life.js';
import { esc } from './hud.js';
import { clamp, pick } from './actors.js';
import { randomPedLook } from './characters.js';
import { airfield, useAero, drawMovingMap } from './plane.js';

// Real airline names are used for realism; the fares, numbers and points are this game's own.
const AIR = {
  ac: { n: X('Air Canada', 'Air Canada'), c: '#14161b', a: '#d5142f', shirt: '#1b1d22' },
  ws: { n: X('WestJet', 'WestJet'), c: '#0b2b4c', a: '#00a9b5', shirt: '#0e4a63' },
  ga: { n: X('ગરબા એર', 'Garba Air'), c: '#7a192e', a: '#f49619', shirt: '#8d1f36' },
};
const DISCLAIMER = X('સાચી એરલાઇનનાં નામ ફક્ત વાસ્તવિકતા માટે છે; તેમની સાથે કોઈ સંબંધ નથી; ભાવ કાલ્પનિક છે.', 'Real airline names are used for realism only; no connection with them; prices invented.');
const POINTS = X('ઉડાન પોઇન્ટ્સ', 'Udaan Points');
const UPGRADE_PTS = 500;
const REBOOK_FEE = 25;
const HEAVY_FEE = 35;

const CITY = {
  vadodara: { code: 'BDQ', hrs: 16.5, gu: 'વડોદરા', en: 'Vadodara', c: '#b8421b', sky: ['#f2a65a', '#f9d8a7', '#a85a32'] },
  toronto: { code: 'YYZ', hrs: 3.5, gu: 'ટોરોન્ટો', en: 'Toronto', c: '#1c3e66', sky: ['#6ba3d6', '#cfe3f5', '#52657a'] },
  calgary: { code: 'YYC', hrs: 1.5, gu: 'કેલ્ગરી', en: 'Calgary', c: '#8c2d2d', sky: ['#7ab0e0', '#e4eef8', '#7d8a96'] },
  vancouver: { code: 'YVR', hrs: 2.5, gu: 'વેન્કુવર', en: 'Vancouver', c: '#1b5e4f', sky: ['#688d9c', '#c3d5db', '#345e53'] },
  montreal: { code: 'YUL', hrs: 3.8, gu: 'મોન્ટ્રિયલ', en: 'Montréal', c: '#4a2f6b', sky: ['#8fb4de', '#e3ecf7', '#6c6f86'] },
  saskatoon: { code: 'YXE', hrs: .8, gu: 'સસ્કેટૂન', en: 'Saskatoon', c: '#2a5c6b', sky: ['#8bbde3', '#eef4f8', '#c8c4b0'] },
  scenic: { code: 'YQR', hrs: .5, gu: 'રેજાઈના ઉપર લટાર', en: 'Scenic over Regina', c: '#d17b1f', sky: ['#80b9eb', '#e8f4fc', '#f2f5f7'], scenic: true },
};
// one row per flight; the first flight of a city keeps the city name as its id
const F = (id, city, airline, flight, gate, econ, biz, freq, off, plane = 'jet') => ({ ...CITY[city], id, city, airline, flight, gate, econ, biz, freq, off, plane });
export const DESTS = [
  F('vadodara', 'vadodara', 'ga', 'GA 108', 'G1', 420, 980, 60, 10, 'b777'),
  F('toronto', 'toronto', 'ac', 'AC 1124', 'G2', 195, 455, 45, 5, 'b777'),
  F('toronto-ws', 'toronto', 'ws', 'WS 652', 'G3', 172, 399, 60, 35, 'b777'),
  F('calgary', 'calgary', 'ws', 'WS 207', 'G4', 105, 245, 30, 15),
  F('calgary-ac', 'calgary', 'ac', 'AC 8423', 'G5', 122, 282, 50, 40),
  F('vancouver', 'vancouver', 'ac', 'AC 1157', 'G6', 178, 415, 50, 22),
  F('vancouver-ws', 'vancouver', 'ws', 'WS 319', 'G7', 158, 370, 55, 47),
  F('montreal', 'montreal', 'ac', 'AC 1190', 'G8', 210, 488, 70, 28),
  F('saskatoon', 'saskatoon', 'ws', 'WS 112', 'G9', 75, 165, 35, 8),
  F('scenic', 'scenic', 'ga', 'GA 007', 'G10', 55, 120, 30, 0),
];
const BAGS = [
  { id: 0, kg: 7, fee: 0, gu: 'હેન્ડ બેગ (૭ કિલો)', en: 'Carry-on (7 kg)' },
  { id: 1, kg: 18, fee: 0, gu: 'સામાન્ય બેગ (૧૮ કિલો)', en: 'Standard bag (18 kg)' },
  { id: 2, kg: 28, fee: HEAVY_FEE, gu: 'ભારે બેગ (૨૮ કિલો · ખાખરા!)', en: 'Heavy bag (28 kg · khakhra!)' },
];
const MEALS = [
  { gu: 'ગુજરાતી થાળી', en: 'Gujarati thali', h: 55, m: 12 },
  { gu: 'વેજ સેન્ડવિચ', en: 'Veg sandwich', h: 38, m: 6 },
  { gu: 'દહીં-ખીચડી', en: 'Khichdi & yoghurt', h: 46, m: 9 },
  { gu: 'ફળ અને નટ્સ', en: 'Fruit & nuts', h: 28, m: 7 },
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
  { ...X('મિની જેટ રમકડું', 'Mini toy jet'), c: 22, m: 14 },
  { ...X('ટ્રાવેલ નેક પિલો', 'Travel neck pillow'), c: 14, e: 20, m: 6 },
  { ...X('વડોદરા મીઠાઈ બોક્સ', 'Vadodara mithai box'), c: 20, h: 28, m: 14 },
  { ...X('સસ્કેચવન સ્કાર્ફ', 'Saskatchewan scarf'), c: 24, w: 50, m: 8 },
];

const destBy = id => DESTS.find(d => d.id === id) || DESTS[0];
const airOf = d => AIR[d.airline];
const fmtClock = min => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const nowMin = G => Math.floor((G.life.s.d || 0) * 1440 + (G.sky?.time || 10) * 60);
const nextDep = (d, now, extra = 0) => {
  const base = Math.ceil((now + extra - d.off) / d.freq) * d.freq + d.off;
  return Math.max(now + 4, base);
};

// ---------- cabin layouts: the 777 is 3-4-3 with business pods, the smaller jet 2+2
const econ777 = [['A', -3.2], ['B', -2.7], ['C', -2.2], ['D', -.75], ['E', -.25], ['F', .25], ['G', .75], ['H', 2.2], ['J', 2.7], ['K', 3.2]];
const pods = [['A', -3], ['D', -.55], ['G', .55], ['K', 3]];
const narrow = [['A', -1.45], ['B', -.82], ['C', .82], ['D', 1.45]];
const LAYOUT = {
  b777: { w: 7.4, d: 19, h: 2.75, aisle: 1.47, window: 'AK', aisleSeat: { econ: 'CDGH', biz: 'DG' },
    rows: [{ n: 1, z: -6.1, biz: true, seats: pods }, { n: 2, z: -4.1, biz: true, seats: pods }, ...[0, 1, 2, 3, 4].map(i => ({ n: 12 + i, z: -2.1 + i * 1.35, seats: econ777 }))] },
  jet: { w: 4.6, d: 15, h: 2.65, aisle: 0, window: 'AD', aisleSeat: { econ: 'BC', biz: 'BC' },
    rows: [0, 1, 2, 3, 4, 5].map(i => ({ n: i + 1, z: -4.2 + i * 1.5, biz: i < 2, seats: narrow })) },
};
const pickSeat = (d, cls, pref) => {
  const L = LAYOUT[d.plane], biz = cls === 'biz', row = pick(L.rows.filter(r => !!r.biz === biz));
  return `${row.n}${pick([...(pref === 'aisle' ? L.aisleSeat[cls] : L.window)])}`;
};
const seatOf = (d, seat, cls) => {
  const L = LAYOUT[d.plane], n = parseInt(seat, 10), letter = String(seat || 'A').slice(-1);
  const row = L.rows.find(r => r.n === n) || L.rows.find(r => !!r.biz === (cls === 'biz'));
  const [l, x] = row.seats.find(s => s[0] === letter) || row.seats[0];
  const near = row.seats.filter(s => s[0] !== l && Math.abs(s[1] - x) < .7)[0];
  return { L, row, letter: l, x, z: row.z, ax: L.aisle ? (x < 0 ? -L.aisle : L.aisle) : 0, mate: near ? [near[0], near[1]] : null };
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
  // parked aircraft silhouette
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
  const d = CITY[id];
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
  } else if (id === 'montreal') {
    // Mount Royal with its cross, and old-town roofs
    g.fillStyle = '#3f5a45'; g.beginPath(); g.ellipse(256, 196, 220, 84, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#f5f0e0'; g.fillRect(250, 68, 9, 46); g.fillRect(236, 80, 37, 9);
    g.fillStyle = '#7b6a80';
    for (let i = 0; i < 8; i++) { const x = 36 + i * 56; g.fillRect(x, 170, 44, 44); g.beginPath(); g.moveTo(x - 4, 170); g.lineTo(x + 22, 142); g.lineTo(x + 48, 170); g.fill(); }
    g.fillStyle = '#4a2f6b'; g.fillRect(0, 214, w, 42);
    g.fillStyle = '#fff'; g.font = '700 22px "Hind Vadodara",sans-serif'; g.textAlign = 'center';
    g.fillText('મોન્ટ્રિયલ · Mount Royal', w / 2, 242);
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
    g.fillStyle = t < .5 ? '#cfd8dc' : d.city === 'vadodara' ? '#c89b6e' : d.city === 'vancouver' ? '#3d6e5c' : '#d5d9c6';
    g.fillRect(0, gy, w, h);
    if (t < .5) {
      g.fillStyle = '#5c6670'; g.fillRect(0, gy + 14, w, 26);
      g.fillStyle = '#f2c14e';
      for (let x = ((t * 900) % 60) - 60; x < w; x += 60) g.fillRect(x, gy + 26, 28, 3);
    } else if (d.city === 'vadodara') {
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

// Draws the live departure board: airline, flight, city, gate, time, status
const drawBoard = (g, w, h, pass, now) => {
  g.fillStyle = '#0d1824'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#14344d'; g.fillRect(0, 0, w, 36);
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffd166'; g.font = '700 20px "Hind Vadodara",sans-serif'; g.textAlign = 'left';
  g.fillText('✈  YQR DEPARTURES · ઉપડતી ફ્લાઇટ', 12, 25);
  g.textAlign = 'right'; g.fillStyle = '#cfe8f5'; g.fillText(fmtClock(now), w - 12, 25);
  g.textAlign = 'left'; g.font = '600 11px monospace'; g.fillStyle = '#7fa3bd';
  [['AIRLINE', 12], ['FLIGHT', 108], ['TO', 186], ['GATE', 326], ['TIME', 372]].forEach(([t, x]) => g.fillText(t, x, 52));
  DESTS.forEach((d, i) => {
    const y = 74 + i * 25, A = airOf(d);
    const mine = pass && pass.to === d.id;
    const dep = mine ? pass.dep : nextDep(d, now);
    const diff = dep - now;
    const st = mine && pass.boarded ? 'BOARDED' : mine && diff < -8 ? 'MISSED' : diff <= 12 ? 'BOARDING' : 'ON TIME';
    if (mine) { g.fillStyle = '#1f4260'; g.fillRect(6, y - 16, w - 12, 23); }
    g.fillStyle = A.c; g.fillRect(12, y - 14, 88, 19); g.fillStyle = A.a; g.beginPath(); g.arc(20, y - 4.5, 4, 0, 7); g.fill();
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '700 12px "Hind Vadodara",sans-serif'; g.fillText(A.n.en, 27, y);
    g.fillStyle = '#9fe0ff'; g.font = '700 13px monospace'; g.fillText(d.flight, 108, y);
    g.fillStyle = '#fff'; g.font = '600 13px "Hind Vadodara",sans-serif'; g.fillText(d.scenic ? 'Scenic tour' : `${d.en} ${d.code}`, 186, y);
    g.fillStyle = '#cfe0eb'; g.font = '600 13px monospace'; g.fillText(d.gate, 326, y); g.fillText(fmtClock(dep), 372, y);
    g.textAlign = 'right'; g.fillStyle = st === 'BOARDING' ? '#5ef28d' : st === 'MISSED' ? '#ff7b72' : '#ffd166'; g.font = '700 12px monospace'; g.fillText(st, w - 12, y);
  });
};

// Entrance canopy and sign on the road side; the terminal building itself comes from the map
function makeTerminalFront() {
  const g = new THREE.Group();
  const junk = [];
  const steel = new THREE.MeshStandardMaterial({ color: '#cfd8de', roughness: .35, metalness: .65 });
  const teal = new THREE.MeshStandardMaterial({ color: '#0f5c6e', roughness: .4, metalness: .2 });
  const saff = new THREE.MeshStandardMaterial({ color: '#e07b1a', roughness: .45 });
  const glass = new THREE.MeshStandardMaterial({ color: '#7db7d9', roughness: .08, metalness: .25, transparent: true, opacity: .72 });
  junk.push(steel, teal, saff, glass);
  const box = (w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, .03), m);
    mesh.position.set(x, y + h / 2, z); mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh); junk.push(mesh.geometry);
  };
  box(9.6, .28, 3.6, teal, 0, 3.5, .9);
  box(9.8, .08, 3.7, saff, 0, 3.78, .9);
  for (const x of [-4.4, 4.4]) for (const z of [-.6, 2.4]) box(.2, 3.5, .2, steel, x, 0, z);
  // glazed vestibule with sliding doors
  for (const x of [-2.6, 2.6]) box(2.4, 2.9, .08, glass, x, 0, -.7);
  for (const x of [-3.8, -1.4, 0, 1.4, 3.8]) box(.1, 3, .14, steel, x, 0, -.7);
  box(7.8, .14, .18, steel, 0, 2.95, -.7);
  for (const x of [-3.2, -1.8, 1.8, 3.2]) box(.18, .85, .18, steel, x, 0, 2.95);
  const st = signTex([['રેજાઈના એરપોર્ટ · YQR', 48, 800, '#ffd166'], ['TERMINAL · AIR CANADA · WESTJET · GARBA AIR', 26, 700, '#ffffff']], '#0f364a', '#ffffff', 512, 128);
  const sm = new THREE.MeshStandardMaterial({ map: st, roughness: .4, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: .35 });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.65), sm);
  sign.position.set(0, 4.68, 2.72);
  g.add(sign); junk.push(st, sm, sign.geometry);
  g.userData.dispose = () => { for (const j of junk) j.dispose?.(); junk.length = 0; };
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

// airline staff wear their own colours
const LOOKS = new Map();
function crew(airline, i) {
  const k = airline + i;
  let L = LOOKS.get(k);
  if (!L) {
    L = randomPedLook(520 + i * 31 + airline.charCodeAt(0));
    L.top = { ...L.top, color: AIR[airline].shirt }; L.dye = [AIR[airline].shirt, '#1d222b'];
    LOOKS.set(k, L);
  }
  return L;
}
const PA = X('એરપોર્ટ જાહેરાત', 'Airport PA');
const announce = (G, who, line) => { G.sfx('bell'); G.hud.say(G.hud.lang() === 'en' ? who.en : who.gu, line, 6); };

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
    <small>${b(airOf(d).n)} · ${esc(p.flight)} · ${b(st)}</small>
    <b>YQR → ${esc(p.code)} · ${b(d)}</b>
    <p>${esc(p.name)} · ${b(p.cls === 'biz' ? X('બિઝનેસ', 'Business') : X('ઇકોનોમી', 'Economy'))}${p.meal !== undefined ? ` · ${b(MEALS[p.meal])}` : ''}</p>
    <div class="tags">
      <span>${b(X('સીટ', 'Seat'))} ${esc(p.seat)}</span>
      <span>${b(X('ગેટ', 'Gate'))} ${esc(p.gate)}</span>
      <span>${b(X('ઝોન', 'Zone'))} ${p.zone || 3}</span>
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
  const w = 36, d = 22, h = 5.2;
  this.start = [0, d / 2 - 1.5, Math.PI];
  this.room(w, d, { wall: '#e9eef1', accent: '#12465e', floor: 'tile', h, trim: '#c8d4dc', wins: [] });
  this.panels(5, 3, 18);
  this.lamp(0, 4.6, 0, '#fff7e6', 22, 18);
  this.lamp(-11, 4.2, 4, '#dff4ff', 16, 13);
  this.lamp(11, 4.2, 3, '#ffe9c6', 16, 13);

  // structure: brushed steel columns, roof beams and a floor wayfinding strip to the gates
  const steel = this.mat('#b9c3cb', .28, .85), timber = this.mat('#a97c50', .55), way = this.mat('#1f6f8b', .35, .1);
  for (const cx of [-12, -5.5, 5.5, 12]) { this.cyl(.2, h, steel, cx, 0, -5.4); this.hard(cx, -5.4, .42, .42); }
  for (const bz of [-7.5, -2.5, 2.5, 7.5]) this.box(w - .1, .22, .3, timber, 0, h - .28, bz, 0, .02);
  this.box(.5, .012, 12, way, 2.9, .002, -1.6, 0, 0);

  // North apron windows and the departure board
  const apTex = mkTex(512, 224, (g, cw, ch) => drawApron(g, cw, ch, this.night));
  const frame = this.mat('#cbd5dc', .4, .4);
  for (const wx of [-13.4, -6.6, 13.4]) {
    this.pic(6.2, 3, apTex, wx, 2.35, -d / 2 + .04, 0, this.night ? .65 : .95);
    this.box(6.4, .12, .1, frame, wx, 3.85, -d / 2 + .06, 0, 0);
    this.box(6.4, .12, .1, frame, wx, .74, -d / 2 + .06, 0, 0);
    for (const mx of [-3.1, -1.03, 1.03, 3.1]) this.box(.08, 3.1, .1, frame, wx + mx, .8, -d / 2 + .06, 0, 0);
  }
  const bCanvas = mkCanvas(512, 320);
  const bCtx = bCanvas.getContext('2d');
  drawBoard(bCtx, bCanvas.width, bCanvas.height, S.pass, nowMin(G));
  const bTex = new THREE.CanvasTexture(bCanvas);
  bTex.colorSpace = THREE.SRGBColorSpace;
  bTex.anisotropy = 4;
  this.screen(5.6, 3.5, bTex, 0, 2.7, -d / 2 + .1, 0);
  this.pic(6.6, .58, signTex([['રેજાઈના એરપોર્ટ · YQR', 46, 800, '#ffd166']], '#0f364a', '#ffffff', 512, 80), 0, 4.78, -d / 2 + .08, 0, .2);
  this.spot(0, -d / 2 + 2.2, 1.9, 'E', X('ફ્લાઇટ બોર્ડ જુઓ', 'Check departure board'), () => A.openBoard());

  // ---- SOUTH-WEST: one check-in desk per airline
  const clerks = {};
  ['ac', 'ws', 'ga'].forEach((al, i) => {
    const x = -14.6 + i * 4.8, a = AIR[al];
    this.counter(x, 3.6, 3.8, a.c, '#f4f1ea');
    this.box(3.84, .12, .04, this.mat(a.a, .4), x, .78, 3.92, 0, 0);
    this.till(x - .9, 3.6);
    this.pic(3.8, .8, signTex([[a.n.en.toUpperCase(), 52, 800, '#ffffff'], ['ચેક-ઇન · CHECK-IN', 28, 700, a.a === '#d5142f' ? '#ff8b98' : a.a]], a.c, '#fff', 512, 108), x, 2.95, 2.3, 0, .3);
    for (const px of [-1.8, 1.8]) this.cyl(.03, 2.55, steel, x + px, 0, 2.28);
    this.box(.9, .1, .7, this.mat('#3a454f', .5, .5), x + 1.5, 0, 4.35);
    const clerk = clerks[al] = this.person(x + .4, 2.75, 0, { who: crew(al, 0), seed: 211 + i * 13, name: 'Check-In' });
    this.spot(x, 4.75, 1.5, 'E', X(`${a.n.gu} ચેક-ઇન અને બુકિંગ`, `${a.n.en} check-in & booking`), () => A.openDesk(clerk, al));
  });

  // ---- CENTER: Security checkpoint with a moving tray belt
  const SMat = this.mat('#32414f', .45, .5), AMat = this.mat('#d9e3e8', .4, .3);
  this.box(1.0, .8, 4.2, SMat, 1.2, 0, -.2, 0, .03);
  this.box(.84, .03, 4.16, this.mat('#101418', .8), 1.2, .8, -.2, 0, 0);
  for (const z of [-1.0, .2]) this.box(.1, .66, .1, this.mat('#1a242e', .4, .6), 1.72, .8, z, 0, .01);
  this.box(1.2, .2, 1.3, this.mat('#1a242e', .4, .6), 1.2, 1.4, -.4, 0, .03);
  this.hard(1.2, -.2, 1.1, 4.2);
  const secTray = new THREE.Group(), tm = new THREE.MeshStandardMaterial({ color: '#8d969d', roughness: .5, metalness: .3 }), im = new THREE.MeshStandardMaterial({ color: '#20242b', roughness: .4 });
  for (const [bw, bh, bd, m, px, py, pz] of [[.62, .09, .46, tm, 0, 0, 0], [.2, .05, .28, im, -.14, .06, 0], [.24, .04, .06, im, .12, .06, .08], [.1, .12, .1, tm, .16, .08, -.12]]) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); q.position.set(px, py, pz); secTray.add(q); this.junk.push(q.geometry);
  }
  secTray.position.set(1.2, .88, 1.6); secTray.visible = !!S.pass?.trayDone; this.g.add(secTray); this.junk.push(tm, im);
  if (S.pass?.trayDone) secTray.position.z = -2;
  let trayT = -1;
  this.runTray = () => { trayT = 0; secTray.visible = true; secTray.position.z = 1.6; };
  this.box(.18, 2.35, .65, AMat, 2.3, 0, -.2, 0, .02);
  this.box(.18, 2.35, .65, AMat, 3.5, 0, -.2, 0, .02);
  this.box(1.4, .22, .68, this.mat('#0f5c6e', .4), 2.9, 2.25, -.2, 0, .02);
  this.box(.18, .08, .12, this.mat('#48e05a', 1, 0, 1.5), 2.9, 2.32, .12, 0, .01);
  this.pic(4.0, .66, signTex([['સિક્યુરિટી તપાસ · SECURITY', 38, 800, '#ffd166'], ['ટ્રેમાં ફોન, બેલ્ટ અને લેપટોપ મૂકો', 24, 600, '#fff']], '#1f2d3b', '#fff', 512, 112), 2.0, 3.4, -.6, 0, .2);
  const brass = this.mat('#c9a24a', .3, .9);
  for (const [qx, qz] of [[.2, 3.1], [1.9, 3.1], [3.6, 3.1], [.2, 4.6], [3.6, 4.6]]) { this.cyl(.13, .03, brass, qx, 0, qz); this.cyl(.025, .92, brass, qx, 0, qz); }
  for (const qx of [.2, 3.6]) this.box(.03, .05, 1.5, this.mat('#8d123f', .8), qx, .82, 3.85, 0, .01);
  const officer = this.person(4.3, .2, -1.2, { who: 'constable', seed: 303, name: 'Officer' });
  this.spot(1.2, 2.5, 1.3, 'E', X('સિક્યુરિટી ટ્રેમાં સામાન મૂકો', 'Put items in security tray'), () => A.openTray(officer));
  this.spot(2.9, .9, 1.3, 'E', X('સિક્યુરિટી ગેટમાંથી જાઓ', 'Pass through security'), () => A.openScanner(officer));

  // ---- Passport control for international flights
  this.box(1.7, 1.15, .9, this.mat('#27445a', .5), 9, 0, -3.8, 0, .04);
  this.box(1.7, .9, .05, this.mat('#9fc7dd', .08, .3), 9, 1.15, -3.4, 0, 0);
  this.hard(9, -3.8, 1.7, .9);
  this.pic(3.0, .66, signTex([['પાસપોર્ટ તપાસ', 46, 800, '#ffd166'], ['PASSPORT CONTROL · INTERNATIONAL', 24, 700, '#fff']], '#24304a', '#fff', 512, 112), 9, 2.75, -3.4, 0, .25);
  const passOfficer = this.person(9, -4.75, 0, { who: 'constable', seed: 341, name: 'Officer' });
  this.spot(9, -2.5, 1.4, 'E', X('પાસપોર્ટ બતાવો', 'Show your passport'), () => A.openPassport(passOfficer));

  // ---- EAST: chai stall and duty-free
  this.counter(12.6, 4.2, 4.4, '#8d2f35', '#f3e7d3');
  this.till(13.6, 4.2);
  this.pic(4.2, .68, signTex([['ચા અને નાસ્તો સ્ટોલ', 46, 800, '#ffd166'], ['CHAI & SNACKS', 26, 700, '#fff']], '#6e1f27', '#fff', 512, 112), 12.6, 2.75, 3.85, 0, .25);
  const chaiGuy = this.person(12.4, 3.25, 0, { seed: 412 });
  this.spot(12.4, 5.25, 1.5, 'E', X('ચા અને નાસ્તો', 'Chai & snack stall'), () => A.openStall(X('ચા અને નાસ્તો', 'Chai & snacks'), CHAI_MENU, chaiGuy));
  this.shelf(16.2, -.6, 4.6, -Math.PI / 2, 19, ['#c8553d', '#f0b429', '#1f6f8b', '#4d8b55', '#e8dfd1']);
  this.pic(3.4, .58, signTex([['ડ્યૂટી-ફ્રી શોપ · DUTY-FREE', 36, 800, '#ffd166']], '#1b354d', '#fff', 512, 96), w / 2 - .08, 2.75, -.6, -Math.PI / 2, .2);
  this.spot(15.1, -.6, 1.6, 'E', X('ડ્યૂટી-ફ્રી ખરીદી', 'Duty-free shelf'), () => A.openStall(X('ડ્યૂટી-ફ્રી', 'Duty-free'), DUTY_MENU));

  // ---- NORTH: gate seating, boarding zones and the jet bridge door
  for (const gx of [-9.8, -7.4, -5.0]) for (const gz of [-8.6, -7.0]) { this.chair(gx, gz, Math.PI, '#295470'); this.chair(gx + .58, gz, Math.PI, '#295470'); }
  this.person(-9.8, -8.58, Math.PI, { seed: 501, st: 'sit', y: .46 });
  this.person(-6.82, -6.98, Math.PI, { seed: 508, st: 'sit', y: .46 });
  this.person(-5.0, -8.58, Math.PI, { seed: 515, st: 'sit', y: .46 });
  this.spot(-7.1, -7.8, 1.8, 'E', X('ગેટ પર બેસો / રાહ જુઓ', 'Wait at the gate'), () => A.openWait());

  this.box(1.9, 2.6, .1, this.mat('#1c2630', .4, .4), 8.4, 0, -d / 2 + .08, 0, .02);
  for (const dx of [-.46, .46]) this.box(.84, 2.3, .04, this.mat('#6f9fbb', .1, .4), 8.4 + dx, .06, -d / 2 + .15, 0, 0);
  this.pic(3.2, .66, signTex([['બોર્ડિંગ ગેટ · GATE', 44, 800, '#5ef28d'], ['ZONE 1 → 2 → 3', 28, 700, '#fff']], '#102b3d', '#fff', 512, 112), 8.4, 3.15, -d / 2 + .12, 0, .3);
  this.counter(6.0, -8.6, 2.2, '#143b52', '#eef2f5');
  const gateClerk = this.person(6.0, -9.5, 0, { who: crew(S.pass ? destBy(S.pass.to).airline : 'ac', 1), seed: 602 });
  this.spot(7.4, -7.6, 1.8, 'E', X('બોર્ડિંગ પાસ સ્કેન કરો', 'Scan boarding pass'), () => A.openGate(gateClerk));

  // Flying club: rent a plane and fly it yourself
  this.counter(-15.6, -2.4, 2.8, '#7a192e', '#f4f1ea');
  this.pic(3.6, .64, signTex([['ફ્લાઇંગ ક્લબ · FLYING CLUB', 38, 800, '#ffd166'], ['જાતે વિમાન ઉડાવ', 26, 700, '#fff']], '#5a1022', '#fff', 512, 100), -15.6, 2.75, -2.75, 0, .25);
  const captain = this.person(-15.6, -3.4, 0, { seed: 733, name: 'Captain' });
  this.spot(-15.6, -1.25, 1.6, 'E', X('જાતે વિમાન ઉડાવ', 'Fly a plane yourself'), () => A.openClub(captain));

  // travellers with trolleys add movement
  const wk = this.person(-11, 7, Math.PI / 2, { seed: 911 }); wk.route = [[OX - 11, OZ + 7], [OX + 9, OZ + 7], [OX + 9, OZ + 2]]; wk.ri = 0; wk.wait = 1; wk.stuck = 0;

  for (const [px, pz] of [[-w / 2 + .7, d / 2 - .7], [w / 2 - .7, d / 2 - .7], [-w / 2 + .7, -d / 2 + 1], [w / 2 - .7, -d / 2 + 1]]) this.plant(px, pz, 1.3);

  this.junk.push(bTex);
  let boardT = 0, objT = 0, paT = 9;
  const baseUpd = this.update.bind(this);
  this.update = dt => {
    baseUpd(dt);
    const now = nowMin(G);
    if (trayT >= 0) {
      trayT += dt;
      secTray.position.z = 1.6 - Math.min(3.6, trayT * .8);
      if (trayT > 4.5) { trayT = -1; G.sfx('coin'); }
    }
    boardT -= dt;
    if (boardT <= 0) {
      boardT = 1.5;
      drawBoard(bCtx, bCanvas.width, bCanvas.height, S.pass, now);
      bTex.needsUpdate = true;
    }
    objT -= dt;
    if (objT <= 0) { objT = .35; A.terminalHud(now); }
    paT -= dt;
    if (paT <= 0 && !G.talk) { paT = 34; A.paCall(now); }
  };
};

// ============================================================
// Jet bridge: the walk from the gate to the aircraft door
// ============================================================
Inside.prototype.jetbridge = function (o) {
  const G = this.G, A = G.airport, S = A.s, d0 = destBy(S.pass?.to || o.to), air = airOf(d0);
  safeFrom(this, A.ent);
  const w = 3, d = 18, h = 2.7;
  this.start = [0, d / 2 - 1.5, Math.PI];
  this.room(w, d, { wall: '#c9d1d7', accent: air.c, floor: 'carpet', h, trim: '#9aa6af', wins: [] });
  this.panels(1, 4, 12);
  const rib = this.mat('#59636d', .6, .3), rail = this.mat('#c5ced6', .25, .85);
  for (let z = -d / 2 + 1.2; z < d / 2 - 1; z += 2.4) { this.box(.06, h, .18, rib, -w / 2 + .04, 0, z, 0, 0); this.box(.06, h, .18, rib, w / 2 - .04, 0, z, 0, 0); this.box(w, .07, .18, rib, 0, h - .08, z, 0, 0); }
  for (const x of [-w / 2 + .12, w / 2 - .12]) this.box(.05, .05, d - 1.4, rail, x, .95, 0, 0, .02);
  const view = mkTex(256, 128, (g, cw, ch) => drawApron(g, cw * 1, ch, this.night));
  for (const z of [-3.6, 1.2, 6]) { this.pic(1.7, .8, view, -w / 2 + .08, 1.65, z, Math.PI / 2, .8); this.pic(1.7, .8, view, w / 2 - .08, 1.65, z, -Math.PI / 2, .8); }
  this.pic(2.2, .5, signTex([[air.n.en.toUpperCase(), 44, 800, '#ffffff'], [`${d0.flight} · ${d0.code}`, 30, 700, '#ffd166']], air.c, '#fff', 512, 116), 0, 2.28, -d / 2 + .06, 0, .4);
  this.box(1.2, 2.0, .06, this.mat('#e7ebee', .35, .5), 0, 0, -d / 2 + .06, 0, .02);
  const host = this.person(.8, -d / 2 + 1.1, .3, { who: crew(d0.airline, 2), seed: 760, name: 'Attendant' });
  const exit = this.st[0];
  if (exit) { exit.label = X('ગેટ પર પાછા', 'Back to the gate'); exit.act = () => G.enter('airport', { name: 'Regina Airport', door: A.ent }); }
  this.spot(0, -d / 2 + 1.6, 1.4, 'E', X('વિમાનમાં ચડો', 'Step aboard'), () => { host.talk = 2; G.enter('cabin', { to: d0.id, name: `${d0.flight} · ${d0.en}`, door: A.ent }); });
  announce(G, X(`${air.n.gu} ક્રૂ`, `${air.n.en} crew`), X(`ઝોન ${S.pass?.zone || 3}, સ્વાગત છે! જેટ બ્રિજ પર આગળ વધો. સીટ ${S.pass?.seat || ''}.`, `Zone ${S.pass?.zone || 3}, welcome! Walk down the jet bridge. Seat ${S.pass?.seat || ''}.`));
  const baseUpd = this.update.bind(this);
  this.update = dt => { baseUpd(dt); G.hud.objective(X('જેટ બ્રિજ', 'Jet bridge'), X('વિમાનના દરવાજા સુધી ચાલો', 'Walk to the aircraft door'), d0.flight); };
};

// ============================================================
// CABIN Interior
// ============================================================
Inside.prototype.cabin = function (o) {
  const G = this.G, A = G.airport, S = A.s;
  safeFrom(this, A.ent);
  const pass = S.pass || { to: o.to || 'vadodara', seat: '', cls: 'econ', dep: nowMin(G) };
  const dest = destBy(pass.to), air = airOf(dest), sc = seatOf(dest, pass.seat, pass.cls), L = sc.L, wide = dest.plane === 'b777';
  const { w, d, h } = L;
  pass.seat = `${sc.row.n}${sc.letter}`;
  this.start = [wide ? L.aisle : 0, d / 2 - 1.5, Math.PI];
  this.room(w, d, { wall: '#e8eef2', accent: air.c, floor: 'carpet', h, trim: '#cbd5dc', wins: [] });
  this.panels(wide ? 3 : 1, 5, 12);
  this.lamp(0, 2.3, -3, '#fff5e2', 14, 11);
  this.lamp(0, 2.3, 3, '#fff5e2', 12, 10);

  const exitSpot = this.st[0];
  if (exitSpot) {
    exitSpot.label = X('ટર્મિનલમાં પાછા', 'Back to terminal');
    exitSpot.act = () => {
      if (this.flying) return A.openFlightMenu(this, dest, pass);
      G.enter('airport', { name: 'Regina Airport', door: A.ent });
    };
  }

  // Overhead bins with latches
  const binM = this.mat('#dfe6eb', .4, .1), latch = this.mat('#9aa6af', .3, .8);
  const bins = wide ? [[-3.15, 1.0, 2.0], [0, 1.6, 2.16], [3.15, 1.0, 2.0]] : [[-1.55, 1.15, 2.0], [1.55, 1.15, 2.0]];
  for (const [bx, bw, by] of bins) {
    this.box(bw, .44, d - 3.2, binM, bx, by, -.2, 0, .12);
    for (let z = -d / 2 + 2.4; z < d / 2 - 2.6; z += 1.35) for (const sd of bx ? [-Math.sign(bx)] : [-1, 1]) this.box(.03, .05, .3, latch, bx + sd * (bw / 2 + .01), by + .14, z, 0, 0);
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
  this.pic(1.5, .36, beltTex, 0, 2.3, -d / 2 + .24, 0, 1.1);
  this.junk.push(beltTex);

  // Shared dynamic cabin window texture
  const winCanvas = mkCanvas(512, 256);
  const winCtx = winCanvas.getContext('2d');
  drawCabinWin(winCtx, winCanvas.width, winCanvas.height, dest, 0);
  const winTex = new THREE.CanvasTexture(winCanvas);
  winTex.colorSpace = THREE.SRGBColorSpace;
  winTex.anisotropy = 4;
  this.junk.push(winTex);
  for (const r of L.rows) {
    this.pic(wide ? .5 : .82, .56, winTex, -w / 2 + .04, 1.38, r.z, Math.PI / 2, .95);
    this.pic(wide ? .5 : .82, .56, winTex, w / 2 - .04, 1.38, r.z, -Math.PI / 2, .95);
  }

  // Seats in the airline's colours; business pods get a shell
  const seatM = this.mat(air.c === '#14161b' ? '#33373f' : air.c, .82), bizM = this.mat('#5b2338', .7), myM = this.mat('#e09b28', .7), head = this.mat(air.a, .9), shell = this.mat('#d8d2c6', .4, .1);
  for (const r of L.rows) {
    const z = r.z;
    for (const [letter, sx] of r.seats) {
      const mine = r === sc.row && letter === sc.letter, pod = wide && r.biz;
      const m = mine ? myM : r.biz ? bizM : seatM, sw = pod ? .66 : wide ? .46 : .5;
      this.box(sw, .1, .52, m, sx, .4, z, 0, .04);
      this.box(sw - .02, .58, .1, m, sx, .46, z + .24, 0, .04);
      this.box(sw - .06, .1, .08, head, sx, .96, z + .22, 0, .03);
      if (pod) { this.box(.05, .95, 1.25, shell, sx - .43, .2, z - .05, 0, .02); this.box(.05, .95, 1.25, shell, sx + .43, .2, z - .05, 0, .02); this.box(.86, .7, .06, shell, sx, .2, z + .5, 0, .02); }
    }
    if (!wide) { this.hard(-1.14, z, 1.25, .62); this.hard(1.14, z, 1.25, .62); }
    else if (r.biz) for (const x of [-3, 0, 3]) this.hard(x, z, x ? .9 : 2.0, .9);
    else { this.hard(-2.7, z, 1.45, .6); this.hard(0, z, 1.95, .6); this.hard(2.7, z, 1.45, .6); }
  }
  this.cyl(.11, .04, this.mat('#ffd166', 1, 0, 2.2), sc.x, 1.9, sc.z);

  // Seat-back screen with the moving map, in front of the player's seat
  const mapCv = mkCanvas(320, 196), mapCtx = mapCv.getContext('2d');
  drawMovingMap(mapCtx, mapCv.width, mapCv.height, dest, 0);
  const mapTex = new THREE.CanvasTexture(mapCv); mapTex.colorSpace = THREE.SRGBColorSpace; this.junk.push(mapTex);
  this.screen(.5, .31, mapTex, sc.x, 1.0, sc.z - .5, 0);

  // Flight attendants & passengers
  const att = this.person(wide ? L.aisle : .5, -d / 2 + 1.4, 0, { who: crew(dest.airline, 3), seed: 707, name: 'Attendant' });
  if (wide) this.person(-L.aisle, -d / 2 + 1.6, 0, { who: crew(dest.airline, 4), seed: 715 });
  const mateX = sc.mate ? sc.mate[1] : sc.x;
  const mate = sc.mate ? this.person(mateX, sc.z, Math.PI, { seed: 719 + sc.row.n * 7, st: 'sit', y: .42, name: 'Passenger' }) : null;
  L.rows.forEach((r, i) => {
    if (r === sc.row) return;
    const seats = r.seats, s = seats[(i * 3 + 1) % seats.length];
    this.person(s[1], r.z, Math.PI, { seed: 730 + i * 13, st: 'sit', y: .42 });
  });

  this.spot(sc.ax || (sc.x > 0 ? .18 : -.18), sc.z, 1.15, 'E', X(`સીટ ${pass.seat} પર બેસો`, `Sit in seat ${pass.seat}`), () => {
    if (this.flying) return A.openFlightMenu(this, dest, pass);
    this.seated = true;
    G.player.x = OX + sc.x;
    G.player.z = OZ + sc.z;
    G.player.yaw = Math.PI;
    // Hand off to src/plane.js if present
    if (typeof G.plane?.passenger === 'function') {
      let doneOnce = false;
      const done = () => { if (doneOnce) return; doneOnce = true; A.finishFlight(pass); };
      this.flying = true;
      pass.inFlight = true;
      G.persist();
      G.hud.note(X(`${dest.gu} માટે ઉડાન શરૂ!`, `Taking off for ${dest.en}!`), 'ok');
      try {
        G.plane.passenger({ to: dest, seat: pass.seat, done });
      } catch (e) {
        console.warn('plane.passenger failed, using cabin fallback', e);
        this.flying = false;
        this.startFallback();
      }
      return;
    }
    this.startFallback();
  });

  if (mate) this.spot(sc.ax || (mateX > 0 ? .25 : -.25), sc.z - 1.0, .95, 'E', X('બાજુના મુસાફર સાથે વાત', 'Chat with seatmate'), () => A.chatSeatmate(mate, dest));
  this.spot(wide ? L.aisle : .2, -d / 2 + 2.1, 1.3, 'E', X('એટેન્ડન્ટ · ચા સેવા', 'Attendant · tea service'), () => A.teaService(att, pass));
  announce(G, X(`${air.n.gu} કેપ્ટન`, `${air.n.en} captain`), X(`${dest.flight} ${dest.gu} જશે. તમારો સામાન ઉપરના ખાનામાં મૂકીને સીટ ${pass.seat} પર બેસો.`, `${dest.flight} to ${dest.en}. Stow your bag in the overhead bin and take seat ${pass.seat}.`));

  this.startFallback = () => {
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

  let winT = 0, mapT = 0;
  const baseUpd = this.update.bind(this);
  this.update = dt => {
    baseUpd(dt);
    if (!this.flying) {
      G.hud.objective(X(`${air.n.gu} · ${dest.flight}`, `${air.n.en} · ${dest.flight}`), X(`સીટ ${pass.seat} સુધી ચાલો અને બેસો`, `Walk to seat ${pass.seat} and sit down`));
      return;
    }
    if (!this.dur) return;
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
      announce(G, X(`${air.n.gu} ક્રૂ`, `${air.n.en} crew`), X('ગરમ ચા કે ખાખરા જોઈએ, બકા?', 'Would you like hot chai or khakhra?'));
    }
    winT -= dt;
    if (winT <= 0) { winT = .15; drawCabinWin(winCtx, winCanvas.width, winCanvas.height, dest, p); winTex.needsUpdate = true; }
    mapT -= dt;
    if (mapT <= 0) { mapT = .5; drawMovingMap(mapCtx, mapCv.width, mapCv.height, dest, p); mapTex.needsUpdate = true; }
    G.hud.objective(X(`${dest.gu} તરફ ઉડાન`, `Flying to ${dest.en}`), X('E દબાવીને ચા, વાત કે Skip કરો', 'Press E for tea, chat or Skip'), `${Math.max(0, Math.ceil(this.dur - this.ft))}s`);
    if (!G.talk) {
      G.hud.hint('E', X('ફ્લાઇટ મેનુ (ચા / Skip)', 'Flight menu (tea / Skip)'));
      G.act = () => A.openFlightMenu(this, dest, pass);
    }
    if (this.ft >= this.dur) { this.flying = false; this.dur = 0; A.finishFlight(pass); }
  };
};

// ============================================================
// ARRIVALS Hall (Vadodara + Canadian cities) with a baggage carousel
// ============================================================
const LOCALS = {
  toronto: { wall: '#e8eef5', stall: X('ટોરોન્ટો કોફી અને શાવરમા', 'Toronto coffee & shawarma'), items: [{ ...X('શાવરમા રૅપ', 'Shawarma wrap'), c: 9, h: 55, m: 10 }, { ...X('મેપલ લાટે', 'Maple latte'), c: 5, e: 18, w: 28 }], who: X('કઝિન પાર્થ', 'Cousin Parth') },
  calgary: { wall: '#f0ece4', stall: X('સ્ટેમ્પીડ પેનકેક કાર્ટ', 'Stampede pancake cart'), items: [{ ...X('પેનકેક અને સિરપ', 'Pancakes & syrup'), c: 7, h: 52, m: 12 }, { ...X('હોટ કોફી', 'Hot coffee'), c: 4, w: 32, e: 14 }], who: X('દોસ્ત મિત', 'Friend Mit') },
  vancouver: { wall: '#e5efec', stall: X('રેઈની માચા અને છત્રી', 'Rainy matcha & tea'), items: [{ ...X('ગરમ માચા લાટે', 'Hot matcha latte'), c: 6, w: 28, e: 20, m: 10 }, { ...X('ડમ્પ્લિંગ્સ', 'Steamed dumplings'), c: 8, h: 48, m: 8 }], who: X('બેન પ્રિયા', 'Sister Priya') },
  montreal: { wall: '#ece8f1', stall: X('પુતીન અને બેગલ કાર્ટ', 'Poutine & bagel cart'), items: [{ ...X('વેજ પુતીન', 'Veg poutine'), c: 10, h: 58, m: 12 }, { ...X('ગરમ બેગલ', 'Warm bagel'), c: 4, h: 30, m: 6 }], who: X('માસી હેતલ', 'Aunt Hetal') },
  saskatoon: { wall: '#eef1e9', stall: X('સસ્કેટૂન બેરી પાઈ', 'Saskatoon berry pie'), items: [{ ...X('બેરી પાઈ સ્લાઇસ', 'Berry pie slice'), c: 5, h: 35, m: 14 }, { ...X('ફિલ્ટર કોફી', 'Hot coffee'), c: 3, w: 35, e: 12 }], who: X('ભાઈબંધ કેવલ', 'Buddy Keval') },
};
Inside.prototype.arrivals = function (o) {
  const G = this.G, A = G.airport, S = A.s;
  safeFrom(this, A.ent);
  let dest = destBy(o.to || S.at || 'vadodara');
  if (S.via && destBy(S.via).city === dest.city) dest = destBy(S.via);
  const vad = dest.city === 'vadodara', local = LOCALS[dest.city] || LOCALS.saskatoon;
  const w = vad ? 20 : 18, d = 13, h = 4.2;
  this.start = [0, d / 2 - 1.5, Math.PI];
  this.room(w, d, { wall: vad ? '#f7ece0' : local.wall, accent: dest.c, floor: 'tile', h, trim: '#e6e1d8', wins: [] });
  this.panels(3, 2, 18);
  this.lamp(0, 3.7, 0, vad ? '#ffdfb3' : '#edf6ff', 18, 14);

  const exitSpot = this.st[0];
  if (exitSpot) { exitSpot.label = X('રેજાઈના પાછા ફરો', 'Head back to Regina'); exitSpot.act = () => A.openReturnCounter(dest); }

  this.pic(vad ? 7.4 : 5.8, 1.0, signTex(
    vad ? [['વડોદરા એરપોર્ટ · BDQ · સ્વાગત છે!', 40, 800, '#ffd166'], ['WELCOME TO VADODARA · SANSKARI NAGARI', 24, 600, '#fff']]
      : [[`${dest.gu} · ${dest.code}`, 44, 800, '#ffd166'], [`WELCOME TO ${dest.en.toUpperCase()}`, 26, 700, '#fff']],
    dest.c, '#fff', 512, 128
  ), 0, 3.35, -d / 2 + .06, 0, .2);
  this.pic(4.6, 2.3, drawCityPoster(dest.city), -w / 2 + .05, 1.95, -1.2, Math.PI / 2, .12);

  // ---- baggage carousel: the player's own bag (orange, with a tag) comes round after a few seconds
  const cx = w / 2 - 3.8, cz = 2.2, cw = 4.2, cd = 2.0;
  this.box(cw, .42, cd, this.mat('#2b3138', .55, .4), cx, 0, cz, 0, .25);
  this.box(cw - 1.3, .3, cd - 1.2, this.mat('#aeb8c0', .25, .85), cx, .42, cz, 0, .1);
  this.hard(cx, cz, cw, cd);
  this.pic(2.6, .56, signTex([['સામાન · BAGGAGE', 40, 800, '#ffd166'], [`${dest.flight} · YQR`, 26, 700, '#fff']], '#1b2a36', '#fff', 512, 112), cx, 3.0, cz, 0, .35);
  const bagGeo = new RoundedBoxGeometry(.52, .26, .36, 2, .07), handle = new THREE.BoxGeometry(.22, .06, .05), bags = [];
  const claim = S.claim && S.claim.city === dest.city ? S.claim : null;
  ['#2f4b6e', '#6e2f3a', '#3c3c44', '#54704a', '#7a6a50', '#e07b1a'].forEach((col, i) => {
    const mine = i === 5;
    if (mine && !claim) return;
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: .55 }), q = new THREE.Mesh(bagGeo, m), g = new THREE.Mesh(handle, m);
    g.position.y = .16; q.add(g); q.castShadow = true; q.visible = !mine; this.g.add(q); this.junk.push(m);
    if (mine) { const tm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .6 }), t = new THREE.Mesh(handle, tm); t.position.set(.2, .15, .12); q.add(t); this.junk.push(tm); }
    bags.push({ q, u: i / 6, mine });
  });
  this.junk.push(bagGeo, handle);
  const hx = cw / 2 - .34, hz = cd / 2 - .3, lx = hx * 2, lz = hz * 2, per = 2 * (lx + lz);
  const place = b => {
    let s = (b.u % 1) * per, x, z, ry = 0;
    if (s < lx) { x = -hx + s; z = hz; }
    else if ((s -= lx) < lz) { x = hx; z = hz - s; ry = Math.PI / 2; }
    else if ((s -= lz) < lx) { x = hx - s; z = -hz; }
    else { x = -hx; z = -hz + (s - lx); ry = Math.PI / 2; }
    b.q.position.set(cx + x, .56, cz + z); b.q.rotation.y = ry;
  };
  bags.forEach(place);
  let bagT = 0;
  this.spot(cx, cz + cd / 2 + .7, 1.5, 'E', X('તમારી બેગ ઉપાડો', 'Pick up your bag'), () => {
    const b = bags.find(v => v.mine);
    if (!b || !S.claim) return G.hud.note(X('તમારો સામાન તમારી પાસે જ છે.', 'You already have your luggage.'), 'ok');
    if (bagT < 6) return G.hud.note(X('બેગ હજી આવે છે…', 'Your bag is still on its way…'));
    b.q.visible = false; bags.splice(bags.indexOf(b), 1);
    G.hud.note(X(`બેગ મળી ગઈ (${S.claim.kg} કિલો). ખાખરા સલામત!`, `Got your bag (${S.claim.kg} kg). The khakhra survived!`), 'ok');
    S.claim = null; G.life.s.mood = clamp(G.life.s.mood + 4, 0, 100); G.sfx('coin'); G.persist();
  });

  if (vad) {
    const mar = this.mat('#ff941a', .8), yel = this.mat('#ffd13b', .8);
    for (let i = -8; i <= 8; i++) this.put(new THREE.SphereGeometry(.12, 8, 6), i % 2 ? mar : yel, i * .58, 2.6 - Math.abs(Math.sin(i * .6)) * .32, -d / 2 + .24);
    const nm = G.myName();
    this.pic(2.8, .92, signTex([['સ્વાગત છે ' + nm + '!', 42, 800, '#7a1220'], ['WELCOME HOME ' + nm.toUpperCase(), 24, 700, '#1a1a1a']], '#ffe08a', '#7a1220', 512, 128), -3.2, 1.95, -.8, 0, .15);
    const mum = this.person(-3.9, -1.6, 0, { seed: 801, name: 'Mum' });
    const kaka = this.person(-2.5, -1.6, 0, { seed: 814, name: 'Uncle' });
    this.spot(-3.9, -.5, 1.4, 'E', X('મમ્મી સાથે વાત કરો', 'Talk to Mum'), () => A.talkCity(mum, 'vad_mum'));
    this.spot(-2.5, -.5, 1.4, 'E', X('કાકા સાથે વાત કરો', 'Talk to Uncle'), () => A.talkCity(kaka, 'vad_kaka'));
    this.counter(4.6, -1.8, 3.6, '#b8421b', '#f7e6cf');
    this.pic(3.2, .62, signTex([['સેવ ઉસળ અને મસાલા ચા', 38, 800, '#ffd166'], ['SEV USAL & CHAI', 22, 600, '#fff']], '#7a2510', '#fff', 512, 108), 4.6, 2.2, -2.1, 0, .2);
    const sevGuy = this.person(4.6, -2.7, 0, { seed: 822 });
    this.spot(4.6, -.8, 1.5, 'E', X('સેવ ઉસળ અને ચા', 'Sev usal & chai'), () => A.openStall(X('વડોદરા નાસ્તો', 'Vadodara snacks'), [
      { ...X('ગરમાગરમ સેવ ઉસળ', 'Hot sev usal'), c: 0, h: 60, w: 30, m: 18, free: true },
      { ...X('કટિંગ મસાલા ચા', 'Cutting masala chai'), c: 0, w: 45, e: 22, m: 14, free: true },
      { ...X('ફાફડા-જલેબી', 'Fafda-jalebi'), c: 4, h: 52, m: 16 },
    ], sevGuy));
  } else {
    this.counter(4.0, -1.8, 3.0, dest.c, '#f1ece2');
    const clerk = this.person(4.0, -2.7, 0, { seed: 845 });
    this.spot(4.0, -.8, 1.5, 'E', local.stall, () => A.openStall(local.stall, local.items, clerk));
    const friend = this.person(-3.2, -1.4, 0, { seed: 860 });
    this.spot(-3.2, -.3, 1.5, 'E', local.who, () => A.talkCity(friend, dest.city));
  }

  // Return-home ticket counter (always guarantees a way back to Regina!)
  this.counter(0, -d / 2 + 2.0, 3.8, airOf(dest).c, '#f5f2ec');
  const desk = this.person(0, -d / 2 + 1.15, 0, { who: crew(dest.airline, 0), seed: 890 });
  this.spot(0, -d / 2 + 3.0, 1.9, 'E', X('રેજાઈનાની રિટર્ન ટિકિટ', 'Return flight to Regina'), () => A.openReturnCounter(dest, desk));
  this.plant(-w / 2 + .6, d / 2 - .6);
  this.plant(w / 2 - .6, d / 2 - .6);

  const baseUpd = this.update.bind(this);
  this.update = dt => {
    baseUpd(dt);
    bagT += dt;
    for (const b of bags) {
      b.u += dt * .055;
      if (b.mine && !b.q.visible && bagT > 6) { b.q.visible = true; G.sfx('bell'); G.hud.note(X('તમારી બેગ બેલ્ટ પર આવી ગઈ!', 'Your bag is on the belt!'), 'ok'); }
      place(b);
    }
    G.hud.objective(X(`${dest.gu} એરપોર્ટ`, `${dest.en} Arrivals`), S.claim && claim ? X('બેલ્ટ પરથી બેગ ઉપાડો', 'Collect your bag from the carousel') : X('ફરો અથવા કાઉન્ટર પરથી રેજાઈના પાછા જાવ', 'Explore, then book your flight home at the counter'));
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
    useAero(G.M);
    this.ent = this.findEntrance();
  }
  get s() {
    const L = this.G.life.s;
    const S = L.air ||= { pass: null, trips: 0, at: null, visited: {}, loan: 0, bag: 1 };
    S.pts ??= 0;
    const p = S.pass;
    if (p && !p.airline) { // ticket saved before the airlines changed
      const d = destBy(p.to);
      Object.assign(p, { airline: d.airline, flight: d.flight, gate: d.gate, code: d.code, seat: pickSeat(d, p.cls, p.seatPref) });
    }
    return S;
  }
  blip() { return { x: this.ent.x, z: this.ent.z }; }

  // The public entrance: the road side of the terminal building
  findEntrance() {
    const G = this.G, T = G.M?.aero?.terminal || [-3110.2, 1610];
    const q = G.roads?.near?.(T[0], T[1], e => e.main, 7) || G.roads?.near?.(T[0], T[1], e => e.car !== false, 7);
    if (q) {
      const dx = T[0] - q.x, dz = T[1] - q.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len, base = (q.e.w || 8) / 2 + 3;
      let off = base;
      for (const o of [base, base + 2.5, base + 5, base + 8]) if (G.clear(q.x + ux * o, q.z + uz * o, 2.2, .5)) { off = o; break; }
      return { x: q.x + ux * off, z: q.z + uz * off, rx: q.x, rz: q.z, yaw: Math.atan2(-ux, -uz), road: 'Terminal' };
    }
    // no road near the terminal: fall back to a main road at the west end of town
    const M = G.M, p = {};
    const e = M.edges.filter(v => v.main).sort((a, b) => a.p[0] - b.p[0])[0];
    if (e) { sampleEdge(e, e.len / 2, p); return { x: p.x - p.dz * (e.w / 2 + 6), z: p.z + p.dx * (e.w / 2 + 6), rx: p.x, rz: p.z, yaw: Math.atan2(p.dz, -p.dx), road: 'Regina Avenue' }; }
    return { x: T[0], z: T[1], rx: T[0], rz: T[1], yaw: 0, road: 'Terminal' };
  }

  // Outdoors update: spawn/despawn terminal front model and show E hint
  update() {
    const G = this.G, F = G.focus, P = G.player, e = this.ent;
    airfield(G); // runways, taxiways and parked aircraft, built only when near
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
        if (this.s.at) return G.enter('arrivals', { to: this.s.at, name: CITY[this.s.at]?.en || 'Arrivals', door: this.ent });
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
    if (d.city === 'vadodara' && !p.passportDone) {
      return G.hud.objective(X('પાસપોર્ટ તપાસ', 'Passport control'), X('ઇન્ટરનેશનલ કાઉન્ટર પર પાસપોર્ટ બતાવો', 'Show your passport at the international booth'), p.gate);
    }
    if (diff > 12) {
      return G.hud.objective(X(`ગેટ ${p.gate} પર રાહ જુઓ`, `Wait at Gate ${p.gate}`), X(`બોર્ડિંગ ${Math.ceil(diff - 12)} મિનિટમાં`, `Boarding opens in ${Math.ceil(diff - 12)} min`), fmtClock(p.dep));
    }
    if (!p.called) {
      p.called = true;
      G.sfx('bell');
      G.hud.big(X('બોર્ડિંગ ચાલુ!', 'Now boarding!'), `${d.flight} · ${p.gate} · ${esc(p.name)}`);
      G.hud.say(G.hud.lang() === 'en' ? `${airOf(d).n.en} PA` : `${airOf(d).n.gu} જાહેરાત`, X(`મહેમાન ${p.name}, ફ્લાઇટ ${d.flight} ${d.gu} માટે ગેટ ${p.gate} પર આવો!`, `Passenger ${p.name}, flight ${d.flight} to ${d.en} is boarding at gate ${p.gate}!`));
      G.persist();
    }
    G.hud.objective(X('બોર્ડિંગ ચાલુ!', 'Now boarding!'), X(`ગેટ ${p.gate} પર પાસ સ્કેન કરો`, `Scan your boarding pass at gate ${p.gate}`), p.seat);
  }

  // ---------- Core booking / cancel / rebook actions
  book(id, cls = 'econ', upgrade = false) {
    const G = this.G, S = this.s, d = destBy(id);
    if (S.pass && !S.pass.boarded) {
      G.hud.note(X('પહેલાંથી જ એક ટિકિટ બુક છે. પહેલાં એ રદ કરો.', 'You already have a ticket. Cancel it first.'), 'warn');
      return false;
    }
    if (upgrade && S.pts < UPGRADE_PTS) return false;
    const price = !upgrade && cls === 'biz' ? d.biz : d.econ;
    if (!G.life.spend(price, X(`${d.gu} ફ્લાઇટ`, `Flight to ${d.en}`))) return false;
    if (upgrade) S.pts -= UPGRADE_PTS;
    const now = nowMin(G);
    const dep = nextDep(d, now, 18); // enough time to check in & clear security
    const seat = pickSeat(d, cls, this.seatPref);
    S.pass = {
      id: `${d.code}-${dep}`, to: d.id, airline: d.airline, flight: d.flight, code: d.code, cls, paid: price,
      bag: S.bag ?? 1, bagPaid: 0, seat, seatPref: this.seatPref, zone: cls === 'biz' ? 1 : this.seatPref === 'win' ? 2 : 3,
      gate: d.gate, dep, name: G.myName(),
      checkedIn: false, securityDone: false, trayDone: false, passportDone: false, extraCheck: false, called: false, boarded: false, missed: 0, inFlight: false,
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
    if (!paid) G.hud.note(X(`આ વખતે ${airOf(d).n.gu}એ ફી માફ કરી!`, `${airOf(d).n.en} covered the rebooking fee this time!`), 'ok');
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
      const mine = p && p.to === d.id;
      const dep = mine ? p.dep : nextDep(d, now);
      const st = dep - now < -8 ? X('ચૂકાઈ', 'Missed') : dep - now <= 12 ? X('બોર્ડિંગ!', 'Boarding!') : X('સમયસર', 'On time');
      return {
        k: mine ? 'hot' : '',
        t: X(`${d.flight} · ${d.gu}`, `${d.flight} · ${d.en}`),
        d: X(`${airOf(d).n.gu} · ગેટ ${d.gate} · ${st.gu}`, `${airOf(d).n.en} · Gate ${d.gate} · ${st.en}`),
        r: fmtClock(dep),
        on: () => !p && this.openBooking(null, d.airline),
      };
    });
    G.lifeui.menu(X('ફ્લાઇટ ડિપાર્ચર બોર્ડ', 'Departures'), `${esc(fmtClock(now))} · YQR`, rows);
  }

  // one desk per airline: book there, or check in for that airline's flight
  openDesk(clerk, al) {
    if (clerk) clerk.talk = 3;
    const G = this.G, p = this.s.pass;
    if (!p) return this.openBooking(clerk, al);
    const d = destBy(p.to);
    if (d.airline !== al) return G.hud.note(X(`તમારી ફ્લાઇટ ${airOf(d).n.gu}ની છે. એમના કાઉન્ટર પર જાઓ.`, `Your flight is with ${airOf(d).n.en}. Please use their desk.`), 'warn');
    this.openCheckIn(clerk);
  }

  openBooking(clerk, al) {
    if (clerk) clerk.talk = 3;
    const G = this.G, p = this.s.pass;
    if (p) {
      const now = nowMin(G), missed = now - p.dep > 8;
      const rows = [
        ...(missed ? [{ k: 'hot', t: X('આગલી ફ્લાઇટમાં બદલો', 'Move to next departure'), r: money(REBOOK_FEE), on: () => this.rebookMissed() }] : []),
        { t: X('બોર્ડિંગ પાસ જુઓ', 'View boarding pass'), on: () => this.showPass() },
        { t: X('ટિકિટ રદ કરો (૮૦% રિફંડ)', 'Cancel flight (80% refund)'), r: money(Math.round((p.paid + (p.bagPaid || 0)) * .8)), off: p.boarded || now >= p.dep, on: () => this.cancelPass() },
      ];
      return G.lifeui.menu(X('તમારી બુકિંગ', 'Your booking'), passCardHtml(o => G.lifeui.b(o), p, now), rows);
    }
    const rows = DESTS.filter(d => !al || d.airline === al).map(d => ({
      t: X(`${d.gu} (${d.code})`, `${d.en} (${d.code})`),
      d: X(`${airOf(d).n.gu} ${d.flight} · દર ${d.freq} મિ.${d.plane === 'b777' ? ' · 777' : ''}`, `${airOf(d).n.en} ${d.flight} · every ${d.freq} min${d.plane === 'b777' ? ' · 777' : ''}`),
      r: `${money(d.econ)} / ${money(d.biz)}`,
      on: () => this.pickFare(d),
    }));
    const who = al ? AIR[al].n : X('બધી એરલાઇન', 'All airlines');
    G.lifeui.menu(X(`${who.gu} · ક્યાં જવું છે?`, `${who.en} · Where to?`), G.lifeui.t(X(`${POINTS.gu}: ${this.s.pts}. ${DISCLAIMER.gu}`, `${POINTS.en}: ${this.s.pts}. ${DISCLAIMER.en}`)), rows);
  }

  pickFare(d) {
    const G = this.G, pts = this.s.pts;
    G.lifeui.menu(X(`${d.gu} (${d.code})`, `${d.en} (${d.code})`), `${esc(airOf(d).n.en)} ${esc(d.flight)} · ${d.hrs} h`, [
      { t: X('ઇકોનોમી ક્લાસ', 'Economy class'), d: X('મફત મસાલા ચા અને બિસ્કિટ', 'Free masala chai & biscuit'), r: money(d.econ), off: !G.life.can(d.econ), on: () => this.book(d.id, 'econ') },
      { k: 'hot', t: X('બિઝનેસ ક્લાસ', 'Business class'), d: d.plane === 'b777' ? X('સૂવાય એવું પોડ, પહેલો ઝોન, ગરમ નાસ્તો', 'Private pod, zone 1, hot snacks') : X('આગળની સીટ, પહેલો ઝોન, ગરમ નાસ્તો', 'Front row, zone 1, hot snacks'), r: money(d.biz), off: !G.life.can(d.biz), on: () => this.book(d.id, 'biz') },
      { t: X(`${UPGRADE_PTS} પોઇન્ટથી બિઝનેસ`, `Business with ${UPGRADE_PTS} points`), d: X(`તમારા પોઇન્ટ: ${pts}`, `You have ${pts} points`), r: money(d.econ), off: pts < UPGRADE_PTS || !G.life.can(d.econ), on: () => this.book(d.id, 'biz', true) },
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
    const rent = (kind, fee, al) => { if (L.spend(fee, X('વિમાન ભાડે', 'Aircraft rental'))) { G.sfx('bell'); G.plane.pilot(kind, al); } };
    const go = (kind, fee, name, d, on) => ({ t: name, d, r: money(fee), off: !L.can(fee), on: on || (() => rent(kind, fee)) });
    const liveries = () => G.lifeui.menu(X('બોઇંગ ૭૭૭ · કયા રંગ?', 'Boeing 777 · pick the livery'), G.lifeui.t(DISCLAIMER), ['ac', 'ws', 'ga'].map(al => ({ t: AIR[al].n, r: money(600), off: !L.can(600), on: () => rent('b777', 600, al) })));
    G.lifeui.menu(X('ફ્લાઇંગ ક્લબ', 'Flying club'), esc(G.hud.t(X('કેપ્ટન: રનવે પરથી ઉડ, શહેર જો અને પાછો રનવે પર ઉતાર.', 'Captain: take off, see the city, and land back on the runway.'), ' · ')), [
      go('prop', 60, X('નાનું વિમાન', 'Small propeller plane'), X('સહેલું, શીખવા માટે સારું', 'Easy to fly, good for learning')),
      go('jet', 240, X('ગરબા એર જેટ', 'Garba Air jet'), X('ઝડપી અને ભારે, અનુભવી માટે', 'Fast and heavy. Try the small one first')),
      go('b777', 600, X('બોઇંગ ૭૭૭', 'Boeing 777'), X('૨૩૦ ટન. લાંબો રનવે જોઈએ.', '230 tonnes. Needs most of the runway.'), liveries),
    ]);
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
        { t: X('બારીની સીટ લો', 'Switch to window seat'), off: p.seatPref === 'win', on: () => { p.seatPref = 'win'; p.seat = pickSeat(destBy(p.to), p.cls, 'win'); G.persist(); this.showPass(); } },
        { t: X('આઇલ સીટ લો', 'Switch to aisle seat'), off: p.seatPref === 'aisle', on: () => { p.seatPref = 'aisle'; p.seat = pickSeat(destBy(p.to), p.cls, 'aisle'); G.persist(); this.showPass(); } },
        { t: X('બોર્ડિંગ પાસ જુઓ', 'View boarding pass'), on: () => this.showPass() },
        { t: X('બુકિંગ બદલો કે રદ કરો', 'Change or cancel booking'), on: () => this.openBooking() },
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
    rows.push({ t: X('બુકિંગ બદલો કે રદ કરો', 'Change or cancel booking'), on: () => this.openBooking() });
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
    const G = this.G, d = destBy(p.to);
    p.seatPref = pref;
    p.seat = pickSeat(d, p.cls, pref);
    p.zone = p.cls === 'biz' ? 1 : pref === 'win' ? 2 : 3;
    const finish = () => {
      p.checkedIn = true;
      G.sfx('bell');
      G.persist();
      G.hud.say(G.hud.lang() === 'en' ? `${airOf(d).n.en} desk` : `${airOf(d).n.gu} કાઉન્ટર`, X(`આઈડી બરાબર! સીટ ${p.seat}, ગેટ ${p.gate}, ઝોન ${p.zone}. હવે સિક્યુરિટી પર જાઓ.`, `All set! Seat ${p.seat}, Gate ${p.gate}, zone ${p.zone}. Head to security.`));
      this.showPass();
    };
    if (d.hrs < 1.5) return finish();
    G.lifeui.menu(X('જમવામાં શું?', 'Choose your meal'), G.lifeui.t(X('ટિકિટમાં એક ભોજન સામેલ છે.', 'One meal is included with your ticket.')), MEALS.map((m, i) => ({ t: m, on: () => { p.meal = i; finish(); } })));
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
        G.inside?.runTray?.();
        G.sfx('door');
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
    this.clearSecurity(p, X('એકદમ ક્લિયર! શુભ યાત્રા.', 'All clear! Have a safe flight.'), 2);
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

  openPassport(officer) {
    const G = this.G, p = this.s.pass;
    if (!p || destBy(p.to).city !== 'vadodara') return G.hud.note(X('પાસપોર્ટ ફક્ત ઇન્ટરનેશનલ ફ્લાઇટ (વડોદરા) માટે.', 'Passport control is only for the international flight to Vadodara.'));
    if (!p.securityDone) return G.hud.note(X('પહેલાં સિક્યુરિટી તપાસ પૂરી કરો!', 'Clear security first!'), 'warn');
    if (p.passportDone) return G.hud.note(X('સિક્કો વાગી ગયો છે. ગેટ પર જાઓ.', 'Already stamped. Head to the gate.'), 'ok');
    if (officer) officer.talk = 4;
    const done = line => { p.passportDone = true; G.sfx('coin'); G.persist(); G.hud.say(G.hud.lang() === 'en' ? 'Border officer' : 'ઇમિગ્રેશન ઓફિસર', line); };
    G.lifeui.menu(X('પાસપોર્ટ તપાસ', 'Passport control'), G.lifeui.t(X(`${G.myName()}, ભારત જવાનું કારણ?`, `${G.myName()}, reason for your trip to India?`)), [
      { t: X('ઘરે, મમ્મીને મળવા', 'Home, to see my mum'), on: () => done(X('સરસ. સેવ ઉસળ મારા વતી પણ ખાજો. ઠક્! સિક્કો.', 'Lovely. Have some sev usal for me. Stamp!')) },
      { t: X('લગ્ન અને ગરબા', 'A wedding and garba'), on: () => done(X('નવરાત્રિની મજા કરજો! ઠક્! સિક્કો.', 'Enjoy the garba! Stamp!')) },
      { t: X('ફક્ત ફાફડા-જલેબી', 'Only for fafda-jalebi'), on: () => done(X('પ્રામાણિક જવાબ. ઠક્! સિક્કો.', 'An honest answer. Stamp!')) },
    ]);
  }

  // terminal loudspeaker: the next departure, in the airline's name
  paCall(now) {
    const d = DESTS.reduce((a, b) => nextDep(b, now) < nextDep(a, now) ? b : a), a = airOf(d), t = fmtClock(nextDep(d, now));
    const lines = [
      X(`${a.n.gu}ની ફ્લાઇટ ${d.flight}, ${d.gu}, ગેટ ${d.gate}, સમય ${t}.`, `${a.n.en} flight ${d.flight} to ${d.en}, gate ${d.gate}, departing ${t}.`),
      X('તમારો સામાન ધ્યાન બહાર ન મૂકશો.', 'Please do not leave your baggage unattended.'),
      X(`બોર્ડિંગ ઝોન પ્રમાણે: પહેલાં ઝોન ૧. આગલી ફ્લાઇટ ${d.flight}.`, `We board by zones, zone 1 first. Next flight: ${d.flight}.`),
    ];
    announce(this.G, PA, pick(lines));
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
    if (destBy(p.to).city === 'vadodara' && !p.passportDone) return G.hud.note(X('પહેલાં પાસપોર્ટ તપાસ કરાવો!', 'Passport control first!'), 'warn');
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
    // boarding by zones: 1 first, then 2, then 3
    const open = diff > 10 ? 1 : diff > 8 ? 2 : 3, zone = p.zone || 3;
    if (zone > open) {
      return G.lifeui.menu(X(`ઝોન ${open} બોર્ડ થાય છે`, `Now boarding zone ${open}`), G.lifeui.t(X(`તમે ઝોન ${zone}માં છો. થોડી વાર.`, `You are in zone ${zone}. Almost your turn.`)), [
        { k: 'hot', t: X('તમારા ઝોનની રાહ જુઓ', 'Wait for your zone'), on: () => { G.life.pass?.((diff - (zone === 2 ? 10 : 8)) / 60); this.boardCabin(p); } },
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
    G.enter('jetbridge', { to: d.id, name: 'Regina Airport', door: this.ent });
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
    const biz = pass.cls === 'biz', n = airOf(destBy(pass.to)).n, meal = MEALS[pass.meal];
    this.openStall(X(`${n.gu} ચા સેવા`, `${n.en} tea service`), [
      ...(meal ? [{ ...meal, c: 0, free: true }] : []),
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

  // 1 point per dollar of fare, half as much again in business
  addPoints(fare, biz) {
    const n = Math.round(fare * (biz ? 1.5 : 1));
    this.s.pts += n;
    this.G.hud.note(X(`+${n} ${POINTS.gu} (કુલ ${this.s.pts})`, `+${n} ${POINTS.en} (total ${this.s.pts})`), 'ok');
  }

  finishFlight(pass) {
    const G = this.G, S = this.s, d = destBy(pass.to);
    G.life.pass?.(d.hrs);
    S.trips = (S.trips || 0) + 1;
    S.visited[d.city] = 1;
    G.life.s.mood = clamp(G.life.s.mood + 14, 0, 100);
    G.sfx('mission_pass');
    this.addPoints(pass.paid || d.econ, pass.cls === 'biz');
    if (d.scenic) {
      S.pass = null; S.at = null; G.persist();
      G.leave(true);
      this.placeAtEntrance();
      G.hud.big(X('રેજાઈના ઉપર લટાર પૂરી!', 'Scenic flight complete!'), X('કેવું લાગ્યું ઉપરથી આપણું શહેર?', 'What a view of Regina!'));
      return;
    }
    S.claim = pass.bag ? { city: d.city, kg: BAGS[pass.bag].kg } : null; // carry-on stays with you
    S.pass = null;
    S.at = d.city;
    S.via = d.id;
    G.persist();
    G.enterNow('arrivals', { to: d.city, name: d.en, door: this.ent });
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
      montreal: [X('માસી હેતલ', 'Aunt Hetal'), X('અહીં બધા ફ્રેંચ બોલે, પણ ઘરમાં તો ગુજરાતી જ! પુતીનમાં લીલી ચટણી નાખ.', 'Everyone speaks French out there, but at home it is Gujarati! Try green chutney on poutine.')],
      vancouver: [X('બેન પ્રિયા', 'Sister Priya'), X('છત્રી રાખજે, પણ −૩૦°C તો નથી ને! મસ્ત હવા છે.', 'Bring an umbrella, sure, but at least it is not -30°C!')],
      saskatoon: [X('ભાઈબંધ કેવલ', 'Buddy Keval'), X('સસ્કેટૂન બેરી પાઈ ખા! પણ સાચું કહેજે, આપણું રેજાઈના પણ મસ્ત છે ને.', 'Try the berry pie! Still, Regina has the better garba night.')],
    }[key] || [X('દોસ્ત', 'Local'), X('કેમ છો!', 'Welcome!')];
    this.G.hud.say(this.G.hud.lang() === 'en' ? data[0].en : data[0].gu, data[1]);
    this.G.life.s.mood = clamp(this.G.life.s.mood + 8, 0, 100);
  }

  openReturnCounter(dest, desk) {
    if (desk) desk.talk = 3;
    const G = this.G, L = G.life, fare = dest.econ;
    const lender = dest.city === 'vadodara' ? X('કાકા', 'Uncle') : airOf(dest).n;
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
        ...(dest.city !== 'vadodara' || G.inside?.kind === 'arrivals' ? [{ t: X('હજી થોડી વાર રોકાવું છે', 'Stay a bit longer'), on: () => {} }] : []),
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
    if (!lent) this.addPoints(dest.econ);
    S.claim = null;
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
      const d = S.via && destBy(S.via).city === S.at ? destBy(S.via) : destBy(S.at);
      return ph.head('ફ્લાઇટ્સ', 'Flights')
        + `<div class="hero"><small>${b(airOf(d).n)}</small><b>${b(d)} (${esc(d.code)})</b><p>${b(X('તમે હમણાં અહીં છો.', 'You are currently here.'))}</p></div>`
        + ph.btn('રેજાઈના પાછા ઉડો', 'Fly home to Regina', 'airhome');
    }
    let html = ph.head('ફ્લાઇટ્સ', 'Flights', `<span class="rt">YQR</span>`);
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
      return html + `<p class="fine">${b(DISCLAIMER)}</p>`;
    }
    html += `<div class="chips">${[['econ', 'ઇકોનોમી', 'Economy'], ['biz', 'બિઝનેસ', 'Business']].map(([k, gu, en]) => `<button class="${this.cls === k ? 'on' : ''}" data-a="aircls:${k}">${b(X(gu, en))}</button>`).join('')}</div>`
      + ph.btn('એરપોર્ટનો રસ્તો', 'Directions to YQR', 'airgo', { k: 'cta alt' })
      + `<h4>${b(X('ઉપલબ્ધ ફ્લાઇટ્સ', 'Departures from YQR'))}</h4><div class="cell">`
      + DESTS.map(d => {
        const price = this.cls === 'biz' ? d.biz : d.econ;
        const dep = nextDep(d, now, 18);
        return ph.row(
          b(X(`${d.gu} (${d.code})`, `${d.en} (${d.code})`)),
          `${esc(airOf(d).n.en)} ${esc(d.flight)} · ${fmtClock(dep)} · ${b(X('ગેટ', 'Gate'))} ${esc(d.gate)}`,
          money(price),
          `airbook:${d.id}:${this.cls}`,
          { off: !ph.L.can(price) }
        );
      }).join('')
      + `</div><p class="fine">${b(X(`કુલ ઉડાન: ${S.trips || 0} · ${POINTS.gu}: ${S.pts}`, `Flights taken: ${S.trips || 0} · ${POINTS.en}: ${S.pts}`))}</p><p class="fine">${b(DISCLAIMER)}</p>`;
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
        this.s.pass.seat = pickSeat(destBy(this.s.pass.to), this.s.pass.cls, this.seatPref);
      }
    } else if (f === 'aircls') {
      this.cls = a[0] === 'biz' ? 'biz' : 'econ';
    } else if (f === 'airhome') {
      const dest = this.s.via && destBy(this.s.via).city === this.s.at ? destBy(this.s.via) : destBy(this.s.at || 'vadodara');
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
