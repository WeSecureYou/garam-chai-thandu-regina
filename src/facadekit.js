// Kit facades for low commercial buildings. Walls are cut here with real openings, and the Blender modules of
// tools/blender/facade_kit.py are copied into them. Each building becomes one mesh drawn with the city's own facade
// material, so it gets the same brick and concrete scans, snow, wet and night lights, for one draw call.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { L } from './citytex.js';
import { leanGeo, leanLoad } from './lean.js';
import { inKit, lin, SNOW } from './facade.js';

const BRICK = ['#9a4a36', '#b8865c', '#7f3d30', '#a65f43'].map(lin), PAINT = ['#1f473b', '#23344d', '#5a2529', '#2b2e33', '#d8d0bc'].map(lin);
const CLOTH = ['#7c1f27', '#1f4f40', '#213a5c', '#5e2136'].map(lin), WOOD = ['#5b3520', '#2f4a3e', '#3c2a1e', '#64242a'].map(lin);
const STONE = lin('#cbbfa4'), IRON = lin('#2b2e32'), BRASS = lin('#b4924f'), GLOW = lin('#ffd58a'), WHITE = [1, 1, 1];
const hash = (a, b, k = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };

let parts = null, loading = null;
const load = () => loading ||= new Promise(done => leanLoad(new GLTFLoader()).load(import.meta.env.BASE_URL + 'models/kit/facade.glb', gltf => {
  parts = {};
  for (const node of gltf.scene.children) {
    const list = parts[node.name] = [];
    node.traverse(o => { if (o.isMesh) list.push({ mat: o.material.name, p: o.geometry.attributes.position.array, n: o.geometry.attributes.normal.array, i: o.geometry.index.array }); });
  }
  done();
}, undefined, e => { console.warn('facade kit', e); parts = {}; done(); }));

// one building's triangles. A wall has its own frame: s runs along it (left to right seen from the street), y up, z out.
class Bake {
  constructor(look) { this.look = look; this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  edge(ax, az, bx, bz) { const le = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / le, tz = (bz - az) / le; Object.assign(this, { ox: bx, oz: bz, ux: -tx, uz: -tz, nx: tz, nz: -tx }); return le; }
  v(s, y, z, ns, ny, nz, col, u, v, l) {
    this.p.push(this.ox + this.ux * s + this.nx * z, y, this.oz + this.uz * s + this.nz * z);
    this.n.push(this.ux * ns + this.nx * nz, ny, this.uz * ns + this.nz * nz);
    this.c.push(col[0], col[1], col[2]); this.t.push(u, v, l); return this.p.length / 3 - 1;
  }
  // brick is never one colour: patches, a darker foot where salt and slush splash, soot high up
  tone(col, s, y, k = 1) {
    const x = this.ox + this.ux * s, z = this.oz + this.uz * s, a = hash(Math.round(x * 1.3 + z * 1.3), Math.round(y * 2.2));
    const f = k * (.9 + .17 * a) * (y < .9 ? .7 + .33 * Math.max(0, y) : 1);
    return [col[0] * f, col[1] * f, col[2] * f];
  }
  quad(pts, nor, col, l, k = 1, u = p => (p[0] + p[2]) / 3.3) {
    const id = pts.map(p => this.v(p[0], p[1], p[2], nor[0], nor[1], nor[2], this.tone(col, p[0] + p[2], p[1], k), u(p), p[1] / 2.9, l));
    this.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  // a stretch of wall from s0 to s1 with openings left out, each with its sides running back into the building
  wall(s0, s1, y0, y1, holes, col, l = L.bare, z = 0) {
    const cut = (lo, hi, extra, step) => { const a = [lo, hi, ...extra.filter(q => q > lo && q < hi)].sort((p, q) => p - q), out = []; for (let i = 0; i < a.length - 1; i++) { const d = a[i + 1] - a[i]; if (d < .004) continue; const n = Math.ceil(d / step); for (let j = 0; j < n; j++) out.push([a[i] + d * j / n, a[i] + d * (j + 1) / n]); } return out; };
    const xs = cut(s0, s1, holes.flatMap(h => [h.s0, h.s1]), 1.3), ys = cut(y0, y1, [.3, .9, ...holes.flatMap(h => [h.y0, h.y1])], 1.1);
    for (const [a, b] of xs) for (const [c, d] of ys) {
      const mx = (a + b) / 2, my = (c + d) / 2;
      if (!holes.some(h => mx > h.s0 && mx < h.s1 && my > h.y0 && my < h.y1)) this.quad([[a, c, z], [b, c, z], [b, d, z], [a, d, z]], [0, 0, 1], col, l);
    }
    for (const h of holes) {
      const b = z - h.depth;
      this.quad([[h.s0, h.y0, z], [h.s0, h.y0, b], [h.s0, h.y1, b], [h.s0, h.y1, z]], [1, 0, 0], col, l, .68);
      this.quad([[h.s1, h.y0, b], [h.s1, h.y0, z], [h.s1, h.y1, z], [h.s1, h.y1, b]], [-1, 0, 0], col, l, .68);
      this.quad([[h.s0, h.y1, b], [h.s1, h.y1, b], [h.s1, h.y1, z], [h.s0, h.y1, z]], [0, -1, 0], col, l, .5);
      if (h.y0 > .05) this.quad([[h.s0, h.y0, z], [h.s1, h.y0, z], [h.s1, h.y0, b], [h.s0, h.y0, b]], [0, 1, 0], col, l, .85);
      if (!parts[h.part]) this.quad([[h.s0, h.y0, b], [h.s1, h.y0, b], [h.s1, h.y1, b], [h.s0, h.y1, b]], [0, 0, 1], IRON, L.plain);
    }
  }
  // a pier standing out from the wall
  pier(s0, s1, y0, y1, d, col) {
    this.wall(s0, s1, y0, y1, [], col, L.bare, d);
    this.quad([[s0, y0, 0], [s0, y0, d], [s0, y1, d], [s0, y1, 0]], [-1, 0, 0], col, L.bare, .85);
    this.quad([[s1, y0, d], [s1, y0, 0], [s1, y1, 0], [s1, y1, d]], [1, 0, 0], col, L.bare, .85);
  }
  // a copy of a module: centre s, foot y, wall face z. cell picks which room is seen through its glass.
  put(name, s, y, z = 0, sx = 1, sy = 1, { cell = 0, colors = {} } = {}) {
    for (const { mat, p, n, i } of parts[name] || []) {
      const at = this.p.length / 3; let lo = 1e9, hi = -1e9, bot = 1e9, top = -1e9;
      if (mat === 'glass') for (let k = 0; k < p.length; k += 3) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); bot = Math.min(bot, p[k + 1]); top = Math.max(top, p[k + 1]); }
      const [col, l] = this.look[mat], own = colors[mat] || col;
      for (let k = 0; k < p.length; k += 3) {
        const x = p[k] * sx + s, h = p[k + 1] * sy + y, d = p[k + 2] + z;
        let nx = n[k] / sx, ny = n[k + 1] / sy, nz = n[k + 2]; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
        let u = x / 3.3, v = h / 2.9, c = own;
        if (mat === 'glass') { u = cell + .02 + .96 * (p[k] - lo) / (hi - lo || 1); v = (cell * 7 % 13) + .02 + .96 * (p[k + 1] - bot) / (top - bot || 1); }
        // the shop layer is clean glass only inside this part of its cell
        else if (mat === 'shopglass') { u = cell + .09 + .82 * Math.min(1, Math.max(0, (p[k] + 1.7) / 3.4)); v = .19 + .485 * Math.min(1, Math.max(0, (p[k + 1] - .6) / 2.35)); }
        else if (mat === 'awning') { const f = Math.floor((p[k] + 1.7) / .425) % 2 ? 1.12 : .86; c = [own[0] * f, own[1] * f, own[2] * f]; }
        else if (mat === 'stone') { const f = .9 + .16 * hash(Math.round(x * 1.7 + this.ox), Math.round(h * 3)); c = [own[0] * f, own[1] * f, own[2] * f]; }
        this.v(x, h, d, nx, ny, nz, c, u, v, l);
      }
      for (const k of i) this.i.push(at + k);
    }
  }
  // a moulding run from s0 to s1, and snow copied along it so that its lumps are never stretched
  run(name, s0, s1, y, z = 0, sy = 1) { this.put(name, (s0 + s1) / 2, y, z, s1 - s0, sy); }
  snow(name, s0, s1, y, z = 0) { const n = Math.max(1, Math.round(s1 - s0)), w = (s1 - s0) / n; for (let i = 0; i < n; i++) this.put(name, s0 + w * (i + .5), y, z, w * 1.02); }
  geo() {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c], ['aT', this.t]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return leanGeo(g);
  }
}

const GF = 2.95, PIER = .46; // shop opening height, pier width

// cornice with its dentils, the parapet above it and the coping on top
function crown(k, le, yc, top, brick, teeth) {
  k.wall(0, le, yc, top, [], brick);
  k.quad([[le, yc, -.32], [0, yc, -.32], [0, top, -.32], [le, top, -.32]], [0, 0, -1], brick, L.bare);
  k.run('cornice', -.28, le + .28, yc); k.snow('corniceSnow', -.28, le + .28, yc);
  if (teeth) for (let s = .2; s < le - .1; s += .3) k.put('dentil', s, yc - .1, 0);
  k.run('band', 0, le, yc - .24);
  k.run('coping', -.08, le + .08, top); k.snow('copingSnow', -.08, le + .08, top);
}

// the shop front: piers, bays of glass, a recessed door every third bay, sign frieze, awnings and lamps
function front(k, le, H, brick, seed) {
  const two = H >= 5, n = Math.max(1, Math.round((le - PIER) / 4)), bay = (le - PIER) / n, W = bay - PIER, yc = two ? H - .62 : H - .42, top = H + (two ? .5 : .62);
  const holes = [], things = [];
  for (let q = 0; q < n; q++) {
    const s = q * bay + PIER + W / 2, enter = q % 3 === 1 || n === 1, cell = [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13][Math.floor(hash(seed, q, 3) * 11)];
    holes.push({ s0: s - W / 2, s1: s + W / 2, y0: 0, y1: GF, depth: enter ? .96 : .3, part: enter ? 'entry' : 'shop' });
    things.push({ s, enter, cell });
    if (two) { const m = W > 2.4 ? 2 : 1, y0 = 4.0, h = Math.min(1.75, yc - .62 - y0); if (h > .8) for (let j = 0; j < m; j++) { const c = s + (j - (m - 1) / 2) * W * .46; holes.push({ s0: c - .55, s1: c + .55, y0, y1: y0 + h, depth: .24, part: 'window' }); } }
  }
  k.wall(0, le, 0, yc, holes, brick);
  for (const h of holes) if (h.part === 'window') k.put('window', (h.s0 + h.s1) / 2, h.y0, 0, 1, (h.y1 - h.y0) / 1.75, { cell: Math.floor(hash(seed, h.s0, 5) * 90) });
  crown(k, le, yc, top, brick, true);
  // long fronts step up in the middle, so the roofline is not one ruled line
  if (n >= 4) { const a = Math.round(n / 3) * bay, b = Math.round(2 * n / 3) * bay + PIER, up = top + .42; k.wall(a, b, top, up, [], brick, L.bare, .02); k.quad([[b, top, -.3], [a, top, -.3], [a, up, -.3], [b, up, -.3]], [0, 0, -1], brick, L.bare); k.run('coping', a - .08, b + .08, up); k.snow('copingSnow', a - .08, b + .08, up); k.run('band', a, b, top + .14, .03, .8); }
  k.run('band', 0, le, GF, .1, 1.5);
  if (two) k.run('band', 0, le, 3.66, 0, 1.2);
  for (const { s, enter, cell } of things) {
    k.put(enter ? 'entry' : 'shop', s, 0, 0, W / 3.4, 1, { cell });
    // the frieze: a painted board framed in stone mouldings, ready for a shop's sign
    const y0 = GF + .2, y1 = Math.min(y0 + .4, yc - .34), paint = k.look.paint[0];
    if (y1 - y0 > .2) { const a = s - W / 2 + .12, b = s + W / 2 - .12; k.quad([[a, y0, .035], [b, y0, .035], [b, y1, .035], [a, y1, .035]], [0, 0, 1], paint, L.plain); k.run('band', a - .05, b + .05, y0 - .07, 0, .6); k.run('band', a - .05, b + .05, y1, 0, .6); }
    if (!enter && hash(seed, s, 9) < .5) k.put('awning', s, 2.27, .13, (W + .22) / 3.4);
    else for (const d of [-.3, .3]) k.put('lamp', s + W * d, Math.min(yc - .34, GF + .72), .04);
  }
  for (let q = 0; q <= n; q++) {
    const s = q * bay;
    k.pier(s, s + PIER, 0, yc - .24, .13, brick);
    k.put('plinth', s + PIER / 2, 0, 0, PIER / .54);
    k.put('capital', s + PIER / 2, GF - .34, 0, PIER / .56);
    k.put('capital', s + PIER / 2, yc - .6, 0, PIER / .58);
  }
  return { n, top };
}

// side and back walls: windows set into the brick, one stone-framed door
function side(k, le, H, brick, seed, entrance) {
  const two = H >= 5, yc = two ? H - .62 : H - .42, top = H + .24, holes = [];
  const n = le < 4.5 ? 0 : Math.max(1, Math.floor((le - 1) / 3.6)), bay = le / Math.max(1, n);
  for (let q = 0; q < n; q++) {
    const s = bay * (q + .5), isDoor = entrance && q === n - 1;
    if (isDoor) holes.push({ s0: s - .6, s1: s + .6, y0: 0, y1: 2.65, depth: .27, part: 'door' });
    else holes.push({ s0: s - .55, s1: s + .55, y0: 1.0, y1: 2.6, depth: .24, part: 'window' });
    if (two) { const y0 = 4.0, h = Math.min(1.75, yc - .62 - y0); if (h > .8) holes.push({ s0: s - .55, s1: s + .55, y0, y1: y0 + h, depth: .24, part: 'window' }); }
  }
  k.wall(0, le, 0, yc, holes, brick);
  for (const h of holes) k.put(h.part, (h.s0 + h.s1) / 2, h.y0, 0, 1, h.part === 'window' ? (h.y1 - h.y0) / 1.75 : 1, { cell: Math.floor(hash(seed, h.s0 + h.y0, 5) * 90) });
  crown(k, le, yc, top, brick, false);
  if (le > 1.2) for (const s of [0, le - PIER]) { k.pier(s, s + PIER, 0, yc - .24, .09, brick); k.put('plinth', s + PIER / 2, 0, -.04, PIER / .54); }
}

function building(b) {
  const seed = hash(b.x, b.z, 7) * 97, pick = (a, q) => a[Math.floor(hash(b.x, b.z, q) * a.length)], brick = pick(BRICK, 1);
  const k = new Bake({
    brick: [brick, L.bare], stone: [STONE, L.slab], paint: [pick(PAINT, 2), L.plain], wood: [pick(WOOD, 3), L.plain], dark: [IRON, L.plain], brass: [BRASS, L.plain],
    glass: [WHITE, L.pane], shopglass: [WHITE, L.shop], snow: [SNOW, L.snow + .3], awning: [pick(CLOTH, 4), L.plain], lamp: [GLOW, L.plain],
  });
  const p = b.p, n = p.length / 2; let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }
  let entrance = true;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, le = k.edge(p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]); if (le < .3) continue;
    if (i === b.f && le > 4) front(k, le, b.h, brick, seed);
    else { const door = entrance && le > 8; side(k, le, b.h, brick, seed + i, door); if (door) entrance = false; }
  }
  return k.geo();
}

// The facades of a square's kit buildings, or nothing. The meshes appear once the modules have arrived.
export function facadeKit(blds, material) {
  const mine = blds?.filter(inKit); if (!mine?.length) return null;
  const G = new THREE.Group(), fill = () => { for (const b of mine) { const m = new THREE.Mesh(building(b), material); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; G.add(m); } };
  parts ? fill() : load().then(fill);
  return G;
}
