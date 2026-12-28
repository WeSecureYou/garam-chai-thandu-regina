// Parts for roadside props: chamfered boxes, turned and bent shapes, one picture atlas and one material.
// Every model is built twice from the same code: whole for up close, and with fewer sides and no small
// bits (LO) for further off. Snow parts are tagged and fold away when the snow is gone.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SZ } from './season.js';
import { hash } from './world.js';
import { LEAN } from './lean.js';

export const SNOW = '#eef3fa';
// surfaces: roughness, metalness, glow
export const PAINT = [.42, .35, 0], STEEL = [.36, .8, 0], IRON = [.55, .65, 0], WOOD = [.72, 0, 0], PLASTIC = [.5, .02, 0], STONE = [.9, 0, 0], GLASS = [.08, .65, 0], LEAF = [.78, 0, 0], LAMP = [.4, 0, 1], PRINT = [.55, 0, 0], LIT = [.4, 0, .45];
let LO = false;
export const isLo = () => LO;

// ---------- the atlas: cell 0 is plain white, so unpictured parts share the material
const CELLS = { white: [0, 0], posterA: [1, 0, 0, 0, .5, .5], posterB: [1, 0, .5, 0, .5, .5], posterC: [1, 0, 0, .5, .5, .5], posterD: [1, 0, .5, .5, .5, .5],
  news: [2, 0, 0, 0, 1, .5], news2: [2, 0, 0, .5, 1, .5], times: [3, 0], ad: [0, 1], price: [1, 1], ice: [2, 1, 0, 0, 1, .5], propane: [2, 1, 0, .5, 1, .5],
  pay: [3, 1], chalk: [0, 2, 0, 0, .5, 1], chalk2: [0, 2, .5, 0, .5, 1], speed: [1, 2, 0, 0, .5, .5], hwy: [1, 2, .5, 0, .5, .5], deer: [1, 2, 0, .5, .5, .5], stickers: [1, 2, .5, .5, .5, .5],
  welcome: [2, 2], link: [3, 2], closed: [0, 3, 0, 0, 1, .5], work: [0, 3, 0, .5, 1, .5], wood: [1, 3], post: [2, 3], vend: [3, 3] };
let ATLAS = null;
function atlas() {
  if (ATLAS) return ATLAS;
  const S = LEAN ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), u = S / 4, F = (w, px) => `${w} ${Math.round(px * u / 256)}px "Baloo Bhai 2","Hind Vadodara",sans-serif`;
  const cell = (name, draw) => { const [i, j, sx = 0, sy = 0, sw = 1, sh = 1] = CELLS[name]; g.save(); g.translate((i + sx) * u, (j + sy) * u); g.beginPath(); g.rect(0, 0, sw * u, sh * u); g.clip(); g.scale(u / 256, u / 256); draw(sw * 256, sh * 256); g.restore(); };
  const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const text = (s, x, y, px, col = '#1d1f22', w = 700, max = 250) => { g.fillStyle = col; g.font = `${w} ${px}px "Baloo Bhai 2","Hind Vadodara",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };
  const lines = (x, y, w, n, col, gap = 8) => { for (let k = 0; k < n; k++) fill(col, x, y + k * gap, w * (.65 + .35 * hash(k, x)), 3); };
  cell('white', (w, h) => fill('#fff', 0, 0, w, h));
  cell('posterA', (w, h) => { fill('#e8d9b0', 0, 0, w, h); fill('#7a1f2b', 6, 6, w - 12, 44); text('GARBA', 64, 29, 30, '#ffd98a', 800); text('નવરાત્રી રાત', 64, 68, 17, '#7a1f2b', 800, 116); g.fillStyle = '#d2571e'; g.beginPath(); g.arc(64, 90, 14, 0, 7); g.fill(); text('SAT 8 PM', 64, 116, 13); });
  cell('posterB', (w, h) => { fill('#f4f2ec', 0, 0, w, h); text('LOST CAT', 64, 17, 21, '#111', 800); fill('#8a7a66', 30, 32, 68, 50); g.fillStyle = '#4a3f34'; g.beginPath(); g.arc(64, 62, 17, 0, 7); g.fill(); g.beginPath(); g.moveTo(49, 54); g.lineTo(51, 36); g.lineTo(62, 47); g.moveTo(79, 54); g.lineTo(77, 36); g.lineTo(66, 47); g.fill(); text('"MOTI"', 64, 93, 14); lines(16, 104, 96, 2, '#555'); });
  cell('posterC', (w, h) => { fill('#1d3557', 0, 0, w, h); text('WINTER', 64, 26, 24, '#f1faee', 800); text('MARKET', 64, 51, 24, '#f1faee', 800); g.strokeStyle = '#a8dadc'; g.lineWidth = 3; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(64, 82); g.lineTo(64 + Math.cos(a * 1.047) * 20, 82 + Math.sin(a * 1.047) * 20); g.stroke(); } text('DOWNTOWN • FREE', 64, 114, 11, '#ffd166'); });
  cell('posterD', (w, h) => { fill('#e9c46a', 0, 0, w, h); text('YARD SALE', 64, 22, 20, '#264653', 800); text('SUNDAY', 64, 46, 17, '#e76f51'); lines(18, 60, 92, 4, '#264653', 10); for (let k = 0; k < 6; k++) fill('#f4f1de', 8 + k * 19, 104, 14, 22); });
  for (const [name, head, col] of [['news', 'LEADER-POST', '#1d4e89'], ['news2', 'PRAIRIE DOG', '#9d2b25']]) cell(name, (w, h) => { fill('#dcd8cc', 0, 0, w, h); text(head, 128, 20, 30, col, 800); fill('#222', 8, 38, 240, 3); text(name === 'news' ? 'DEEP FREEZE GRIPS REGINA' : 'BEST OF THE CITY', 128, 54, 19, '#111', 800); fill('#8d97a0', 12, 68, 110, 52); lines(132, 70, 112, 7, '#555'); });
  cell('times', (w, h) => { fill('#f3f4f2', 0, 0, w, h); fill('#10684a', 0, 0, w, 52); text('REGINA TRANSIT', 128, 27, 30, '#fff', 800); text('STOP 0417', 64, 72, 19); text('ROUTE 6 · 8', 186, 72, 19, '#10684a'); for (let r = 0; r < 9; r++) { fill(r % 2 ? '#e3e7e2' : '#f3f4f2', 8, 88 + r * 18, 240, 18); for (let k = 0; k < 4; k++) text(`${6 + r}:${String((12 + k * 15 + r * 3) % 60).padStart(2, '0')}`, 40 + k * 58, 98 + r * 18, 14, '#222', 500); } });
  cell('ad', (w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9f1c'); gr.addColorStop(1, '#c1121f'); g.fillStyle = gr; g.fillRect(0, 0, w, h); text('ગરમ ચા', 128, 56, 50, '#fff', 800); g.fillStyle = '#fff3d6'; g.beginPath(); g.moveTo(84, 108); g.lineTo(172, 108); g.lineTo(158, 188); g.lineTo(98, 188); g.fill(); fill('#9c5a2c', 90, 108, 76, 12); g.strokeStyle = '#fff'; g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(104 + k * 24, 100); g.bezierCurveTo(90 + k * 24, 88, 118 + k * 24, 86, 104 + k * 24, 74); g.stroke(); } text('ઠંડી ભગાડો', 128, 222, 30, '#ffe8a3', 800); });
  cell('price', (w, h) => { fill('#f2f2ee', 0, 0, w, h); fill('#c8102e', 0, 0, w, 56); text('PETRO-CANADA', 128, 30, 27, '#fff', 800); for (const [n, p, y] of [['REGULAR', '139.9', 84], ['PLUS', '149.9', 142], ['DIESEL', '151.4', 200]]) { fill('#121417', 8, y - 22, 240, 46); text(n, 66, y + 2, 20, '#fff'); text(p, 188, y + 2, 36, '#ffd23c', 800); } text('CAR WASH', 128, 240, 18, '#c8102e'); });
  cell('ice', (w, h) => { fill('#e9f4fb', 0, 0, w, h); text('ICE • GLACE', 128, 58, 44, '#0b5394', 800); g.strokeStyle = '#8cc3e8'; g.lineWidth = 4; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(32, 100); g.lineTo(32 + Math.cos(a * 1.047) * 22, 100 + Math.sin(a * 1.047) * 22); g.stroke(); g.beginPath(); g.moveTo(224, 100); g.lineTo(224 + Math.cos(a * 1.047) * 22, 100 + Math.sin(a * 1.047) * 22); g.stroke(); } text('2.99', 128, 100, 30, '#c1121f', 800); });
  cell('propane', (w, h) => { fill('#f1efe6', 0, 0, w, h); text('PROPANE', 128, 45, 44, '#c1121f', 800); text('TANK EXCHANGE', 128, 85, 25, '#1d1f22'); text('NO SMOKING', 128, 112, 16, '#555'); });
  cell('pay', (w, h) => { fill('#27313b', 0, 0, w, h); fill('#1565c0', 0, 0, w, 62); text('P', 46, 34, 46, '#fff', 800); text('PAY HERE', 158, 34, 30, '#fff', 800); fill('#9fd8c4', 30, 76, 196, 62); text('$2.00 / HR', 128, 108, 28, '#0d2b23'); for (let k = 0; k < 12; k++) fill('#c9ced3', 50 + (k % 3) * 34, 150 + Math.floor(k / 3) * 20, 26, 14); fill('#111', 168, 156, 56, 8); fill('#111', 168, 184, 56, 38); text('REGINA PARKING', 128, 242, 16, '#dfe6ec'); });
  for (const [name, a] of [['chalk', ['TODAY', 'ગરમ ચા', 'MASALA $2', 'SOUP + BUN', '☕']], ['chalk2', ['OPEN', 'COME IN', 'WARM UP', 'FRESH', 'SAMOSA']]]) cell(name, (w, h) => { fill('#1f2725', 0, 0, w, h); a.forEach((s, k) => text(s, 64, 34 + k * 46, k ? 20 : 27, ['#fff', '#ffd166', '#f4f1de', '#90e0ef', '#f4a261'][k], 800, 118)); });
  cell('speed', (w, h) => { fill('#f4f4f0', 0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); text('MAXIMUM', 64, 30, 19, '#111', 800); text('100', 64, 82, 58, '#111', 800, 100); });
  cell('hwy', (w, h) => { fill('#fff', 0, 0, w, h); g.fillStyle = '#10693f'; g.beginPath(); g.moveTo(64, 122); g.quadraticCurveTo(4, 92, 10, 26); g.quadraticCurveTo(38, 36, 64, 8); g.quadraticCurveTo(90, 36, 118, 26); g.quadraticCurveTo(124, 92, 64, 122); g.fill(); text('1', 64, 74, 62, '#fff', 800); });
  cell('deer', (w, h) => { fill('#f5c518', 0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#111'; g.fillRect(36, 58, 52, 22); for (const x of [38, 48, 74, 84]) g.fillRect(x, 76, 6, 34); g.beginPath(); g.moveTo(80, 62); g.lineTo(96, 34); g.lineTo(108, 40); g.lineTo(92, 74); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(96, 34); g.lineTo(84, 18); g.moveTo(92, 28); g.lineTo(100, 16); g.moveTo(102, 36); g.lineTo(112, 20); g.stroke(); });
  cell('stickers', (w, h) => { fill('#8a9095', 0, 0, w, h); const c = ['#e63946', '#ffd166', '#06d6a0', '#f4f1de', '#118ab2', '#111']; for (let k = 0; k < 14; k++) { g.save(); g.translate(hash(k, 1) * 108 + 10, hash(k, 2) * 108 + 10); g.rotate((hash(k, 3) - .5) * 1.1); fill(c[k % 6], -16, -9, 26 + hash(k, 4) * 14, 14 + hash(k, 5) * 8); lines(-12, -4, 22, 2, c[(k + 3) % 6], 6); g.restore(); } });
  cell('welcome', (w, h) => { fill('#0f4c3a', 0, 0, w, h); g.strokeStyle = '#e9dcc0'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); text('WELCOME TO', 128, 56, 24, '#e9dcc0'); text('REGINA', 128, 108, 60, '#fff', 800); text('રેજાઈના', 128, 162, 40, '#ffd166', 800); text('THE QUEEN CITY', 128, 210, 21, '#e9dcc0'); });
  cell('link', (w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#787f85'; g.lineWidth = 5.5; for (let k = -256; k <= 512; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.moveTo(k, 0); g.lineTo(k - 256, 256); g.stroke(); } });
  cell('closed', (w, h) => { fill('#f07f1e', 0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); text('SIDEWALK CLOSED', 128, 48, 29, '#111', 800, 232); text('USE OTHER SIDE  ➜', 128, 90, 21, '#111'); });
  cell('work', (w, h) => { fill('#f07f1e', 0, 0, w, h); for (let k = -2; k < 9; k++) { g.fillStyle = '#111'; g.beginPath(); g.moveTo(k * 40, 30); g.lineTo(k * 40 + 20, 30); g.lineTo(k * 40 + 40, 0); g.lineTo(k * 40 + 20, 0); g.fill(); } text('ROAD WORK', 128, 66, 38, '#111', 800); text('CITY OF REGINA', 128, 106, 18, '#111'); });
  cell('wood', (w, h) => { fill('#d9d4cc', 0, 0, w, h); for (let k = 0; k < 70; k++) { g.strokeStyle = `rgba(${60 + hash(k) * 70},${50 + hash(k, 2) * 55},${40 + hash(k, 3) * 40},${.18 + hash(k, 4) * .35})`; g.lineWidth = 1 + hash(k, 5) * 4; const y = hash(k, 6) * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + (hash(k, 7) - .5) * 14, 170, y + (hash(k, 8) - .5) * 14, 256, y); g.stroke(); } for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(70,50,35,.45)'; g.beginPath(); g.ellipse(hash(k, 9) * 256, hash(k, 10) * 256, 7, 3.5, 0, 0, 7); g.fill(); } });
  cell('post', (w, h) => { fill('#c9ccd0', 0, 0, w, h); fill('#c8102e', 0, 0, w, 62); text('CANADA POST', 128, 22, 25, '#fff', 800); text('POSTES CANADA', 128, 47, 17, '#fff'); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { fill('#9da3a9', 14 + k * 58, 74 + r * 44, 52, 38); fill('#b7bcc1', 16 + k * 58, 76 + r * 44, 48, 34); fill('#555a60', 36 + k * 58, 92 + r * 44, 8, 8); text(String(r * 4 + k + 1), 40 + k * 58, 84 + r * 44, 11, '#333'); } });
  cell('vend', (w, h) => { fill('#c1121f', 0, 0, w, h); text('Coca-Cola', 128, 40, 40, '#fff', 800); fill('#10151c', 18, 72, 150, 150); for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) fill(['#e63946', '#f4f1de', '#2a9d8f', '#f4a261', '#457b9d'][(r + k) % 5], 26 + k * 28, 80 + r * 36, 18, 28); for (let r = 0; r < 6; r++) fill('#f4f1de', 188, 80 + r * 22, 48, 14); fill('#10151c', 188, 220, 48, 22); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return ATLAS = t;
}
// uv box of a cell, inset so the neighbours never bleed in
function uvBox(name) { const [i, j, sx = 0, sy = 0, sw = 1, sh = 1] = CELLS[name], p = .006; return [(i + sx) / 4 + p, 1 - (j + sy + sh) / 4 + p, sw / 4 - p * 2, sh / 4 - p * 2]; }
const WHITE = [.125, .875];

// ---------- one finished part: position, normal, colour, surface, uv, always indexed
export function paint(g, col, surf, uv) {
  if (!g.index) { const n = g.attributes.position.count; g.setIndex(Array.from({ length: n }, (_, i) => i)); }
  g.clearGroups();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && uv === 'own')) g.deleteAttribute(k);
  const c = new THREE.Color(col), N = g.attributes.position.count, a = new Float32Array(N * 3), b = new Float32Array(N * 3), isSnow = col === SNOW;
  for (let i = 0; i < N; i++) { a.set([c.r, c.g, c.b], i * 3); b.set(surf, i * 3); if (isSnow) b.set([.72, 0, -1], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('surf', new THREE.BufferAttribute(b, 3));
  if (uv !== 'own') { const t = new Float32Array(N * 2); for (let i = 0; i < N; i++) t.set(WHITE, i * 2); g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); }
  return g;
}
export const place = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
// a box with bevelled edges: six faces, twelve chamfers, eight corners (44 triangles, 24 corners shared)
function chamfer(w, h, d, r) {
  const half = [w / 2, h / 2, d / 2], P = [], N = [], I = [];
  for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; for (let a = 0; a < 3; a++) { for (let k = 0; k < 3; k++) { P.push(s[k] * (half[k] - (k === a ? 0 : r))); N.push(k === a ? s[k] : 0); } } }
  const tri = (i, j, k) => { // wound so it faces away from the middle
    const ax = P[j * 3] - P[i * 3], ay = P[j * 3 + 1] - P[i * 3 + 1], az = P[j * 3 + 2] - P[i * 3 + 2], bx = P[k * 3] - P[i * 3], by = P[k * 3 + 1] - P[i * 3 + 1], bz = P[k * 3 + 2] - P[i * 3 + 2];
    const out = (ay * bz - az * by) * (P[i * 3] + P[j * 3] + P[k * 3]) + (az * bx - ax * bz) * (P[i * 3 + 1] + P[j * 3 + 1] + P[k * 3 + 1]) + (ax * by - ay * bx) * (P[i * 3 + 2] + P[j * 3 + 2] + P[k * 3 + 2]);
    if (out >= 0) I.push(i, j, k); else I.push(i, k, j);
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3; for (const s of [0, 1]) { const v = (sb, sc) => (s << a | sb << b | sc << c) * 3 + a; quad(v(0, 0), v(1, 0), v(1, 1), v(0, 1)); } // the face
    for (const sb of [0, 1]) for (const sc of [0, 1]) { const k0 = sb << b | sc << c, k1 = k0 | 1 << a; quad(k0 * 3 + b, k1 * 3 + b, k1 * 3 + c, k0 * 3 + c); } } // the four bevels along this axis
  for (let c = 0; c < 8; c++) tri(c * 3, c * 3 + 1, c * 3 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  return g;
}
const tiny = (...d) => LO && Math.max(...d) < .13;
export const bx = (w, h, d, x, y, z, col, surf = PAINT, rx, ry, rz) => {
  if (tiny(w, h, d)) return null;
  const small = Math.max(w, h, d) < .12 || Math.min(w, h, d) < .034;
  const g = LO || small ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d, Math.min(.02, Math.min(w, h, d) * .3));
  return paint(place(g, x, y, z, rx, ry, rz), col, surf);
};
// a plank: the same, with wood grain along its longest side
export const plank = (w, h, d, x, y, z, col, rx, ry, rz, seed = 0) => {
  if (tiny(w, h, d)) return null;
  const g = LO || Math.min(w, h, d) < .034 ? new THREE.BoxGeometry(w, h, d) : chamfer(w, h, d, Math.min(.01, Math.min(w, h, d) * .3));
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), [u0, v0, us, vs] = uvBox('wood'), size = [w, h, d], long = size.indexOf(Math.max(...size)), off = hash(seed, x * 7 + y * 13 + z * 5);
  for (let i = 0; i < p.count; i++) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)], nn = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], face = nn.indexOf(Math.max(...nn));
    const cross = [0, 1, 2].find(a => a !== long && a !== face) ?? (long + 1) % 3;
    uv[i * 2] = u0 + us * Math.min(1, Math.max(0, at[long] / size[long] + .5));
    uv[i * 2 + 1] = v0 + vs * (off * .6 + .4 * Math.min(1, Math.max(0, at[cross] / size[cross] + .5)));
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return paint(place(g, x, y, z, rx, ry, rz), col, WOOD, 'own');
};
export const cy = (rt, rb, h, x, y, z, col, surf = PAINT, seg = 12, rx, ry, rz) => tiny(rt * 2, rb * 2, h) ? null : paint(place(new THREE.CylinderGeometry(rt, rb, h, LO ? Math.min(seg, Math.max(rt, rb) < .08 ? 4 : 7) : Math.min(seg, Math.max(rt, rb) < .02 ? 4 : Math.max(rt, rb) < .05 ? 6 : seg)), x, y, z, rx, ry, rz), col, surf);
// a turned shape from [radius, height] pairs
export const lathe = (pts, x, z, col, surf = PAINT, seg = 14) => paint(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), LO ? 7 : seg).translate(x, 0, z), col, surf);
export const tube = (pts, r, col, surf = STEEL, seg = 16, sides = 6) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .2), LO ? Math.max(1, Math.ceil(seg / 3)) : seg, r, LO || r < .012 ? 3 : r < .03 ? Math.min(sides, 5) : sides), col, surf);
export const ring = (R, r, x, y, z, col, surf, ry = 0, rx = 0) => tiny(R * 2) ? null : paint(place(new THREE.TorusGeometry(R, r, LO || r < .012 ? 3 : 5, LO ? 8 : 16), x, y, z, rx, ry), col, surf);
export const ball = (r, x, y, z, col, surf = PAINT, sx = 1, sy = 1, sz = 1) => tiny(r * 2) ? null : paint((r < .06 ? new THREE.IcosahedronGeometry(r, 0) : new THREE.SphereGeometry(r, LO ? 6 : r < .12 ? 7 : 12, LO ? 4 : r < .12 ? 5 : 8)).scale(sx, sy, sz).translate(x, y, z), col, surf);
export const rock = (r, x, y, z, col, surf = STONE, sy = 1) => tiny(r * 2) ? null : paint((r < .045 ? new THREE.OctahedronGeometry(r, 0) : new THREE.DodecahedronGeometry(r, 0)).scale(1, sy, 1).rotateY(x * 9 + z * 7).translate(x, y, z), col, surf);
// a picture on a flat face, front at +z. both: seen from behind too
export function decal(w, h, name, x, y, z, ry = 0, surf = PRINT, rx = 0, rz = 0, both = false) {
  const [u0, v0, us, vs] = uvBox(name);
  const one = turn => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + uv.getX(i) * us, v0 + uv.getY(i) * vs); if (turn) g.rotateY(Math.PI); return paint(place(g, 0, 0, 0, rx, 0, rz).rotateY(ry).translate(x, y, z), '#ffffff', surf, 'own'); };
  return both ? [one(false), one(true)] : one(false);
}
// settled snow: a lumpy half-ellipsoid, w by d, h tall, sitting on y
export function snow(w, h, d, x, y, z, ry = 0, seed = 1) {
  if (LO && Math.max(w, d) < .3) return null;
  const g = new THREE.SphereGeometry(.5, LO ? 6 : 12, LO ? 2 : 5, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), up = p.getY(i) * 2, k = 1 + .09 * Math.sin(a * 3 + seed) + .06 * Math.sin(a * 7 + seed * 3);
    // squarer than an ellipse, so it follows a lid
    const sq = v => Math.sign(v) * Math.pow(Math.abs(v * 2), .72) / 2;
    p.setXYZ(i, sq(p.getX(i)) * w * k, Math.pow(Math.max(0, up), .6) * h * (1 + .18 * Math.sin(a * 2 + seed * 2) * (1 - up)), sq(p.getZ(i)) * d * k);
  }
  g.computeVertexNormals();
  return paint(place(g, x, y, z, 0, ry), SNOW, PRINT);
}
const soup = (P, col, surf) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return paint(g, col, surf); };
// flat needles and leaves fanned from a point
export function sprigs(n, x, y, z, len, col, seed, up = .5, wide = .16, low = -.25) {
  const P = [];
  for (let i = 0; i < n; i += LO ? 3 : 1) {
    const a = hash(seed, i, 3) * Math.PI * 2, e = up * hash(i, seed, 4) * 1.6 + low, l = len * (.55 + hash(seed * 7, i) * .6) * (LO ? 1.3 : 1);
    const d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), side = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(l * wide);
    const m = d.clone().multiplyScalar(l * .55), t = d.clone().multiplyScalar(l);
    const v = [[0, 0, 0], [m.x + side.x, m.y, m.z + side.z], [t.x, t.y - l * .12, t.z], [m.x - side.x, m.y, m.z - side.z]].map(q => [q[0] + x, q[1] + y, q[2] + z]);
    for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) P.push(...v[k]);
  }
  return soup(P, col, LEAF);
}
// bits lying flat on the ground (leaves, gravel, scraps): n little four-cornered bits over w by d
export function scatter(n, w, d, size, cols, seed, y = .012) {
  const by = cols.map(() => []);
  for (let i = 0; i < n; i += LO ? 4 : 1) {
    const x = (hash(seed, i, 11) - .5) * w, z = (hash(i, seed, 12) - .5) * d * (1 - Math.abs(x / w)), a = hash(i, seed, 13) * 6.28, l = size * (.5 + hash(seed, i, 14)) * (LO ? 1.8 : 1), h = y + hash(i, seed, 15) * .012;
    const c = Math.cos(a) * l, s = Math.sin(a) * l, v = [[x + c, h + .006, z + s], [x - s * .55, h, z + c * .55], [x - c, h + .004, z - s], [x + s * .55, h, z - c * .55]];
    by[i % cols.length].push(...v[0], ...v[2], ...v[1], ...v[0], ...v[3], ...v[2]);
  }
  return by.map((P, k) => P.length ? soup(P, cols[k], LEAF) : null);
}
export const bulb = (x, y, z, col = '#ffc877') => tiny(.04) ? null : paint(new THREE.OctahedronGeometry(.022).translate(x, y, z), col, LAMP);
export function join(list) {
  const L = list.flat(Infinity).filter(Boolean), g = mergeGeometries(L, false); L.forEach(a => a.dispose()); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
export function build(make, lo) { const was = LO; LO = lo; try { return join(make()); } finally { LO = was; } }

export function dressMaterial(night) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: atlas(), alphaTest: .4 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = night; sh.uniforms.uSno = SZ.sno;
    sh.vertexShader = 'uniform float uSno;\nattribute vec3 surf;\nvarying vec3 vSurf;\nvarying vec3 vW;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n if (surf.z < -.5 && uSno < .5) transformed = vec3(0.);')
      .replace('#include <project_vertex>', `vSurf = surf;
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_BATCHING
        wp = batchingMatrix * wp;
      #endif
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vW = (modelMatrix * wp).xyz;
      #include <project_vertex>`);
    sh.fragmentShader = `uniform float uNight;\nuniform float uSno;\nvarying vec3 vSurf;\nvarying vec3 vW;
      float dh(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
      float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n` +
      sh.fragmentShader
        // wear: uneven paint, scuffs, road salt up to shin height; fades out where it would only sparkle
        .replace('#include <color_fragment>', `#include <color_fragment>
          float near = 1. - smoothstep(14., 45., length(vW - cameraPosition));
          float blot = dn(vW * 5.3), grain = mix(.5, dn(vW * 41.), near);
          float isSnow = step(vSurf.z, -.5);
          diffuseColor.rgb *= mix(.8 + .28 * blot + .16 * (grain - .5), .93 + .07 * blot + .06 * grain, isSnow);
          float salt = uSno * (1. - isSnow) * (1. - smoothstep(.05, .55, vW.y)) * smoothstep(.25, .8, dn(vW * 13.));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .41, .39), salt * .65);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.x + (blot - .5) * .28 + salt * .4, .06, 1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y * (1. - salt);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += max(vSurf.z, 0.) * diffuseColor.rgb * (.35 + 3. * uNight);');
  };
  m.customProgramCacheKey = () => 'dress2';
  return m;
}
