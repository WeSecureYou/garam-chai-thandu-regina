// Original cast and pedestrians of "Garam Chai, Thandu Regina".
// One SkinnedMesh per person, three material groups (cloth atlas, skin/face, gloss).
// Forward is +Z. Standing states: group origin on the ground between the feet.
// drive / sit / ride: group origin IS the hip position (seat offset 0): put the group on the seat.
// headY is the current head height above the group origin, so it drops in those three states.
import * as THREE from 'three';
import { attachRealisticAvatar, avatarLoaded } from './avatars.js';
import { freeLod } from './lod.js';
import { Husk } from './husk.js';

const { PI, sin, cos, abs, min, max, sqrt, atan2, asin, acos, pow, exp } = Math;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gauss = (x) => exp(-x * x);
const frac = (x) => x - Math.floor(x);

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ cast */

const SKIN = ['#c99770', '#bb865d', '#a9724a', '#d5a982', '#93603f', '#c08d68'];

export const CAST = {
  jigo: {
    gu: 'જીગો', en: 'Jigo', gender: 'm', age: 26, height: 1.75, build: 1.0, skin: 1,
    face: { jaw: 1.04, cheek: 1.0, noseW: 1.0, noseH: 1.0, lip: 1.0, brow: 1.0, eye: 1.04, smile: 0.7, seed: 11 },
    hair: { style: 'quiff', color: '#17100d' }, moustache: 'medium', stubble: 0.5,
    hat: { type: 'topi', color: '#c2571d', trim: '#f0c04a' },
    top: { type: 'puffer', color: '#12666b' }, under: '#e6c58e', bottom: { type: 'jeans', color: '#2b3a55' },
    muffler: { color: '#8c1f2e', stripe: '#e9b44c' }, boots: '#5a3a24',
  },
  champakmasi: {
    gu: 'ચંપામાસી', en: 'Champa Masi', gender: 'f', age: 58, height: 1.58, build: 1.16, skin: 5,
    face: { jaw: 1.02, cheek: 1.09, noseW: 1.08, noseH: 0.9, lip: 0.92, brow: 0.85, eye: 0.98, smile: 1.0, seed: 23 },
    hair: { style: 'bun', color: '#2a2220', grey: 0.45 }, glasses: { style: 'round', color: '#8a6a2c' },
    top: { type: 'parka', color: '#4d5c3c', open: true }, under: '#a3254a',
    bottom: { type: 'sari', color: '#a3254a', border: '#d9a62e' }, boots: '#3b2a22',
    shawlScarf: '#d9822b', bindi: '#b3121f', earrings: 'stud', nosepin: true, bangles: '#c2185b',
  },
  bhupatkaka: {
    gu: 'ભૂપતકાકા', en: 'Bhupat Kaka', gender: 'm', age: 63, height: 1.72, build: 1.1, belly: 0.35, skin: 2,
    face: { jaw: 1.05, cheek: 0.96, noseW: 1.14, noseH: 1.14, lip: 0.85, brow: 1.45, eye: 0.93, smile: 0.35, seed: 37 },
    hair: { style: 'short', color: '#cfc9bf' }, moustache: 'handlebar', moustacheColor: '#e8e3da', browColor: '#bdb6ac', stubble: 0.55, stubbleColor: '#d8d2c8',
    hat: { type: 'turban', color: '#c4361f', trim: '#f2b632' },
    top: { type: 'bandi', color: '#26232a' }, under: '#d9b56a', bottom: { type: 'dhoti', color: '#ece4d2' },
    shawl: '#7a4a2a', boots: '#33231a', earrings: 'gold', tilak: '#c23a12',
  },
  hetal: {
    gu: 'હેતલ', en: 'Hetal', gender: 'f', age: 27, height: 1.66, build: 0.94, skin: 0,
    face: { jaw: 0.93, cheek: 1.02, noseW: 0.86, noseH: 0.95, lip: 1.15, brow: 0.95, eye: 1.12, smile: 0.9, seed: 41 },
    hair: { style: 'braid', color: '#140d0b' },
    top: { type: 'longcoat', color: '#2c3350', open: true }, under: '#d11a6b',
    bottom: { type: 'chaniyo', color: '#0f8f8a', border: '#f2b32b' }, boots: '#6b2f24',
    bindi: '#a80f2a', earrings: 'jhumka', bangles: '#f2a516', muffler: { color: '#f2a516', stripe: '#d11a6b' },
  },
  kirtiseth: {
    gu: 'કીર્તિ શેઠ', en: 'Kirti Seth', gender: 'm', age: 50, height: 1.68, build: 1.2, belly: 1, skin: 5,
    face: { jaw: 1.1, cheek: 1.12, noseW: 1.1, noseH: 0.95, lip: 0.8, brow: 0.9, eye: 0.9, smile: 0.25, smirk: 1, seed: 53 },
    hair: { style: 'slick', color: '#100b0a' }, moustache: 'pencil', glasses: { style: 'aviator', color: '#c9a13b' },
    top: { type: 'safari', color: '#8d8f7e' }, under: '#8d8f7e', overcoat: '#3a2a20', bottom: { type: 'trousers', color: '#77796a' },
    boots: '#1d1512', chain: true, rings: true,
  },
  dhruvil: {
    gu: 'ધ્રુવિલ', en: 'Dhruvil', gender: 'm', age: 22, height: 1.73, build: 0.87, skin: 0,
    face: { jaw: 0.95, cheek: 0.92, noseW: 0.94, noseH: 1.04, lip: 1.04, brow: 1.1, eye: 1.02, smile: 0.55, seed: 67 },
    hair: { style: 'mop', color: '#1d1311' }, glasses: { style: 'big', color: '#171a22' }, stubble: 0.18,
    top: { type: 'hoodie', color: '#d7a021' }, under: '#d7a021', vest: '#1f3152', bottom: { type: 'jeans', color: '#41536e' },
    boots: '#8f867a', backpack: '#7a2e3a',
  },
  constable: {
    gu: 'કોન્સ્ટેબલ', en: 'Constable', gender: 'm', age: 38, height: 1.8, build: 1.12, skin: 2,
    face: { jaw: 1.12, cheek: 0.95, noseW: 1.02, noseH: 1.02, lip: 0.9, brow: 1.1, eye: 0.95, smile: 0.2, seed: 71 },
    hair: { style: 'short', color: '#16100e' }, moustache: 'thick',
    hat: { type: 'trapper', color: '#18233c', trim: '#4a3b30' },
    top: { type: 'parka', color: '#1b2844' }, under: '#1b2844', bottom: { type: 'trousers', color: '#161d30' },
    boots: '#121214', police: true, gloves: '#17171a',
  },
  sevpuri: {
    gu: 'સેવપૂરીવાળા', en: 'Sev Puri Vendor', gender: 'm', age: 44, height: 1.67, build: 1.05, belly: 0.3, skin: 4, faceId: 2,
    hair: { style: 'short', color: '#1a1210' }, moustache: 'thick', hat: { type: 'toque', color: '#3d6b47', trim: '#e7d9b0' },
    top: { type: 'sweater', color: '#8a3b2a' }, under: '#dcd2bd', bottom: { type: 'trousers', color: '#4a4038' }, apron: '#e8dcc0',
    boots: '#2e241e', muffler: { color: '#d2a13a', stripe: '#8a3b2a' },
  },
  student_m: {
    gu: 'વિદ્યાર્થી', en: 'Student', gender: 'm', age: 21, height: 1.74, build: 0.93, skin: 0, faceId: 0,
    hair: { style: 'quiff', color: '#18100e' }, top: { type: 'puffer', color: '#a8382f' }, under: '#d8d5cc',
    bottom: { type: 'jeans', color: '#33415e' }, boots: '#4a3526', backpack: '#2f5a4a', stubble: 0.25,
    hat: { type: 'toque', color: '#2f2f38', trim: '#2f2f38' },
  },
  student_f: {
    gu: 'વિદ્યાર્થિની', en: 'Student', gender: 'f', age: 21, height: 1.62, build: 0.93, skin: 5, faceId: 4,
    hair: { style: 'ponytail', color: '#1a100d' }, top: { type: 'puffer', color: '#6d4a86' }, under: '#e8cfd4',
    bottom: { type: 'jeans', color: '#242c42' }, boots: '#8a6440', backpack: '#c28a2c', bindi: '#3a0d14',
    muffler: { color: '#e6ded0', stripe: '#9a9288' },
  },
  office: {
    gu: 'ઓફિસવાળા', en: 'Office Worker', gender: 'm', age: 36, height: 1.72, build: 1.0, skin: 1, faceId: 1,
    hair: { style: 'side', color: '#151010' }, glasses: { style: 'square', color: '#2a2a30' },
    top: { type: 'coat', color: '#4a4f58' }, under: '#cfd9e6', bottom: { type: 'trousers', color: '#2b2e36' },
    boots: '#241a15', muffler: { color: '#2d4a70', stripe: '#c9ced6' }, moustache: 'thin',
  },
  auntie_a: {
    gu: 'કોકિલામાસી', en: 'Sari Auntie', gender: 'f', age: 52, height: 1.57, build: 1.18, belly: 0.4, skin: 1, faceId: 5,
    hair: { style: 'bun', color: '#1c1412', grey: 0.2 }, top: { type: 'sweater', color: '#6b2e66' }, under: '#1f7a5a',
    bottom: { type: 'sari', color: '#1f7a5a', border: '#e0b040' }, boots: '#3a2a20', bindi: '#b3121f', earrings: 'gold', bangles: '#d4232f',
  },
  auntie_b: {
    gu: 'રંજનબેન', en: 'Sari Auntie', gender: 'f', age: 61, height: 1.55, build: 1.08, skin: 2, faceId: 6,
    hair: { style: 'bun', color: '#4a4240', grey: 0.6 }, glasses: { style: 'square', color: '#5b3a2a' },
    top: { type: 'parka', color: '#7d3a3a', open: true }, under: '#d9781f',
    bottom: { type: 'sari', color: '#d9781f', border: '#7a1f3c' }, boots: '#2c2320', bindi: '#b3121f',
    hat: { type: 'scarf', color: '#6a4a78', trim: '#4a3458' }, bangles: '#2e7d32',
  },
  uncle_a: {
    gu: 'મનુકાકા', en: 'Monkey-cap Uncle', gender: 'm', age: 66, height: 1.66, build: 1.08, belly: 0.55, skin: 2, faceId: 3,
    hair: { style: 'short', color: '#b9b3aa' }, moustache: 'walrus', moustacheColor: '#d8d2c8', browColor: '#a8a29a',
    glasses: { style: 'square', color: '#3a2c22' }, hat: { type: 'monkey', color: '#7a3d2c', trim: '#d8b878' },
    top: { type: 'sweater', color: '#6d6a3e' }, under: '#e4dccb', bottom: { type: 'trousers', color: '#584c40' }, boots: '#33261d',
    muffler: { color: '#b9ab8c', stripe: '#6b4a32' },
  },
  uncle_b: {
    gu: 'જયંતિકાકા', en: 'Monkey-cap Uncle', gender: 'm', age: 59, height: 1.7, build: 1.14, belly: 0.7, skin: 5, faceId: 2,
    hair: { style: 'short', color: '#6a6560' }, moustache: 'thick', moustacheColor: '#8c857c',
    hat: { type: 'monkey', color: '#2f4a5e', trim: '#c9cfd6' }, top: { type: 'puffer', color: '#4b4038' }, under: '#dcd2bd',
    bottom: { type: 'trousers', color: '#3a3a40' }, boots: '#1f1a18',
  },
  hockey_m: {
    gu: 'હોકીપ્રેમી', en: 'Hockey Local', gender: 'm', age: 31, height: 1.78, build: 1.14, skin: 3, faceId: 1,
    hair: { style: 'side', color: '#2a1a12' }, stubble: 0.7, moustache: 'medium',
    hat: { type: 'toque', color: '#14663c', trim: '#eef1ea' }, top: { type: 'jersey', color: '#14663c', stripe: '#eef1ea' },
    under: '#eef1ea', bottom: { type: 'jeans', color: '#3b4a66' }, boots: '#4a3222',
  },
  hockey_f: {
    gu: 'હોકીપ્રેમી', en: 'Hockey Local', gender: 'f', age: 29, height: 1.65, build: 1.0, skin: 0, faceId: 7,
    hair: { style: 'ponytail', color: '#2b1a12' }, hat: { type: 'toque', color: '#eef1ea', trim: '#14663c' },
    top: { type: 'jersey', color: '#e9ede6', stripe: '#14663c' }, under: '#14663c', bottom: { type: 'jeans', color: '#26314a' },
    boots: '#6a4a30', earrings: 'stud',
  },
};

// Shared faces for passers-by: every ped samples one of these eight textures.
const PED_FACES = [
  { gender: 'm', age: 23, skin: 0, stubble: 0.25, face: { jaw: 1.0, cheek: 0.97, noseW: 1.0, noseH: 1.0, lip: 1.0, brow: 1.05, eye: 1.03, smile: 0.6, seed: 101 } },
  { gender: 'm', age: 34, skin: 3, stubble: 0.5, face: { jaw: 1.08, cheek: 0.98, noseW: 1.05, noseH: 1.05, lip: 0.9, brow: 1.15, eye: 0.97, smile: 0.4, seed: 102 } },
  { gender: 'm', age: 48, skin: 4, stubble: 0.45, face: { jaw: 1.04, cheek: 1.08, noseW: 1.14, noseH: 0.96, lip: 0.9, brow: 1.0, eye: 0.94, smile: 0.5, seed: 103 } },
  { gender: 'm', age: 65, skin: 2, stubble: 0.35, stubbleColor: '#d0cac0', face: { jaw: 0.99, cheek: 0.94, noseW: 1.12, noseH: 1.1, lip: 0.82, brow: 0.9, eye: 0.92, smile: 0.55, seed: 104 } },
  { gender: 'f', age: 22, skin: 5, face: { jaw: 0.92, cheek: 1.03, noseW: 0.88, noseH: 0.92, lip: 1.12, brow: 0.9, eye: 1.1, smile: 0.8, seed: 105 } },
  { gender: 'f', age: 50, skin: 1, face: { jaw: 1.0, cheek: 1.1, noseW: 1.02, noseH: 0.93, lip: 0.98, brow: 0.82, eye: 1.0, smile: 0.7, seed: 106 } },
  { gender: 'f', age: 62, skin: 2, face: { jaw: 0.97, cheek: 1.0, noseW: 1.04, noseH: 1.04, lip: 0.85, brow: 0.7, eye: 0.95, smile: 0.6, seed: 107 } },
  { gender: 'f', age: 30, skin: 0, face: { jaw: 0.95, cheek: 1.0, noseW: 0.9, noseH: 1.0, lip: 1.05, brow: 0.95, eye: 1.06, smile: 0.65, seed: 108 } },
];

export function randomPedLook(seed = 1) {
  const r = rng(seed * 2654435761 + 17);
  const pick = (a) => a[(r() * a.length) | 0];
  const presets = ['sevpuri', 'student_m', 'student_f', 'office', 'auntie_a', 'auntie_b', 'uncle_a', 'uncle_b', 'hockey_m', 'hockey_f'];
  const id = pick(presets);
  const L = structuredClone(CAST[id]);
  L.preset = id;
  const faces = PED_FACES.map((f, i) => i).filter((i) => PED_FACES[i].gender === L.gender && abs(PED_FACES[i].age - L.age) < 20);
  L.faceId = faces.length ? pick(faces) : L.faceId;
  L.height = +(L.height + (r() - 0.5) * 0.08).toFixed(2);
  L.build = +(L.build * (0.94 + r() * 0.12)).toFixed(2);
  const cloth = ['#8a3b2a', '#12666b', '#6d4a86', '#a8382f', '#3d5a80', '#6d6a3e', '#4b4038', '#b5651d', '#2f5d50', '#7d3a5a', '#35507a', '#8c7a5a'];
  if (L.top.type !== 'jersey') L.top.color = pick(cloth);
  if (L.bottom.type === 'sari') {
    const s = pick([['#a3254a', '#d9a62e'], ['#1f7a5a', '#e0b040'], ['#d9781f', '#7a1f3c'], ['#2b4f9e', '#d9a62e'], ['#7a2f7a', '#f0c862'], ['#0f7f86', '#b3261e']]);
    L.bottom.color = s[0]; L.under = s[0]; L.bottom.border = s[1];
  } else L.bottom.color = pick([L.bottom.color, '#33415e', '#2b2e36', '#584c40', '#3f4a3a']);
  if (L.muffler) L.muffler = { color: pick(cloth), stripe: pick(['#e9b44c', '#e6ded0', '#2a2a32', '#c9563c']) };
  if (L.hat && L.hat.type === 'toque' && L.top.type !== 'jersey') L.hat = { type: 'toque', color: pick(cloth), trim: pick(['#e7d9b0', '#2a2a32', '#d7a021']) };
  if (L.hat && L.hat.type === 'scarf') L.hat = { type: 'scarf', color: pick(['#6a4a78', '#2f5d50', '#7d3a3a', '#35507a', '#8a6a2a']), trim: '#3a2a30' };
  if (id.startsWith('student')) L.under = pick(['#c9a35c', '#7a9a8a', '#b56a6a', '#8a8fb0', '#efe3c8']);
  if (L.hat && L.hat.type === 'monkey') L.hat.color = pick(['#7a3d2c', '#2f4a5e', '#5a5238', '#6a2f3f', '#3a3a42']);
  return L;
}

/* ------------------------------------------------------------- textures */

const TILES = {
  plain: 0, folds: 1, quilt: 2, knit: 3, denim: 4, hair: 5, leather: 6, check: 7,
  mirror: 8, zari: 9, bandhani: 10, coat: 11, kurta: 12, white: 13, jersey: 14, emb: 15,
};

function canvas(s) {
  const c = document.createElement('canvas');
  c.width = c.height = s;
  return c;
}

let NOISE = null;
function noiseCanvas() {
  if (NOISE) return NOISE;
  const c = canvas(256), g = c.getContext('2d'), im = g.createImageData(256, 256), r = rng(9);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = r() * 255;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return (NOISE = c);
}

let ATLAS = null;
function clothAtlas() {
  if (ATLAS) return ATLAS;
  const c = canvas(1024), g = c.getContext('2d'), r = rng(5);
  const line = (x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const folds = (n, a, vertical = true) => {
    for (let i = 0; i < n; i++) {
      const x = r() * 256, y = r() * 256, len = 40 + r() * 120, dx = (r() - 0.5) * 50;
      g.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = `rgba(0,0,0,${a * 0.35})`; g.lineWidth = 16 - k * 4;
        g.beginPath();
        if (vertical) { g.moveTo(x, y); g.quadraticCurveTo(x + dx, y + len / 2, x + dx * 0.3, y + len); }
        else { g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y + dx, x + len, y + dx * 0.3); }
        g.stroke();
      }
    }
  };
  const stitch = (y, col = 'rgba(0,0,0,.35)') => { g.setLineDash([5, 4]); line(0, y, 256, y, 1.4, col); g.setLineDash([]); };
  const speckle = (a, s = 256) => { g.globalAlpha = a; g.globalCompositeOperation = 'multiply'; g.drawImage(noiseCanvas(), 0, 0, s, s); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const draw = {
    plain() { speckle(0.1); folds(5, 0.1); },
    folds() { speckle(0.1); folds(18, 0.15); stitch(8); stitch(248); },
    quilt() {
      for (let y = 0; y < 256; y += 43) {
        const gr = g.createLinearGradient(0, y, 0, y + 43);
        gr.addColorStop(0, '#c4c4c4'); gr.addColorStop(0.3, '#fbfbfb'); gr.addColorStop(0.65, '#f0f0f0'); gr.addColorStop(1, '#bcbcbc');
        g.fillStyle = gr; g.fillRect(0, y, 256, 43); stitch(y + 2, 'rgba(0,0,0,.18)');
      }
      folds(16, 0.12); speckle(0.08);
    },
    knit() {
      for (let x = 0; x < 256; x += 8) {
        g.fillStyle = '#b9b9b9'; g.fillRect(x, 0, 3, 256);
        for (let y = 0; y < 256; y += 6) { line(x + 3, y, x + 5.5, y + 4, 1.3, 'rgba(0,0,0,.22)'); line(x + 8, y, x + 5.5, y + 4, 1.3, 'rgba(0,0,0,.22)'); }
      }
      folds(6, 0.14);
    },
    denim() {
      for (let i = -256; i < 256; i += 4) line(i, 0, i + 256, 256, 1, 'rgba(0,0,0,.16)');
      speckle(0.24); folds(9, 0.12, false);
      line(64, 0, 64, 256, 2, 'rgba(0,0,0,.35)'); line(192, 0, 192, 256, 2, 'rgba(0,0,0,.35)');
      g.setLineDash([4, 4]); line(68, 0, 68, 256, 1.2, 'rgba(255,220,160,.7)'); g.setLineDash([]);
    },
    hair() {
      g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1100; i++) {
        const x = r() * 256, y = r() * 256 - 30, l = 20 + r() * 50, s = r();
        g.strokeStyle = s > 0.55 ? `rgba(255,255,255,${0.2 + r() * 0.5})` : `rgba(0,0,0,${0.12 + r() * 0.35})`;
        g.lineWidth = 0.7 + r() * 1.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 16, y + l / 2, x + (r() - 0.5) * 10, y + l); g.stroke();
      }
    },
    leather() { speckle(0.22); folds(10, 0.2, false); stitch(30, 'rgba(0,0,0,.55)'); stitch(226, 'rgba(0,0,0,.55)'); },
    check() {
      speckle(0.2);
      for (let i = 0; i < 256; i += 52) {
        g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i, 0, 14, 256); g.fillRect(0, i, 256, 14);
        line(i + 30, 0, i + 30, 256, 2, 'rgba(255,240,200,.65)'); line(0, i + 30, 256, i + 30, 2, 'rgba(255,240,200,.65)');
      }
      folds(12, 0.18);
    },
    mirror() {
      // full-colour chaniyo: panels, embroidery rings and mirrors
      const pal = ['#0f7f86', '#c2185b', '#0f7f86', '#5a2a82'];
      for (let i = 0; i < 16; i++) { g.fillStyle = pal[i % 4]; g.fillRect(i * 16, 0, 16, 256); line(i * 16, 0, i * 16, 256, 2, '#f2b32b'); }
      const motif = (x, y, s) => {
        g.fillStyle = '#f2b32b'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
        g.fillStyle = '#8e1038'; g.beginPath(); g.arc(x, y, s * 0.72, 0, 7); g.fill();
        g.fillStyle = '#eef6ff'; g.beginPath(); g.arc(x, y, s * 0.42, 0, 7); g.fill();
        g.fillStyle = '#9fb4c8'; g.beginPath(); g.arc(x + s * 0.12, y + s * 0.12, s * 0.2, 0, 7); g.fill();
      };
      for (let i = 0; i < 8; i++) { motif(i * 32 + 16, 70, 9); motif(i * 32, 118, 7); motif(i * 32 + 16, 200, 12); }
      for (let y of [164, 232]) {
        g.fillStyle = '#f2b32b'; g.fillRect(0, y - 4, 256, 8);
        for (let x = 0; x < 256; x += 16) { g.fillStyle = x % 32 ? '#c2185b' : '#1b8a4a'; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 8, y + 16); g.lineTo(x + 16, y + 4); g.fill(); }
      }
      folds(14, 0.08);
    },
    zari() {
      g.fillStyle = '#e7e7e7'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 64) {
        g.fillStyle = '#8c8c8c'; g.fillRect(0, y, 256, 6); g.fillRect(0, y + 40, 256, 6);
        for (let x = 0; x < 256; x += 32) {
          g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x + 16, y + 9); g.lineTo(x + 28, y + 23); g.lineTo(x + 16, y + 37); g.lineTo(x + 4, y + 23); g.fill();
          g.fillStyle = '#7a7a7a'; g.beginPath(); g.arc(x + 16, y + 23, 4, 0, 7); g.fill();
        }
      }
    },
    bandhani() {
      g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 18) for (let x = (y / 18) % 2 * 9; x < 256; x += 18) {
        g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.stroke();
      }
      folds(14, 0.09);
    },
    coat() {
      speckle(0.16); folds(10, 0.14);
      for (const x of [118, 138]) { g.setLineDash([5, 4]); line(x, 0, x, 256, 1.4, 'rgba(0,0,0,.45)'); g.setLineDash([]); }
      for (const x of [56, 184]) { line(x, 176, x + 24, 168, 4, 'rgba(0,0,0,.35)'); }
      stitch(12); stitch(244);
    },
    kurta() {
      speckle(0.08); folds(9, 0.14);
      for (let x = 0; x < 256; x += 12) {
        g.fillStyle = '#9a6a30'; g.beginPath(); g.arc(x + 6, 232, 3.5, 0, 7); g.fill();
        line(x, 244, x + 6, 250, 2, '#a3452a'); line(x + 6, 250, x + 12, 244, 2, '#a3452a');
      }
      line(0, 222, 256, 222, 2, '#a3452a'); line(0, 255, 256, 255, 3, '#9a6a30');
    },
    white() { },
    jersey() { for (let y = 0; y < 256; y += 6) for (let x = (y % 12) / 2; x < 256; x += 6) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y, 2, 2); } folds(8, 0.07); stitch(8); stitch(248); },
    emb() {
      speckle(0.14);
      for (let y = 30; y < 256; y += 60) {
        line(0, y - 16, 256, y - 16, 4, '#8a8a8a'); line(0, y + 16, 256, y + 16, 4, '#8a8a8a');
        for (let x = 0; x < 256; x += 20) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 10, y, 5, 0, 7); g.fill(); line(x, y + 10, x + 10, y - 10, 2, '#777'); }
      }
    },
  };
  for (const [name, i] of Object.entries(TILES)) {
    g.save();
    g.translate((i % 4) * 256, ((i / 4) | 0) * 256);
    g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 256, 256);
    draw[name]();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return (ATLAS = t);
}

/* ----------------------------------------------------------- head shape */

// Profiles over yn (0 chin .. 1 crown): half width, front depth, back depth (metres, for a 0.235 m head)
const HY = [-0.02, 0.02, 0.08, 0.16, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.93, 0.975, 1.0];
const HW = [0.023, 0.036, 0.050, 0.064, 0.071, 0.0755, 0.0780, 0.0772, 0.0795, 0.0805, 0.0735, 0.0550, 0.0330, 0.0];
const HF = [0.042, 0.066, 0.076, 0.0765, 0.079, 0.0815, 0.0805, 0.0790, 0.0860, 0.0855, 0.0730, 0.0500, 0.0290, 0.0];
const HB = [0.000, 0.004, 0.016, 0.036, 0.055, 0.074, 0.088, 0.097, 0.099, 0.096, 0.082, 0.058, 0.035, 0.0];

function spline(ys, vs, y) {
  const n = ys.length;
  if (y <= ys[0]) return vs[0];
  if (y >= ys[n - 1]) return vs[n - 1];
  let i = 0;
  while (y > ys[i + 1]) i++;
  const h = ys[i + 1] - ys[i], t = (y - ys[i]) / h;
  const m0 = i > 0 ? (vs[i + 1] - vs[i - 1]) / (ys[i + 1] - ys[i - 1]) : (vs[1] - vs[0]) / h;
  const m1 = i < n - 2 ? (vs[i + 2] - vs[i]) / (ys[i + 2] - ys[i]) : (vs[i + 1] - vs[i]) / h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * vs[i] + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * vs[i + 1] + (t3 - t2) * h * m1;
}

// head column parameter t in [-1,1] -> angle; denser at the face
const thetaOf = (t) => PI * (0.42 * t + 0.58 * t * t * t);
function tOfTheta(th) {
  let lo = -1, hi = 1;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (thetaOf(m) < th) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

const EYE_X = 0.0315, EYE_YN = 0.505, EYE_R = 0.0132, MOUTH_YN = 0.216;

function headShape(face, female, hh) {
  const k = hh / 0.235;
  const F = face;
  const halfW = (yn) => {
    let w = spline(HY, HW, yn);
    w *= lerp(1, F.jaw, gauss((yn - 0.17) / 0.16));
    w *= lerp(1, F.cheek, gauss((yn - 0.38) / 0.14));
    if (female) w *= 1 - 0.07 * gauss((yn - 0.08) / 0.14);
    return w * k;
  };
  const expo = (th) => (cos(th) > 0 ? 2.25 : 2.05);
  const sx = (th) => { const s = sin(th); return Math.sign(s) * pow(abs(s), 2 / expo(th)); };
  const sz = (th) => { const c = cos(th); return Math.sign(c) * pow(abs(c), 2 / expo(th)); };

  // forward relief added to the front of the face; X in metres at k = 1
  function relief(X, yn) {
    const ax = abs(X);
    let d = 0;
    d -= 0.0085 * gauss((ax - EYE_X) / 0.017) * gauss((yn - 0.512) / 0.055);
    d += (female ? 0.0022 : 0.0048) * F.brow ** 0.5 * gauss((yn - 0.603) / 0.038) * (1 - smooth(0.042, 0.064, ax));
    // nose
    const nh = spline([0.27, 0.303, 0.33, 0.365, 0.41, 0.48, 0.55, 0.60], [0, 0.009, 0.0215, 0.0245, 0.0165, 0.0095, 0.0055, 0], yn);
    const nw = spline([0.30, 0.36, 0.45, 0.56], [0.0105, 0.0100, 0.0072, 0.0075], yn) * F.noseW;
    d += nh * F.noseH * exp(-pow(ax / nw, 2.4));
    d += 0.0085 * F.noseH * gauss((ax - 0.0118 * F.noseW) / 0.0058) * gauss((yn - 0.335) / 0.026);
    // muzzle, lips, chin
    const win = 1 - smooth(0.018, 0.031, ax);
    d += 0.0035 * gauss(ax / 0.032) * gauss((yn - 0.235) / 0.075);
    d += 0.0046 * F.lip * gauss((yn - 0.241) / 0.017) * win * (1 - 0.25 * gauss(ax / 0.004));
    d += 0.0052 * F.lip * gauss((yn - 0.188) / 0.019) * win;
    d -= 0.0032 * gauss((yn - MOUTH_YN) / 0.0085) * (1 - smooth(0.026, 0.036, ax));
    d -= 0.0022 * gauss((ax - 0.029) / 0.006) * gauss((yn - MOUTH_YN) / 0.025);
    d -= 0.0038 * gauss(ax / 0.026) * gauss((yn - 0.138) / 0.028);
    d -= 0.0012 * gauss(ax / 0.0035) * gauss((yn - 0.27) / 0.022);
    d += (female ? 0.003 : 0.006) * gauss(ax / 0.022) * gauss((yn - 0.065) / 0.055);
    d += 0.0034 * F.cheek * gauss((ax - 0.047) / 0.018) * gauss((yn - 0.40) / 0.085);
    return d;
  }

  // point in head space: y from chin, z forward of the skull axis
  function point(th, yn, off = 0, eyes = false) {
    const w = halfW(yn);
    const c = cos(th);
    const depth = (c > 0 ? spline(HY, HF, yn) : spline(HY, HB, yn)) * k;
    let x = w * sx(th), y = yn * hh, z = depth * sz(th);
    if (c > 0) {
      const fw = smooth(0.0, 0.45, c);
      z += relief(x / k, yn) * k * fw;
      if (eyes) {
        const ex = (abs(x) - EYE_X * k) / (0.0150 * k), ey = (yn - EYE_YN) * hh / (0.0074 * k);
        const d = sqrt(ex * ex + ey * ey);
        if (d < 1.35) { const zc = eyeZ(); z = min(z, lerp(zc - 0.002 * k, z, smooth(0.85, 1.35, d))); }
      }
    }
    if (off) {
      let dx = x, dy = max(0, yn - 0.55) * hh * 1.15, dz = z;
      const l = sqrt(dx * dx + dy * dy + dz * dz) || 1;
      if (yn >= 0.999) { dx = 0; dy = 1; dz = 0; x += 0; y += off; }
      else { x += (dx / l) * off; y += (dy / l) * off; z += (dz / l) * off; }
    }
    return [x, y, z];
  }

  let _ez = null;
  function eyeZ() {
    if (_ez === null) {
      const yn = EYE_YN;
      const w = halfW(yn);
      const th = asin(pow((EYE_X * k) / w, 2.25 / 2));
      _ez = spline(HY, HF, yn) * k * sz(th) + relief(EYE_X, yn) * k - EYE_R * k - 0.0012 * k;
    }
    return _ez;
  }

  // metric face coordinate (X metres, yn) -> surface angle
  const thetaAt = (X, yn) => {
    const s = clamp(X / halfW(yn), -0.999, 0.999);
    return Math.sign(s) * asin(pow(abs(s), 2.25 / 2));
  };
  const surfaceZ = (X, yn) => point(thetaAt(X, yn), yn)[2];
  return { point, halfW, thetaAt, surfaceZ, eyeZ, k, hh };
}

const HEAD_V0 = 0.1;
const headUV = (th, yn) => [0.5 + 0.5 * tOfTheta(th), HEAD_V0 + (1 - HEAD_V0) * clamp(yn)];

// eye opening outline (metres, k = 1), s in [-1,1] from inner to outer corner
const lidTop = (s) => 0.0052 * pow(max(0, 1 - s * s), 0.8) + 0.0006 * s;
const lidBot = (s) => -0.0038 * pow(max(0, 1 - s * s), 0.9) + 0.0006 * s;
const EYE_HW = 0.0134;

/* ------------------------------------------------------------- face map */

const FACE_CACHE = new Map();

function faceTexture(key, spec) {
  let t = FACE_CACHE.get(key);
  if (t) return t;
  const S = spec.size, c = canvas(S), g = c.getContext('2d');
  const F = spec.face, r = rng(F.seed * 977);
  const female = spec.gender === 'f', age = spec.age;
  const H = headShape(F, female, 0.235);
  const base = new THREE.Color(SKIN[spec.skin]);
  const hex = (col) => '#' + col.getHexString();
  const rgba = (col, a) => { const n = parseInt(col.getHexString(), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const mix = (a, b, t2) => new THREE.Color(a).lerp(new THREE.Color(b), t2);
  const dark = mix(base, '#3a140a', 0.55), warm = mix(base, '#b0392c', 0.5), light = mix(base, '#ffe2bd', 0.45);

  const P = (X, yn) => { const [u, v] = headUV(H.thetaAt(X, yn), yn); return [u * S, (1 - v) * S]; };
  const PA = (th, yn) => { const [u, v] = headUV(th, yn); return [u * S, (1 - v) * S]; };
  // local pixels per metre
  const scale = (X, yn) => { const a = P(X - 0.002, yn), b = P(X + 0.002, yn); return [abs(b[0] - a[0]) / 0.004, ((1 - HEAD_V0) * S) / 0.235]; };
  const blob = (X, yn, rx, ry, col, a) => {
    const [x, y] = P(X, yn), [kx, ky] = scale(X, yn);
    g.save(); g.translate(x, y); g.scale(rx * kx, ry * ky);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.55, rgba(col, a * 0.55)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  const path = (pts, close) => { g.beginPath(); pts.forEach(([X, yn], i) => { const [x, y] = P(X, yn); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (close) g.closePath(); };
  const stroke = (pts, col, a, w) => { path(pts); g.strokeStyle = rgba(col, a); g.lineWidth = w * S / 1024; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const soft = (pts, col, a, w) => { for (let i = 3; i >= 1; i--) stroke(pts, col, a / 2.4, w * i); };
  const yOf = (dy) => dy / 0.235;

  g.fillStyle = hex(base); g.fillRect(0, 0, S, S);
  // broad natural tone variation
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, rad = (0.015 + r() * 0.07) * S;
    const col = [dark, warm, light, mix(base, '#8a7a30', 0.35)][(r() * 4) | 0];
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, rgba(col, 0.05 + r() * 0.07)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // pores
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = S > 600 ? 0.3 : 0.14;
  for (let x = 0; x < S; x += 512) for (let y = 0; y < S; y += 512) g.drawImage(noiseCanvas(), x, y, 512, 512);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < (S > 600 ? 800 : 160); i++) {
    g.fillStyle = rgba(r() > 0.3 ? dark : light, 0.1 + r() * 0.16);
    g.beginPath(); g.arc(r() * S, r() * S, (0.5 + r() * 1.1) * S / 1024, 0, 7); g.fill();
  }

  // zones: forehead light, cheeks and nose warm, jaw shade
  blob(0, 0.74, 0.05, 0.03, light, 0.28);
  blob(0, 0.45, 0.007, 0.028, light, 0.45);
  blob(0, 0.352, 0.016, 0.014, warm, 0.34);
  for (const s of [-1, 1]) {
    blob(s * 0.044, 0.39, 0.026, 0.022, warm, female ? 0.42 : 0.26);
    blob(s * 0.046, 0.46, 0.018, 0.012, light, 0.3);
    blob(s * EYE_X, 0.515, 0.024, 0.017, dark, 0.3);
    blob(s * EYE_X, 0.458, 0.018, 0.007, mix(base, '#5a2a3a', 0.6), age > 40 ? 0.34 : 0.18);
    blob(s * 0.012, 0.515, 0.006, 0.020, dark, 0.22);
    blob(s * 0.066, 0.30, 0.020, 0.040, dark, female ? 0.1 : 0.2);
    // nostril and nose side shading
    blob(s * 0.0062, 0.304, 0.0048, 0.0027, mix(base, '#1a0604', 0.85), 0.9);
    soft([[s * 0.0135, 0.362], [s * 0.0165, 0.33], [s * 0.011, 0.307]], dark, 0.35, 3);
    soft([[s * 0.009, 0.50], [s * 0.0095, 0.43], [s * 0.013, 0.375]], dark, 0.14, 7);
    // nasolabial fold
    soft([[s * 0.018, 0.33], [s * 0.028, 0.275], [s * 0.033, 0.215]], dark, age > 45 ? 0.3 : 0.1, 4);
    // smile crease at the mouth corner
    soft([[s * 0.028, 0.228], [s * 0.031, 0.212], [s * 0.030, 0.196]], dark, 0.2 * F.smile, 3);
  }
  blob(0, 0.295, 0.012, 0.008, dark, 0.3);
  blob(0, 0.133, 0.024, 0.012, dark, 0.3);

  // stubble
  if (spec.stubble) {
    const sc = new THREE.Color(spec.stubbleColor || '#1c130f');
    const sk = mix(base, sc, 0.55);
    blob(0, 0.085, 0.05, 0.025, sk, 0.4 * spec.stubble);
    blob(0, 0.278, 0.03, 0.009, sk, 0.5 * spec.stubble);
    for (const s of [-1, 1]) { blob(s * 0.044, 0.17, 0.028, 0.030, sk, 0.4 * spec.stubble); blob(s * 0.064, 0.29, 0.014, 0.038, sk, 0.3 * spec.stubble); }
    const n = (S > 600 ? 3600 : 1200) * spec.stubble;
    for (let i = 0; i < n; i++) {
      const X = (r() - 0.5) * 0.132, yn = 0.02 + r() * 0.29;
      if (yn > 0.165 && yn < 0.262 && abs(X) < 0.030) continue;
      if (yn > 0.20 && abs(X) < 0.05 && r() < 0.8 && yn < 0.30 && abs(X) > 0.028) continue;
      if (yn > 0.29 && abs(X) < 0.05) continue;
      const [x, y] = P(X, yn);
      g.fillStyle = rgba(sc, 0.2 + r() * 0.35); g.fillRect(x, y, S / 900, S / 700);
    }
  }

  // lips
  const lipBase = mix(base, female ? '#9a2b36' : '#8a3a36', female ? 0.66 : 0.42);
  const sm = 0.011 * F.smile + (F.smirk ? 0.002 : 0);
  const corner = (s) => MOUTH_YN + sm + (F.smirk && s > 0 ? 0.014 : 0);
  const mouthLine = (s) => { const a = abs(s); return lerp(MOUTH_YN, corner(Math.sign(s)), a * a); };
  const mw = 0.027, thick = F.lip;
  const xs = [];
  for (let i = -12; i <= 12; i++) xs.push(i / 12);
  const upper = xs.map((s) => [s * mw, mouthLine(s) + yOf(0.0065 * thick) * pow(1 - s * s, 0.7) * (1 - 0.22 * gauss(s / 0.16))]);
  const lower = xs.map((s) => [s * mw * 0.97, mouthLine(s) - yOf(0.0078 * thick) * pow(1 - s * s, 0.6)]);
  const mid = xs.map((s) => [s * mw, mouthLine(s)]);
  path([...upper, ...mid.slice().reverse()], true); g.fillStyle = rgba(mix(lipBase, '#2a0a08', 0.18), 0.92); g.fill();
  path([...mid, ...lower.slice().reverse()], true); g.fillStyle = rgba(lipBase, 0.9); g.fill();
  blob(0, MOUTH_YN - yOf(0.0042), 0.012, 0.0028, mix(lipBase, '#ffd8c8', 0.55), 0.55);
  soft(lower.slice(4, -4).map(([X, y]) => [X, y - yOf(0.0012)]), dark, 0.26, 3);
  stroke(upper.slice(2, -2), light, 0.35, 2);
  const seam = mix('#2a0806', base, 0.12);
  // mouth seam: fills the thin band that stretches open when the jaw drops
  path([...xs.slice(1, -1).map((s) => [s * mw * 0.95, mouthLine(s) + 0.0022]), ...xs.slice(1, -1).reverse().map((s) => [s * mw * 0.95, mouthLine(s) - 0.0022])], true);
  g.fillStyle = rgba(seam, 0.95); g.fill();
  stroke(mid, seam, 0.9, 2.6);
  for (const s of [-1, 1]) blob(s * mw, corner(s), 0.0035, 0.0025, seam, 0.6);

  // eyes: lid crease, lash line
  for (const s of [-1, 1]) {
    const e = F.eye;
    const pt = (u, fn, dy = 0) => [s * (EYE_X + u * EYE_HW * e), EYE_YN + yOf(fn(u) * e + dy)];
    const us = [];
    for (let i = -10; i <= 10; i++) us.push(i / 10);
    soft(us.map((u) => pt(u, lidTop, 0.0042)), dark, 0.42, 2.4);
    stroke(us.map((u) => pt(u, lidTop, 0.0003)), new THREE.Color('#140806'), 0.95, female ? 5.4 : 3.8);
    stroke(us.map((u) => pt(u, lidBot, -0.0003)), mix(base, '#1a0806', 0.7), 0.75, 2.4);
    if (female) stroke([pt(0.8, lidTop, 0.0004), pt(1.22, lidTop, 0.0024)], new THREE.Color('#140806'), 0.85, 3.4);
    // eyelashes
    g.strokeStyle = 'rgba(20,8,6,.7)'; g.lineWidth = S / 800;
    for (const u of us) { const [x, y] = P(...pt(u, lidTop, 0)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * u * S / 300, y - (female ? S / 120 : S / 220)); g.stroke(); }
    if (age > 45) for (let i = 0; i < 3; i++) soft([pt(1.15, lidBot, 0.001 - i * 0.001), [s * (EYE_X + 0.024), EYE_YN + yOf(0.004 - i * 0.0055)]], dark, 0.22, 2);
    if (age > 45) soft(us.slice(3, -3).map((u) => pt(u, lidBot, -0.0065)), dark, 0.24, 2.5);
  }

  // brows drawn hair by hair
  const browCol = new THREE.Color(spec.browColor || (age > 55 ? '#3c3230' : '#150d0a'));
  for (const s of [-1, 1]) {
    const arch = female ? 0.030 : 0.012;
    const by = (u) => 0.608 + arch * sin(PI * clamp(u * 0.82 + 0.06)) - (female ? 0 : 0.006 * (1 - u)) - 0.014 * u * u + (F.smirk && s > 0 ? 0.015 : 0);
    const n = Math.round((female ? 190 : 260) * F.brow * (S > 600 ? 1 : 0.55));
    const thickness = (u) => (female ? 0.0030 : 0.0048) * F.brow * (1 - 0.6 * u);
    soft([0.02, 0.25, 0.5, 0.75, 0.96].map((u) => [s * (0.012 + u * 0.040), by(u)]), mix(base, browCol, 0.75), female ? 0.55 : 0.5, female ? 5 : 8);
    for (let i = 0; i < n; i++) {
      const u = r(), X = 0.011 + u * 0.043, off = (r() - 0.5) * thickness(u);
      const a = P(s * X, by(u) + yOf(off - 0.0008)), b = P(s * (X + 0.0045 + r() * 0.003), by(u) + yOf(off + (u < 0.25 ? 0.0032 : 0.0006) - 0.0008));
      g.strokeStyle = rgba(browCol, 0.35 + r() * 0.5); g.lineWidth = (0.9 + r()) * S / 1024;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  }
  // age lines
  if (age > 42) {
    const a = clamp((age - 42) / 22);
    for (let i = 0; i < 3; i++) {
      const yy = 0.69 + i * 0.038;
      soft([-0.04, -0.02, 0, 0.02, 0.04].map((X) => [X, yy + (r() - 0.5) * 0.008 - X * X * 6]), dark, 0.2 * a, 2.2);
    }
    soft([[-0.004, 0.565], [-0.005, 0.625]], dark, 0.2 * a, 2); soft([[0.004, 0.565], [0.005, 0.625]], dark, 0.2 * a, 2);
  }
  if (spec.bindi) {
    const col = new THREE.Color(spec.bindi);
    const [x, y] = P(0, 0.635), [kx, ky] = scale(0, 0.635);
    g.fillStyle = rgba(col, 1); g.beginPath(); g.ellipse(x, y, 0.0042 * kx, 0.0042 * ky, 0, 0, 7); g.fill();
    if (female && age > 45) stroke([[0, 0.79], [0, 0.99]], new THREE.Color('#b8251c'), 0.9, 7);
  }
  if (spec.tilak) {
    const col = new THREE.Color(spec.tilak);
    soft([[0, 0.622], [0, 0.73]], col, 0.95, 5);
    for (const s of [-1, 1]) stroke([[s * 0.0075, 0.73], [s * 0.006, 0.65], [0, 0.625]], col, 0.8, 4);
  }
  if (spec.moles) blob(-0.026, 0.27, 0.0016, 0.0016, new THREE.Color('#2a130c'), 0.85);

  // scalp shading under the hair, so hairlines never show bare gaps
  const hc = new THREE.Color(spec.hairColor || '#17100d');
  g.fillStyle = rgba(hc, 0.55);
  g.beginPath();
  for (let i = 0; i <= 80; i++) { const th = lerp(-PI, PI, i / 80); const [x, y] = PA(th, hairline(th, spec.hairStyle) + 0.035); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.lineTo(S, 0); g.lineTo(0, 0); g.closePath(); g.fill();
  for (let i = 0; i < 1400; i++) {
    const th = lerp(-PI, PI, r()), yn = hairline(th, spec.hairStyle) - 0.012 + r() * 0.07;
    const [x, y] = PA(th, min(1, yn));
    g.strokeStyle = rgba(hc, 0.25 + r() * 0.4); g.lineWidth = S / 1000; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - S / 130); g.stroke();
  }

  // plain skin strip used by neck, ears and hands
  g.fillStyle = hex(base); g.fillRect(0, S * 0.91, S, S * 0.09);
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.35;
  g.drawImage(noiseCanvas(), 0, S * 0.91, S, S * 0.09);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 90; i++) {
    const x = r() * S, y = S * 0.955, rad = S * 0.035;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = r() > 0.5 ? warm : dark;
    gr.addColorStop(0, rgba(col, 0.1)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - rad, S * 0.91, rad * 2, S * 0.09);
  }

  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  FACE_CACHE.set(key, t);
  return t;
}

// lowest yn covered by hair at angle th
function hairline(th, style) {
  const a = abs(th);
  const female = style === 'bun' || style === 'braid' || style === 'ponytail';
  const front = style === 'slick' ? 0.90 : style === 'mop' ? 0.79 : female ? 0.83 : 0.845;
  return spline(
    [0, 0.45, 0.85, 1.12, 1.30, 1.45, 1.70, 1.95, 2.4, PI],
    female ? [front, front - 0.04, 0.72, 0.56, 0.50, 0.58, 0.56, 0.30, 0.20, 0.17]
      : [front, front + 0.015, 0.76, 0.66, 0.46, 0.62, 0.60, 0.33, 0.24, 0.23], a);
}

/* ------------------------------------------------------------- builder */

const tileUV = (tile, a, b) => {
  const i = TILES[tile], col = i % 4, row = (i / 4) | 0;
  return [(col + 0.01 + 0.98 * clamp(a)) / 4, (3 - row + 0.01 + 0.98 * clamp(b)) / 4];
};
const COLORS = new Map();
const lin = (hex) => {
  let c = COLORS.get(hex);
  if (!c) { c = new THREE.Color(hex); COLORS.set(hex, c); }
  return c;
};
const shade = (hex, f) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();

class Builder {
  constructor() { this.parts = [0, 1, 2].map(() => ({ p: [], n: [], u: [], c: [], si: [], sw: [], i: [] })); }

  vert(g, p, n, uv, col, w) {
    const P = this.parts[g];
    P.p.push(p[0], p[1], p[2]); P.n.push(n[0], n[1], n[2]); P.u.push(uv[0], uv[1]); P.c.push(col.r, col.g, col.b);
    P.si.push(w[0], w[2] ?? 0, 0, 0); P.sw.push(w[1], 1 - w[1], 0, 0);
    return P.p.length / 3 - 1;
  }

  // Lofted surface. pts[row][col] = [x,y,z]. weight(r,c) = [boneA, wA, boneB].
  // paint(r,c) returns {g, col, tile} for quad (r,c), or null to leave a hole.
  grid(pts, { wrap = true, weight, paint, uv, flip }) {
    const R = pts.length, C = pts[0].length, QC = wrap ? C : C - 1;
    const N = new Float32Array(R * C * 3);
    let orient = 0;
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < QC; c++) {
      const c1 = (c + 1) % C;
      const a = pts[r][c], b = pts[r][c1], d = pts[r + 1][c], e = pts[r + 1][c1];
      // cross of the diagonals gives the area-weighted quad normal
      const ux = e[0] - a[0], uy = e[1] - a[1], uz = e[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [r * C + c, r * C + c1, (r + 1) * C + c, (r + 1) * C + c1]) { N[k * 3] += nx; N[k * 3 + 1] += ny; N[k * 3 + 2] += nz; }
    }
    // orientation: compare normals with the outward direction from each row centre
    for (let r = 0; r < R; r++) {
      let cx = 0, cy = 0, cz = 0;
      for (let c = 0; c < C; c++) { cx += pts[r][c][0]; cy += pts[r][c][1]; cz += pts[r][c][2]; }
      cx /= C; cy /= C; cz /= C;
      let spread = 0, sx = 0, sy = 0, sz = 0;
      for (let c = 0; c < C; c++) {
        const p = pts[r][c], k = (r * C + c) * 3;
        orient += N[k] * (p[0] - cx) + N[k + 1] * (p[1] - cy) + N[k + 2] * (p[2] - cz);
        spread = max(spread, abs(p[0] - cx) + abs(p[1] - cy) + abs(p[2] - cz));
        sx += N[k]; sy += N[k + 1]; sz += N[k + 2];
      }
      if (spread < 1e-4) for (let c = 0; c < C; c++) { const k = (r * C + c) * 3; N[k] = sx; N[k + 1] = sy; N[k + 2] = sz; }
    }
    const inv = flip ?? orient < 0;
    const sign = inv ? -1 : 1;
    for (let k = 0; k < N.length; k += 3) {
      const l = sign / (sqrt(N[k] ** 2 + N[k + 1] ** 2 + N[k + 2] ** 2) || 1);
      N[k] *= l; N[k + 1] *= l; N[k + 2] *= l;
    }
    const cache = new Map();
    const paintIds = new Map();
    for (let r = 0; r < R - 1; r++) for (let c = 0; c < QC; c++) {
      const P = paint(r, c);
      if (!P) continue;
      let pid = paintIds.get(P);
      if (pid === undefined) { pid = paintIds.size; paintIds.set(P, pid); }
      const col = lin(P.col || '#ffffff');
      const V = (rr, cc) => {
        const key = (rr * (C + 1) + cc) * 64 + pid;
        let i = cache.get(key);
        if (i === undefined) {
          const ci = cc % C, k = (rr * C + ci) * 3;
          const t = uv ? uv(rr, cc) : tileUV(P.tile, cc / QC, rr / (R - 1));
          i = this.vert(P.g, pts[rr][ci], [N[k], N[k + 1], N[k + 2]], t, col, weight(rr, ci));
          cache.set(key, i);
        }
        return i;
      };
      const a = V(r, c), b = V(r, c + 1), d = V(r + 1, c), e = V(r + 1, c + 1);
      const I = this.parts[P.g].i;
      if (inv) I.push(a, d, b, b, d, e); else I.push(a, b, d, b, e, d);
    }
  }

  // swept tube along a path; radius(i) returns [r1, r2]; up fixes the frame
  tube(path, radius, sides, paint, weight, up = [0, 0, 1], cap = true) {
    const rows = [];
    const n = path.length;
    const T = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const a = path[max(0, i - 1)], b = path[min(n - 1, i + 1)];
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      U.set(up[0], up[1], up[2]).addScaledVector(T, -(T.x * up[0] + T.y * up[1] + T.z * up[2])).normalize();
      V.crossVectors(T, U);
      const [r1, r2] = radius(i);
      const ring = [];
      for (let s = 0; s < sides; s++) {
        const th = (s / sides) * PI * 2, cu = cos(th) * r1, cv = sin(th) * r2;
        ring.push([path[i][0] + U.x * cu + V.x * cv, path[i][1] + U.y * cu + V.y * cv, path[i][2] + U.z * cu + V.z * cv]);
      }
      rows.push(ring);
    }
    let w = weight;
    if (cap) {
      rows.unshift(rows[0].map(() => path[0]));
      rows.push(rows[0].map(() => path[n - 1]));
      w = (r, c) => weight(clamp(r - 1, 0, n - 1), c);
    }
    this.grid(rows, { weight: w, paint: () => paint });
  }

  build() {
    const geo = new THREE.BufferGeometry();
    const all = { p: [], n: [], u: [], c: [], si: [], sw: [], i: [] };
    let base = 0;
    this.parts.forEach((P, g) => {
      const start = all.i.length;
      for (const k of ['p', 'n', 'u', 'c', 'si', 'sw']) for (let j = 0; j < P[k].length; j++) all[k].push(P[k][j]);
      for (let j = 0; j < P.i.length; j++) all.i.push(P.i[j] + base);
      base += P.p.length / 3;
      geo.addGroup(start, P.i.length, g);
    });
    geo.setAttribute('position', new THREE.Float32BufferAttribute(all.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(all.n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(all.u, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(all.c, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(all.si, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(all.sw, 4));
    geo.setIndex(all.i);
    return geo;
  }
}

/* ------------------------------------------------------------- skeleton */

const BN = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'eyeL', 'eyeR', 'lidL', 'lidR',
  'clavL', 'uaL', 'faL', 'handL', 'fingL', 'clavR', 'uaR', 'faR', 'handR', 'fingR', 'cup',
  'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
const B = Object.fromEntries(BN.map((n, i) => [n, i]));
const PARENT = {
  hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', eyeL: 'head', eyeR: 'head', lidL: 'head', lidR: 'head',
  clavL: 'chest', uaL: 'clavL', faL: 'uaL', handL: 'faL', fingL: 'handL', clavR: 'chest', uaR: 'clavR', faR: 'uaR', handR: 'faR', fingR: 'handR', cup: 'handR',
  thL: 'hips', shL: 'thL', ftL: 'shL', thR: 'hips', shR: 'thR', ftR: 'shR',
};

function dimensions(L) {
  const H = L.height, f = L.gender === 'f';
  const build = L.build || 1;
  const hh = f ? 0.232 : 0.240;
  const d = {
    H, f, build, belly: L.belly || 0, hh,
    ankleY: 0.085, kneeY: 0.285 * H, hipY: 0.515 * H,
    shY: 0.814 * H, shX: (f ? 0.160 : 0.188) * (0.55 + 0.45 * build),
    chin: H - hh, hipX: (f ? 0.088 : 0.086) * (0.7 + 0.3 * build),
    ua: 0.166 * H, fa: 0.148 * H,
  };
  d.thigh = d.hipY - 0.02 - d.kneeY;
  d.shin = d.kneeY - d.ankleY;
  d.elbow = [d.shX + 0.028, d.shY - sqrt(d.ua * d.ua - 0.028 * 0.028), -0.008];
  d.wrist = [d.elbow[0] + 0.018, d.elbow[1] - sqrt(d.fa * d.fa - 0.018 * 0.018 - 0.018 * 0.018), d.elbow[2] + 0.018];
  d.headZ = 0.004;
  return d;
}

function bonePositions(d, head) {
  const k = head.k, hy = d.chin, hz = d.headZ;
  const P = {
    root: [0, 0, 0], hips: [0, d.hipY, 0], spine: [0, d.hipY + 0.085, -0.01], chest: [0, d.hipY + 0.23, -0.015],
    neck: [0, d.shY + 0.035, -0.012], head: [0, d.chin + 0.045, -0.008], jaw: [0, hy + 0.36 * d.hh, hz - 0.005],
    eyeL: [EYE_X * k, hy + EYE_YN * d.hh, head.eyeZ() + hz], eyeR: [-EYE_X * k, hy + EYE_YN * d.hh, head.eyeZ() + hz],
  };
  P.lidL = P.eyeL; P.lidR = P.eyeR;
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    P['clav' + s] = [x * 0.05, d.shY - 0.01, -0.01];
    P['ua' + s] = [x * d.shX, d.shY, -0.008];
    P['fa' + s] = [x * d.elbow[0], d.elbow[1], d.elbow[2]];
    P['hand' + s] = [x * d.wrist[0], d.wrist[1], d.wrist[2]];
    P['fing' + s] = [x * (d.wrist[0] + 0.002), d.wrist[1] - 0.082, d.wrist[2] + 0.004];
    P['th' + s] = [x * d.hipX, d.hipY - 0.02, 0];
    P['sh' + s] = [x * d.hipX, d.kneeY, 0.008];
    P['ft' + s] = [x * d.hipX, d.ankleY, -0.012];
  }
  P.cup = [P.handR[0] + 0.040, P.handR[1] - 0.072, P.handR[2] + 0.012];
  return P;
}

/* ------------------------------------------------------------- geometry */

const solid = (g, col, tile = 'white') => ({ g, col, tile });
const W1 = (b) => () => [b, 1];

// ring of a torso-like super-ellipse
function ring(n, cx, y, cz, w, fd, bd, p = 2.4, off = 0, mod) {
  const out = [];
  for (let c = 0; c < n; c++) {
    const th = (c / n) * PI * 2 - PI; // seam at the back
    const s = sin(th), co = cos(th);
    const m = mod ? mod(th) : 1;
    out.push([
      cx + Math.sign(s) * pow(abs(s), 2 / p) * (w + off) * m,
      y,
      cz + Math.sign(co) * pow(abs(co), 2 / p) * ((co > 0 ? fd : bd) + off) * m,
    ]);
  }
  return out;
}

function buildHead(bd, d, L, head) {
  const k = head.k, hz = d.headZ, y0 = d.chin;
  const skin = { g: 1, col: '#ffffff', tile: 'white' };
  const NC = 38;
  const yns = [-0.02, 0.015, 0.05, 0.09, 0.128, 0.158, 0.178, 0.192, 0.204, 0.2142, 0.2178, 0.228, 0.241, 0.254, 0.272, 0.293,
    0.313, 0.333, 0.36, 0.42, 0.465, 0.505, 0.545, 0.58, 0.605, 0.64, 0.73, 0.83, 0.90, 0.955, 0.988, 1.0];
  const sm = 0.011 * (L.faceSpec.face.smile);
  const smirk = L.faceSpec.face.smirk;
  const ths = [], pts = [], uvs = [];
  for (let c = 0; c <= NC; c++) ths.push(thetaOf((c / NC) * 2 - 1));
  for (const yn of yns) {
    const row = [], urow = [];
    for (let c = 0; c <= NC; c++) {
      const th = ths[c];
      // the mouth seam row follows the painted smile curve
      let y = yn;
      const X = head.point(th, yn)[0] / k;
      if (cos(th) > 0.5 && yn > 0.17 && yn < 0.26) {
        const s = clamp(X / 0.027, -1, 1);
        const lift = (sm + (smirk && s > 0 ? 0.014 : 0)) * s * s;
        y += lift * (1 - smooth(0.0, 0.045, abs(yn - MOUTH_YN))) * (1 - smooth(0.028, 0.045, abs(X)));
      }
      const p = head.point(th, y, 0, true);
      row.push([p[0], p[1] + y0, p[2] + hz]);
      urow.push([0.5 + 0.5 * ((c / NC) * 2 - 1), HEAD_V0 + (1 - HEAD_V0) * clamp(y)]);
    }
    row.pop(); // seam column shares its position with column 0
    pts.push(row); uvs.push(urow);
  }
  bd.grid(pts, {
    paint: () => skin,
    uv: (r, c) => uvs[r][c],
    weight: (r, c) => {
      const yn = yns[r], th = ths[c];
      if (yn > MOUTH_YN) return [B.head, 1];
      const X = abs(pts[r][c][0]) / k;
      let w = (1 - smooth(0.75, 1.5, abs(th))) * smooth(-0.03, 0.04, yn);
      if (yn > 0.17) w *= 1 - smooth(0.022, 0.036, X);
      if (yn < 0.04) w *= 0.5;
      return [B.jaw, w, B.head];
    },
  });

  const e = L.faceSpec.face.eye;
  // eyeballs, built as rings about the view axis so iris and pupil stay crisp
  for (const [s, bone] of [[1, B.eyeL], [-1, B.eyeR]]) {
    const cx = s * EYE_X * k, cy = y0 + EYE_YN * d.hh, cz = head.eyeZ() + hz;
    const R = EYE_R * k;
    const angs = [0, 0.16, 0.16, 0.25, 0.42, 0.46, 0.46, 0.66, 0.98, 1.38];
    const cols = ['#030101', '#030101', '#2a1006', '#4a2410', '#2a1308', '#3a2a24', '#d9cfc6', '#d9cfc6', '#c9bbb2', '#a48c84'];
    const paints = cols.map((c) => solid(2, c));
    const rows = angs.map((a) => {
      const out = [];
      for (let c = 0; c < 12; c++) {
        const th = (c / 12) * PI * 2;
        const bulge = a < 0.42 ? 1.012 : 1;
        out.push([cx + R * sin(a) * cos(th), cy + R * sin(a) * sin(th), cz + R * cos(a) * bulge]);
      }
      return out;
    });
    bd.grid(rows, { paint: (r) => (r === 1 || r === 5 ? null : paints[r]), weight: W1(bone) });
    // catch light
    const hl = [[-0.0030, 0.0030], [-0.0014, 0.0036], [-0.0016, 0.0022], [-0.0030, 0.0018]].map(([x, y]) => [cx + x * k, cy + y * k, cz + R * 1.04]);
    bd.grid([[hl[3], hl[2]], [hl[0], hl[1]]], { wrap: false, flip: false, paint: () => solid(2, '#ffffff'), weight: W1(bone) });
  }

  // eyelids: strips from the eye opening out to the face surface
  for (const [s, lidBone] of [[1, B.lidL], [-1, B.lidR]]) {
    const cx = s * EYE_X * k, cy = y0 + EYE_YN * d.hh, cz = head.eyeZ() + hz;
    const R = EYE_R * k + 0.0011 * k;
    for (const top of [true, false]) {
      const n = 12;
      const rows = [[], [], []], uvr = [[], [], []];
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 - 1; // inner to outer
        const hw = EYE_HW * e * k;
        const edge = (top ? lidTop(u) : lidBot(u)) * e * k;
        const lx = [u * hw, u * hw * 1.16, u * hw * 1.6];
        const oy = top ? edge + 0.0082 * k * sqrt(max(0.06, 1 - u * u * 0.8)) : edge - 0.0062 * k * sqrt(max(0.06, 1 - u * u * 0.8));
        const ly = [edge, lerp(edge, oy, 0.45), oy];
        for (let j = 0; j < 3; j++) {
          const x = cx + s * lx[j], y = cy + ly[j];
          let z;
          const rr = R + (j === 1 ? 0.0012 * k : j === 0 ? 0 : 0.0016);
          const q = rr * rr - lx[j] * lx[j] - ly[j] * ly[j];
          z = cz + sqrt(max(q, (rr * 0.45) ** 2));
          const X = x / k, yn = (y - y0) / d.hh;
          if (j === 2) { const o = (R + 0.0012) ** 2 - lx[j] * lx[j] - ly[j] * ly[j]; z = max(head.surfaceZ(x, yn) + hz + 0.0004, o > 0 ? cz + sqrt(o) : -9); }
          else if (j === 1) z = max(z, lerp(z, head.surfaceZ(x, yn) + hz, 0.4));
          rows[j].push([x, y, z]);
          uvr[j].push(headUV(head.thetaAt(x, yn), yn));
        }
      }
      bd.grid(rows, {
        wrap: false, flip: (s > 0) !== top,
        paint: () => skin,
        uv: (r, c) => uvr[r][c],
        weight: (r) => (top ? [lidBone, r === 0 ? 1 : r === 1 ? 0.6 : 0, B.head] : [B.head, 1]),
      });
    }
  }

  // ears
  const hatCovers = L.hat && (L.hat.type === 'monkey' || L.hat.type === 'trapper' || L.hat.type === 'scarf');
  if (!hatCovers) for (const s of [1, -1]) {
    const th = s * 1.62, yc = 0.475;
    const base = head.point(th, yc);
    const rad = [0.12, 0.55, 0.78, 1.0, 0.86];
    const out = [0.004, 0.004, 0.0120, 0.0085, -0.005];
    const rows = rad.map((rr, j) => {
      const ringPts = [];
      for (let c = 0; c < 10; c++) {
        const a = (c / 10) * PI * 2;
        const lobe = sin(a) < -0.6 ? 0.9 : 1;
        const yy = sin(a) * 0.026 * k * rr, zz = cos(a) * 0.0155 * k * rr * lobe - sin(a) * 0.004 * k;
        ringPts.push([base[0] + s * (out[j] * k - 0.002 + max(0, -cos(a)) * 0.006 * rr), y0 + yc * d.hh + yy, base[2] + hz + zz - 0.004]);
      }
      return ringPts;
    });
    const shadeSkin = solid(1, '#c8aaa0');
    bd.grid(rows, { flip: s > 0, paint: (r) => (r === 0 ? shadeSkin : skin), uv: (r, c) => [0.2 + 0.05 * (c % 10), 0.02 + r * 0.012], weight: W1(B.head) });
    if (L.earrings) {
      const gold = solid(2, '#e8b33c');
      const ey = y0 + yc * d.hh - 0.030 * k, ex = base[0] + s * 0.009, ez = base[2] + hz - 0.004;
      if (L.earrings === 'jhumka') {
        bd.tube([[ex, ey, ez], [ex, ey - 0.008, ez], [ex, ey - 0.016, ez], [ex, ey - 0.024, ez]], (i) => { const v = [0.002, 0.004, 0.0085, 0.009][i]; return [v, v]; }, 7, gold, W1(B.head));
      } else bd.tube([[ex, ey + 0.002, ez], [ex, ey - 0.001, ez], [ex, ey - 0.005, ez]], (i) => (i === 1 ? [0.0042, 0.0042] : [0.002, 0.002]), 5, gold, W1(B.head));
    }
  }
  if (L.nosepin) {
    const p = head.point(head.thetaAt(0.011 * k, 0.345), 0.345, 0.0012);
    bd.tube([[p[0], p[1] + y0 - 0.0022, p[2] + hz], [p[0], p[1] + y0, p[2] + hz + 0.001], [p[0], p[1] + y0 + 0.0022, p[2] + hz]], () => [0.0018, 0.0018], 5, solid(2, '#fff1c0'), W1(B.head));
  }
}

function buildHair(bd, d, L, head) {
  const hz = d.headZ, y0 = d.chin, k = head.k;
  const style = L.hair.style;
  const female = style === 'bun' || style === 'braid' || style === 'ponytail';
  const hat = L.hat?.type;
  const color = L.hair.color;
  const grey = L.hair.grey || 0;
  const main = { g: 0, col: grey ? '#' + new THREE.Color(color).lerp(new THREE.Color('#cfc8c0'), grey * 0.55).getHexString() : color, tile: 'hair' };
  const streak = grey ? { g: 0, col: '#' + new THREE.Color(color).lerp(new THREE.Color('#e8e2da'), grey).getHexString(), tile: 'hair' } : main;
  const P = (th, yn, off) => { const p = head.point(th, yn, off); return [p[0], p[1] + y0, p[2] + hz]; };
  const covered = hat === 'monkey' || hat === 'scarf';
  if (!covered) {
    const NC = 32, NR = 8;
    const topLimit = hat === 'turban' || hat === 'topi' || hat === 'toque' || hat === 'trapper' ? 0.80 : 1;
    const rows = [];
    for (let j = 0; j <= NR; j++) {
      const t = j / NR;
      const row = [];
      for (let c = 0; c < NC; c++) {
        const th = (c / NC) * PI * 2 - PI;
        const h = hairline(th, style);
        const yn = lerp(h, max(h, topLimit), pow(t, 0.92));
        const front = max(0, cos(th));
        let vol = female ? 0.0105 : 0.008;
        if (style === 'quiff') vol = 0.008 + 0.022 * front * gauss((yn - 0.90) / 0.10) + 0.006 * smooth(0.75, 1, yn);
        if (style === 'mop') vol = 0.014 + 0.008 * smooth(0.6, 0.9, yn) + 0.003 * sin(th * 9 + yn * 30);
        if (style === 'slick') vol = 0.0055 + 0.0015 * sin(th * 16);
        if (style === 'side') vol = 0.008 + 0.010 * gauss((th - 0.6) / 0.8) * smooth(0.7, 0.95, yn);
        if (female) vol += 0.006 * smooth(0.5, 0.95, yn) - 0.007 * gauss(th / 0.09) * front;
        let off = j === 0 ? 0.0006 : j === 1 ? vol * 0.6 : vol + 0.0016 * sin(th * 13 + yn * 9);
        if (hat && yn > 0.7) off = min(off, 0.007);
        let p = P(th, min(1, yn), off * k);
        if (j === NR && topLimit === 1) p = [0, y0 + d.hh + vol * k, hz - 0.004];
        row.push(p);
      }
      rows.push(row);
    }
    bd.grid(rows, {
      paint: (r, c) => (grey && (c % 6 === 1 || c % 11 === 4) ? streak : main),
      uv: (r, c) => tileUV('hair', ((c * 3) % NC) / NC + (c && (c * 3) % NC === 0 ? 1 : 0), r / NR),
      weight: W1(B.head),
    });
    if ((style === 'mop' && hat !== 'toque') || (style === 'quiff' && !hat)) {
      // loose locks over the forehead
      const locks = style === 'mop' ? [[-0.55, -0.15], [-0.25, 0.18], [0.05, 0.42], [0.35, 0.68]] : [[-0.3, 0.28]];
      for (const [a, b] of locks) {
        const path = style === 'mop'
          ? [P(a, 0.93, 0.013 * k), P((a + b) / 2, 0.845, 0.017 * k), P(b, 0.755, 0.007 * k), P(b + 0.07, 0.715, 0.004 * k)]
          : [P(a, 0.89, 0.014 * k), P(0.02, 0.945, 0.033 * k), P(b, 0.93, 0.026 * k), P(b + 0.25, 0.87, 0.01 * k)];
        bd.tube(path, (i) => (style === 'mop' ? [[0.004, 0.020], [0.006, 0.028], [0.004, 0.022], [0.0015, 0.010]] : [[0.012, 0.005], [0.015, 0.007], [0.009, 0.004], [0.001, 0.001]])[i], 6, main, W1(B.head), [0, 0, 1], false);
      }
    }
  } else if (female) {
    for (const s of [1, -1]) bd.tube([P(0.02 * s, 0.855, 0.004), P(0.5 * s, 0.81, 0.008), P(0.92 * s, 0.70, 0.006), P(1.1 * s, 0.56, 0.002)], () => [0.010, 0.004], 5, streak, W1(B.head), [0, 1, 0], false);
  }
  if (style === 'bun' && !covered) {
    const c = P(PI, 0.36, 0.022 * k);
    const rows = [];
    for (let j = 0; j <= 6; j++) {
      const a = (j / 6) * PI;
      const row = [];
      for (let i = 0; i < 12; i++) {
        const th = (i / 12) * PI * 2;
        const rr = 0.048 * sin(a) * (1 + 0.06 * sin(th * 5 + a * 4));
        row.push([c[0] + rr * cos(th) * 1.15, c[1] + rr * sin(th) * 0.95, c[2] - 0.030 * cos(a)]);
      }
      rows.push(row);
    }
    bd.grid(rows, { paint: () => main, weight: W1(B.head) });
    bd.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI * 2; return [c[0] + cos(a) * 0.052, c[1] + sin(a) * 0.043, c[2] + 0.002]; }), () => [0.005, 0.005], 5, solid(0, '#e8d9b0', 'emb'), W1(B.head), [0, 0, 1], false);
  }
  if ((style === 'braid' || style === 'ponytail') && !covered) {
    const braid = style === 'braid';
    const start = P(PI, braid ? 0.34 : 0.48, 0.012);
    const n = braid ? 15 : 9;
    const path = [], ws = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      if (braid) {
        const y = lerp(start[1], d.shY - 0.30, t);
        const z = lerp(start[2], -0.175 * (0.8 + 0.2 * d.build), smooth(0, 0.3, t));
        path.push([sin(t * PI) * 0.01, y, z]);
        const headW = 1 - smooth(0.05, 0.4, t);
        ws.push(headW > 0.5 ? [B.head, headW, B.chest] : [B.chest, 1 - headW, B.head]);
      } else {
        path.push([0, start[1] + 0.012 * sin(t * PI) - 0.17 * t * t, start[2] - 0.036 * sin(t * PI * 0.6)]);
        ws.push([B.head, 1]);
      }
    }
    bd.tube(path, (i) => {
      const t = i / (n - 1);
      if (braid) { const bump = 1 + 0.22 * (i % 2 ? 1 : -1); const r = lerp(0.030, 0.012, t) * bump; return [r * 0.8, r]; }
      const r = (i === 0 ? 0.022 : 0.036 * (1 - t * 0.75));
      return [r * 0.7, r];
    }, 8, main, (i) => ws[i], [0, 0, 1]);
    const tip = path[n - 1];
    bd.tube([[tip[0], tip[1] + 0.012, tip[2]], [tip[0], tip[1], tip[2]], [tip[0], tip[1] - 0.012, tip[2]]], () => [0.014, 0.016], 8, solid(0, '#d11a6b', 'zari'), () => ws[n - 1]);
  }
}

function buildFacialHair(bd, d, L, head) {
  const style = L.moustache;
  if (!style) return;
  const hz = d.headZ, y0 = d.chin, k = head.k;
  const col = L.moustacheColor || L.hair.color;
  const paint = { g: 0, col, tile: 'hair' };
  const S = {
    thin: { w: 0.026, r: 0.0030, drop: 0.012, up: 0 },
    pencil: { w: 0.027, r: 0.0020, drop: 0.008, up: 0 },
    medium: { w: 0.029, r: 0.0042, drop: 0.022, up: 0 },
    thick: { w: 0.034, r: 0.0062, drop: 0.042, up: 0 },
    walrus: { w: 0.036, r: 0.0080, drop: 0.085, up: 0 },
    handlebar: { w: 0.049, r: 0.0072, drop: 0.05, up: 0.19 },
  }[style];
  for (const s of [1, -1]) {
    const path = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const X = s * (0.0005 + t * S.w) * k;
      const yn = 0.272 - (style === 'pencil' ? 0.008 : 0) - S.drop * smooth(0.15, 1, t) + S.up * smooth(0.6, 1, t) ** 1.4;
      const z = head.surfaceZ(min(abs(X), 0.040 * k) * s, clamp(yn, 0.2, 0.34)) + 0.0014 - max(0, t - 0.75) * 0.012;
      path.push([X, y0 + yn * d.hh, z + hz]);
    }
    bd.tube(path, (i) => {
      const t = i / (n - 1);
      const r = S.r * k * (0.65 + 0.5 * sin(PI * min(1, t * 1.2))) * (1 - 0.88 * smooth(0.55, 1, t));
      return [r, r * (style === 'walrus' ? 1.35 : 1.05)];
    }, 7, paint, W1(B.head), [0, 0, 1]);
  }
}

function buildGlasses(bd, d, L, head) {
  const G = L.glasses;
  if (!G) return;
  const hz = d.headZ, y0 = d.chin, k = head.k;
  const style = { round: [0.0205, 0.0185, 2, 0.0013], square: [0.0230, 0.0160, 4, 0.0016], big: [0.0262, 0.0235, 3.4, 0.0029], aviator: [0.0240, 0.0195, 2.6, 0.0012] }[G.style];
  const [a, b, p, th] = style;
  const paint = solid(2, G.color);
  const cy = y0 + (EYE_YN - 0.012) * d.hh;
  const front = head.eyeZ() + hz + EYE_R * k + 0.018 * k;
  for (const s of [1, -1]) {
    const cx = s * (EYE_X + 0.002) * k;
    const path = [];
    const N = 16;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * PI * 2;
      const c = cos(t), sn = sin(t);
      let px = Math.sign(c) * pow(abs(c), 2 / p) * a, py = Math.sign(sn) * pow(abs(sn), 2 / p) * b;
      if (G.style === 'aviator' && sn < 0) px -= s * 0.004 * -sn;
      path.push([cx + px * k, cy + py * k, front - (px * s) * (px * s) * 2.2 - max(0, px * s) * 0.07]);
    }
    bd.tube(path, () => [th, th], 4, paint, W1(B.head), [0, 0, 1], false);
    // temple arm back to the ear
    const hinge = [cx + s * a * k, cy + 0.006 * k, front - 0.008];
    const side = head.halfW(0.52) + 0.006;
    bd.tube([hinge, [s * side * 0.99, cy + 0.008, hz + 0.040 * k], [s * (side + 0.004), cy + 0.004, hz - 0.012], [s * (side - 0.003), cy - 0.018, hz - 0.035]], () => [th * 0.8, th * 1.1], 4, paint, W1(B.head), [0, 1, 0]);
  }
  const bx = (EYE_X + 0.002 - a) * k;
  bd.tube([[-bx - 0.001, cy + 0.006, front], [0, cy + 0.010, front + 0.0035], [bx + 0.001, cy + 0.006, front]], () => [th, th], 4, paint, W1(B.head), [0, 1, 0], false);
}

function buildHat(bd, d, L, head) {
  const H = L.hat;
  if (!H) return;
  const hz = d.headZ, y0 = d.chin, k = head.k;
  const P = (th, yn, off) => { const p = head.point(th, yn, off * k); return [p[0], p[1] + y0, p[2] + hz]; };
  const wh = W1(B.head);
  const NC = 28;
  const shell = (brim, levels, paint, uv) => {
    const rows = levels.map(([t, off, lift = 0]) => {
      const row = [];
      for (let c = 0; c < NC; c++) {
        const th = (c / NC) * PI * 2 - PI;
        const yn = lerp(brim(th), 1, t);
        const p = P(th, yn, off);
        p[1] += lift * k;
        row.push(p);
      }
      return row;
    });
    bd.grid(rows, { paint, weight: wh, uv });
    return rows;
  };
  const brimAt = (front, side, back) => (th) => spline([0, 1.3, 1.8, PI], [front, side, side - 0.04, back], abs(th));
  if (H.type === 'toque') {
    const knit = { g: 0, col: H.color, tile: 'knit' }, band = { g: 0, col: H.trim, tile: 'knit' };
    const brim = brimAt(0.73, 0.60, 0.40);
    shell(brim, [[0, 0.007], [0.02, 0.019], [0.22, 0.019], [0.24, 0.015], [0.45, 0.017, 0.004], [0.7, 0.018, 0.012], [0.9, 0.016, 0.022], [1, 0.012, 0.03]], (r) => (r < 3 ? band : knit));
    const top = [0, y0 + d.hh + 0.052 * k, hz - 0.012];
    const rows = [];
    for (let j = 0; j <= 5; j++) {
      const a = (j / 5) * PI;
      rows.push(Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * PI * 2, r = 0.027 * sin(a) * (1 + 0.14 * sin(i * 3 + j * 2)); return [top[0] + r * cos(t), top[1] - 0.026 * cos(a), top[2] + r * sin(t)]; }));
    }
    bd.grid(rows, { paint: () => band, weight: wh });
  } else if (H.type === 'topi') {
    // embroidered woollen cap with a folded band
    const body = { g: 0, col: H.color, tile: 'emb' }, edge = { g: 0, col: H.trim, tile: 'zari' };
    const brim = brimAt(0.775, 0.66, 0.46);
    shell(brim, [[0, 0.006], [0.02, 0.016], [0.20, 0.016], [0.22, 0.0125], [0.5, 0.0145, 0.004], [0.78, 0.015, 0.012], [0.93, 0.010, 0.014], [1, 0.004, 0.012]], (r) => (r < 3 ? edge : body));
  } else if (H.type === 'turban') {
    const cloth = { g: 0, col: H.color, tile: 'bandhani' }, gold = { g: 0, col: H.trim, tile: 'bandhani' };
    const brim = brimAt(0.76, 0.66, 0.42);
    const levels = [[0, 0.006], [0.05, 0.030], [0.22, 0.042], [0.40, 0.043, 0.006], [0.6, 0.045, 0.014], [0.80, 0.038, 0.024], [1, 0.006, 0.030]];
    const rows = levels.map(([t, off, lift = 0], j) => Array.from({ length: NC }, (_, c) => {
      const th = (c / NC) * PI * 2 - PI;
      // diagonal wraps
      const wrapv = j > 0 && j < 6 ? 0.0075 * sin(th * 2.0 + j * 2.4 + (th > 0 ? 1.4 : 0)) : 0;
      const yn = clamp(lerp(brim(th), 1, t) + (j > 0 && j < 6 ? 0.035 * sin(th) : 0));
      const p = P(th, yn, off + wrapv);
      p[1] += lift * k;
      return p;
    }));
    bd.grid(rows, { paint: (r) => (r === 3 ? gold : cloth), weight: wh });
    for (let w = 0; w < 3; w++) {
      const path = Array.from({ length: 15 }, (_, i) => {
        const th = (i / 14) * PI * 2 - PI;
        const t = [0.14, 0.34, 0.56][w] + 0.14 * sin(th + w * 2.1);
        return P(th, clamp(lerp(brim(th), 1, t)), 0.044 - w * 0.002 + t * 0.004);
      });
      bd.tube(path, () => [0.011, 0.008], 5, w === 1 ? gold : cloth, wh, [0, 1, 0], false);
    }
    const s0 = P(PI * 0.86, 0.5, 0.04);
    bd.tube([s0, [s0[0] - 0.005, s0[1] - 0.09, s0[2] - 0.015], [s0[0] - 0.012, s0[1] - 0.22, s0[2] + 0.005]], (i) => [[0.02, 0.006], [0.03, 0.006], [0.04, 0.004]][i], 8, cloth, (i) => (i < 2 ? [B.head, 1] : [B.chest, 0.6, B.head]), [1, 0, 0]);
  } else if (H.type === 'monkey' || H.type === 'scarf') {
    const scarf = H.type === 'scarf';
    const knit = { g: 0, col: H.color, tile: scarf ? 'check' : 'knit' }, band = { g: 0, col: H.trim, tile: 'knit' };
    // hood with an oval face opening, built in polar form around the opening
    const open = scarf ? { rx: 1.20, yc: 0.45, up: 0.41, dn: 0.60 } : { rx: 1.02, yc: 0.43, up: 0.31, dn: 0.33 };
    const N = 30, levels = 9;
    const rows = [];
    for (let j = 0; j <= levels; j++) {
      const t = j / levels;
      const row = [];
      for (let c = 0; c < N; c++) {
        const a = (c / N) * PI * 2;
        const eth = sin(a) * open.rx;
        const eyn = open.yc + cos(a) * (cos(a) > 0 ? open.up : open.dn);
        // sweep a great circle on a unit sphere from the face opening to the back of the head
        const dy = clamp((eyn - 0.5) * 2, -0.98, 0.98), h = sqrt(1 - dy * dy);
        const from = V().set(h * sin(eth), dy, h * cos(eth));
        const back = V().set(0, -0.12, -1).normalize();
        const om = acos(clamp(from.dot(back), -1, 1));
        const d3 = from.multiplyScalar(sin((1 - t) * om) / sin(om)).addScaledVector(back, sin(t * om) / sin(om));
        const th = abs(d3.x) < 1e-5 && d3.z < 0 ? PI : atan2(d3.x, d3.z);
        const yn = 0.5 + 0.5 * d3.y;
        const off = j === 0 ? 0.004 : j === 1 ? 0.016 : (scarf ? 0.017 : 0.0135) + 0.001 * sin(a * 7 + j);
        row.push(P(th, clamp(yn, -0.02, 0.995), off));
      }
      rows.push(row);
    }
    bd.grid(rows, { paint: (r) => (!scarf && r < 2 ? band : knit), weight: (r, c) => (rows[r][c][1] < y0 + 0.02 ? [B.neck, 0.6, B.head] : [B.head, 1]) });
    const rim = Array.from({ length: N + 1 }, (_, i) => rows[1][i % N]);
    bd.tube(rim, () => [0.006, 0.006], 5, scarf ? knit : band, wh, [0, 0, 1], false);
    if (!scarf) {
      // knitted neck and a little bobble
      const top = P(0, 1, 0.022);
      bd.tube([[0, top[1] - 0.01, hz], [0, top[1] + 0.012, hz], [0, top[1] + 0.028, hz]], (i) => (i === 1 ? [0.019, 0.019] : [0.008, 0.008]), 8, band, wh, [0, 0, 1]);
    } else {
      // knot and tails under the chin
      const chin = P(0, 0.02, 0.016);
      for (const s of [1, -1]) bd.tube([chin, [s * 0.025, chin[1] - 0.05, chin[2] + 0.055], [s * 0.04, chin[1] - 0.14, chin[2] + 0.085]], (i) => [[0.012, 0.012], [0.022, 0.007], [0.03, 0.004]][i], 7, knit, (i) => [B.chest, i ? 1 : 0.4, B.head], [1, 0, 0]);
    }
  } else if (H.type === 'trapper') {
    const body = { g: 0, col: H.color, tile: 'folds' }, fur = { g: 0, col: H.trim, tile: 'hair' };
    const brim = brimAt(0.73, 0.60, 0.40);
    shell(brim, [[0, 0.008], [0.03, 0.019], [0.3, 0.020], [0.55, 0.021, 0.008], [0.8, 0.019, 0.015], [1, 0.012, 0.017]], () => body);
    bd.tube(Array.from({ length: 13 }, (_, i) => { const th = -1.15 + (i / 12) * 2.3; return P(th, 0.775 - 0.07 * abs(th / 1.15) ** 2, 0.021); }), (i) => { const r = i === 0 || i === 12 ? 0.004 : 0.015 + 0.002 * (i % 2); return [r, r]; }, 7, fur, wh, [0, 0, 1]);
    for (const s of [1, -1]) {
      bd.tube([P(s * 1.55, 0.74, 0.016), P(s * 1.62, 0.52, 0.024), P(s * 1.55, 0.30, 0.024), P(s * 1.45, 0.20, 0.014)], (i) => [[0.038, 0.012], [0.042, 0.016], [0.032, 0.014], [0.012, 0.008]][i], 8, fur, wh, [0, 0, 1]);
    }
    const badge = P(0, 0.87, 0.024);
    bd.tube([[badge[0], badge[1] - 0.012, badge[2]], [badge[0], badge[1], badge[2] + 0.004], [badge[0], badge[1] + 0.012, badge[2] - 0.003]], (i) => (i === 1 ? [0.003, 0.014] : [0.002, 0.004]), 6, solid(2, '#d9b24a'), wh);
  }
}

function buildBody(bd, d, L) {
  const b = d.build, f = d.f, belly = d.belly;
  const top = L.top.type, bottom = L.bottom.type;
  const skirted = bottom === 'sari' || bottom === 'chaniyo';
  const thick = { puffer: 0.030, parka: 0.028, coat: 0.016, longcoat: 0.018, hoodie: 0.018, sweater: 0.010, jersey: 0.022, safari: 0.006, bandi: 0.012 }[top] + (L.overcoat ? 0.016 : 0);
  const topColor = L.overcoat || L.top.color;
  const topTile = L.overcoat ? 'coat' : { puffer: 'quilt', parka: 'coat', coat: 'coat', longcoat: 'coat', hoodie: 'plain', sweater: 'knit', jersey: 'jersey', safari: 'coat', bandi: 'emb' }[top];
  const open = L.overcoat || L.top.open || top === 'bandi';
  const hipY = d.hipY, sh = d.shY;
  const hem = { puffer: -0.02, parka: -0.09, coat: -0.16, longcoat: -0.04, hoodie: -0.01, sweater: 0.0, jersey: -0.08, safari: -0.09, bandi: 0.06 }[top];
  const wk = 0.72 + 0.28 * b;

  // cross-section table: [height, half width, front, back]
  const T = [
    [hipY - 0.085, 0.118, 0.085, 0.095],
    [hipY - 0.03, f ? 0.166 : 0.150, 0.100, 0.122],
    [hipY + 0.03, f ? 0.158 : 0.147, 0.100, 0.116],
    [hipY + 0.11, f ? 0.126 : 0.138, 0.092, 0.090],
    [hipY + 0.20, f ? 0.136 : 0.148, f ? 0.104 : 0.105, 0.098],
    [sh - 0.155, f ? 0.150 : 0.166, f ? 0.132 : 0.116, 0.108],
    [sh - 0.085, f ? 0.150 : 0.174, f ? 0.122 : 0.112, 0.112],
    [sh - 0.025, d.shX - 0.018, 0.095, 0.103],
    [sh + 0.015, d.shX - 0.040, 0.074, 0.086],
    [sh + 0.043, 0.082, 0.060, 0.072],
    [sh + 0.062, 0.056, 0.052, 0.058],
  ];
  const ys = T.map((r) => r[0]);
  const cols = [1, 2, 3].map((i) => T.map((r) => r[i]));
  const prof = (y) => {
    let w = spline(ys, cols[0], y), fd = spline(ys, cols[1], y), bk = spline(ys, cols[2], y);
    const fat = lerp(1, wk, 1 - smooth(sh - 0.05, sh + 0.05, y));
    const g = belly * gauss((y - (hipY + 0.11)) / 0.11);
    w = w * fat + g * 0.022; fd = fd * fat + g * 0.085; bk *= fat;
    return [w, fd, bk];
  };
  // point on the torso surface, used by trims that lie on the clothing
  const surf = (th, y, off) => {
    const [w, fd, bk] = prof(y);
    const t = thick * lerp(1, 0.3, smooth(sh - 0.075, sh + 0.035, y));
    const s = sin(th), c = cos(th), p = 2.4;
    return [Math.sign(s) * pow(abs(s), 2 / p) * (w + t + off), y, -0.008 + Math.sign(c) * pow(abs(c), 2 / p) * ((c > 0 ? fd : bk) + t + off)];
  };
  const torsoW = (y) => {
    if (y < hipY + 0.14) { const t = smooth(hipY + 0.02, hipY + 0.14, y); return [B.spine, t, B.hips]; }
    const t = smooth(hipY + 0.16, hipY + 0.30, y);
    return [B.chest, t, B.spine];
  };

  const outer = { g: 0, col: topColor, tile: topTile };
  const inner = { g: 0, col: L.under, tile: L.overcoat ? 'coat' : top === 'bandi' ? 'kurta' : 'folds' };
  const lining = { g: 0, col: shade(topColor, 0.62), tile: 'plain' };
  const stripe = { g: 0, col: L.top.stripe || L.top.color, tile: 'jersey' };
  const lower = { g: 0, col: L.bottom.color, tile: bottom === 'jeans' ? 'denim' : 'folds' };
  const vest = L.vest ? { g: 0, col: L.vest, tile: 'quilt' } : null;

  const NS = 24;
  const startY = hipY + hem;
  const levels = [];
  const n = 15;
  for (let i = 0; i <= n; i++) levels.push(lerp(startY, sh + 0.062, i / n));
  const ripple = (y) => (top === 'puffer' ? 0.0075 * (abs(sin(((y - hipY) / 0.085) * PI)) - 0.6) : 0.0025 * sin((y - hipY) * 70));
  const rows = levels.map((y, i) => {
    const yy = max(y, hipY - 0.085);
    const row = [];
    for (let c = 0; c < NS; c++) {
      const th = (c / NS) * PI * 2 - PI;
      const p = surf(th, yy, i < n - 1 ? ripple(y) + 0.0022 * sin(th * 5 + y * 23) : 0);
      p[1] = y;
      row.push(p);
    }
    return row;
  });
  const gapCols = open ? (L.overcoat ? 2 : 1.6) : 0;
  bd.grid(rows, {
    weight: (r, c) => torsoW(rows[r][c][1]),
    paint: (r, c) => {
      const y = levels[r];
      const fromFront = abs(c + 0.5 - NS / 2);
      if (top === 'bandi') {
        if (fromFront < 2 && y > sh - 0.09) return inner;
        if (fromFront < 1.2) return inner;
        return y > sh + 0.02 ? inner : outer;
      }
      if (open && fromFront < gapCols + (y > sh - 0.06 ? 1 : 0)) return inner;
      if (top === 'jersey') {
        const h = y - hipY;
        if ((h > -0.02 && h < 0.02) || (h > 0.045 && h < 0.07) || y > sh + 0.04) return stripe;
        return outer;
      }
      if (vest && y < sh + 0.02 && !(fromFront < 0.6)) return vest;
      if (y > sh + 0.045) return lining;
      return outer;
    },
    uv: undefined,
  });
  // close the bottom so nothing shows through from below
  bd.grid([ring(NS / 2, 0, startY + 0.02, -0.008, 0.01, 0.01, 0.01), rows[0].filter((_, i) => i % 2 === 0)], { paint: () => lining, weight: () => torsoW(startY) });

  // zip, buttons, pockets
  const frontTrim = (dx, y0, y1, r, paint, off = 0.004) => {
    const path = [];
    for (let i = 0; i <= 8; i++) { const y = lerp(y0, y1, i / 8); const [w] = prof(y); path.push(surf(asin(clamp(dx / (w + thick), -1, 1)), y, off + ripple(y))); }
    bd.tube(path, () => [r, r * 0.7], 4, paint, (i) => torsoW(path[i][1]), [1, 0, 0]);
  };
  if (top === 'puffer' || top === 'parka' && !open) frontTrim(0, startY + 0.02, sh + 0.04, 0.0045, solid(2, shade(topColor, 1.7)));
  if (open) for (const s of [1, -1]) {
    const path = [];
    for (let i = 0; i <= 10; i++) { const y = lerp(startY + 0.005, sh + 0.035, i / 10); const g = (gapCols + (y > sh - 0.06 ? 1 : 0)) * (PI * 2 / NS); path.push(surf(s * g * (top === 'bandi' && y < sh - 0.1 ? 0.45 : 1), y, 0.003 + ripple(y))); }
    bd.tube(path, () => [0.013, 0.006], 5, top === 'bandi' ? solid(0, '#d9a62e', 'zari') : lining, (i) => torsoW(path[i][1]), [1, 0, 0]);
  }
  if (top === 'coat' || top === 'safari' || top === 'bandi' || L.overcoat) {
    for (let i = 0; i < 4; i++) {
      const y = sh - 0.11 - i * 0.085;
      if (y < startY + 0.03) break;
      const p = surf(L.overcoat ? 0.36 : top === 'bandi' ? 0.3 : 0.06, y, 0.006);
      bd.tube([[p[0], p[1], p[2] - 0.004], [p[0], p[1], p[2] + 0.001], [p[0], p[1], p[2] + 0.004]], (k) => (k === 1 ? [0.0085, 0.0085] : [0.004, 0.004]), 7, solid(2, top === 'bandi' ? '#f0c04a' : '#2a1c14'), () => torsoW(y), [0, 1, 0]);
    }
  }
  if (top === 'safari' || L.police || top === 'parka') {
    for (const s of [1, -1]) for (const [y, th] of [[sh - 0.105, 0.60], [hipY + 0.04, 0.72]]) {
      const path = [surf(s * (th - 0.24), y, 0.004), surf(s * th, y, 0.007), surf(s * (th + 0.24), y, 0.004)];
      bd.tube(path, () => [0.010, 0.006], 5, lining, (i) => torsoW(y), [0, 1, 0]);
    }
  }
  if (L.police) {
    for (const y of [sh - 0.17]) {
      const path = Array.from({ length: NS + 1 }, (_, i) => surf((i / NS) * PI * 2 - PI, y, 0.004));
      bd.tube(path, () => [0.018, 0.004], 4, solid(2, '#d6dde0'), () => torsoW(y), [0, 1, 0], false);
    }
    const belt = Array.from({ length: NS + 1 }, (_, i) => surf((i / NS) * PI * 2 - PI, hipY + 0.085, 0.006));
    bd.tube(belt, () => [0.026, 0.008], 6, solid(0, '#141418', 'leather'), () => torsoW(hipY + 0.085), [0, 1, 0], false);
    for (const th of [1.1, -1.1, 0.0]) {
      const p = surf(th, hipY + 0.075, 0.02);
      bd.tube([[p[0], p[1] + 0.035, p[2]], [p[0], p[1], p[2]], [p[0], p[1] - 0.045, p[2]]], (i) => (i === 1 ? [0.028, 0.020] : [0.018, 0.012]), 6, solid(0, '#17171b', 'leather'), () => torsoW(hipY + 0.07), [1, 0, 0]);
    }
  }
  if (top === 'hoodie') {
    for (const s of [1, -1]) frontTrim(s * 0.028, sh - 0.16, sh + 0.02, 0.0036, solid(0, '#efe9da'), 0.009 + (vest ? 0.01 : 0));
    // kangaroo pocket
    const path = [-0.75, -0.4, 0, 0.4, 0.75].map((t) => surf(t, hipY + 0.11 - abs(t) * 0.03, 0.006));
    bd.tube(path, () => [0.008, 0.005], 5, lining, (i) => torsoW(path[i][1]), [0, 1, 0]);
  }
  // collar or hood
  const neckZ = -0.012;
  const collarRing = (y, rx, rz, tubeR, paint, frontDip = 0, n2 = 16, tall = 1) => {
    const path = Array.from({ length: n2 + 1 }, (_, i) => { const th = (i / n2) * PI * 2 - PI; return [sin(th) * rx, y - frontDip * max(0, cos(th)) ** 3, neckZ + cos(th) * rz]; });
    bd.tube(path, () => [tubeR * tall, tubeR], 6, paint, () => [B.chest, 0.7, B.neck], [0, 1, 0], false);
  };
  if (top === 'puffer') collarRing(sh + 0.062, 0.072, 0.074, 0.017, outer, 0.015, 16, 1.7);
  else if (L.shawlScarf) { /* the scarf below is the collar */ }
  else if (top === 'parka' || top === 'coat' || top === 'longcoat' || L.overcoat) collarRing(sh + 0.056, 0.070, 0.070, 0.016, top === 'parka' ? { g: 0, col: L.police ? '#5a4a3c' : '#b7a486', tile: 'hair' } : lining, 0.05, 16, 1.2);
  else collarRing(sh + 0.058, 0.055, 0.057, 0.009, top === 'jersey' ? stripe : top === 'sweater' || top === 'hoodie' ? outer : inner, 0.02);
  if (top === 'hoodie' || (top === 'parka' && !(L.hat?.type === 'scarf'))) {
    const rows2 = [];
    const c0 = [0, sh - 0.01, neckZ - 0.085];
    for (let j = 0; j <= 6; j++) {
      const a = (j / 6) * PI;
      rows2.push(Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * PI * 2; const r = sin(a); return [c0[0] + cos(t) * r * 0.125, c0[1] + 0.082 * cos(a), c0[2] - 0.022 + sin(t) * r * (sin(t) < 0 ? 0.062 : 0.03) - 0.018 * (1 - cos(a)) * 0.5]; }));
    }
    const hoodPaint = { g: 0, col: shade(topColor, 0.92), tile: 'folds' };
    bd.grid(rows2, { paint: () => hoodPaint, weight: () => [B.chest, 1] });
  }
  if (L.backpack) {
    const bp = { g: 0, col: L.backpack, tile: 'leather' };
    const rows2 = [];
    const cy = sh - 0.15, cz = -0.008 - prof(cy)[2] - thick - 0.055;
    const lv = [[-0.17, 0.02], [-0.165, 0.10], [-0.11, 0.125], [0.02, 0.128], [0.11, 0.11], [0.15, 0.06], [0.16, 0.005]];
    for (const [y, w] of lv) rows2.push(ring(14, 0, cy + y, cz, w, w * 0.55, w * 0.62, 3.2));
    bd.grid(rows2, { paint: () => bp, weight: () => [B.chest, 1] });
    for (const s of [1, -1]) {
      const path = [surf(s * 2.6, sh - 0.02, 0.012), surf(s * 1.9, sh + 0.028, 0.014), surf(s * 0.85, sh - 0.01, 0.012), surf(s * 0.75, sh - 0.12, 0.012), surf(s * 1.15, sh - 0.24, 0.012), surf(s * 2.4, sh - 0.30, 0.01)];
      bd.tube(path, () => [0.022, 0.006], 5, bp, () => [B.chest, 1], [1, 0, 0]);
    }
  }
  if (L.shawl) {
    // heavy wool shawl round the shoulders, open at the front
    const sp = { g: 0, col: L.shawl, tile: 'check' };
    const NSH = 20;
    const lv = [[sh - 0.235, d.shX + 0.100, 0.150, 0.180], [sh - 0.14, d.shX + 0.118, 0.172, 0.176], [sh - 0.04, d.shX + 0.092, 0.150, 0.154], [sh + 0.025, d.shX + 0.034, 0.116, 0.128], [sh + 0.06, 0.112, 0.082, 0.096], [sh + 0.082, 0.064, 0.060, 0.070]];
    const gaps = [0.55, 0.46, 0.38, 0.30, 0.24, 0.20];
    const rows2 = lv.map(([y, w, fd, bk], j) => Array.from({ length: NSH }, (_, c) => {
      const th = lerp(-PI * 2 + gaps[j], -gaps[j], c / (NSH - 1)) + PI * 2;
      const m = 1 + 0.035 * sin(th * 7 + j) * (j < 3 ? 1 : 0.3);
      const dip = j < 3 ? -0.06 * max(0, -cos(th)) * (j === 0 ? 1 : 0.3) : 0;
      return [sin(th) * w * m * (0.85 + 0.15 * wk), y + dip + (j === 0 ? 0.01 * sin(th * 11) : 0), -0.008 + cos(th) * (cos(th) > 0 ? fd : bk) * m];
    }));
    bd.grid(rows2, {
      wrap: false,
      paint: () => sp,
      weight: (r, c) => { const x = rows2[r][c][0]; const a = smooth(d.shX * 0.75, d.shX + 0.05, abs(x)) * (r < 4 ? 0.5 : 0.2); return [x > 0 ? B.uaL : B.uaR, a, B.chest]; },
    });
  }
  if (L.muffler) {
    const m1 = { g: 0, col: L.muffler.color, tile: 'knit' }, m2 = { g: 0, col: L.muffler.stripe, tile: 'knit' };
    const y = sh + 0.070;
    for (const [dy, r, rx, ph] of [[0, 0.025, 0.074, 0], [0.028, 0.019, 0.066, 2]]) {
      const path = Array.from({ length: 17 }, (_, i) => { const th = (i / 16) * PI * 2 - PI; return [sin(th) * rx, y + dy + 0.008 * sin(th * 2 + ph) - 0.022 * max(0, cos(th)) ** 2, neckZ + 0.004 + cos(th) * (rx + 0.004)]; });
      bd.tube(path, (i) => [r * (1 + 0.1 * sin(i * 2.7)), r], 6, m1, () => [B.chest, 0.65, B.neck], [0, 1, 0], false);
    }
    // two hanging ends
    for (const [s, len] of [[1, 0.31], [-1, 0.14]]) {
      const path = [], paints = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, yy = y - 0.025 - len * t;
        const p = surf(0.32 + (s < 0 ? -0.62 : 0.06 * t), yy, 0.018 + (s > 0 ? 0.004 : 0) + ripple(yy));
        p[2] = max(p[2], neckZ + 0.075);
        path.push(p);
      }
      for (let i = 0; i < 6; i++) bd.tube([path[i], path[i + 1]], () => [0.034, 0.0075], 6, i === 4 || (i === 2 && len > 0.2) ? m2 : m1, (k) => torsoW(path[i + k][1]), [1, 0, 0], i === 5);
    }
  }
  if (L.shawlScarf) {
    const sp = { g: 0, col: L.shawlScarf, tile: 'bandhani' };
    collarRing(sh + 0.055, 0.072, 0.072, 0.018, sp, 0.045);
  }
  if (L.chain) {
    const gold = solid(2, '#f4bd3c');
    for (const [dip, r, xx] of [[0.17, 0.0042, 0.062], [0.10, 0.0030, 0.048]]) {
      const path = Array.from({ length: 19 }, (_, i) => {
        const t = (i / 18) * 2 - 1;
        const y = sh + 0.055 - dip * (1 - t * t);
        const [w] = prof(y);
        const p = surf(asin(clamp((t * xx) / (w + thick), -1, 1)), y, 0.007);
        p[2] = max(p[2], neckZ + 0.052);
        return p;
      });
      bd.tube(path, (i) => [r * (i % 2 ? 1.25 : 0.85), r], 5, gold, () => [B.chest, 1], [0, 0, 1], false);
    }
    const p = surf(0, sh - 0.125, 0.012);
    bd.tube([[p[0], p[1] + 0.022, p[2]], [p[0], p[1], p[2] + 0.004], [p[0], p[1] - 0.022, p[2]]], (i) => (i === 1 ? [0.018, 0.006] : [0.004, 0.002]), 8, gold, () => [B.chest, 1], [1, 0, 0]);
  }
  if (bottom === 'sari') {
    // pallu over the left shoulder
    const sp = { g: 0, col: L.bottom.color, tile: 'bandhani' }, zr = { g: 0, col: L.bottom.border, tile: 'zari' };
    const way = [[-1.45, hipY + 0.05], [-0.7, hipY + 0.11], [-0.05, hipY + 0.19], [0.42, sh - 0.14], [0.70, sh - 0.045], [1.05, sh + 0.018], [2.2, sh - 0.02], [2.75, sh - 0.15], [3.0, hipY + 0.06]];
    const widths = [0.12, 0.13, 0.14, 0.11, 0.08, 0.07, 0.10, 0.14, 0.15];
    const pathPts = [], wid = [];
    for (let i = 0; i < way.length - 1; i++) for (let j = 0; j < 2; j++) {
      pathPts.push([lerp(way[i][0], way[i + 1][0], j / 2), lerp(way[i][1], way[i + 1][1], j / 2)]);
      wid.push(lerp(widths[i], widths[i + 1], j / 2));
    }
    pathPts.push(way[way.length - 1]); wid.push(0.15);
    const fr = [0, 0.11, 0.37, 0.63, 0.89, 1];
    const rows2 = pathPts.map(([th, y], i) => fr.map((q) => surf(th - (q - 0.5) * wid[i] * 1.2, y - (q - 0.5) * wid[i] * 0.75, 0.011 + 0.004 * sin(q * 17 + i) + (abs(q - 0.5) < 0.45 ? 0.003 : 0))));
    bd.grid(rows2, { wrap: false, paint: (r, c) => (c === 0 || c === 4 ? zr : sp), weight: (r, c) => torsoW(rows2[r][c][1]) });
  }
  if (L.apron) {
    const ap = { g: 0, col: L.apron, tile: 'folds' };
    const rows2 = [sh - 0.14, hipY + 0.16, hipY + 0.06, hipY - 0.06, hipY - 0.17, hipY - 0.30].map((y, j) => [-1, -0.6, -0.2, 0.2, 0.6, 1].map((q) => {
      const th = q * (j === 0 ? 0.5 : 0.85);
      const yy = max(y, hipY - 0.04);
      const p = surf(th, yy, 0.014);
      p[1] = y;
      if (y < hipY - 0.04) p[2] += 0.012;
      return p;
    }));
    bd.grid(rows2, { wrap: false, paint: () => ap, weight: (r, c) => (r >= 4 ? [c < 3 ? B.thR : B.thL, 0.6, B.hips] : torsoW(rows2[r][c][1])) });
    const belt = Array.from({ length: 21 }, (_, i) => surf((i / 20) * PI * 2 - PI, hipY + 0.07, 0.012));
    bd.tube(belt, () => [0.012, 0.004], 4, ap, () => torsoW(hipY + 0.07), [0, 1, 0], false);
  }

  /* skirts and long coat tails */
  const skirt = (topY, botY, rTop, rBot, paintFn, { pleat = 0.02, n: NK = 22, levels: NL = 9, gap = 0, weightAmt = 1, zoff = -0.008, phase = 0 } = {}) => {
    const rows2 = [];
    for (let j = 0; j <= NL; j++) {
      const t = j / NL; // top to hem
      const y = lerp(topY, botY, t);
      const w = lerp(rTop[0], rBot[0], pow(t, 0.8)), fd = lerp(rTop[1], rBot[1], pow(t, 0.8)), bk = lerp(rTop[2], rBot[2], pow(t, 0.8));
      rows2.push(ring(NK, 0, y, zoff, w, fd, bk, lerp(2.4, 2, t), 0, (th) => 1 + pleat * t * sin(th * 11 + phase) + pleat * 0.4 * t * sin(th * 5)));
    }
    bd.grid(rows2, {
      paint: (r, c) => (gap && abs(c + 0.5 - NK / 2) < gap ? null : paintFn(r, c, NL)),
      weight: (r, c) => {
        const p = rows2[r][c];
        const depth = smooth(hipY + 0.01, hipY - 0.17, p[1]) * weightAmt;
        const left = clamp(0.5 + p[0] / 0.24);
        const knee = smooth(d.kneeY + 0.09, d.kneeY - 0.10, p[1]);
        const thighBone = left > 0.5 ? B.thL : B.thR;
        const share = left > 0.5 ? left : 1 - left;
        if (knee > 0) return [left > 0.5 ? B.shL : B.shR, knee * 0.8 * share, thighBone];
        if (p[1] > hipY + 0.01) return torsoW(p[1]);
        // blend: hips at the waist, the nearer thigh lower down
        return [thighBone, depth * (0.35 + 0.65 * abs(left - 0.5) * 2), B.hips];
      },
    });
  };
  const [wh0, fh0, bh0] = prof(hipY - 0.01);
  const [wc, fc, bc] = prof(max(hipY - 0.085, startY + 0.03));
  if (skirted) {
    const sari = bottom === 'sari';
    const base = { g: 0, col: sari ? L.bottom.color : '#ffffff', tile: sari ? 'bandhani' : 'mirror' };
    const zr = { g: 0, col: L.bottom.border, tile: 'zari' };
    const [ww, wf, wbk] = prof(hipY + 0.09);
    skirt(hipY + 0.11, 0.135, [ww + 0.008, wf + 0.008, wbk + 0.008], sari ? [0.215 * wk, 0.185, 0.19] : [0.34, 0.31, 0.31], (r, c, NL) => (r >= NL - 1 ? zr : base), { pleat: sari ? 0.045 : 0.075, levels: 8 });
  }
  if (top === 'longcoat' || (top === 'parka' && skirted) || L.overcoat) {
    const botY = L.overcoat ? d.kneeY - 0.02 : top === 'longcoat' ? d.kneeY + 0.02 : hipY - 0.22;
    const cp = { g: 0, col: topColor, tile: 'coat' };
    const flare = skirted ? (bottom === 'chaniyo' ? [0.30, 0.27, 0.27] : [0.235, 0.20, 0.21]) : [0.20 * wk, 0.155, 0.165];
    skirt(startY + 0.045, botY, [wc + thick + 0.002, fc + thick + 0.002, bc + thick + 0.002], flare, (r, c, NL) => (r >= NL - 1 ? lining : cp), { pleat: 0.012, gap: L.overcoat ? 2 : 1.6, levels: 6, weightAmt: 0.9 });
  } else if (top === 'parka' || top === 'coat' || top === 'safari' || top === 'jersey') {
    // short hem that hangs loosely over the legs
  }
  if (top === 'puffer' && L.under && !skirted) {
    const drop = L.id === 'jigo' ? 0.19 : 0.065;
    const k1 = { g: 0, col: L.under, tile: 'kurta' };
    skirt(startY + 0.045, hipY - drop, [wh0 + 0.022, fh0 + 0.016, bh0 + 0.012], [wh0 + 0.044, fh0 + 0.032, bh0 + 0.024], (r, c) => (r >= 2 && (c === 5 || c === 16) ? null : k1), { pleat: 0.03, levels: 4, weightAmt: 0.85 });
  }
  if (top === 'bandi') {
    const k1 = { g: 0, col: L.under, tile: 'kurta' };
    skirt(hipY + 0.085, hipY - 0.17, [prof(hipY + 0.085)[0] + thick + 0.006, prof(hipY + 0.085)[1] + thick + 0.006, prof(hipY + 0.085)[2] + thick + 0.006], [wh0 + 0.085, fh0 + 0.065, bh0 + 0.045], () => k1, { pleat: 0.05, levels: 5 });
  }

  /* neck */
  const skin = { g: 1, col: '#efe4de', tile: 'white' };
  const nr = (f ? 0.043 : 0.053) * (0.8 + 0.2 * b);
  const neckLv = [[sh + 0.0, nr * 1.18, 0], [sh + 0.05, nr, 0.001], [d.chin + 0.015, nr * 0.95, 0.010], [d.chin + 0.065, nr * 0.95, 0.004]];
  const neckRows = neckLv.map(([y, r, z]) => ring(14, 0, y, -0.015 + z, r, r, r, 2));
  bd.grid(neckRows, {
    paint: () => skin,
    uv: (r, c) => [0.1 + c * 0.05, 0.01 + r * 0.022],
    weight: (r) => [[B.chest, 1], [B.neck, 0.7, B.chest], [B.neck, 0.6, B.head], [B.head, 1]][r],
  });

  /* arms */
  const sleeveCol = topColor;
  const sleeve = top === 'bandi' ? { g: 0, col: L.under, tile: 'kurta' } : { g: 0, col: sleeveCol, tile: L.overcoat ? 'folds' : top === 'longcoat' || top === 'coat' || top === 'parka' || top === 'safari' ? 'folds' : topTile };
  const at = { puffer: 0.017, parka: 0.015, coat: 0.009, longcoat: 0.009, hoodie: 0.010, sweater: 0.005, jersey: 0.013, safari: 0.002, bandi: 0.004 }[top] + (L.overcoat ? 0.011 : 0);
  const cuff = { g: 0, col: top === 'jersey' ? L.top.stripe : shade(top === 'bandi' ? L.under : sleeveCol, 0.7), tile: 'knit' };
  const gloves = L.gloves;
  const handSkin = gloves ? { g: 0, col: gloves, tile: 'leather' } : { g: 1, col: '#f2e8e2', tile: 'white' };
  const handUV = gloves ? undefined : (r, c) => [0.08 + (c % 12) * 0.06, 0.012 + (r % 6) * 0.01];
  const ak = (0.75 + 0.25 * b) * (f ? 0.9 : 1);
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const S0 = [s * d.shX, sh, -0.008], E = [s * d.elbow[0], d.elbow[1], d.elbow[2]], Wr = [s * d.wrist[0], d.wrist[1], d.wrist[2]];
    const ua = B['ua' + side], fa = B['fa' + side], hand = B['hand' + side], clav = B['clav' + side], fing = B['fing' + side];
    const lerp3 = (a, b2, t) => [lerp(a[0], b2[0], t), lerp(a[1], b2[1], t), lerp(a[2], b2[2], t)];
    const path = [[s * (d.shX - 0.070), sh - 0.046, -0.01], [s * (d.shX - 0.020), sh - 0.032, -0.009], lerp3(S0, E, 0.14), lerp3(S0, E, 0.38), lerp3(S0, E, 0.66), lerp3(S0, E, 0.87), E, lerp3(E, Wr, 0.14), lerp3(E, Wr, 0.42), lerp3(E, Wr, 0.72), lerp3(E, Wr, 0.90), lerp3(E, Wr, 0.905), lerp3(E, Wr, 1.0)];
    const rad = [0.030, 0.050, 0.052, 0.048, 0.044, 0.042, 0.040, 0.041, 0.039, 0.034, 0.031, 0.030, 0.027];
    const wts = [[B.chest, 1], [B.chest, 0.55, ua], [ua, 0.78, clav], [ua, 1], [ua, 1], [ua, 0.85, fa], [ua, 0.5, fa], [fa, 0.85, ua], [fa, 1], [fa, 1], [fa, 1], [fa, 1], [fa, 0.6, hand]];
    const n2 = path.length;
    const sleeveRows = [];
    for (let i = 0; i < n2; i++) {
      const a = path[max(0, i - 1)], c2 = path[min(n2 - 1, i + 1)];
      const T2 = new THREE.Vector3(c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]).normalize();
      const U = new THREE.Vector3(0, 0, 1).addScaledVector(T2, -T2.z).normalize();
      const V = new THREE.Vector3().crossVectors(T2, U);
      const fold = 1 + (i >= 5 && i <= 8 ? 0.07 * (i % 2 ? 1 : -1) : 0);
      const r = (rad[i] * ak + (i < 11 ? at * (i === 0 ? 0.3 : i === 1 ? 0.6 : 1) : min(at, 0.004))) * fold;
      sleeveRows.push(Array.from({ length: 10 }, (_, c) => {
        const th = (c / 10) * PI * 2;
        return [path[i][0] + (U.x * cos(th) + V.x * sin(th)) * r, path[i][1] + (U.y * cos(th) + V.y * sin(th)) * r, path[i][2] + (U.z * cos(th) + V.z * sin(th)) * r];
      }));
    }
    bd.grid(sleeveRows, {
      weight: (r) => wts[r],
      paint: (r) => {
        if (top === 'jersey' && (r === 8)) return stripe;
        if (r >= 10) return cuff;
        if (L.police && r === 8) return solid(2, '#d6dde0');
        return sleeve;
      },
    });
    bd.grid([sleeveRows[n2 - 1], sleeveRows[n2 - 1].map(() => Wr)], { paint: () => cuff, weight: () => [fa, 0.6, hand] });

    // hand: palm, four fingers and a thumb
    const hk = f ? 0.9 : 1;
    const palmLv = [[0.012, 0.022, 0.028], [-0.012, 0.019, 0.033], [-0.042, 0.018, 0.041], [-0.070, 0.0155, 0.043], [-0.090, 0.0105, 0.040]];
    const palm = palmLv.map(([dy, tx, tz]) => ring(10, Wr[0], Wr[1] + dy * hk, Wr[2] + 0.004, tx * hk, tz * hk, tz * hk, 3));
    bd.grid([...palm, ring(10, Wr[0], Wr[1] - 0.094 * hk, Wr[2] + 0.004, 0.002, 0.03, 0.03, 3)], { weight: (r) => (r === 0 ? [hand, 0.5, fa] : [hand, 1]), paint: () => handSkin, uv: handUV });
    for (let i = 0; i < 4; i++) {
      const z = Wr[2] + 0.004 + (1.5 - i) * 0.0205 * hk;
      const len = [0.066, 0.076, 0.072, 0.056][i] * hk;
      const y = Wr[1] - 0.084 * hk;
      const path2 = [[Wr[0], y + 0.008, z], [Wr[0] - s * 0.001, y - len * 0.42, z], [Wr[0] - s * 0.006, y - len * 0.72, z], [Wr[0] - s * 0.013, y - len, z]];
      const rows3 = [];
      path2.forEach((p, j) => {
        const r = [0.0112, 0.0103, 0.0095, 0.0078][j] * hk * (gloves ? 1.1 : 1);
        rows3.push(ring(5, p[0], p[1], p[2], r, r * 0.92, r * 0.92, 2));
      });
      rows3.push(ring(5, path2[3][0] - s * 0.002, path2[3][1] - 0.006, z, 0.001, 0.001, 0.001, 2));
      bd.grid(rows3, { paint: () => handSkin, uv: handUV, weight: (r) => (r === 0 ? [hand, 1] : [fing, r === 1 ? 0.7 : 1, hand]) });
    }
    const tb = [[Wr[0] - s * 0.004, Wr[1] - 0.022, Wr[2] + 0.028], [Wr[0] - s * 0.011, Wr[1] - 0.052, Wr[2] + 0.052], [Wr[0] - s * 0.017, Wr[1] - 0.078, Wr[2] + 0.060], [Wr[0] - s * 0.022, Wr[1] - 0.096, Wr[2] + 0.062]];
    bd.tube(tb, (i) => { const r = [0.018, 0.0125, 0.011, 0.007][i] * hk; return [r, r]; }, 6, handSkin, () => [hand, 1], [1, 0, 0]);
    if (L.bangles) for (let i = 0; i < 2; i++) {
      const y = Wr[1] + 0.012 + i * 0.011;
      const path2 = Array.from({ length: 9 }, (_, j) => { const th = (j / 8) * PI * 2; return [Wr[0] + cos(th) * 0.035, y, Wr[2] + sin(th) * 0.035]; });
      bd.tube(path2, () => [0.0035, 0.0035], 4, solid(2, i === 1 ? '#f4bd3c' : L.bangles), () => [fa, 1], [0, 1, 0], false);
    }
    if (L.rings) for (const zz of [0.035, -0.006]) bd.tube([[Wr[0], Wr[1] - 0.095, Wr[2] + zz], [Wr[0], Wr[1] - 0.104, Wr[2] + zz]], () => [0.0125, 0.0125], 7, solid(2, '#f4bd3c'), () => [fing, 0.7, hand], [1, 0, 0], false);
  }

  /* legs */
  const lk = (0.78 + 0.22 * b);
  const dhoti = bottom === 'dhoti';
  const boot = { g: 0, col: L.boots, tile: 'leather' }, sole = { g: 0, col: shade(L.boots, 0.45), tile: 'leather' };
  const bootTrim = { g: 0, col: shade(L.boots, 1.5), tile: f || L.police ? 'hair' : 'leather' };
  for (const [s, side] of [[1, 'L'], [-1, 'R']]) {
    const th = B['th' + side], shn = B['sh' + side], ft = B['ft' + side];
    const x = s * d.hipX;
    // [y, radius x, radius z, centre z, x inset]
    let lv = [
      [d.hipY + 0.02, 0.066, 0.078, -0.012, 0],
      [d.hipY - 0.09, 0.081, 0.088, -0.006, 0],
      [lerp(d.hipY, d.kneeY, 0.5), 0.068, 0.074, 0, 0],
      [d.kneeY + 0.085, 0.056, 0.060, 0.004, 0],
      [d.kneeY, 0.053, 0.056, 0.010, 0],
      [d.kneeY - 0.075, 0.053, 0.059, -0.002, 0],
      [d.kneeY - 0.17, 0.049, 0.053, -0.008, 0],
      [0.215, 0.047, 0.050, -0.012, 0],
      [0.165, 0.050, 0.053, -0.012, 0],
    ];
    if (dhoti) {
      const extra = [0.008, 0.030, 0.035, 0.022, 0.012, 0.003, 0.0, -0.004, -0.008];
      lv = lv.map((r, i) => [r[0], r[1] + extra[i], r[2] + extra[i], r[3], 0]);
    }
    if (skirted) lv = lv.slice(4);
    const rows2 = lv.map(([y, rx, rz, cz], i) => ring(10, x, y, cz, rx * lk, rz * lk, rz * lk, 2.1, 0,
      (a) => 1 + (dhoti ? 0.09 * sin(a * 5 + y * 26 * s) : bottom === 'jeans' && y < 0.3 ? 0.05 * sin(y * 150) : 0.018 * sin(a * 3 + y * 40))));
    bd.grid(rows2, {
      paint: (r) => (dhoti && lv[r][0] < 0.3 ? { ...lower } : lower),
      weight: (r) => {
        const y = lv[r][0];
        if (y > d.hipY - 0.02) return [th, 0.45, B.hips];
        if (y > d.hipY - 0.12) return [th, 0.85, B.hips];
        if (y > d.kneeY + 0.06) return [th, 1];
        if (y > d.kneeY - 0.09) return [shn, smooth(d.kneeY + 0.08, d.kneeY - 0.08, y), th];
        if (y > 0.2) return [shn, 1];
        return [shn, 0.6, ft];
      },
    });
    if (dhoti) {
      const path = Array.from({ length: 9 }, (_, i) => [x + sin((i / 8) * PI * 2) * 0.058, 0.235, -0.012 + cos((i / 8) * PI * 2) * 0.062]);
      bd.tube(path, () => [0.010, 0.006], 4, solid(0, '#b3261e', 'zari'), () => [shn, 1], [0, 1, 0], false);
    }
    // boot shaft
    const shaft = [[0.090, 0.056, 0.066], [0.14, 0.057, 0.062], [0.21, 0.060, 0.063], [0.235, 0.064, 0.067], [0.232, 0.045, 0.048]];
    const srows = shaft.map(([y, rx, rz]) => ring(10, x, y, -0.014, rx * (dhoti ? 1.04 : 1), rz, rz, 2.2));
    bd.grid(srows, { paint: (r) => (r >= 2 ? bootTrim : boot), weight: (r) => (r < 2 ? [ft, 0.8, shn] : [shn, 0.65, ft]) });
    // foot, lofted heel to toe
    const fk = f ? 0.92 : 1;
    const zs = [[-0.090, 0.012, 0.055], [-0.078, 0.042, 0.098], [-0.040, 0.052, 0.128], [0.010, 0.052, 0.118], [0.060, 0.055, 0.086], [0.115, 0.057, 0.076], [0.150, 0.047, 0.064], [0.168, 0.018, 0.045]];
    const frows = zs.map(([z, w, h]) => Array.from({ length: 10 }, (_, c) => {
      const a = (c / 10) * PI * 2;
      const sx2 = sin(a), cy2 = cos(a);
      return [x + Math.sign(sx2) * pow(abs(sx2), 0.7) * w * fk, max(0.004, h * 0.5 + 0.004 + Math.sign(cy2) * pow(abs(cy2), 0.7) * h * 0.5), z * fk];
    }));
    bd.grid(frows, { paint: (r, c) => (frows[r][c][1] < 0.028 && frows[r][(c + 1) % 10][1] < 0.028 || (c >= 4 && c <= 6) ? sole : boot), weight: () => [ft, 1] });
    bd.grid([frows[0].map(() => [x, 0.035, -0.092 * fk]), frows[0]], { paint: () => boot, weight: () => [ft, 1] });
    bd.grid([frows[zs.length - 1], frows[0].map(() => [x, 0.024, 0.172 * fk])], { paint: () => boot, weight: () => [ft, 1] });
  }
  // pelvis filler under jackets
  if (!skirted) {
    const rows2 = [[hipY - 0.105, 0.030, 0.05, 0.06], [hipY - 0.06, 0.125, 0.088, 0.108], [hipY + 0.01, prof(hipY + 0.01)[0] + 0.004, prof(hipY + 0.01)[1] + 0.004, prof(hipY + 0.01)[2] + 0.004], [hipY + 0.09, prof(hipY + 0.09)[0] - 0.004, prof(hipY + 0.09)[1] - 0.004, prof(hipY + 0.09)[2] - 0.004]].map(([y, w, fd, bk]) => ring(18, 0, y, -0.008, w, fd, bk));
    bd.grid(rows2, { paint: () => lower, weight: (r) => [B.hips, 1] });
  }

  // chai glass (hidden until drinking)
  const cupX = -d.wrist[0] + 0.040, cupY = d.wrist[1] - 0.072, cupZ = d.wrist[2] + 0.012;
  const glass = [[-0.040, 0.022, '#e9f2f2'], [-0.028, 0.023, '#a9642c'], [0.026, 0.030, '#b87436'], [0.028, 0.0305, '#e9f2f2'], [0.042, 0.033, '#e9f2f2'], [0.041, 0.028, '#c98c52'], [0.028, 0.001, '#c98c52']];
  const gp = glass.map((g) => solid(2, g[2]));
  bd.grid(glass.map(([y, r]) => ring(10, cupX, cupY + y, cupZ, r, r, r, 2)), { paint: (r) => gp[r], weight: () => [B.cup, 1] });
}

/* ------------------------------------------------------------ materials */

let CLOTH_MAT = null, GLOSS_MAT = null;
const SKIN_MATS = new Map();
function materials(faceKey, tex) {
  if (!CLOTH_MAT) {
    const at = clothAtlas();
    CLOTH_MAT = new THREE.MeshStandardMaterial({ map: at, bumpMap: at, bumpScale: 0.45, vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
    CLOTH_MAT.name = 'char-cloth';
    GLOSS_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.18 });
    GLOSS_MAT.name = 'char-gloss';
  }
  let skin = SKIN_MATS.get(faceKey);
  if (!skin) {
    skin = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.12, vertexColors: true, roughness: 0.58, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
    skin.name = 'char-skin';
    SKIN_MATS.set(faceKey, skin);
  }
  return [CLOTH_MAT, skin, GLOSS_MAT];
}

function pedFaceSpec(id) {
  const f = PED_FACES[id];
  return { ...f, size: 512, hairColor: f.age > 60 ? '#8a847c' : '#17100d', hairStyle: f.gender === 'f' ? 'bun' : 'short', bindi: id === 5 || id === 6 ? '#a8101c' : null };
}
let pedWarm = false;
function warmPeds() {
  if (pedWarm) return;
  pedWarm = true;
  clothAtlas();
  PED_FACES.forEach((_, i) => faceTexture('ped' + i, pedFaceSpec(i)));
}

/* ------------------------------------------------------------ character */

const GEO = new Map();

function resolve(idOrLook, seed) {
  if (typeof idOrLook === 'string') {
    if (CAST[idOrLook]) return { ...CAST[idOrLook], id: idOrLook };
    return randomPedLook(seed ?? 1);
  }
  return idOrLook || randomPedLook(seed ?? 1);
}

function buildModel(L) {
  const isPed = L.faceId !== undefined;
  let faceKey, spec;
  if (isPed) {
    warmPeds();
    faceKey = 'ped' + L.faceId;
    spec = pedFaceSpec(L.faceId);
  } else {
    spec = {
      size: 1024, gender: L.gender, age: L.age, skin: L.skin, face: L.face, stubble: L.stubble, stubbleColor: L.stubbleColor,
      browColor: L.browColor, bindi: L.bindi, tilak: L.tilak, hairColor: L.hair.color, hairStyle: L.hair.style, moles: L.id === 'hetal',
    };
    faceKey = JSON.stringify(spec);
  }
  const d = dimensions(L);
  const head = headShape(spec.face, L.gender === 'f', d.hh);
  const tex = faceTexture(faceKey, spec);
  const key = JSON.stringify([L, faceKey], (k, v) => (k === 'gu' || k === 'en' ? undefined : v));
  let entry = GEO.get(key);
  if (!entry) {
    const bd = new Builder();
    const look = { ...L, faceSpec: spec };
    buildHead(bd, d, look, head);
    buildHair(bd, d, look, head);
    buildFacialHair(bd, d, look, head);
    buildGlasses(bd, d, look, head);
    buildHat(bd, d, look, head);
    buildBody(bd, d, look);
    entry = { geo: bd.build(), refs: 0, key };
    GEO.set(key, entry);
  }
  entry.refs++;
  return { entry, d, head, mats: materials(faceKey, tex) };
}

/* ------------------------------------------------------------ animation */

const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();
const E = new THREE.Euler();
const M = new THREE.Matrix4();
const X_AXIS = new THREE.Vector3(1, 0, 0), Y_AXIS = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const tmp = { S: V(), T: V(), t: V(), p: V(), du: V(), df: V(), x: V(), y: V(), z: V(), e: V(), qu: Q(), qf: Q(), qp: Q(), q: Q(), a: V(), b: V() };

const SEATED = new Set(['drive', 'sit', 'ride']);
const LOCO = new Set(['idle', 'walk', 'run']);

class Rig {
  constructor(d, pos) {
    this.d = d;
    this.bones = BN.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
    BN.forEach((n, i) => {
      const p = pos[n], par = PARENT[n];
      const pp = par ? pos[par] : [0, 0, 0];
      this.bones[i].position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]);
      if (par) this.bones[B[par]].add(this.bones[i]);
    });
    this.rest = this.bones.map((b) => b.position.clone());
    this.limbs = {};
    for (const s of ['L', 'R']) {
      for (const [name, a, b, c] of [['arm', 'ua', 'fa', 'hand'], ['leg', 'th', 'sh', 'ft']]) {
        const A = V().fromArray(pos[a + s]), Bv = V().fromArray(pos[b + s]), C = V().fromArray(pos[c + s]);
        const u = Bv.clone().sub(A), v = C.clone().sub(Bv);
        this.limbs[name + s] = {
          a: B[a + s], b: B[b + s], c: B[c + s], la: u.length(), lb: v.length(),
          ca: Q().setFromUnitVectors(u.normalize(), DOWN), cb: Q().setFromUnitVectors(v.normalize(), DOWN),
        };
      }
    }
  }
  rot(i, x = 0, y = 0, z = 0, order = 'YXZ') { this.bones[i].quaternion.setFromEuler(E.set(x, y, z, order)); }
  // model-space transform of a bone from the current local pose
  world(i, outP, outQ) {
    const chain = [];
    for (let n = this.bones[i]; n && n.isBone; n = n.parent) chain.push(n);
    outP.set(0, 0, 0); outQ.identity();
    for (let k = chain.length - 1; k >= 0; k--) {
      outP.add(tmp.e.copy(chain[k].position).applyQuaternion(outQ));
      outQ.multiply(chain[k].quaternion);
    }
  }
  // two-bone IK in model space. pole = direction the middle joint points.
  ik(limb, target, pole, sign) {
    const l = this.limbs[limb];
    const bone = this.bones[l.a];
    this.world(this.bones.indexOf(bone.parent), tmp.S, tmp.qp);
    tmp.S.add(tmp.a.copy(bone.position).applyQuaternion(tmp.qp));
    const t = tmp.t.copy(target).sub(tmp.S);
    const dist = clamp(t.length(), abs(l.la - l.lb) + 0.02, l.la + l.lb - 0.0008);
    t.normalize();
    const p = tmp.p.copy(pole).addScaledVector(t, -pole.dot(t)).normalize();
    const ca = clamp((l.la * l.la + dist * dist - l.lb * l.lb) / (2 * l.la * dist), -1, 1);
    const du = tmp.du.copy(t).multiplyScalar(ca).addScaledVector(p, sqrt(1 - ca * ca));
    const df = tmp.df.copy(t).multiplyScalar(dist).addScaledVector(du, -l.la).normalize();
    const x = tmp.x.crossVectors(du, p).multiplyScalar(sign).normalize();
    const basis = (dir, out) => {
      tmp.y.copy(dir).negate();
      tmp.b.copy(x).addScaledVector(tmp.y, -x.dot(tmp.y)).normalize();
      tmp.z.crossVectors(tmp.b, tmp.y);
      return out.setFromRotationMatrix(M.makeBasis(tmp.b, tmp.y, tmp.z));
    };
    basis(du, tmp.qu).multiply(l.ca);
    basis(df, tmp.qf).multiply(l.cb);
    bone.quaternion.copy(tmp.qp).invert().multiply(tmp.qu);
    this.bones[l.b].quaternion.copy(tmp.qu).invert().multiply(tmp.qf);
    return tmp.qf;
  }
  // orient the end bone (hand or foot) in model space
  setWorldQuat(i, q) {
    this.world(this.bones.indexOf(this.bones[i].parent), tmp.S, tmp.qp);
    this.bones[i].quaternion.copy(tmp.qp).invert().multiply(q);
  }
}

class Character {
  constructor(look, defer) {
    this.group = new THREE.Group(); this.group.husk = new Husk(2.9, .9);
    this.group.name = 'character:' + (look.id || look.preset || 'ped');
    this.look = look;
    this.height = look.height;
    const r = rng((look.face?.seed || 7) * 131 + Math.round(look.height * 1000) + (look.faceId || 0) * 17);
    this.rand = r;
    this.t = r() * 20;
    this.phase = r();
    this.state = 'idle';
    this.stateT = 0;
    this.fade = 1;
    this.fadeDur = 0.25;
    this.speed = 0;
    this.blinkT = 1 + r() * 3;
    this.blink = 0;
    this.jaw = 0;
    this.gazeYaw = 0;
    this.gazePitch = 0;
    this.saccade = [0, 0, 0];
    this.lookAt = null;
    // An already loaded street avatar replaces the fallback before the next
    // draw, or hides it while its coat is prepared. Only build it on failure.
    this._lastArgs = {};
    if (!defer) this.buildFallback();
  }

  buildFallback() {
    const look = this.look;
    const { entry, d, head, mats } = buildModel(look);
    this.entry = entry;
    this.d = d;
    const rig = new Rig(d, bonePositions(d, head));
    this.rig = rig;
    const mesh = new THREE.SkinnedMesh(entry.geo, mats);
    mesh.add(rig.bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(rig.bones));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.9);
    mesh.boundingBox = new THREE.Box3(new THREE.Vector3(-1.2, -1.0, -1.9), new THREE.Vector3(1.2, 2.3, 1.2));
    this.mesh = mesh;
    this.group.add(mesh);
    this.snap = rig.bones.map(() => Q());
    this.snapPos = V();
    this.update(0, this._lastArgs);
  }

  get headY() {
    if (this._avatar) return this._avatar.headY;
    if (!this.rig) return this.height - .1;
    this.rig.world(B.head, tmp.a, tmp.q);
    return tmp.a.y + this.d.hh * 0.3;
  }

  update(dt, opts = {}) {
    this._lastArgs = opts;
    if (!this._avatar && !this.rig) return;
    if (this._avatar) {
      this._avatar.update(dt, opts, this.group);
      this.state = opts.state ?? 'idle';
      this.speed = opts.speed ?? 0;
      this.t += min(dt, 0.1);
      return;
    }
    const { speed = 0, talking = false, look } = opts, state = opts.state === 'eat' ? 'drinkchai' : opts.state === 'tumble' ? 'fall' : opts.state || 'idle';
    dt = min(dt, 0.1);
    const rig = this.rig, d = this.d, bones = rig.bones;
    const prevClass = LOCO.has(this.state) ? 'loco' : this.state;
    const cls = LOCO.has(state) ? 'loco' : state;
    if (cls !== prevClass) {
      bones.forEach((b, i) => this.snap[i].copy(b.quaternion));
      this.snapPos.copy(bones[B.hips].position);
      this.snapSeated = SEATED.has(this.state);
      this.fade = 0;
      this.fadeDur = state === 'hit' || state === 'punch' ? 0.08 : state === 'fall' ? 0.12 : 0.28;
      this.stateT = 0;
    }
    this.state = state;
    this.t += dt;
    this.stateT += dt;
    this.speed = speed;
    for (let i = 0; i < bones.length; i++) { bones[i].quaternion.identity(); bones[i].position.copy(rig.rest[i]); }

    const P = this.pose(dt, cls, speed);

    // head and eye gaze
    let yaw = P.lookYaw || 0, pitch = P.lookPitch || 0;
    if (look) {
      this.group.updateWorldMatrix(true, false);
      const v = tmp.a.copy(look);
      this.group.worldToLocal(v);
      rig.world(B.head, tmp.b, tmp.q);
      v.sub(tmp.b);
      v.y -= d.hh * 0.45;
      const y = atan2(v.x, v.z);
      if (abs(y) < 2.2) { yaw = clamp(y, -1.1, 1.1); pitch = clamp(-atan2(v.y, sqrt(v.x * v.x + v.z * v.z)), -0.5, 0.5); }
    }
    const k = 1 - exp(-dt * 6);
    this.gazeYaw += (yaw - this.gazeYaw) * k;
    this.gazePitch += (pitch - this.gazePitch) * k;
    const gy = this.gazeYaw, gp = this.gazePitch;
    bones[B.neck].quaternion.multiply(tmp.q.setFromEuler(E.set(gp * 0.35, gy * 0.35, 0, 'YXZ')));
    bones[B.head].quaternion.multiply(tmp.q.setFromEuler(E.set(gp * 0.45, gy * 0.45, 0, 'YXZ')));

    if (this.fade < 1) {
      this.fade = min(1, this.fade + dt / this.fadeDur);
      const f = this.fade * this.fade * (3 - 2 * this.fade);
      for (let i = 0; i < bones.length; i++) {
        tmp.q.copy(bones[i].quaternion);
        bones[i].quaternion.copy(this.snap[i]).slerp(tmp.q, f);
      }
      // hip height only blends between poses that share an origin convention
      if (this.snapSeated === SEATED.has(state)) bones[B.hips].position.lerpVectors(this.snapPos, tmp.a.copy(bones[B.hips].position), f);
    }

    this.face(dt, talking || state === 'talk', gy - yaw * 0, look ? yaw - gy : 0, look ? pitch - gp : 0);
    bones[B.cup].scale.setScalar(state === 'drinkchai' ? 1 : 0.0001);
  }

  face(dt, talking, _g, eyeYaw, eyePitch) {
    const rig = this.rig;
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blinkT = 1.6 + this.rand() * 4; this.blink = 0.16; }
    let lid = 0;
    if (this.blink > 0) { this.blink -= dt; lid = sin(PI * clamp(1 - this.blink / 0.16)); }
    if (this.state === 'fall' && this.stateT > 0.5) lid = 1;
    for (const i of [B.lidL, B.lidR]) rig.rot(i, lid * 0.68);
    if (this.rand() < dt * 0.9) this.saccade = [(this.rand() - 0.5) * 0.16, (this.rand() - 0.5) * 0.07, 0];
    for (const i of [B.eyeL, B.eyeR]) rig.rot(i, clamp(eyePitch, -0.25, 0.25) + this.saccade[1], clamp(eyeYaw, -0.35, 0.35) + this.saccade[0]);
    let open = 0;
    const t = this.t;
    if (talking) open = clamp(abs(sin(t * 10.5) * 0.7 + sin(t * 6.3 + 1) * 0.5) - 0.12) * smooth(-0.7, -0.2, sin(t * 2.1) + sin(t * 0.9)) * 0.15;
    if (this.state === 'cheer' || this.state === 'fall') open = 0.09;
    if (this.state === 'drinkchai') open = this.sip * 0.05;
    this.jaw += (open - this.jaw) * min(1, dt * 30);
    rig.rot(B.jaw, this.jaw);
  }

  // arm IK helper: target in model space; hand keeps following the forearm
  hand(side, x, y, z, pole, curl = 0.3) {
    const s = side === 'L' ? 1 : -1;
    this.rig.ik('arm' + side, tmp.T.set(x, y, z), pole || tmp.p.set(s * 0.6, -0.35, -0.75).clone(), 1);
    this.curl(side, curl);
  }
  curl(side, a) {
    const s = side === 'L' ? 1 : -1;
    this.rig.rot(B['fing' + side], 0, 0, -s * a);
  }
  foot(side, x, y, z, pitch = 0, yaw = 0, pole) {
    const rig = this.rig, s = side === 'L' ? 1 : -1;
    rig.ik('leg' + side, tmp.T.set(x, y, z), pole || new THREE.Vector3(s * 0.08, 0, 1), -1);
    rig.setWorldQuat(B['ft' + side], Q().setFromEuler(E.set(pitch, yaw, 0, 'YXZ')));
  }

  pose(dt, cls, speed) {
    const rig = this.rig, d = this.d, t = this.t, st = this.stateT;
    const bones = rig.bones;
    const hips = bones[B.hips];
    const breath = sin(t * 1.7);
    const s = d.H / 1.72;
    const P = {};
    const footX = d.hipX + 0.015;
    bones[B.chest].scale.set(1 + 0.008 * breath, 1 + 0.004 * breath, 1 + 0.018 * breath);
    bones[B.neck].scale.set(1 / (1 + 0.008 * breath), 1 / (1 + 0.004 * breath), 1 / (1 + 0.018 * breath));
    rig.rot(B.clavL, 0, 0, 0.012 * breath);
    rig.rot(B.clavR, 0, 0, -0.012 * breath);
    const relaxedArms = (swingL = 0, swingR = 0, bendL = -0.18, bendR = -0.18, out = 0.045) => {
      out += d.build > 1.05 ? 0.05 : 0;
      if (this.look.bottom.type === 'chaniyo' || this.look.bottom.type === 'sari') out += 0.12;
      rig.rot(B.uaL, swingL, 0, out + 0.008 * breath);
      rig.rot(B.uaR, swingR, 0, -out - 0.008 * breath);
      rig.rot(B.faL, bendL);
      rig.rot(B.faR, bendR);
      this.curl('L', 0.28);
      this.curl('R', 0.28);
    };
    const standFeet = (crouch = 0, spread = 0, liftL = 0, liftR = 0) => {
      this.foot('L', footX + spread, d.ankleY + liftL, -0.01, liftL * 2, 0.09);
      this.foot('R', -footX - spread, d.ankleY + liftR, -0.01, liftR * 2, -0.09);
    };

    if (cls === 'loco') {
      const move = smooth(0.02, 0.55, speed);
      const run = smooth(2.1, 3.6, speed);
      const stride = lerp(0.55 + 0.55 * min(speed, 2.4), 1.35 + 0.27 * speed, run) * s;
      const freq = speed > 0.02 ? speed / stride : 0;
      this.phase = frac(this.phase + dt * freq);
      const duty = min(lerp(0.62, 0.36, run), (0.80 * s) / max(stride, 0.1));
      const ds = duty * stride;
      const L = d.thigh + d.shin;
      const feet = {};
      let limit = 10;
      for (const [side, off] of [['L', 0], ['R', 0.5]]) {
        const ph = frac(this.phase + off);
        let z, y = d.ankleY, pitch = 0, stance = ph < duty;
        const zc = lerp(0.015, -0.04, run);
        const roll = lerp(0.62, 0.8, run);
        const heelLift = (th) => ({ z: 0.13 - 0.13 * cos(th) + d.ankleY * sin(th), y: 0.13 * sin(th) + d.ankleY * cos(th) });
        if (stance) {
          const u = ph / duty;
          z = zc + ds / 2 - u * ds;
          const h = smooth(0.55, 1, u) * roll;
          if (h > 0) { const o = heelLift(h); z += o.z; y = o.y; pitch = h; }
          if (u < 0.18) { const a = 0.26 * (1 - u / 0.18) * (1 - run * 0.7); pitch = -a; y += 0.055 * sin(a); }
        } else {
          const u = (ph - duty) / (1 - duty);
          const end = heelLift(roll);
          const e = u * u * (3 - 2 * u);
          z = lerp(zc - ds / 2 + end.z, zc + ds / 2, e);
          y = lerp(end.y, d.ankleY, smooth(0, 1, u)) + sin(PI * u) * lerp(0.075, 0.20, run) + run * 0.20 * sin(PI * min(1, u * 1.45)) * (1 - u * 0.5);
          pitch = lerp(roll, -0.26 * (1 - run * 0.7), smooth(0, 0.75, u)) + run * 0.5 * sin(PI * u);
          if (run > 0) z -= run * 0.12 * sin(PI * u) * (1 - u);
        }
        const fz = lerp(-0.01, z, move), fy = lerp(d.ankleY, y, move);
        feet[side] = { z: fz, y: fy, pitch: pitch * move };
        if (stance) {
          const reach = sqrt(max(0.01, (L * 0.9985) ** 2 - fz * fz - 0.015 ** 2));
          const h = fy + reach + 0.02;
          limit = -Math.log(exp(-limit * 90) + exp(-h * 90)) / 90;
        }
      }
      const mid = cos(4 * PI * (this.phase - duty / 2));
      let hy = d.hipY - lerp(0.004, lerp(0.02, 0.06, run), move) + move * lerp(0.017 * mid, -0.038 * mid + 0.012, run);
      hy = min(hy, limit);
      const sway = sin(2 * PI * this.phase);
      const c = cos(2 * PI * this.phase);
      const idleW = 1 - move;
      const shift = sin(t * 0.45) * 0.014 * idleW;
      hips.position.set(shift + sway * 0.020 * move * (1 - run), hy, run * 0.02);
      const pyaw = -c * lerp(0.08, 0.13, run) * move;
      rig.rot(B.hips, run * 0.06, pyaw, -sway * 0.035 * move - shift * 1.2);
      rig.rot(B.spine, lerp(0.015, 0.14, run) * move + 0.006 * breath * idleW, -pyaw * 0.9, sway * 0.025 * move + shift);
      rig.rot(B.chest, lerp(0.02, 0.09, run) * move, -pyaw * 1.1, shift * 0.6);
      rig.rot(B.neck, -lerp(0.01, 0.12, run) * move, pyaw * 0.6);
      rig.rot(B.head, -lerp(0, 0.08, run) * move + abs(sway) * 0.015 * move, pyaw * 0.4);
      for (const side of ['L', 'R']) {
        const f = feet[side], sgn = side === 'L' ? 1 : -1;
        this.foot(side, sgn * lerp(footX, d.hipX * 0.85, move), f.y, f.z, f.pitch, sgn * lerp(0.1, 0.03, move));
      }
      const A = lerp(0.42, 0.85, run) * move * min(1, 0.45 + speed * 0.45);
      relaxedArms(c * A + 0.06 * run, -c * A + 0.06 * run,
        lerp(-0.2 - 0.3 * max(0, -c) * move, -1.55 - 0.3 * max(0, -c), run),
        lerp(-0.2 - 0.3 * max(0, c) * move, -1.55 - 0.3 * max(0, c), run));
      if (run > 0.5) { this.curl('L', 1.1); this.curl('R', 1.1); }
      P.lookYaw = idleW * (sin(t * 0.31) * 0.22 + sin(t * 0.83) * 0.08);
      P.lookPitch = idleW * sin(t * 0.47) * 0.04;
    } else if (cls === 'talk' || cls === 'drinkchai') {
      hips.position.set(sin(t * 0.6) * 0.015, d.hipY - 0.008, 0);
      rig.rot(B.hips, 0, sin(t * 0.37) * 0.05, -sin(t * 0.6) * 0.02);
      rig.rot(B.chest, 0.02 + sin(t * 1.3) * 0.02, sin(t * 0.8) * 0.06, sin(t * 0.6) * 0.015);
      standFeet(0, 0.01);
      relaxedArms();
      if (cls === 'talk') {
        const g1 = smooth(-0.55, 0.3, sin(t * 0.9)), g2 = smooth(0.05, 0.6, sin(t * 0.57 + 2));
        const sh = d.shY;
        const beat = sin(t * 4.2) * 0.03;
        const bw = this.d.build > 1.05 ? 0.03 : 0;
        this.hand('R', lerp(-d.wrist[0] - bw, -0.17 + sin(t * 2.1) * 0.05, g1), lerp(d.wrist[1] + 0.02, sh - 0.21 + beat, g1), lerp(0.03, 0.30 + 0.03 * sin(t * 3.1) + bw, g1), null, 0.25);
        this.hand('L', lerp(d.wrist[0] + bw, 0.19 + sin(t * 1.7) * 0.04, g2), lerp(d.wrist[1] + 0.02, sh - 0.25 - beat, g2), lerp(0.03, 0.27 + bw, g2), null, 0.25);
        for (const [side, g, sgn] of [['R', g1, -1], ['L', g2, 1]]) {
          // palms turn up while gesturing
          rig.bones[B['hand' + side]].quaternion.setFromAxisAngle(Y_AXIS, sgn * g * 1.1);
        }
        rig.rot(B.head, sin(t * 2.6) * 0.045, sin(t * 1.1) * 0.08, sin(t * 0.7) * 0.05);
      } else {
        const cyc = (st % 4.2) / 4.2;
        const sip = smooth(0.18, 0.36, cyc) * (1 - smooth(0.62, 0.82, cyc));
        this.sip = sip;
        rig.world(B.head, tmp.a, tmp.q);
        const my = tmp.a.y - 0.045 + 0.216 * d.hh;
        // hand frame: fingers forward and inward, palm toward the glass, thumb up
        const grip = Q().setFromRotationMatrix(M.makeBasis(V().set(0.8, 0, -0.6), V().set(-0.6, 0, -0.8), V().set(0, 1, 0)));
        const cup = V().set(lerp(-0.11, -0.004, sip), lerp(d.shY - 0.24, my - 0.040, sip), lerp(0.27, 0.128, sip));
        const wrist = bones[B.cup].position.clone().applyQuaternion(grip).negate().add(cup);
        rig.ik('armR', tmp.T.copy(wrist), new THREE.Vector3(-0.55, -1, 0.05), 1);
        rig.setWorldQuat(B.handR, grip);
        rig.setWorldQuat(B.cup, Q().setFromEuler(E.set(-sip * 0.55, 0, 0, 'YXZ')));
        this.curl('R', 1.0);
        rig.rot(B.head, -sip * 0.07, 0, 0);
      }
      P.lookYaw = sin(t * 0.4) * 0.08;
    } else if (cls === 'drive' || cls === 'sit' || cls === 'ride') {
      const ride = cls === 'ride', drive = cls === 'drive';
      hips.position.set(0, 0, 0);
      const lean = drive ? -0.09 : ride ? 0.20 : -0.02;
      rig.rot(B.spine, lean * 0.6 + 0.008 * breath);
      rig.rot(B.chest, lean * 0.5, drive ? sin(t * 0.7) * 0.03 : 0);
      rig.rot(B.neck, -lean * 0.6);
      rig.rot(B.head, -lean * 0.4);
      const skirt = this.look.bottom.type === 'sari' || this.look.bottom.type === 'chaniyo';
      const bob = sin(t * 9) * 0.0025 * (drive || ride ? 1 : 0);
      hips.position.y = bob;
      const L = d.thigh + d.shin;
      for (const side of ['L', 'R']) {
        const sg = side === 'L' ? 1 : -1;
        if (drive) this.foot(side, sg * 0.14, -0.30 * s, 0.63 * s, -0.35, sg * 0.05, new THREE.Vector3(sg * 0.16, 1, 0.3));
        else if (ride) this.foot(side, sg * (skirt ? 0.17 : 0.24), -0.42 * s, 0.27 * s, 0, sg * 0.18, new THREE.Vector3(sg * (skirt ? 0.25 : 0.6), 0.2, 1));
        else this.foot(side, sg * (d.hipX + 0.035), -d.shin - 0.035, d.thigh * 0.93 + (side === 'L' ? 0.02 : -0.01), 0, sg * 0.12, new THREE.Vector3(sg * 0.1, 1, 0.35));
      }
      if (drive) {
        const steer = sin(t * 0.55) * 0.02;
        this.hand('L', 0.17, 0.28 * s + steer, 0.42 * s, new THREE.Vector3(0.8, -0.6, -0.2), 1.25);
        this.hand('R', -0.17, 0.28 * s - steer, 0.42 * s, new THREE.Vector3(-0.8, -0.6, -0.2), 1.25);
      } else if (ride) {
        this.hand('L', 0.29, 0.27 * s, 0.47 * s, new THREE.Vector3(0.8, -0.5, -0.3), 1.35);
        this.hand('R', -0.29, 0.27 * s, 0.47 * s, new THREE.Vector3(-0.8, -0.5, -0.3), 1.35);
      } else {
        const up = skirt ? 0.10 : 0.075;
        this.hand('L', 0.115, up + 0.01, 0.235 * s, new THREE.Vector3(1, -0.2, -0.5), 0.3);
        this.hand('R', -0.115, up + 0.01, 0.255 * s, new THREE.Vector3(-1, -0.2, -0.5), 0.3);
        P.lookYaw = sin(t * 0.33) * 0.3;
      }
    } else if (cls === 'punch') {
      const c = (st % 0.72) / 0.72;
      const hit = smooth(0.08, 0.3, c) * (1 - smooth(0.42, 0.75, c));
      const wind = smooth(0, 0.08, c) * (1 - smooth(0.08, 0.2, c));
      hips.position.set(0, d.hipY - 0.06, hit * 0.07);
      rig.rot(B.hips, 0, -0.25 + hit * 0.45 - wind * 0.1, 0);
      rig.rot(B.spine, 0.08 + hit * 0.1, hit * 0.2, 0);
      rig.rot(B.chest, 0.05, -0.15 + hit * 0.45 - wind * 0.15, 0);
      rig.rot(B.head, 0, -(-0.4 + hit * 1.0) * 0.6, 0);
      this.foot('L', 0.15, d.ankleY, 0.26, 0, 0.1);
      this.foot('R', -0.16, d.ankleY, -0.22, 0, -0.5);
      const sh = d.shY - 0.06;
      this.hand('R', lerp(-0.13, -0.02, hit), sh - 0.04 + hit * 0.08, lerp(0.19 - wind * 0.1, d.ua + d.fa - 0.01, hit), new THREE.Vector3(-1, -0.45, -0.25), 1.7);
      this.hand('L', 0.09, sh + 0.03, 0.25 - hit * 0.06, new THREE.Vector3(1, -0.8, 0), 1.7);
    } else if (cls === 'hit') {
      const a = exp(-st * 3.2) * min(1, st * 18);
      hips.position.set(a * 0.02, d.hipY - 0.03 - a * 0.05, -a * 0.09);
      rig.rot(B.hips, -a * 0.12, a * 0.2, 0);
      rig.rot(B.spine, -a * 0.28, a * 0.15, a * 0.1);
      rig.rot(B.chest, -a * 0.2, a * 0.25, a * 0.08);
      rig.rot(B.neck, -a * 0.2);
      rig.rot(B.head, -a * 0.35, a * 0.4, a * 0.2);
      this.foot('L', footX, d.ankleY, 0.03, 0, 0.1);
      this.foot('R', -footX - 0.03, d.ankleY, -0.12 - a * 0.1, 0, -0.2);
      relaxedArms(a * 0.3, -a * 1.2, -0.2 - a * 0.9, -0.2 - a * 1.1, 0.06 + a * 0.6);
    } else if (cls === 'fall') {
      const u = min(1, st / 0.75);
      const fall = u * u;
      const bounce = st > 0.75 ? exp(-(st - 0.75) * 7) * abs(sin((st - 0.75) * 14)) * 0.08 : 0;
      const ang = -fall * 1.52 + bounce;
      bones[B.root].quaternion.setFromAxisAngle(X_AXIS, ang);
      bones[B.root].position.set(0, -sin(ang) * 0.13, 0);
      const fl = sin(min(1, st / 0.9) * PI);
      hips.position.set(0, d.hipY - 0.01, 0);
      rig.rot(B.spine, -fl * 0.2 + fall * 0.03);
      rig.rot(B.chest, fl * 0.15);
      rig.rot(B.neck, fl * 0.5 - fall * 0.05);
      rig.rot(B.head, fl * 0.2, fall * 0.35, fall * 0.1);
      rig.rot(B.uaL, -fl * 1.6 - fall * 0.1, 0, 0.1 + fall * 0.75);
      rig.rot(B.uaR, -fl * 1.3 + fall * 0.05, 0, -0.1 - fall * 0.55);
      rig.rot(B.faL, -0.3 - fl * 0.6);
      rig.rot(B.faR, -0.5 - fl * 0.5);
      rig.rot(B.thL, -fl * 0.9 - fall * 0.05, 0, 0.09 * fall);
      rig.rot(B.shL, fl * 1.2 + 0.05);
      rig.rot(B.thR, -fl * 0.4 - fall * 0.35, 0, -0.14 * fall);
      rig.rot(B.shR, fl * 0.5 + fall * 0.7);
      rig.rot(B.ftL, 0.3 * fall);
      this.curl('L', 0.4); this.curl('R', 0.4);
    } else if (cls === 'wave') {
      hips.position.set(0.012, d.hipY - 0.006, 0);
      rig.rot(B.hips, 0, 0, -0.025);
      rig.rot(B.chest, -0.02, -0.06, 0.05);
      rig.rot(B.head, -0.03, 0.02, -0.08);
      standFeet(0, 0.015);
      relaxedArms();
      const w = sin(t * 7.5);
      rig.rot(B.clavR, 0, 0, -0.18);
      this.hand('R', -d.shX - 0.19 - w * 0.10, d.shY + 0.20 + abs(w) * -0.02, 0.13, new THREE.Vector3(-1, -0.8, 0.1), 0.06);
      rig.setWorldQuat(B.handR, Q().setFromEuler(E.set(0, -1.57, 3.14 + w * 0.35, 'ZXY')));
    } else if (cls === 'cheer') {
      const p = abs(sin(t * 6.5));
      hips.position.set(sin(t * 3.25) * 0.03, d.hipY - 0.055 + p * 0.06, 0);
      rig.rot(B.chest, -0.07, sin(t * 3.25) * 0.15, 0);
      rig.rot(B.head, -0.18, 0, sin(t * 3.25) * 0.08);
      standFeet(0, 0.03);
      for (const [side, sg] of [['L', 1], ['R', -1]]) {
        const q = sin(t * 6.5 + (sg > 0 ? 0 : 0.8));
        rig.rot(B['clav' + side], 0, 0, sg * 0.22);
        this.hand(side, sg * (d.shX + 0.13 + 0.04 * q), d.shY + 0.39 + 0.08 * q, 0.10, new THREE.Vector3(sg, -0.3, 0.35), 1.5);
      }
    } else if (cls === 'jump') {
      const c = (st % 1.1) / 1.1;
      const crouch = smooth(0, 0.18, c) * (1 - smooth(0.18, 0.28, c)) + smooth(0.68, 0.76, c) * (1 - smooth(0.76, 1, c));
      const air = c > 0.22 && c < 0.72 ? sin(PI * (c - 0.22) / 0.5) : 0;
      hips.position.set(0, d.hipY - 0.02 - crouch * 0.17 + air * 0.42, -crouch * 0.05);
      rig.rot(B.spine, crouch * 0.32 - air * 0.06);
      rig.rot(B.chest, crouch * 0.15 - air * 0.05);
      rig.rot(B.head, -crouch * 0.2);
      standFeet(0, 0.02, air * 0.50, air * 0.42);
      relaxedArms(crouch * 0.7 - air * 2.5, crouch * 0.7 - air * 2.5, -0.3 - air * 0.4, -0.3 - air * 0.4, 0.1 + air * 0.35);
    } else if (cls === 'garba') {
      // two-beat clap phrase with a full turn every eight beats
      const beat = t * 2.1;
      const i = Math.floor(beat), u = beat - i;
      const e = u * u * (3 - 2 * u);
      const keys = [[-1, -0.30], [1, -0.02], [-1, 0.22], [1, 0.34]];
      const k0 = keys[i & 3], k1 = keys[(i + 1) & 3];
      const side = lerp(k0[0], k1[0], e), height = lerp(k0[1], k1[1], e);
      const turnPos = ((beat % 8) + 8) % 8;
      const turn = smooth(4, 7.6, turnPos) * PI * 2;
      bones[B.root].quaternion.setFromAxisAngle(Y_AXIS, turn);
      const dip = sin(PI * u);
      hips.position.set(side * 0.06, d.hipY - 0.075 + 0.055 * dip, 0);
      rig.rot(B.hips, 0.05, side * 0.22, -side * 0.07);
      const low = clamp(-height * 3);
      rig.rot(B.spine, 0.05 + low * 0.26, side * 0.2, side * 0.11);
      rig.rot(B.chest, -0.03 + low * 0.14 - clamp(height * 2) * 0.1, side * 0.25, side * 0.08);
      rig.rot(B.head, -height * 0.25, side * 0.2, -side * 0.14);
      // targets are given before the turn, then rotated with the body
      const q = bones[B.root].quaternion;
      const step = (sg) => {
        const active = (i & 1) === (sg > 0 ? 0 : 1);
        const lift = active ? dip * 0.075 : 0;
        const z = active ? lerp(-0.08, 0.15, dip) : -0.02;
        const p = tmp.b.set(sg * (footX + 0.02) + side * 0.015, d.ankleY + lift, z).applyQuaternion(q);
        const sideName = sg > 0 ? 'L' : 'R';
        this.foot(sideName, p.x, p.y, p.z, lift * 4, turn + sg * 0.2 + side * 0.15, new THREE.Vector3(sg * 0.2, 0, 1).applyQuaternion(q));
      };
      step(1); step(-1);
      const apart = 0.035 + pow(sin(PI * u), 1.5) * 0.17;
      for (const [sideName, sg] of [['L', 1], ['R', -1]]) {
        const p = tmp.b.set(side * 0.19 + sg * apart, d.shY - 0.14 + height, 0.28 - clamp(height) * 0.1).applyQuaternion(q);
        const pole = new THREE.Vector3(sg * 1, -0.7, -0.1).applyQuaternion(q);
        this.rig.ik('arm' + sideName, p.clone(), pole, 1);
        this.curl(sideName, 0.12);
      }
    } else {
      hips.position.set(0, d.hipY - 0.006, 0);
      standFeet();
      relaxedArms();
    }
    return P;
  }

  dispose() {
    this._avatarDisposed = true;
    if (this._avatar) { this._avatar.dispose(); this._avatar = null; }
    this.group.removeFromParent();
    this.mesh?.skeleton.dispose();
    const e = this.entry;
    if (!e) return;
    this.entry = null;
    if (--e.refs <= 0) { freeLod(e.geo); GEO.delete(e.key); }
  }
}

export function createCharacter(idOrLook = 'jigo', seed, street = false) {
  const look = resolve(idOrLook, seed);
  const c = new Character(look, street && avatarLoaded(look, seed));
  if (seed !== undefined) { c.t += (seed % 97) * 0.37; c.phase = frac(c.phase + seed * 0.618); }
  attachRealisticAvatar(c, seed ?? 1);
  return c;
}
