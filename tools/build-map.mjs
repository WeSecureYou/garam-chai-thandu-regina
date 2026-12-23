// Compiles an Overpass "out geom" extract of the whole city into public/map.json (roads, areas, rails, places, buildings of
// the middle) and public/map-outer.json (all other buildings and shop signs, by 250 m tile, unpacked when you get near).
// Extra keys: xing = level crossings [x, z], stn = railway stations, aero = { runways: [[ax, az, bx, bz, w]], taxi: [[...]], aprons: [[...]], terminal: [x, z] },
// sigc = junction number of each entry in signals. All in decimetres except places.
// usage: node tools/build-map.mjs path/to/regina.json     Data © OpenStreetMap contributors, ODbL
import fs from 'fs';
const src = JSON.parse(fs.readFileSync(process.argv[2] || 'tools/regina-osm.json'));
const LAT0 = 50.44803, LON0 = -104.61225, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KZ = 111250;
const P = g => [Math.round((g.lon - LON0) * KX * 10), Math.round(-(g.lat - LAT0) * KZ * 10)]; // decimetres
const LL = (lat, lon) => P({ lat, lon }).map(v => v / 10);
const B = { x0: P({ lat: 0, lon: -104.735 })[0], x1: P({ lat: 0, lon: -104.515 })[0], z0: P({ lat: 50.525, lon: 0 })[1], z1: P({ lat: 50.385, lon: 0 })[1] };
const MID = [-25342, -15542, 25696, 33408], mid = ([x, z]) => x > MID[0] && x < MID[2] && z > MID[1] && z < MID[3];
const inB = ([x, z], m = 0) => x > B.x0 - m && x < B.x1 + m && z > B.z0 - m && z < B.z1 + m;
const area = p => { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 200; };
const cen = p => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / p.length, z / p.length]; };
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l; t = Math.max(0, Math.min(1, t)); const px = a[0] + dx * t, pz = a[1] + dz * t; return [Math.hypot(x - px, z - pz), px, pz, t]; };
const ring = g => { const r = g.filter(Boolean).map(P); if (r.length > 1 && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1]) r.pop(); return r.filter((p, i) => !i || p[0] !== r[i - 1][0] || p[1] !== r[i - 1][1]); };
const simp = (p, tol) => { let q = p.slice(), ch = true; while (ch && q.length > 4) { ch = false; for (let i = 0; i < q.length; i++) { const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length]; if (segD(q[i][0], q[i][1], a, b)[0] < tol) { q.splice(i, 1); ch = true; break; } } } return q; };
function joinRings(ms) { // stitch relation outer members
  const segs = ms.map(m => m.geometry.filter(Boolean).map(P)).filter(s => s.length > 1), out = [];
  while (segs.length) { let r = segs.shift(), go = true; const eq = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 3;
    while (go && !eq(r[0], r.at(-1))) { go = false; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (eq(r.at(-1), s[0])) r = r.concat(s.slice(1)); else if (eq(r.at(-1), s.at(-1))) r = r.concat(s.slice().reverse().slice(1)); else continue; segs.splice(i, 1); go = true; break; } }
    if (r.length > 3) { if (eq(r[0], r.at(-1))) r.pop(); out.push(r); } } return out; }

const names = [], nid = new Map(); const N = s => { if (!s) return -1; if (!nid.has(s)) { nid.set(s, names.length); names.push(s); } return nid.get(s); };
const HW = { motorway: 0, trunk: 0, primary: 0, secondary: 1, tertiary: 2, unclassified: 3, residential: 3, living_street: 3, motorway_link: 2, trunk_link: 2, primary_link: 2, secondary_link: 2, service: 4, pedestrian: 5 };
const xing = [], stn = [], sigN = [], aero = { runways: [], taxi: [], aprons: [], terminal: null };
const blds = [], areas = [], rails = [], pois = [], ways = [];
for (const e of src.elements) {
  const t = e.tags || {};
  if (e.type === 'node') { if (t.railway === 'level_crossing' && inB(P(e))) xing.push(P(e)); if (/station|halt/.test(t.railway || '')) stn.push(P(e)); if (t.highway === 'traffic_signals') sigN.push([...P(e), e.id]); if (t.name && (t.shop || t.amenity || t.tourism || t.leisure || t.office)) { const p = P(e); if (inB(p)) pois.push({ p, name: t.name, k: t.shop ? 'shop' : /restaurant|fast_food|cafe|pub|bar|ice_cream/.test(t.amenity || '') ? 'food' : t.amenity || t.tourism || t.leisure || t.office, t }); } continue; }
  if (t.aeroway && e.geometry) { const g = ring(e.geometry); if (t.aeroway === 'runway' && g.length > 1) aero.runways.push([...g[0], ...g.at(-1), Math.round((parseFloat(t.width) || 45) * 10)]); else if (/taxiway|taxilane/.test(t.aeroway)) aero.taxi.push(g); else if (t.aeroway === 'apron') aero.aprons.push(g); else if (t.aeroway === 'terminal') aero.terminal = cen(g).map(Math.round); if (!t.building) continue; }
  if (t.highway) { const c = HW[t.highway]; if (c === undefined || t.area === 'yes' || /driveway|drive-through/.test(t.service || '')) continue; ways.push({ e, t, c }); continue; }
  const rings = e.type === 'relation' ? joinRings((e.members || []).filter(m => m.role !== 'inner' && m.geometry)) : e.geometry ? [ring(e.geometry)] : [];
  for (let r of rings) {
    if (r.length < 3 && !t.railway) continue;
    if (t.building) { r = simp(r, 2.5); const A = Math.abs(area(r)), c = cen(r); if (A < 22 || !inB(c)) continue; if (area(r) < 0) r.reverse(); blds.push({ r, A, c, t, name: t.name }); }
    else if (t.railway) { if (t.railway === 'rail' && r.some(p => inB(p, 500))) rails.push(r); }
    else { const k = t.natural === 'water' || t.landuse === 'basin' ? 'w' : t.amenity === 'parking' ? 'k' : /pitch|playground/.test(t.leisure || '') ? 'f' : /park|garden|golf|dog_park/.test(t.leisure || '') || /grass|meadow|recreation|allotments/.test(t.landuse || '') || /wood|scrub|grassland/.test(t.natural || '') ? 'p' : null; if (k && r.some(p => inB(p, 2000)) && Math.abs(area(r)) > 80) areas.push({ k, r: simp(r, 6), n: N(k === 'f' || k === 'k' ? '' : t.name) }); }
  }
}
// ---- road graph
const use = new Map(); for (const w of ways) { if (w.c > 3) continue; w.e.nodes.forEach((n, i) => use.set(n, (use.get(n) || 0) + (i === 0 || i === w.e.nodes.length - 1 ? 2 : 1))); }
const nodes = [], nIdx = new Map(), edges = [];
const node = (id, p) => { if (!nIdx.has(id)) { nIdx.set(id, nodes.length); nodes.push([p[0], p[1]]); } return nIdx.get(id); };
for (const { e, t, c } of ways) {
  const one = t.oneway === 'yes' || t.oneway === '-1' || t.junction === 'roundabout' ? 1 : 0; let ln = parseInt(t.lanes) || 0;
  let g = e.geometry.map(q => q && P(q)), ns = e.nodes.slice(); if (t.oneway === '-1') { g.reverse(); ns.reverse(); }
  if (!ln) ln = [one ? 3 : 4, one ? 2 : 4, one ? 1 : 2, 2, 1, 1][c]; const w = c === 3 ? 9.5 : c === 4 ? 5.5 : c === 5 ? 9 : Math.max(one ? 6 : 9, ln * 3.5 + 1.2);
  let cur = [], start = null; const flush = (endId) => { if (cur.length > 1) edges.push({ a: c > 3 ? -1 : node(start, cur[0]), b: c > 3 ? -1 : node(endId, cur.at(-1)), c, w, o: one, l: ln, n: N(t.name), p: cur }); };
  for (let i = 0; i < g.length; i++) { const p = g[i]; if (!p || !inB(p, 300)) { if (cur.length > 1) flush(ns[i - 1]); cur = []; continue; } if (!cur.length) start = ns[i]; cur.push(p); if (c <= 3 && cur.length > 1 && i < g.length - 1 && use.get(ns[i]) > 1) { flush(ns[i]); cur = [p]; start = ns[i]; } }
  if (cur.length > 1) flush(ns.at(-1));
}
// keep only the largest strongly usable component for traffic
const adj = nodes.map(() => []); edges.forEach((e, i) => { if (e.c > 3) return; adj[e.a].push([e.b, i]); adj[e.b].push([e.a, i]); });
const comp = new Int32Array(nodes.length).fill(-1); let best = -1, bs = 0; for (let s = 0; s < nodes.length; s++) { if (comp[s] >= 0) continue; const st = [s]; comp[s] = s; let k = 0; while (st.length) { const u = st.pop(); k++; for (const [v] of adj[u]) if (comp[v] < 0) { comp[v] = s; st.push(v); } } if (k > bs) { bs = k; best = s; } }
edges.forEach(e => { e.m = e.c <= 3 && comp[e.a] === best ? 1 : 0; });
// only junctions that really have lights: every mapped signal goes to its nearest junction, junctions of one crossing share a number
const sg = new Map(); nodes.forEach((p, i) => { if (adj[i].length < 3 && !(adj[i].length === 2 && edges[adj[i][0][1]].o)) return; const k = Math.floor(p[0] / 400) + ',' + Math.floor(p[1] / 400); (sg.get(k) || sg.set(k, []).get(k)).push(i); });
const sigSet = new Set(); for (const [x, z] of sigN) { let b = null, bd = 380; const a = Math.floor(x / 400), c = Math.floor(z / 400); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of sg.get((a + i) + ',' + (c + j)) || []) { const d = Math.hypot(nodes[n][0] - x, nodes[n][1] - z), deg = adj[n].length < 3 ? 120 : 0; if (d + deg < bd && adj[n].filter(q => edges[q[1]].c <= 3).length > 1) { bd = d + deg; b = n; } } if (b !== null) sigSet.add(b); }
const signals = [...sigSet], sigc = signals.map(() => -1); let sc = 0; signals.forEach((n, i) => { if (sigc[i] >= 0) return; const st = [i]; sigc[i] = sc; while (st.length) { const a = nodes[signals[st.pop()]]; signals.forEach((m, j) => { if (sigc[j] < 0 && Math.hypot(nodes[m][0] - a[0], nodes[m][1] - a[1]) < 420) { sigc[j] = sc; st.push(j); } }); } sc++; });
// ---- buildings
const G = 600, grid = new Map(); const gk = (x, z) => Math.floor(x / G) + ',' + Math.floor(z / G);
edges.forEach((e, ei) => { if (e.c > 3 && e.c !== 5) return; for (let i = 1; i < e.p.length; i++) { const a = e.p[i - 1], b = e.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / G) + 1, seen = new Set(); for (let s = 0; s <= n; s++) { const k = gk(a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n); if (seen.has(k)) continue; seen.add(k); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([a, b, e]); } } });
const nearRoad = (x, z) => { let bst = [1e9]; const cx = Math.floor(x / G), cz = Math.floor(z / G); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b, e] of grid.get((cx + i) + ',' + (cz + j)) || []) { const d = segD(x, z, a, b); if (d[0] < bst[0]) bst = [...d, e, a, b]; } return bst; };
const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
blds.sort((a, b) => mid(b.c) - mid(a.c)); blds.forEach((b, i) => b.i = i); const bg = new Map(); blds.forEach(b => { // drop buildings that swallow roads' centre lines? keep; kind + height
  const { t, A, c } = b, bt = t.building, r = hash(...c), lv = parseFloat(t['building:levels']) || 0, h = parseFloat(t.height) || 0;
  const small = A < 330 && !b.name; const kind = /^(house|detached|semidetached_house|bungalow|residential|terrace|duplex)$/.test(bt) || (bt === 'yes' && small && A >= 55) ? 0 : /garage|shed|carport|roof/.test(bt) || (small && A < 55) ? 1 : /apartments|dormitory|hotel/.test(bt) ? 3 : /office/.test(bt) || h > 30 || lv > 7 ? 4 : /industrial|warehouse|hangar|barn|service/.test(bt) ? 5 : /civic|government|church|cathedral|school|university|college|hospital|public|museum/.test(bt) || /Church|School|Museum|Court|Legislat|Library|Cathedral|College/.test(b.name || '') ? 6 : 2;
  b.k = kind; b.h = h || (lv ? lv * (kind === 0 ? 2.8 : 3.4) + .6 : kind === 0 ? (r < .6 ? 3.2 : 5.8) : kind === 1 ? 2.6 : kind === 2 ? (r < .7 ? 4.8 : 8) : kind === 3 ? 10 : kind === 4 ? 24 : kind === 5 ? 7 : 9);
  if (/Church|Cathedral/.test(b.name || '') || /church|cathedral/.test(bt)) b.h = Math.max(b.h, 11); if (kind === 0) b.h = Math.min(b.h, 7);
  if (/Brandt Centre/.test(b.name || '')) b.h = 19; b.f = 0; let bd = 1e18;
  b.r.forEach((p, i) => { const q = b.r[(i + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 25) return; const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, nr = nearRoad(mx, mz), nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; if (nr[0] > 1e8) return; const f = (nx * (nr[1] - mx) + nz * (nr[2] - mz)) / (nr[0] || 1); const s = nr[0] * (1.6 - f) - L * .15; if (s < bd) { bd = s; b.f = i; } });
  const x0 = Math.min(...b.r.map(p => p[0])), x1 = Math.max(...b.r.map(p => p[0])), z0 = Math.min(...b.r.map(p => p[1])), z1 = Math.max(...b.r.map(p => p[1])); b.bb = [x0, z0, x1, z1];
  for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = i + ',' + j; if (!bg.has(k)) bg.set(k, []); bg.get(k).push(b); }
});
// ---- shop signs
const signs = [], used = new Map(), seenSign = new Set();
function sign(b, name, k, x, z) { const key = name + Math.round(b.c[0] / 300) + Math.round(b.c[1] / 300); if (seenSign.has(key)) return; let bi = b.f, bs = 1e18; // choose edge: near poi and near a road
  b.r.forEach((p, i) => { const q = b.r[(i + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 35) return; const d = segD(x, z, p, q), nr = nearRoad(d[1], d[2]); const nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L, f = (nx * (nr[1] - d[1]) + nz * (nr[2] - d[2])) / (nr[0] || 1); const s = d[0] + nr[0] * .8 * (1.7 - f); if (s < bs) { bs = s; bi = i; } });
  const p = b.r[bi], q = b.r[(bi + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) / 10, w = Math.min(L * .9, Math.max(3.4, Math.min(9, name.length * .42))); if (L < 3.2) return;
  const uk = b.i + ':' + bi, u = used.get(uk) || []; let t = segD(x, z, p, q)[3] * L; t = Math.max(w / 2 + .1, Math.min(L - w / 2 - .1, t)); let ok = false;
  for (let s = 0; s < 40 && !ok; s++) { const tt = t + (s % 2 ? 1 : -1) * Math.ceil(s / 2) * 1.2; if (tt < w / 2 || tt > L - w / 2) continue; if (u.every(([a, c]) => Math.abs(a - tt) > (c + w) / 2 + .3)) { t = tt; ok = true; } } if (!ok) return; u.push([t, w]); used.set(uk, u); seenSign.add(key);
  const nx = (q[1] - p[1]) / L / 10, nz = -(q[0] - p[0]) / L / 10; signs.push([Math.round(p[0] + (q[0] - p[0]) * t / L), Math.round(p[1] + (q[1] - p[1]) * t / L), Math.round(Math.atan2(nx, nz) * 1000), Math.round(w * 10), Math.round(Math.min(b.h - .5, b.h > 6 ? 4.1 : 3.5) * 10), N(name), ['shop', 'food', 'bank', 'pharmacy', 'fuel'].indexOf(k) + 1]); }
const skipK = /recycling|information|artwork|viewpoint|parking|toilets|waste|bench|fountain|ferry|playground|garden|attraction|bicycle/;
for (const o of pois) { if (skipK.test(o.k)) continue; const [x, z] = o.p; let b = null, bd = 260; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of bg.get((Math.floor(x / G) + i) + ',' + (Math.floor(z / G) + j)) || []) { if (q.k === 1) continue; if (inside(x, z, q.r)) { b = q; bd = 0; } else if (bd > 0) q.r.forEach((p, i) => { const d = segD(x, z, p, q.r[(i + 1) % q.r.length])[0]; if (d < bd) { bd = d; b = q; } }); } if (b) { if (b.k === 0) { b.k = 2; b.h = Math.max(b.h, 4.6); } sign(b, o.name, o.k, x, z); } }
for (const b of blds) if (b.name) sign(b, b.name, b.t.shop ? 'shop' : /restaurant|fast_food|cafe|pub/.test(b.t.amenity || '') ? 'food' : '', ...b.c);
// ---- places snapped to a drivable road
const PL = { chaistall: [50.44870, -104.61085], legislature: [50.43390, -104.61515], cornwall: [50.45000, -104.61120], victoriapark: [50.44720, -104.61225], station: [50.45250, -104.60800], brandt: [50.44950, -104.63600], museum: [50.43950, -104.61720], dhaba: [50.44600, -104.58600], conexus: [50.42890, -104.59900], sciencecentre: [50.43360, -104.59500], wascanalake: [50.43650, -104.61100], cathedral: [50.44520, -104.62620], broadway: [50.43900, -104.59400], university: [50.42000, -104.58900], warehouse: [50.45500, -104.60700], policehq: [50.45110, -104.60480], library: [50.44860, -104.61500], cityhall: [50.44820, -104.61650] };
const mainG = new Map(); const places = {}; for (const [k, ll] of Object.entries(PL)) { const [x, z] = LL(...ll).map(v => v * 10); let b = [1e18]; for (const e of edges) { if (!e.m) continue; for (let i = 1; i < e.p.length; i++) { const d = segD(x, z, e.p[i - 1], e.p[i]); if (d[0] < b[0]) b = [...d, e, e.p[i - 1], e.p[i]]; } } const dx = b[6][0] - b[5][0], dz = b[6][1] - b[5][1], l = Math.hypot(dx, dz); places[k] = { x: b[1] / 10, z: b[2] / 10, dx: +(dx / l).toFixed(3), dz: +(dz / l).toFixed(3), w: b[4].w, road: names[b[4].n] || '' }; }
const lm = {}; for (const b of blds) if (/^(Saskatchewan Legislative Building|McCallum Hill Centre - Tower I+|Brandt Centre|Casino Regina|Royal Saskatchewan Museum|Holy Rosary Cathedral|Regina City Hall|Kramer IMAX Theatre|Saskatchewan Science Centre)$/.test(b.name || '')) lm[b.name] = blds.indexOf(b);
const flat = p => { const o = [p[0][0], p[0][1]]; for (let i = 1; i < p.length; i++) o.push(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return o; };
const pack = b => [b.k, Math.round(b.h * 10), b.f, N(b.name), flat(b.r)], T = 2500, tk = ([x, z]) => Math.floor(x / T) + ',' + Math.floor(z / T), outer = { b: {}, s: {} };
for (const b of blds) if (!mid(b.c)) (outer.b[tk(b.c)] ||= []).push(pack(b));
const inner = signs.filter(q => mid(q)); for (const q of signs) if (!mid(q)) (outer.s[tk(q)] ||= []).push(q);
const out = { v: 2, attribution: '© OpenStreetMap contributors (ODbL)', bounds: [B.x0, B.z0, B.x1, B.z1].map(v => v / 10), mid: MID.map(v => v / 10), names, nodes: flat(nodes), signals, sigc, places, landmarks: lm, signs: inner, rails: rails.map(flat), xing, stn, aero: { ...aero, taxi: aero.taxi.map(flat), aprons: aero.aprons.map(flat) },
  edges: edges.map(e => [e.a, e.b, e.c, Math.round(e.w * 10), e.o, e.l, e.n, e.m, flat(e.p)]), areas: areas.map(a => [a.k, a.n, flat(a.r)]), buildings: blds.filter(b => mid(b.c)).map(pack) };
fs.writeFileSync('public/map.json', JSON.stringify(out)); fs.writeFileSync('public/map-outer.json', JSON.stringify(outer));
console.log({ buildings: blds.length, middle: out.buildings.length, edges: edges.length, byClass: edges.reduce((a, e) => (a[e.c] = (a[e.c] || 0) + 1, a), {}), nodes: nodes.length, main: bs, signals: signals.length, junctions: sc, signs: signs.length, areas: areas.length, rails: rails.length, xing: xing.length, stn, runways: aero.runways, terminal: aero.terminal, MB: [fs.statSync('public/map.json').size / 1e6, fs.statSync('public/map-outer.json').size / 1e6] }); console.log(JSON.stringify(places), JSON.stringify(lm));
