// How the real buildings of Regina look, as far as the open map records it: wall colour, roof colour and shape, floors and
// use of some 5600 of them (src/looks.json, made by tools/looks.mjs; © OpenStreetMap contributors). The rest are invented.
import table from './looks.json';
const T = new Map(); for (let i = 0, id = 0; i < table.length; i += 2) T.set(id += table[i], table[i + 1]);
export const lookAt = i => T.get(i) || 0;
export const read = v => v ? { wall: v & 15, roof: v >> 4 & 15, shape: v >> 8 & 7, floors: v >> 11 & 31, mat: v >> 16 & 3, use: v >> 18 & 7 } : NONE;
export const heightOf = (v, h) => (v >> 21 & 255) / 2 || h; // measured, or as the map has it
const NONE = { wall: 0, roof: 0, shape: 0, floors: 0, mat: 0, use: 0 };
const lin = h => { const n = parseInt(h.slice(1), 16), s = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return [s(n >> 16 & 255), s(n >> 8 & 255), s(n & 255)]; };
const of = o => Object.fromEntries(Object.entries(o).map(([k, a]) => [k, a.map(lin)]));
// 1 white 2 beige 3 brown 4 grey 5 light grey 6 black 7 blue 8 green 9 yellow 10 orange 11 red 12 teal 13 purple.
// Siding and stucco as sold here, two or three tones each, and brick, block and stone for the same words
const SIDING = of({ 1: ['#ebe8e0', '#e2e1dc', '#dcdfe0'], 2: ['#d2c3a5', '#c6b494', '#dccfb6'], 3: ['#8b6e55', '#76594a', '#9b7f65'], 4: ['#999b9a', '#84888b', '#a8a6a0'], 5: ['#bcbfc0', '#c8c7c2'], 6: ['#3d4043', '#4a4b4d'], 7: ['#7086a0', '#5c748d', '#8c9fb2'], 8: ['#7b8d72', '#677a64', '#93a086'], 9: ['#d8c27f', '#ccb36e'], 10: ['#b8744e'], 11: ['#91463b', '#7d3a33'], 12: ['#4e8284'], 13: ['#87698a'] });
const BRICK = of({ 1: ['#dedad0', '#d3cec3'], 2: ['#c2a881', '#b79b78', '#cbb594'], 3: ['#7d5746', '#8a6350', '#6e4c3f'], 4: ['#9b9992', '#8a8984'], 5: ['#b9b7b1'], 6: ['#46423f'], 7: ['#6f8194'], 8: ['#6f7f68'], 9: ['#cbb07c'], 10: ['#9c6c54', '#92634c'], 11: ['#82503f', '#74463a'], 12: ['#56807e'], 13: ['#80627c'] });
const pick = (P, w, r) => P[w][Math.floor(r * P[w].length) % P[w].length];
export const siding = (w, r) => pick(SIDING, w, r), brick = (w, r) => pick(BRICK, w, r);
// the shingle colours of the shader (citytex.js), as the number it reads out of the roof's blue
export const roofHue = (q, r) => [r, .12, .6, .37, .95, .6, .8, .8, .6][q.roof];
