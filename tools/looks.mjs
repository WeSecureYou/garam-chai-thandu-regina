// What the open map knows about how each building looks (wall colour, roof colour and shape, floors, use), matched to the
// buildings of public/map.json and written to src/looks.json, with tools/measured.json over it. Data © OpenStreetMap contributors, ODbL.
// usage: node tools/looks.mjs <extract.json>     the extract: Overpass "out tags geom" of every building in the city that
// has building:colour, building:levels or building:material
import fs from 'fs';
const osm = JSON.parse(fs.readFileSync(process.argv[2])).elements, core = JSON.parse(fs.readFileSync('public/map.json')), outer = JSON.parse(fs.readFileSync('public/map-outer.json'));
const LAT0 = 50.44803, LON0 = -104.61225, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KZ = 111250;
const und = a => { const o = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x / 10, z / 10]); } return o; };
const box = p => { const X = p.map(q => q[0]), Z = p.map(q => q[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
const G = new Map(), all = [], put = (id, raw) => { const b = box(und(raw[4])), o = { id, b, k: raw[0], h: raw[1] / 10 }, c = Math.floor((b[0] + b[2]) / 100) + ',' + Math.floor((b[1] + b[3]) / 100); all.push(o); (G.get(c) || G.set(c, []).get(c)).push(o); };
core.buildings.forEach((b, i) => put(i, b));
for (const [k, list] of Object.entries(outer.b)) { const [i, j] = k.split(',').map(Number); list.forEach((b, n) => put(1e5 + ((i + 64) * 128 + j + 64) * 1000 + n, b)); } // the same number as outerId in src/world.js
// the numbers must stay in step with LOOK in src/looks.js
const COL = { white: 1, beige: 2, tan: 2, brown: 3, grey: 4, gray: 4, '#708090': 4, lightgrey: 5, black: 6, blue: 7, green: 8, yellow: 9, '#d69704': 9, orange: 10, '#ff9e6b': 10, red: 11, teal: 12, fuchsia: 13, purple: 13 };
const ROOF = { black: 1, darkgrey: 1, grey: 2, brown: 3, red: 4, lightgrey: 5, white: 5, blue: 6, '#044F67': 6, teal: 7, green: 8, olive: 8 };
const SHAPE = { flat: 1, gabled: 2, hipped: 3, 'half-hipped': 3, 'side_half-hipped': 3, pyramidal: 3, crosspitched: 4, 'hipped-and-gabled': 4, gabled_height_moved: 2, saltbox: 2, gambrel: 2, skillion: 2 };
const MAT = { brick: 1, glass: 2, mirror: 2, concrete: 3 };
const USE = { apartments: 1, residential: 1, office: 2, commercial: 2, retail: 3, parking: 4, hotel: 5, industrial: 6, warehouse: 6 };
let n = 0, lost = 0; const out = new Map();
for (const e of osm) {
  const t = e.tags || {}, g = e.geometry || e.members?.filter(m => m.role === 'outer' && m.geometry).flatMap(m => m.geometry); if (!t.building || !g) continue;
  const b = box(g.filter(Boolean).map(q => [(q.lon - LON0) * KX, -(q.lat - LAT0) * KZ])), cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, i = Math.floor(cx / 50), j = Math.floor(cz / 50); let best = null;
  for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const o of G.get((i + u) + ',' + (j + v)) || []) { const d = Math.max(...b.map((q, m) => Math.abs(q - o.b[m]))); if (d < 1.2 && (!best || d < best[0])) best = [d, o]; }
  if (!best) { lost++; continue; }
  const lv = Math.min(31, Math.round(parseFloat(t['building:levels']) || 0)), code = (COL[t['building:colour']] || 0) | (ROOF[t['roof:colour']] || 0) << 4 | (SHAPE[t['roof:shape']] || 0) << 8 | lv << 11 | (MAT[t['building:material']] || 0) << 16 | (USE[t.building] || 0) << 18;
  if (code) { out.set(best[1].id, code); n++; }
}
// what was read from pictures goes over what the open map says (tools/measured.json); the height is kept in half metres
let m = 0; for (const b of JSON.parse(fs.readFileSync('tools/measured.json')).buildings) { if (b.gone) continue; let v = out.get(b.i) || 0; const set = (n, at, bits) => { if (n) v = v & ~((1 << bits) - 1 << at) | n << at; };
  set(COL[b.wall], 0, 4); set(b.floors, 11, 5); set(USE[b.use], 18, 3); set(Math.round(b.height * 2), 21, 8); out.set(b.i, v); m++; }
const ids = [...out.keys()].sort((a, b) => a - b), flat = []; let p = 0; for (const i of ids) { flat.push(i - p, out.get(i)); p = i; }
fs.writeFileSync('src/looks.json', JSON.stringify(flat));
console.log(`${m} measured; ${n} of ${osm.length} matched to a building of the game (${all.length} in all), ${lost} have none; ${(JSON.stringify(flat).length / 1024).toFixed(0)} KB`);
