// What the walk-in shops are built from: the shell, worn painted surfaces, soft shadows under things,
// goods with painted fronts, and the winter street outside the windows. Everything made here goes with
// the room: textures, materials and geometry are all on the room's junk list.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LightGrid, roomLit } from './roomlight.js';

export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const canvasTex = (w, h, draw, wrap) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const write = (g, s, x, y, size, color, { wt = 700, font = 'guj', max, align = 'center' } = {}) => { g.font = `${wt} ${size}px ${font === 'guj' ? '"Hind Vadodara","Baloo Bhai 2",sans-serif' : font === 'script' ? '"Snell Roundhand","Brush Script MT",cursive' : 'Helvetica,Arial,sans-serif'}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y, max); };

// ----- surfaces ------------------------------------------------------------------------------------
const speck = (g, r, w, h, n, a, sz = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '30,20,10'},${a * (.4 + r())})`; g.fillRect(r() * w, r() * h, sz * (.5 + r()), sz * (.5 + r())); } };
const mottle = (g, r, w, h, n, a) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = 12 + r() * 60, f = g.createRadialGradient(x, y, 0, x, y, q), c = r() < .5 ? '255,250,240' : '40,30,20'; f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; for (const u of [-w, 0, w]) for (const v of [-h, 0, h]) { g.save(); g.translate(u, v); g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } } };
// name[:colour[:second colour]] -> metres per repeat, roughness, metalness, painter
const SURF = {
  paint: [2.4, .92, 0, (g, r, w, h, c = '#e8e2d6') => { g.fillStyle = c; g.fillRect(0, 0, w, h); mottle(g, r, w, h, 70, .035); speck(g, r, w, h, 2600, .045); }],
  gloss: [1.6, .34, 0, (g, r, w, h, c = '#f2f3f4') => { g.fillStyle = c; g.fillRect(0, 0, w, h); mottle(g, r, w, h, 40, .03); speck(g, r, w, h, 500, .05); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(60,50,40,${.04 + r() * .08})`; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - .5) * 46, y + (r() - .5) * 8); g.stroke(); } }],
  wood: [1.2, .48, 0, (g, r, w, h, c = '#a9784c') => { const col = new THREE.Color(c), hsl = {}; col.getHSL(hsl); const plank = h / 6; for (let p = 0; p < 6; p++) { let x = -r() * w * .7; while (x < w) { const l = w * (.45 + r() * .5); g.fillStyle = `#${col.setHSL(hsl.h + (r() - .5) * .016, hsl.s, hsl.l * (.86 + r() * .28)).getHexString()}`; g.fillRect(x, p * plank, l, plank); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(45,22,8,${.05 + r() * .17})`; g.lineWidth = .5 + r() * 1.6; const y = p * plank + r() * plank; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + (r() - .5) * 8, x + l * .7, y + (r() - .5) * 8, x + l, y); g.stroke(); } if (r() < .35) { g.fillStyle = 'rgba(50,26,10,.45)'; g.beginPath(); g.ellipse(x + r() * l, p * plank + r() * plank, 7, 3.5, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(20,10,4,.55)'; g.fillRect(x, p * plank, 2, plank); x += l; } g.fillStyle = 'rgba(20,10,4,.5)'; g.fillRect(0, p * plank, w, 1.6); } }],
  steel: [1, .33, .78, (g, r, w, h, c = '#b9bec2') => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '20,24,28'},${r() * .1})`; g.fillRect(r() * w - 60, r() * h, 40 + r() * 220, 1); } mottle(g, r, w, h, 20, .05); }],
  stone: [1, .24, .05, (g, r, w, h, c = '#e6e0d5') => { g.fillStyle = c; g.fillRect(0, 0, w, h); mottle(g, r, w, h, 60, .05); speck(g, r, w, h, 3200, .16, 2.4); }],
  fabric: [.6, .96, 0, (g, r, w, h, c = '#9c2b2b') => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(${(x + y) % 8 ? '255,255,255' : '0,0,0'},${.03 + r() * .07})`; g.fillRect(x, y, 3, 3); } mottle(g, r, w, h, 36, .07); }],
  // wall tiles, four to a repeat
  walltile: [1.2, .2, 0, (g, r, w, h, c = '#f1efe9', gr = '#c6c2b8') => { g.fillStyle = gr; g.fillRect(0, 0, w, h); const col = new THREE.Color(c), k = new THREE.Color(); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { g.fillStyle = `#${k.copy(col).offsetHSL(0, 0, (r() - .5) * .035).getHexString()}`; g.fillRect(i * w / 4 + (j % 2) * w / 8 + 2, j * h / 8 + 2, w / 4 - 4, h / 8 - 4); } speck(g, r, w, h, 500, .05); }],
  // old brickwork in running bond, every brick its own colour, mortar set back
  brick: [1.6, .9, 0, (g, r, w, h, c = '#8a4633', gr = '#a59a8c') => { g.fillStyle = gr; g.fillRect(0, 0, w, h); speck(g, r, w, h, 2600, .2); const col = new THREE.Color(c), k = new THREE.Color(), nx = 8, ny = 24; for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) { const x = (i + (j % 2) * .5) * w / nx + 2, y = j * h / ny + 2, bw = w / nx - 4.5, bh = h / ny - 4.5; g.fillStyle = `#${k.copy(col).offsetHSL((r() - .5) * .025, (r() - .5) * .16, (r() - .5) * .13).getHexString()}`; g.fillRect(x, y, bw, bh); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + bh - 1.5, bw, 2); g.fillStyle = 'rgba(255,240,220,.14)'; g.fillRect(x, y, bw, 1.5); for (let q = 0; q < 7; q++) { g.fillStyle = `rgba(${r() < .5 ? '30,15,8' : '230,190,160'},${.08 + r() * .16})`; g.fillRect(x + r() * bw, y + r() * bh, 1 + r() * 5, 1 + r() * 2.5); } } mottle(g, r, w, h, 40, .06); }],
  // cut marble: pale with soft grey veins, one slab to a repeat
  marble: [2.4, .12, 0, (g, r, w, h, c = '#e9e6e0', v = '#8f8a84') => { g.fillStyle = c; g.fillRect(0, 0, w, h); mottle(g, r, w, h, 60, .05); g.strokeStyle = v; for (let i = 0; i < 30; i++) { let x = r() * w, y = r() * h; const a = .5 + r() * .7; g.globalAlpha = .05 + r() * .2; g.lineWidth = .6 + r() * 2.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 16; k++) { x += Math.cos(a + (r() - .5) * 1.4) * 22; y += Math.sin(a + (r() - .5) * 1.4) * 22; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; g.fillStyle = 'rgba(70,66,60,.5)'; for (const u of [0, w / 2]) { g.fillRect(u, 0, 1.4, h); g.fillRect(0, u, w, 1.4); } }],
  // small two-coloured floor tiles
  checker: [.8, .22, 0, (g, r, w, h, c = '#b3261e', c2 = '#f0eadc') => { const col = [new THREE.Color(c), new THREE.Color(c2)], k = new THREE.Color(); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = `#${k.copy(col[(i + j) % 2]).offsetHSL(0, 0, (r() - .5) * .05).getHexString()}`; g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); } g.fillStyle = 'rgba(40,34,28,.55)'; for (let i = 0; i < 4; i++) { g.fillRect(i * w / 4, 0, 2, h); g.fillRect(0, i * h / 4, w, 2); } mottle(g, r, w, h, 26, .05); speck(g, r, w, h, 900, .08); }],
  // large porcelain floor tiles, two by two
  porcelain: [1.2, .34, 0, (g, r, w, h, c = '#8d7c6b', gr = '#4d443b') => { g.fillStyle = gr; g.fillRect(0, 0, w, h); const col = new THREE.Color(c), k = new THREE.Color(); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.save(); g.beginPath(); g.rect(i * w / 2 + 2.5, j * h / 2 + 2.5, w / 2 - 5, h / 2 - 5); g.clip(); g.fillStyle = `#${k.copy(col).offsetHSL(0, 0, (r() - .5) * .05).getHexString()}`; g.fillRect(0, 0, w, h); mottle(g, r, w, h, 26, .08); speck(g, r, w, h, 700, .1); g.restore(); } }],
  // ground and polished concrete with stone chips, saw cuts every 2.4 m
  terrazzo: [2.4, .2, .04, (g, r, w, h, c = '#bfbcb4') => { g.fillStyle = c; g.fillRect(0, 0, w, h); mottle(g, r, w, h, 80, .07); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#8a867e', '#e9e6de', '#6d685f', '#b0a693', '#d8d2c4'][i % 5]; g.globalAlpha = .35 + r() * .5; const x = r() * w, y = r() * h, q = 1 + r() * 3; g.fillRect(x, y, q, q * (.5 + r())); } g.globalAlpha = 1; g.fillStyle = 'rgba(60,55,48,.5)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }],
  // hotel and casino carpet: gold scrolls and dark medallions on a deep ground, woven
  carpet: [2.4, .97, 0, (g, r, w, h, c = '#5e1424', a = '#d59a35', b = '#1d2a55') => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.lineCap = 'round'; const at = (x, y, f) => { for (const u of [-w, 0, w]) for (const v of [-h, 0, h]) { g.save(); g.translate(x + u, y + v); f(); g.restore(); } }; for (const [x, y, k] of [[0, 0, 1], [w / 2, h / 2, 0]]) at(x, y, () => { g.fillStyle = b; g.beginPath(); for (let i = 0; i <= 64; i++) { const t = i / 64 * 6.2832, R = 92 + 16 * Math.cos(t * 8); g.lineTo(Math.cos(t) * R, Math.sin(t) * R); } g.fill(); g.strokeStyle = a; g.lineWidth = 6; g.stroke(); for (let i = 0; i < 8; i++) { g.rotate(.7854); g.fillStyle = i % 2 ? a : '#a8323c'; g.beginPath(); g.ellipse(0, 46, 12, 30, 0, 0, 7); g.fill(); } g.fillStyle = k ? a : '#e6cf9a'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); }); for (const [x, y, q] of [[w / 2, 0, 1], [0, h / 2, -1]]) at(x, y, () => { g.strokeStyle = a; for (let i = 0; i < 4; i++) { g.rotate(1.5708); g.lineWidth = 8; g.beginPath(); g.moveTo(8, 0); g.bezierCurveTo(50, q * 60, 118, q * 34, 100, q * -14); g.bezierCurveTo(86, q * -42, 56, q * -20, 72, q * 2); g.stroke(); } g.fillStyle = '#a8323c'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); }); for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(0, y, w, 1); } speck(g, r, w, h, 4200, .09); }],
  // sheet vinyl tiles, two by two, the grain turned from one to the next
  vinyl: [1.2, .17, 0, (g, r, w, h, c = '#dfe3e2') => { g.fillStyle = c; g.fillRect(0, 0, w, h); mottle(g, r, w, h, 40, .03); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) for (let n = 0; n < 380; n++) { g.fillStyle = `rgba(${n % 2 ? '120,135,135' : '255,255,255'},${.1 + r() * .22})`; const x = i * w / 2 + r() * (w / 2 - 14), y = j * h / 2 + r() * (h / 2 - 14), a = 3 + r() * 11; (i + j) % 2 ? g.fillRect(x, y, a, 1.4) : g.fillRect(x, y, 1.4, a); } g.fillStyle = 'rgba(95,105,105,.35)'; for (const u of [0, w / 2]) { g.fillRect(u, 0, 1.4, h); g.fillRect(0, u, w, 1.4); } }],
  // suspended ceiling: two by two tiles in a painted metal grid
  ceiltile: [1.2, .96, 0, (g, r, w, h, c = '#e9e8e3') => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, r, w, h, 5200, .13, 2.2); mottle(g, r, w, h, 24, .025); for (const u of [0, w / 2]) { g.fillStyle = '#b9bab6'; g.fillRect(u - 4, 0, 8, h); g.fillRect(0, u - 4, w, 8); g.fillStyle = '#fbfbf8'; g.fillRect(u - 2, 0, 4, h); g.fillRect(0, u - 2, w, 4); } }],
  // corrugated steel roof deck seen from below
  deck: [1.2, .7, .35, (g, r, w, h, c = '#5b6064') => { for (let x = 0; x < w; x++) { const s = Math.sin(x / w * Math.PI * 12); g.fillStyle = `#${new THREE.Color(c).offsetHSL(0, 0, s > .3 ? .07 : s < -.3 ? -.07 : 0).getHexString()}`; g.fillRect(x, 0, 1, h); } mottle(g, r, w, h, 26, .07); }],
  card: [1, .85, 0, (g, r, w, h, c = '#b78c58') => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, r, w, h, 2400, .09); for (let y = 0; y < h; y += 9) { g.fillStyle = 'rgba(60,35,10,.07)'; g.fillRect(0, y, w, 3); } }],
};

// ----- goods: one painted sheet, 8 by 8, every front a product ------------------------------------
const FRONTS = [];
const front = (name, draw) => FRONTS.push([name, draw]);
const band = (g, c, y, h) => { g.fillStyle = c; g.fillRect(0, y, 128, h); };
const dot = (g, c, x, y, rx, ry = rx) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
// cereal and cracker cartons
[['#d8322a', 'ફ્લેક્સ', '#ffd34d'], ['#1f63b5', 'OATS', '#ffffff'], ['#f2b81f', 'ખાખરા', '#7a2a10'], ['#2f8b4a', 'MUESLI', '#f6f0d8'], ['#7a2f8c', 'CRUNCH', '#ffe27a'], ['#e66a1f', 'પૌઆ', '#ffffff']].forEach(([c, t, k], i) => front('cereal' + i, (g, r) => { band(g, c, 0, 128); band(g, 'rgba(0,0,0,.18)', 92, 36); write(g, t, 64, 26, 30, k, { max: 116 }); dot(g, '#f4efe2', 64, 82, 42, 26); dot(g, '#d9b060', 64, 76, 34, 17); for (let j = 0; j < 40; j++) dot(g, ['#e9c479', '#b98234', '#f2d79a', '#c0392b'][j % (i % 2 ? 3 : 4)], 36 + r() * 56, 64 + r() * 22, 4, 3); write(g, 'NET 450 g', 64, 118, 11, k, { font: 'sans' }); }));
// tins
[['#b8231c', 'ટમેટા', '#e8412c'], ['#1d6b3a', 'PEAS', '#8fc44a'], ['#e0a514', 'CORN', '#f6d54c'], ['#263a7a', 'ચણા', '#d6b276'], ['#7c3b16', 'BEANS', '#a0522d'], ['#f0ece2', 'નાળિયેર', '#b9d7a8']].forEach(([c, t, k], i) => front('can' + i, g => { band(g, '#b9bdc0', 0, 128); band(g, c, 12, 104); for (const u of [32, 96]) { dot(g, k, u, 80, 22); dot(g, 'rgba(255,255,255,.35)', u - 6, 74, 7); write(g, t, u, 40, 17, c === '#f0ece2' ? '#27432a' : '#fff', { max: 58 }); } band(g, 'rgba(255,255,255,.55)', 106, 5); }));
// bottles, drawn top to bottom: cap, neck, shoulder, label, foot
[['#3a170b', '#c8102e', 'COLA', '#c8102e'], ['#f08a12', '#ef6c00', 'નારંગી', '#1f7a3a'], ['#c9dd58', '#2f8b4a', 'LIMBU', '#2f8b4a'], ['#cfe6f2', '#1f63b5', 'પાણી', '#1f63b5'], ['#f4f2ea', '#2a62c0', 'દૂધ', '#2a62c0'], ['#e3b32a', '#caa21b', 'તેલ', '#b8231c'], ['#7d2a5b', '#3d1030', 'જાંબુ', '#3d1030']].forEach(([liq, lab, t, cap], i) => front('bottle' + i, g => { band(g, liq, 0, 128); band(g, cap, 0, 11); band(g, 'rgba(255,255,255,.18)', 11, 36); band(g, lab, 62, 36); for (const u of [32, 96]) write(g, t, u, 80, 17, '#fff', { max: 56 }); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(12, 12, 6, 114); g.fillRect(76, 12, 6, 114); }));
// crisp bags
[['#f2c418', 'કેચપ', '#c8102e'], ['#c8102e', 'MASALA', '#ffd34d'], ['#1f7a3a', 'DILL', '#ffffff'], ['#24408e', 'SALT', '#ffffff'], ['#e2641b', 'ગાંઠિયા', '#fff4cf'], ['#5b2a7a', 'BBQ', '#ffd34d']].forEach(([c, t, k], i) => front('bag' + i, (g, r) => { band(g, c, 0, 128); band(g, '#d9dde0', 0, 9); band(g, '#d9dde0', 119, 9); write(g, t, 64, 38, 28, k, { max: 112 }); for (let j = 0; j < 9; j++) { dot(g, '#e8b84a', 34 + r() * 60, 68 + r() * 38, 17, 11); dot(g, '#f6d27a', 34 + r() * 60, 68 + r() * 38, 11, 7); } }));
// jars
[['#8b1a2b', 'જામ'], ['#6f7d1c', 'અથાણું'], ['#b06a1f', 'PEANUT']].forEach(([c, t], i) => front('jar' + i, g => { band(g, c, 0, 128); band(g, '#c7a23a', 0, 18); band(g, '#f5efe0', 52, 46); for (const u of [32, 96]) write(g, t, u, 75, 16, '#5a1d10', { max: 58 }); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(14, 20, 8, 104); }));
// chemist's cartons: white, a colour block and a few ruled lines
['#c8102e', '#0f7c8c', '#2a62c0', '#e08a14', '#5b8f2a', '#7a2f8c', '#d6336c', '#1b2a4a'].forEach((c, i) => front('med' + i, g => { band(g, '#f7f8f8', 0, 128); band(g, c, i % 2 ? 0 : 76, 46); write(g, ['શરદી', 'PAIN', 'VIT D', 'ખાંસી', 'ALOE', 'SLEEP', 'BABY', 'CARE'][i], 64, i % 2 ? 23 : 99, 24, '#fff', { max: 116 }); g.fillStyle = '#8b9499'; for (let j = 0; j < 4; j++) g.fillRect(14, (i % 2 ? 62 : 16) + j * 13, 60 + (j * 37 + i * 11) % 46, 5); dot(g, c, 108, i % 2 ? 108 : 22, 9); }));
[['#f4f5f6', '#c8102e'], ['#8a4a14', '#f2e2c0'], ['#1f63b5', '#ffffff']].forEach(([c, l], i) => front('pill' + i, g => { band(g, c, 0, 128); band(g, '#f4f4f2', 0, 22); band(g, l, 46, 60); g.fillStyle = 'rgba(40,40,40,.55)'; for (let j = 0; j < 3; j++) for (const u of [10, 74]) g.fillRect(u, 58 + j * 14, 42, 6); }));
[['#e8a6c0', 'SHAMPOO'], ['#8fd0c8', 'LOTION'], ['#f4e3b0', 'તેલ'], ['#30343c', 'MEN']].forEach(([c, t], i) => front('lotion' + i, g => { band(g, c, 0, 128); band(g, i === 3 ? '#c9ced2' : '#f6f3ee', 0, 14); for (const u of [32, 96]) { write(g, t, u, 70, 12, i === 3 ? '#fff' : '#333', { font: t === 'તેલ' ? 'guj' : 'sans', max: 56 }); dot(g, 'rgba(255,255,255,.55)', u, 98, 15, 11); } g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(12, 16, 7, 108); }));
// fruit, vegetables and baking: skins, not labels
const skin = (name, c, spots, n = 420, extra) => front(name, (g, r) => { band(g, c, 0, 128); mottle(g, r, 128, 128, 14, .16); for (let i = 0; i < n; i++) dot(g, spots[i % spots.length], r() * 128, r() * 128, .6 + r() * 1.8); extra?.(g, r); });
skin('apple', '#b5231f', ['#e0a93a', '#7c1210', '#d8473a']);
skin('greenapple', '#86b62e', ['#d8e070', '#5f8a1c']);
skin('orange', '#ee8a14', ['#d96f06', '#ffb04a'], 900);
skin('tomato', '#cf3318', ['#e9572f', '#a21f0c'], 200);
skin('potato', '#b08a55', ['#7a5a34', '#c9a772'], 500);
skin('onion', '#9c4a62', ['#c67a8c', '#6d2b41'], 200, g => { for (let x = 4; x < 128; x += 9) { g.fillStyle = 'rgba(240,215,220,.3)'; g.fillRect(x, 0, 1.6, 128); } });
skin('banana', '#e8c531', ['#8a6a14', '#f6de6a'], 160, g => { band(g, '#6f7a1e', 0, 12); band(g, '#4a3a10', 116, 12); });
skin('leaf', '#4f8a2c', ['#8cc04c', '#2f5e18'], 300, (g, r) => { for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(205,232,160,.55)'; g.lineWidth = 2; const x = r() * 128, y = r() * 128; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 14, x + 20, y - 18); g.stroke(); } });
skin('crust', '#b8721f', ['#8a4a10', '#e0a24a', '#f0c272'], 380);
skin('choc', '#4a2312', ['#2a1208', '#7a4024'], 120);
const sprinkles = (g, r) => { for (let i = 0; i < 150; i++) { g.save(); g.translate(r() * 128, r() * 128); g.rotate(r() * 6); g.fillStyle = ['#ffffff', '#f2c418', '#2a8fd0', '#e2452f', '#3fae4a'][i % 5]; g.fillRect(-5, -1.5, 10, 3); g.restore(); } };
skin('pink', '#ef8fae', ['#f7b7cb', '#e56f95'], 60, sprinkles);
skin('vanilla', '#f2e6c8', ['#fff6df', '#dfcb9a'], 60, sprinkles);
skin('maple', '#c8892f', ['#e6ae52', '#a86a18'], 120);
skin('sugar', '#d9a35c', ['#fff6e2', '#ffffff', '#c98a3c'], 800);
skin('berry', '#c89048', ['#8a5a20', '#e8b870'], 200, (g, r) => { for (let i = 0; i < 46; i++) dot(g, '#32205c', r() * 128, r() * 128, 3 + r() * 4); });
skin('seeds', '#c08030', ['#8a4a10', '#e0a24a'], 120, (g, r) => { for (let i = 0; i < 260; i++) dot(g, '#f6ecd0', r() * 128, r() * 128, 2.6, 1.3); });
front('cup', g => { band(g, '#b3141f', 0, 128); band(g, '#f4f1ea', 0, 16); band(g, '#3a2418', 16, 3); for (const u of [32, 96]) { write(g, 'Tim Hortons', u, 66, 20, '#fff', { font: 'script', max: 60 }); dot(g, '#f7e6c4', u, 92, 7, 9); } });
front('cupwhite', g => { band(g, '#f4f1ea', 0, 128); band(g, '#2a2a2a', 0, 14); band(g, '#b98a4a', 52, 44); });
front('milkcarton', g => { band(g, '#f4f6f8', 0, 128); band(g, '#2a62c0', 0, 26); band(g, '#2a62c0', 92, 36); write(g, 'દૂધ 2%', 64, 60, 28, '#1b3f86'); });
front('yogurt', g => { band(g, '#f7f4ee', 0, 128); band(g, '#c9457a', 30, 62); for (const u of [32, 96]) write(g, 'દહીં', u, 61, 22, '#fff'); });
front('mag', (g, r) => { band(g, '#d9463c', 0, 128); band(g, '#f4efe4', 6, 26); write(g, 'રેજાઈના', 64, 19, 22, '#1b2a4a'); dot(g, '#e6b98a', 64, 72, 22, 28); dot(g, '#2a1a14', 64, 52, 24, 14); for (let j = 0; j < 3; j++) { g.fillStyle = '#fff'; g.fillRect(8, 98 + j * 9, 50 + r() * 60, 4); } });
front('tray', g => { band(g, '#20222a', 0, 128); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) dot(g, ['#c8102e', '#e56f95', '#8c2f4a', '#f08a5a'][(i + j) % 4], 16 + i * 24, 20 + j * 30, 9); });
[['#ffffff', '#1a1a1a'], ['#ffe14a', '#c8102e'], ['#ffffff', '#c8102e']].forEach(([c, k], i) => front('tag' + i, (g, r) => { band(g, '#e9ebec', 0, 128); g.fillStyle = c; g.fillRect(6, 10, 116, 108); write(g, `${2 + (r() * 7 | 0)}.${['49', '99', '79'][i]}`, 64, 60, 54, k, { font: 'sans', wt: 800, max: 108 }); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(16, 96, 60, 7); }));
// household and paper goods, deep and wide packs
[['#2f7fc1', 'WASH', '#ffffff'], ['#e0522a', 'POWER', '#ffe14a'], ['#4aa564', 'ECO', '#ffffff'], ['#7e57a8', 'SOFT', '#ffffff']].forEach(([c, t, k], i) => front('house' + i, (g, r) => { const q = g.createLinearGradient(0, 0, 128, 128); q.addColorStop(0, c); q.addColorStop(1, '#0d1b33'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); for (let j = 0; j < 12; j++) dot(g, `rgba(255,255,255,${.08 + r() * .18})`, r() * 128, r() * 128, 4 + r() * 12); g.save(); g.translate(64, 56); g.rotate(-.12); g.fillStyle = k; g.fillRect(-56, -20, 112, 40); write(g, t, 0, 2, 32, c, { font: 'sans', wt: 900, max: 104 }); g.restore(); write(g, 'કપડાં માટે', 64, 104, 17, '#fff'); }));
front('roll', g => { band(g, '#f5f7f9', 0, 128); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { dot(g, '#e4e8ec', 22 + i * 42, 34 + j * 60, 19, 26); dot(g, '#ffffff', 20 + i * 42, 31 + j * 60, 14, 21); } g.fillStyle = 'rgba(42,98,192,.88)'; g.fillRect(0, 48, 128, 32); write(g, 'નરમ · 12', 64, 65, 24, '#fff'); });
[['#c8102e', 'COLA'], ['#1f7a3a', 'GINGER'], ['#e8890c', 'ORANGE']].forEach(([c, t], i) => front('case' + i, (g, r) => { band(g, c, 0, 128); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(0, 90); g.bezierCurveTo(40, 40, 80, 120, 128, 50); g.lineTo(128, 80); g.bezierCurveTo(80, 150, 40, 70, 0, 118); g.fill(); write(g, t, 64, 48, 34, '#fff', { font: 'sans', wt: 900, max: 112 }); write(g, '12 × 355 mL', 64, 112, 14, '#fff', { font: 'sans' }); }));
[['#d9b27c', 'ઘઉં'], ['#f3ead6', 'BREAD'], ['#9c6a35', 'MULTI']].forEach(([c, t], i) => front('bread' + i, (g, r) => { band(g, c, 0, 128); for (let j = 0; j < 70; j++) dot(g, `rgba(120,72,24,${.08 + r() * .15})`, r() * 128, r() * 128, 2 + r() * 7); g.fillStyle = ['#2a62c0', '#c8102e', '#2f6b3a'][i]; g.fillRect(0, 40, 128, 44); write(g, t, 64, 64, 32, '#fff'); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(34, 0); g.lineTo(18, 128); g.lineTo(4, 128); g.fill(); }));
skin('lemon', '#efd02c', ['#d6ac12', '#fbe978'], 700); skin('lime', '#5f9a22', ['#87bd45', '#406e12'], 500); skin('carrot', '#e3751a', ['#b9540b', '#f59a45'], 220); skin('pepper', '#c81f17', ['#e8503f', '#8d0f0c'], 40, g => { dot(g, 'rgba(255,255,255,.5)', 40, 40, 9, 22); }); skin('eggplant', '#33173e', ['#5a2f6b', '#1d0b26'], 40, g => { dot(g, 'rgba(255,255,255,.35)', 40, 46, 6, 26); }); skin('cabbage', '#a8c67a', ['#d6e6b0', '#7ea04e'], 200, (g, r) => { for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(240,248,220,.7)'; g.lineWidth = 1.5; const x = r() * 128; g.beginPath(); g.moveTo(64, 128); g.quadraticCurveTo(x, 70, x, r() * 40); g.stroke(); } });
// cosmetics: glossy dark and pale packs with one line of type
[['#15151a', '#d9b36c', 'NOIR'], ['#f3dfe0', '#b0525f', 'ROSE'], ['#e9e4da', '#5a5148', 'AURA'], ['#8c1f3a', '#f3d9b0', 'રાતરાણી'], ['#27414e', '#dfe9ea', 'MER']].forEach(([c, k, t], i) => front('glam' + i, g => { const q = g.createLinearGradient(0, 0, 128, 0); q.addColorStop(0, 'rgba(0,0,0,.35)'); q.addColorStop(.35, 'rgba(255,255,255,.3)'); q.addColorStop(.6, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,.35)'); band(g, c, 0, 128); band(g, k, 0, 16); for (const u of [32, 96]) { write(g, t, u, 70, 17, k, { font: i === 3 ? 'guj' : 'sans', wt: 500, max: 54 }); g.fillStyle = k; g.fillRect(u - 14, 84, 28, 1.5); } g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
['#b3122c', '#d8486a', '#8e2f3e', '#e58a72', '#5e1a2c', '#c96f86'].forEach((c, i) => front('stick' + i, g => { band(g, '#17171b', 0, 128); band(g, '#caa45a', 44, 8); band(g, c, 0, 44); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(24, 0, 10, 128); g.fillRect(88, 0, 10, 128); }));
// what an Indian corner shop sells: printed sacks, clear packets of spice, sweets; and a butcher's or fishmonger's slab
[['#f3ead2', 'લોટ', '#b8231c', 'CHAKKI ATTA'], ['#efe9dc', 'ચોખા', '#1d6b3a', 'BASMATI'], ['#e9dfc4', 'તુવેર દાળ', '#24408e', 'TOOR DAL'], ['#f4efe6', 'ખાંડ', '#7a2f8c', 'SUGAR']].forEach(([c, t, k, e], i) => front('sack' + i, (g, r) => { band(g, c, 0, 128); for (let y = 0; y < 128; y += 3) { g.fillStyle = 'rgba(90,70,40,.07)'; g.fillRect(0, y, 128, 1); } band(g, k, 10, 9); band(g, k, 108, 9); dot(g, k, 64, 56, 40, 27); write(g, t, 64, 57, 30, '#fff', { max: 70 }); write(g, e, 64, 96, 15, k, { max: 110 }); }));
[['#d99a12', 'હળદર'], ['#b3200f', 'મરચું'], ['#8a6a2c', 'ધાણાજીરું'], ['#5a3318', 'ગરમ મસાલો'], ['#2d2620', 'રાઈ'], ['#c9ab5a', 'મેથી'], ['#d9742a', 'મસૂર'], ['#7d9a3e', 'મગ']].forEach(([c, t], i) => front('spice' + i, (g, r) => { band(g, c, 0, 128); for (let j = 0; j < 500; j++) dot(g, r() < .5 ? 'rgba(255,240,200,.2)' : 'rgba(30,10,0,.2)', r() * 128, r() * 128, .8 + r() * 1.8); band(g, '#f2ede0', 0, 20); band(g, '#f7f2e4', 50, 34); write(g, t, 64, 67, 24, '#3a1c0c', { max: 112 }); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(14, 20, 9, 108); }));
skin('besan', '#e2a22a', ['#f3c662', '#b9771a'], 500); skin('pista', '#93b04a', ['#c4d489', '#5f7d28'], 500); skin('kaju', '#ece2cc', ['#ffffff', '#cfc3a6'], 300); skin('jalebi', '#e8780f', ['#ffb04a', '#b9500a'], 200); skin('meat', '#a3282a', ['#d98a80', '#7a1518', '#f0d6cc'], 260); skin('fish', '#aab4ba', ['#e3e9ec', '#6d7a84'], 700); skin('marigold', '#f08c0e', ['#ffc02e', '#c95c04'], 900);
const DRAW = new Map(FRONTS);
export const newFront = (name, draw) => DRAW.set(name, draw); // a room may bring its own printed fronts

// shapes are one unit high and wide, centred; their uv covers one front
const inCell = (g, n) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (.03 + Math.min(1, Math.max(0, a.getX(i))) * .94) / n, (.03 + Math.min(1, Math.max(0, a.getY(i))) * .94) / n); return g; };
const byHeight = g => { const a = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < a.count; i++) a.setY(i, Math.abs(n.getY(i)) > .98 ? .97 : p.getY(i) + .5); return g; };
let less = 1; // fewer sides to every goods shape on Low
const lathe = (pts, n = 12) => byHeight(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y - .5)), Math.max(6, Math.round(n * less))));
const lumpy = (g, k, seed) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = 1 + k * Math.sin(v.x * 13 + seed) * Math.sin(v.y * 11 + seed * 2) * Math.sin(v.z * 17); p.setXYZ(i, v.x * q, v.y * q, v.z * q); } g.computeVertexNormals(); return g; };
const SHAPES = {
  box: () => { const g = new THREE.BoxGeometry(1, 1, 1), a = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < a.count; i++) if (n.getY(i) > .5) a.setXY(i, .02 + a.getX(i) * .1, .96); return g; },
  can: () => lathe([[.5, .0], [.47, .05], [.47, .95], [.5, .98], [.45, .985], [0, .97]], 12),
  bottle: () => lathe([[.45, 0], [.5, .05], [.5, .58], [.44, .68], [.19, .83], [.18, .9], [.23, .91], [.23, 1], [0, 1]], 10),
  wine: () => lathe([[.46, 0], [.5, .02], [.5, .56], [.45, .64], [.2, .74], [.17, .8], [.17, .93], [.21, .94], [.21, .99], [0, 1]], 10),
  jar: () => lathe([[.46, 0], [.5, .06], [.5, .74], [.42, .82], [.44, .84], [.44, 1], [0, 1]], 11),
  cup: () => lathe([[0, 0], [.34, 0], [.46, .84], [.52, .85], [.52, .89], [.46, .9], [.4, .99], [0, .97]], 14),
  muffin: () => lathe([[0, 0], [.3, 0], [.4, .44], [.5, .52], [.47, .72], [.33, .9], [0, 1]], 11),
  pouch: () => { const g = new THREE.BoxGeometry(1, 1, 1, less < 1 ? 3 : 4, less < 1 ? 4 : 6, 1), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), t = Math.abs(y) * 2, puff = Math.sqrt(Math.max(.04, 1 - t * t * t * t)) * (1 - x * x * 1.4); p.setXYZ(i, x * (1 - (1 - puff) * .07), y, p.getZ(i) * puff); uv.setXY(i, x + .5, y + .5); } g.computeVertexNormals(); return g; },
  ball: () => { const g = new THREE.SphereGeometry(.5, less < 1 ? 8 : 11, less < 1 ? 6 : 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)); if (r < .16) p.setY(i, y - Math.sign(y) * (.16 - r) * .45); } g.computeVertexNormals(); return g; },
  donut: () => new THREE.TorusGeometry(.33, .17, 8, 16).rotateX(Math.PI / 2),
  icing: () => new THREE.TorusGeometry(.33, .174, 6, 16).rotateX(Math.PI / 2).scale(1, .62, 1),
  loaf: () => { const g = new RoundedBoxGeometry(1, 1, 1, 3, .3), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + .14 * Math.cos(p.getX(i) * 2.6) * Math.cos(p.getZ(i) * 1.6) - .07); g.computeVertexNormals(); return g; },
  banana: () => { const out = []; for (let k = 0; k < 4; k++) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.5, .12, 0), new THREE.Vector3(0, -.34, (k - 1.5) * .12), new THREE.Vector3(.5, .14, (k - 1.5) * .3)), g = new THREE.TubeGeometry(c, 8, .085, 6, false), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = uv.getX(i), q = Math.min(1, .35 + Math.sin(t * Math.PI) * .9), at = c.getPointAt(t); p.setXYZ(i, at.x + (p.getX(i) - at.x) * q, at.y + (p.getY(i) - at.y) * q, at.z + (p.getZ(i) - at.z) * q); uv.setXY(i, uv.getY(i), t); } out.push(g); } return mergeGeometries(out); },
  long: () => lathe([[0, 0], [.2, .03], [.42, .2], [.5, .55], [.44, .85], [.2, .98], [0, 1]], 9),
  bell: () => lumpy(lathe([[0, .06], [.3, 0], [.42, .2], [.5, .62], [.4, .88], [.12, .92], [.06, 1], [0, 1]], 12), .05, 2.2),
  tube: () => lathe([[0, 0], [.5, 0], [.5, .36], [.42, .37], [.42, 1], [0, 1]], 9),
  leaf: () => lumpy(new THREE.IcosahedronGeometry(.5, less < 1 ? 1 : 2), .22, 1.7),
  spud: () => lumpy(new THREE.IcosahedronGeometry(.5, 1), .1, 4.1),
};
const goodsMat = map => { const m = new THREE.MeshStandardMaterial({ map, roughness: .46 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv += cell;'); }; m.customProgramCacheKey = () => 'shop-goods'; return roomLit(m); };
const shadowMat = map => new THREE.MeshBasicMaterial({ color: '#0c0805', map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const softTex = () => canvasTex(128, 128, (g) => { for (let i = 0; i < 28; i++) { const q = i * 1.45; g.fillStyle = 'rgba(255,255,255,.085)'; g.beginPath(); g.roundRect ? g.roundRect(q, q, 128 - q * 2, 128 - q * 2, Math.max(2, 34 - q * .6)) : g.rect(q, q, 128 - q * 2, 128 - q * 2); g.fill(); } });

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), S = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

export class RoomKit {
  constructor(I, seed = 1) { this.I = I; I.kit = this; this.few = I.few; this.r = rng(seed * 977 + 5); this.parts = new Map(); this.items = new Map(); this.shad = []; this.mats = new Map(); this.sheet = new Map(); this.tubes = []; this.mirrors = new Map(); }
  keep(...x) { this.I.junk.push(...x); return x[0]; }
  // a texture goes up to the graphics chip when it is made, not all together on the first frame
  up(t) { this.I.G.r.initTexture?.(t); return this.keep(t); }
  mesh(geo, mat, cast, receive = true) { const q = new THREE.Mesh(geo, mat); q.castShadow = !!cast; q.receiveShadow = receive; this.I.g.add(q); this.keep(geo); return q; }
  mat(name) {
    let m = this.mats.get(name); if (m) return m; const [k, ...c] = name.split(':'), [, rough, metal, draw] = SURF[k], px = this.few ? 256 : 512, map = this.up(canvasTex(px, px, (g, w, h) => { g.scale(w / 512, h / 512); draw(g, rng(name.length * 131 + name.charCodeAt(name.length - 1)), 512, 512, ...c); }, true));
    m = this.keep(roomLit(new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: metal }))); this.mats.set(name, m); return m;
  }
  // any geometry, textured by the metre so that every surface has the same grain
  put(geo, name, x, y, z, ry = 0, rx = 0, rz = 0, still) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), ONE));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, s = SURF[name.split(':')[0]][0];
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s); else if (ax > az) uv.setXY(i, p.getZ(i) / s, p.getY(i) / s); else uv.setXY(i, p.getX(i) / s, p.getY(i) / s); }
    const key = name + (still ? '|0' : '|1'); (this.parts.get(key) || this.parts.set(key, []).get(key)).push(g); return g;
  }
  // y is the underside; r rounds the edges
  box(w, h, d, name, x, y, z, ry = 0, r = .012) { this.grid?.block(w, h, d, x, y, z, ry); this.put(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), name, x, y + h / 2, z, ry); }
  rod(r, h, name, x, y, z, r2 = r, n = 10) { this.put(new THREE.CylinderGeometry(r2, r, h, n), name, x, y + h / 2, z); }
  shadow(x, z, w, d, ry = 0, y = .006) { this.shad.push([x, y, z, w + .28, d + .28, ry]); }
  // a product standing on y: shape, front, size
  goods(shape, cell, x, y, z, w, h = w, d = w, ry = 0, rx = 0, rz = 0) { let c = this.sheet.get(cell); if (c === undefined) { if (!DRAW.has(cell)) throw Error('no such front: ' + cell); this.sheet.set(cell, c = this.sheet.size); } (this.items.get(shape) || this.items.set(shape, []).get(shape)).push([x, y + h / 2, z, w, h, d, c, ry, rx, rz]); }
  // collision for a fixture, with its shadow
  solid(x, z, w, d, ry = 0) { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), a = c > s ? w : d, b = c > s ? d : w; this.I.hard(x, z, a, b); this.shadow(x, z, a, b); }
  // a lamp that lights the room (see roomlight.js): down 1 is a ceiling panel, 0 a bare bulb
  light(x, y, z, color, i, down = 1, n) { this.grid.lamp(x, y, z, color, i, down, n); }
  // a strip or panel lamp in the ceiling: the fitting, its light and its picture in the polished floor
  tube(x, y, z, w, d, color = '#fff6ea', i = 3, glow = 1.7) {
    const I = this.I; I.box(w, .03, d, I.mat(color, 1, 0, glow), x, y - .03, z, 0, 0); this.tubes.push([x, z, w, d, color]);
    const n = Math.max(1, Math.round(Math.max(w, d) / 1.6)); for (let k = 0; k < n; k++) { const u = (k + .5) / n - .5; this.light(x + (w > d ? u * w : 0), y - .06, z + (w > d ? 0 : u * d), color, i / n); }
  }
  // a small round downlight sunk in the ceiling
  pot(x, y, z, color = '#ffe7c2', i = 1, down = 1) { const I = this.I; I.put(new THREE.CylinderGeometry(.095, .095, .02, 16), I.mat('#efece4', .5), x, y - .01, z); I.put(new THREE.CylinderGeometry(.065, .065, .012, 16), I.mat(color, 1, 0, 2.2), x, y - .024, z); this.tubes.push([x, z, .16, .16, color]); this.light(x, y - .06, z, color, i, down); }
  // a mirror; mirrors() puts the picture in once the room stands
  mirror(w, h, x, y, z, ry, near) { const I = this.I; this.mirrorMat ||= this.keep(new THREE.MeshBasicMaterial({ color: '#7d8488', map: this.up(canvasTex(4, 4, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); })) })); const g = this.keep(new THREE.PlaneGeometry(w, h)), q = new THREE.Mesh(g, this.mirrorMat); q.position.set(x, y, z); q.rotation.y = ry; I.g.add(q); const k = ry.toFixed(1), M = this.mirrors.get(k) || this.mirrors.set(k, { x, y, z: near ? z + Math.cos(ry) * .12 : 0, ry, wide: near ? 84 : 60, list: [] }).get(k); M.list.push([q, near ? 0 : Math.sin(ry) ? z * -Math.sin(ry) : x, w, h]); }
  // many little lit screens as one mesh
  screens(list, mt) { this.lit = [list, roomLit(mt)]; }
  // floor, walls, ceiling and the way out, which is always in the south wall
  shell({ w, d, h, floor, walls, ceil, base = '#3b342e', leave, open }) {
    const I = this.I; Object.assign(I, { w, d, h }); this.grid = new LightGrid(w, h, d, Math.max(this.few ? .32 : .22, Math.cbrt(w * h * d / (this.few ? 14000 : 60000))));
    this.put(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floor, 0, 0, 0, 0, 0, 0, true);
    for (const [x, z, l, ry, k] of [[0, -d / 2, w, 0, 'n'], [0, d / 2, w, Math.PI, 's'], [-w / 2, 0, d, Math.PI / 2, 'w'], [w / 2, 0, d, -Math.PI / 2, 'e']]) {
      if (k === 's' && open) continue;
      this.put(new THREE.PlaneGeometry(l, h), walls[k] || walls.all, x, h / 2, z, ry, 0, 0, true);
      I.box(l, .12, .024, I.mat(base, .6), x + Math.sin(ry) * .012, 0, z + Math.cos(ry) * .012, ry, 0);
      this.shadow(x, z, k === 'n' || k === 's' ? l : .5, k === 'n' || k === 's' ? .5 : l);
    }
    this.southWall = walls.s || walls.all;
    if (ceil) this.put(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), ceil, 0, h, 0, 0, 0, 0, true);
    const e = OXZ(I), a = e.x - w / 2, b = e.x + w / 2, q = e.z - d / 2, r = e.z + d / 2; for (const s of [[a, q, a, r], [a, r, b, r], [b, r, b, q], [b, q, a, q]]) I.seg.push(I.G.walls.add(...s, 9));
    I.spot(0, d / 2 - .7, 1.15, 'E', { gu: 'બહાર જાવ', en: 'Leave' }, leave || (() => I.G.leave()));
  }
  // the shop front from inside: real openings, the street you came from beyond the glass, the doors and the soaked mat.
  // panes: [centre, width] of each window; the door is in the middle.
  storefront({ frame = '#3c4146', sill = .45, top = 2.75, door = 1.9, panes, mat = '#33302d' } = {}) {
    const I = this.I, { w, d, h, night } = I, z = d / 2, F = I.mat(frame, .35, .6), W = this.southWall, span = (w - door) / 2 - .75; panes ||= [[-(door / 2 + .4 + span / 2), span], [door / 2 + .4 + span / 2, span]];
    const holes = [...panes.map(([x, l]) => [x - l / 2, x + l / 2, sill, top]), [-door / 2, door / 2, 0, top]].sort((a, b) => a[0] - b[0]); let at = -w / 2;
    for (const [a, b, lo, hi] of [...holes, [w / 2, w / 2, 0, h]]) { if (a > at) this.box(a - at, h, .2, W, (a + at) / 2, 0, z + .1, 0, 0); if (b > a) { if (lo) this.box(b - a, lo, .2, W, (a + b) / 2, 0, z + .1, 0, 0); this.box(b - a, h - hi, .2, W, (a + b) / 2, hi, z + .1, 0, 0); } at = b; }
    // what lies outside, far enough behind the glass to move against it
    const out = I.view, D = 8.5, tall = 2 * D * Math.tan((out ? out.fov : 62) * Math.PI / 360), wide = tall * (out ? out.aspect : 2.6), map = out ? new THREE.CanvasTexture(out.canvas) : canvasTex(1024, 384, (g, a, b) => street(g, this.r, a, b, night)); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.MirroredRepeatWrapping; this.up(map);
    const n = Math.max(1, Math.ceil(24 / wide)), pl = new THREE.PlaneGeometry(wide * n, tall), uv = pl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) - .5) * n + .5); const mt = this.keep(new THREE.MeshBasicMaterial({ map })); mt.color.setScalar(night ? 1 : 1.25); const far = new THREE.Mesh(pl, mt); far.position.set(0, 1.6, z + D); far.rotation.y = Math.PI; I.g.add(far); this.keep(pl);
    for (const [x, l] of panes) {
      const n = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i <= n; i++) I.box(.055, top - sill, .09, F, x - l / 2 + i * l / n, sill, z + .06, 0, 0);
      for (const y of [sill, top - .05, top - .62]) I.box(l, .05, .09, F, x, y, z + .06, 0, 0); this.box(l + .1, .04, .26, 'stone:#cfcac0', x, sill - .04, z + .03, 0, .008); I.glass(l, top - sill, x, (sill + top) / 2, z + .1);
      for (let q = 0; q < n; q++) this.light(x - l / 2 + (q + .5) * l / n, (sill + top) / 2, z - .02, night ? '#5a6c9a' : '#dfe9f5', (night ? .12 : 2.6) * l / n * (top - sill) / 4, .8, [0, -.2, -.98]);
    }
    for (const s of [-1, 1]) { const x = s * door / 4; for (const u of [-1, 1]) I.box(.07, 2.12, .06, F, x + u * (door / 4 - .035), 0, z + .02, 0, 0); for (const y of [0, 2.06]) I.box(door / 2, .09, .06, F, x, y, z + .02, 0, 0); I.glass(door / 2 - .14, 1.95, x, 1.07, z + .02); I.box(.03, .5, .04, I.mat('#c7ccd0', .2, .9), x - s * (door / 4 - .14), .95, z - .05, 0, .012); }
    for (const u of [-1, 1]) I.box(.08, top, .12, F, u * (door / 2 + .02), 0, z + .02, 0, 0); I.box(door + .16, .1, .12, F, 0, 2.14, z + .02, 0, 0); I.glass(door, top - 2.24, 0, (top + 2.24) / 2, z + .04); this.light(0, 1.5, z - .05, night ? '#5a6c9a' : '#dfe9f5', night ? .1 : 1.9, .8, [0, -.2, -.98]);
    this.box(door + .5, .014, 1.1, 'fabric:' + mat, 0, 0, z - .65, 0, 0); this.shadow(0, z - .12, w - .2, .3);
  }
  // grime that gathers where people and boots go: salt and slush inside the door, scuffed paths
  wear(paths = [], alpha = 1) {
    const I = this.I, { w, d } = I, r = this.r, px = (this.few ? 512 : 1024) / Math.max(w, d), W = Math.round(w * px), H = Math.round(d * px), X = x => (x + w / 2) * px, Z = z => (z + d / 2) * px;
    const map = this.up(canvasTex(W, H, g => {
      const blot = (x, z, rx, rz, c, a) => { const q = Math.max(rx, rz) * px; g.save(); g.translate(X(x), Z(z)); g.scale(rx * px / q, rz * px / q); const f = g.createRadialGradient(0, 0, 0, 0, 0, q); f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.restore(); };
      for (const [x0, z0, x1, z1, wide = .7] of paths) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .28); for (let i = 0; i <= n; i++) { const t = i / n; blot(x0 + (x1 - x0) * t + (r() - .5) * .25, z0 + (z1 - z0) * t + (r() - .5) * .25, wide * (.6 + r() * .5), wide * (.6 + r() * .5), '40,30,20', .055 * alpha); for (let k = 0; k < 2; k++) { const x = x0 + (x1 - x0) * t + (r() - .5) * wide, z = z0 + (z1 - z0) * t + (r() - .5) * wide; g.strokeStyle = `rgba(30,24,18,${.09 * alpha})`; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + (r() - .5) * .35), Z(z + (r() - .5) * .35)); g.stroke(); } } }
      for (let i = 0; i < 90; i++) { const u = r(), x = (r() - .5) * (1.4 + u * 3.4), z = d / 2 - .2 - u * 3.2; blot(x, z, .08 + r() * .3, .07 + r() * .25, r() < .55 ? '74,62,48' : '236,234,228', (.34 - u * .24) * alpha); }
      for (let i = 0; i < 46; i++) { const x = (r() - .5) * 1.8, z = d / 2 - .8 - r() * 3.6, a = (r() - .5) * .7; g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.fillStyle = `rgba(66,54,42,${.3 * (1 - (d / 2 - z) / 5) * alpha})`; for (const [dy, rr] of [[-.07, .055], [.075, .042]]) { g.beginPath(); g.ellipse(0, dy * px, rr * px, rr * 1.35 * px, 0, 0, 7); g.fill(); } g.restore(); }
    }));
    const q = this.mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), this.keep(roomLit(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))), false);
    q.position.y = .003; q.renderOrder = 1;
  }
  // everything collected goes into as few meshes as possible, a little per frame
  *flush() {
    const I = this.I;
    for (const [key, list] of this.parts) { const [name, cast] = key.split('|'), m = this.mat(name); yield; const g = mergeGeometries(list); for (const q of list) q.dispose(); this.mesh(g, m, cast === '1'); yield; } this.parts.clear();
    if (this.items.size) {
      const n = Math.max(2, Math.ceil(Math.sqrt(this.sheet.size))), px = this.few ? 128 : 256, c = document.createElement('canvas'), names = [...this.sheet.keys()]; c.width = c.height = n * px; const g = c.getContext('2d');
      for (let i = 0; i < names.length; i++) { g.save(); g.translate(i % n * px, (i / n | 0) * px); g.scale(px / 128, px / 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); DRAW.get(names[i])(g, rng(i * 71 + 3)); g.restore(); if (i % 6 === 5) yield; }
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; this.up(map); const mt = this.keep(goodsMat(map)); yield;
      less = this.few ? .6 : 1; for (const [shape, list] of this.items) {
        const g = inCell(SHAPES[shape](), n), cell = new Float32Array(list.length * 2), m = new THREE.InstancedMesh(g, mt, list.length), r = this.r, tint = new THREE.Color();
        list.forEach(([x, y, z, w, h, d, c, ry, rx, rz], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(w, h, d))); const k = .86 + r() * .14; m.setColorAt(i, tint.setRGB(k, k, k)); cell[i * 2] = (c % n) / n; cell[i * 2 + 1] = 1 - ((c / n | 0) + 1) / n; });
        g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2)); m.receiveShadow = true; I.g.add(m); this.keep(g, m); yield;
      }
      this.items.clear();
    }
    if (this.lit) { const [list, mt] = this.lit; this.lit = null; const g = mergeGeometries(list); for (const q of list) q.dispose(); this.mesh(g, mt, false); yield; }
    if (this.shad.length) {
      const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, this.keep(shadowMat(this.up(softTex()))), this.shad.length);
      this.shad.forEach(([x, y, z, w, d, ry], i) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S.set(w, 1, d)))); m.renderOrder = 2; I.g.add(m); this.keep(g, m); this.shad.length = 0;
    }
  }
  // trace the lamps through what stands in the room. level: how bright it feels, bounce and tint: what the walls give back
  *shine(o = {}) {
    yield* this.grid.bake(o); this.grid.ceiling((g, X, Z, sx, sz) => { for (const [x, z, w, d, c] of this.tubes) { g.fillStyle = c; g.fillRect(X(x - w / 2), Z(z - d / 2), Math.max(1.5, w * sx), Math.max(1.5, d * sz)); } });
    for (const t of [this.grid.a, this.grid.b, this.grid.ct]) this.I.G.r.initTexture?.(t); this.keep(this.grid); this.mirror = o.mirror ?? 6; this.look = o;
  }
}
const OXZ = I => I.g.position;

// Regina in winter through the glass: low grey sky, the far side of the street, ploughed snow, a parked car
function street(g, r, W, H, night) {
  const sky = g.createLinearGradient(0, 0, 0, H * .55); if (night) { sky.addColorStop(0, '#0b1020'); sky.addColorStop(1, '#2a3350'); } else { sky.addColorStop(0, '#aebccb'); sky.addColorStop(1, '#e4e8ec'); } g.fillStyle = sky; g.fillRect(0, 0, W, H);
  for (let x = -20; x < W;) { const bw = 90 + r() * 140, bh = 60 + r() * 90, top = H * .6 - bh; g.fillStyle = night ? '#171c2c' : ['#8d6f62', '#9a958c', '#76808a', '#a98d6f'][r() * 4 | 0]; g.fillRect(x, top, bw, bh); g.fillStyle = night ? '#232a3c' : '#f2f4f7'; g.fillRect(x - 3, top - 7, bw + 6, 9); for (let u = x + 10; u < x + bw - 20; u += 26) for (let v = top + 14; v < H * .6 - 20; v += 30) { g.fillStyle = night ? (r() < .5 ? '#ffd28a' : '#10131f') : '#4d5a68'; g.fillRect(u, v, 14, 18); } x += bw + 6 + r() * 30; }
  g.fillStyle = night ? '#39415a' : '#f4f6f8'; g.fillRect(0, H * .6, W, H * .4); g.fillStyle = night ? '#1d2130' : '#8f959c'; g.fillRect(0, H * .7, W, H * .13); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${night ? '90,100,130' : '236,240,244'},.6)`; g.fillRect(r() * W, H * (.7 + r() * .12), 20 + r() * 60, 2); }
  for (let i = 0; i < 2; i++) { const x = 130 + i * 520 + r() * 120, y = H * .8, c = ['#7a2b27', '#2d4560', '#d8dade', '#3a3d42'][r() * 4 | 0]; g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 34); g.lineTo(x + 48, y - 40); g.lineTo(x + 72, y - 72); g.lineTo(x + 164, y - 72); g.lineTo(x + 196, y - 40); g.lineTo(x + 232, y - 34); g.lineTo(x + 234, y); g.fill(); g.fillStyle = night ? '#1b2234' : '#a9bac9'; g.fillRect(x + 76, y - 66, 40, 24); g.fillRect(x + 124, y - 66, 42, 24); g.fillStyle = '#f6f8fa'; g.fillRect(x + 72, y - 80, 94, 9); for (const u of [46, 190]) { g.fillStyle = '#14161a'; g.beginPath(); g.arc(x + u, y, 20, 0, 7); g.fill(); g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(x + u, y, 9, 0, 7); g.fill(); } }
  for (let x = -40; x < W; x += 70 + r() * 90) { g.fillStyle = night ? '#4a5472' : '#ffffff'; g.beginPath(); g.ellipse(x, H * .9, 70 + r() * 60, 20 + r() * 22, 0, Math.PI, 0); g.fill(); } g.fillStyle = night ? '#4a5472' : '#eef1f4'; g.fillRect(0, H * .9, W, H * .1);
  g.fillStyle = '#2a2e33'; for (const x of [W * .22, W * .78]) { g.fillRect(x, H * .18, 6, H * .66); g.fillRect(x - 22, H * .18, 50, 8); if (night) { const f = g.createRadialGradient(x, H * .22, 0, x, H * .22, 90); f.addColorStop(0, 'rgba(255,200,120,.55)'); f.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = f; g.fillRect(x - 90, H * .22 - 90, 180, 180); g.fillStyle = '#2a2e33'; } }
  for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${.25 + r() * .55})`; const q = 1 + r() * 2.2; g.fillRect(r() * W, r() * H, q, q); }
}

// The street as it is right now, seen from the door: the game camera is turned round for a moment while the screen is
// dark, and what it draws is kept as the view beyond the glass. Nothing new is compiled for it.
// the game's own camera put somewhere for a few frames while the screen is dark, and the picture kept: a window's view, a mirror
async function snap(G, at, fov = 64, px = 1024) {
  const own = Object.hasOwn(G, 'camera') && G.camera, C = G.cam, sn = Math.sin(at.yaw), cs = Math.cos(at.yaw), seen = G.me.group.visible, canvas = document.createElement('canvas'); let n = 0;
  G.camera = () => { G.me.group.visible = false; C.position.set(at.x + sn * .3, at.y, at.z + cs * .3); C.fov = fov; C.lookAt(at.x + sn * 9, at.y, at.z + cs * 9); C.updateProjectionMatrix(); C.updateMatrixWorld(); };
  const ok = await new Promise(done => { const k = setTimeout(() => { delete G.frame; done(0); }, 900); G.frame = function (...a) { Object.getPrototypeOf(G).frame.apply(G, a); if (++n < 4) return; clearTimeout(k); delete G.frame; const c = G.r.domElement; canvas.width = Math.min(px, Math.round(px * c.width / c.height)); canvas.height = Math.round(canvas.width * c.height / c.width); try { canvas.getContext('2d').drawImage(c, 0, 0, canvas.width, canvas.height); done(1); } catch { done(0); } }; });
  if (own) G.camera = own; else delete G.camera; G.me.group.visible = seen; return ok ? { canvas, fov, aspect: canvas.width / canvas.height } : null;
}
export async function lookOut(G, o) {
  const at = o.hall || o.door || o; if (at.x === undefined || at.yaw === undefined || G.inside && !o.hall || G.plane?.on || !G.frame) return null;
  return snap(G, { x: at.x, y: (at.y || 0) + 1.6, z: at.z, yaw: at.yaw });
}
// fills the room's mirrors, one picture per wall they hang on
export async function mirrors(I) {
  const G = I.G; for (const { x, y, z, ry, wide, list } of I.kit?.mirrors.values() || []) {
    if (G.inside !== I || !G.frame) return; const v = await snap(G, { x: I.g.position.x + x, y, z: I.g.position.z + z, yaw: ry }, wide, 640); if (!v || G.inside !== I) return;
    const map = new THREE.CanvasTexture(v.canvas); map.colorSpace = THREE.SRGBColorSpace; I.kit.up(map); I.kit.mirrorMat.map = map; const m = I.kit.keep(I.kit.mirrorMat.clone()); m.map = map; m.color.setScalar(1.15);
    for (const [q, u, w, h] of list) { const a = q.geometry.attributes.uv, H = .78, W = H * w / h / v.aspect, mid = Math.min(1 - W / 2, Math.max(W / 2, .5 + u * .09)); for (let k = 0; k < a.count; k++) a.setXY(k, mid + (.5 - a.getX(k)) * W, .5 + (a.getY(k) - .5) * H - .03); a.needsUpdate = true; q.material = m; }
  }
}
