// Real shop fronts on the nearest shops: lit channel letters, sliding doors, windows you can see into, pylon signs and the
// clutter outside. Each front is a handful of merged meshes and one painted sheet per brand, built near and freed far.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAN, leanTex } from './lean.js';
import { SZ } from './season.js';
import { drawSign, word, hoursText, PROMOS } from './brands.js';

const NEAR = 180, FAR = 230, MAX = LEAN ? 6 : 14;
const UNIT = { box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), quad: new THREE.PlaneGeometry(1, 1).toNonIndexed(), cyl: new THREE.CylinderGeometry(1, 1, 1, 10).toNonIndexed(), ball: new THREE.IcosahedronGeometry(1, 0) };
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

// collects coloured pieces and merges them: one mesh per material
export class Kit {
  constructor() { this.parts = new Map(); }
  add(bin, unit, color, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, uv) {
    const g = UNIT[unit].clone(); g.applyMatrix4(M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(sx, sy, sz)));
    C.set(color); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (uv) { const [u0, v0, u1, v1] = uv, a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u0 + a.getX(i) * (u1 - u0), v0 + a.getY(i) * (v1 - v0)); }
    (this.parts.get(bin) || this.parts.set(bin, []).get(bin)).push(g);
  }
  // y is the bottom of boxes and posts, the centre of everything else
  box(color, x, y, z, w, h, d, ry = 0, bin = 'solid', rx = 0, rz = 0) { this.add(bin, 'box', color, x, y + h / 2, z, w, h, d, ry, rx, rz); }
  cyl(color, x, y, z, r, h, bin = 'solid') { this.add(bin, 'cyl', color, x, y + h / 2, z, r, h, r); }
  ball(color, x, y, z, r, bin = 'solid', ry = r) { this.add(bin, 'ball', color, x, y, z, r, ry, r); }
  quad(bin, x, y, z, w, h, uv, ry = 0, color = '#ffffff', rx = 0) { this.add(bin, 'quad', color, x, y, z, w, h, 1, ry, rx, 0, uv); }
  build(group, mats) { const out = []; for (const [bin, list] of this.parts) { const g = mergeGeometries(list); for (const q of list) q.dispose(); const m = new THREE.Mesh(g, mats[bin]); m.castShadow = bin === 'solid' && !LEAN; m.receiveShadow = bin === 'solid'; group.add(m); out.push(g); } this.parts.clear(); return out; }
}
let shared;
export const sharedMats = () => shared || (shared = {
  solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  glass: new THREE.MeshStandardMaterial({ color: '#8fb6c4', roughness: .08, metalness: .4, transparent: true, opacity: .42, depthWrite: false }),
});
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return leanTex(t); };

// ----- the painted sheet, 1024 x 1024: sign, pylon face, inside view, posters, hours
const uv = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024];
const UV = { sign: uv(0, 0, 1024, 256), pylon: uv(0, 256, 512, 384), inside: uv(512, 256, 512, 384), poster: uv(0, 640, 256, 320), poster2: uv(256, 640, 256, 320), hours: uv(512, 640, 256, 256) };

// a one-point-perspective view through the window
function paintInside(g, x, y, w, h, b) {
  const q = (c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + p[0] * w, y + p[1] * h); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * w, y + p[i + 1] * h); g.fill(); };
  const r = (c, a, t, wd, ht) => { g.fillStyle = c; g.fillRect(x + a * w, y + t * h, wd * w, ht * h); };
  const th = b.theme, food = /fastfood|coffee|pizza|restaurant/.test(th), warm = food ? '#7a5238' : '#cfd6d8';
  r(warm, 0, 0, 1, 1); q(food ? '#4a3226' : '#b9c0c3', 0, 0, 1, 0, .78, .22, .22, .22); q(food ? '#8a684c' : '#9aa1a4', 0, 1, 1, 1, .78, .66, .22, .66); q(food ? '#5e4030' : '#d9dee0', 0, 0, .22, .22, .22, .66, 0, 1); q(food ? '#6a4836' : '#c6ccce', 1, 0, .78, .22, .78, .66, 1, 1);
  r(food ? '#2a1d18' : '#e8eced', .22, .22, .56, .44);
  for (let i = 0; i < 4; i++) { const k = i / 4; q('#fff3d0', .3 + k * .12, .03 + k * .16, .42 + k * .06, .03 + k * .16, .43 + k * .055, .06 + k * .16, .31 + k * .11, .06 + k * .16); }
  const hues = ['#d9443a', '#f0b429', '#2f7fc1', '#3f9b5b', '#f4efe4', '#7b3f98', '#e87d2f'];
  if (food) { // lit menu boards, counter, staff and tables
    for (let i = 0; i < 3; i++) { r('#111', .26 + i * .17, .26, .15, .14); r(b.acc, .27 + i * .17, .27, .13, .03); for (let k = 0; k < 3; k++) { r('#ffd98a', .27 + i * .17, .31 + k * .025, .09, .012); } }
    for (const a of [.34, .58]) { r(b.uni[0], a, .43, .06, .11); g.fillStyle = '#b9825c'; g.beginPath(); g.arc(x + (a + .03) * w, y + .405 * h, .028 * w, 0, 7); g.fill(); r(b.uni[1], a, .365, .06, .02); }
    r(b.bg, .24, .52, .52, .14); r('#e9dcc6', .23, .51, .54, .025);
    for (const [a, t, s] of [[.03, .74, 1], [.72, .74, 1], [.16, .63, .6], [.66, .63, .6]]) { r('#c08e5e', a, t, .24 * s, .035 * s); r('#222', a + .11 * s, t + .03 * s, .02 * s, .18 * s); r(b.acc, a - .02 * s, t + .02, .05 * s, .2 * s); r(b.acc, a + .21 * s, t + .02, .05 * s, .2 * s); }
  } else if (th === 'clothing') { for (let i = 0; i < 16; i++) r(hues[i % 7], .24 + i * .033, .34, .028, .2); r('#666', .23, .33, .55, .012); for (const a of [.1, .84]) { r(b.acc === b.bg ? '#555' : b.bg, a, .5, .08, .24); g.fillStyle = '#e3d5c5'; g.beginPath(); g.arc(x + (a + .04) * w, y + .46 * h, .03 * w, 0, 7); g.fill(); r('#aaa', a + .035, .74, .01, .14); } }
  else if (th === 'electronics') { for (let i = 0; i < 6; i++) { const a = .25 + (i % 3) * .175, t = .26 + (i / 3 | 0) * .17, gr = g.createLinearGradient(x + a * w, y + t * h, x + (a + .15) * w, y + (t + .13) * h); gr.addColorStop(0, '#1d4ed8'); gr.addColorStop(.5, '#22d3ee'); gr.addColorStop(1, '#a855f7'); r('#111', a, t, .16, .14); g.fillStyle = gr; g.fillRect(x + (a + .006) * w, y + (t + .008) * h, .148 * w, .124 * h); } r('#d8dadd', .06, .74, .88, .05); for (let i = 0; i < 9; i++) r('#16181c', .1 + i * .092, .69, .045, .055); }
  else { // shelves running to the back, both sides and the far wall
    for (let l = 0; l < 4; l++) { for (let i = 0; i < 17; i++) r(hues[(i * 3 + l * 5) % 7], .235 + i * .031, .27 + l * .09, .024, .06); r('#777', .22, .335 + l * .09, .56, .008); }
    for (const s of [-1, 1]) for (let l = 0; l < 4; l++) for (let i = 0; i < 6; i++) { const k = i / 6, a = s < 0 ? .02 + k * .2 : .98 - k * .2 - .035, t = .14 + l * .17 + k * (.16 - l * .08), hh = .12 - k * .06; r(hues[(i + l * 2 + (s > 0 ? 3 : 0)) % 7], a, t, .032 - k * .012, hh); }
    r(b.bg, .36, .56, .28, .1); r('#f4f1ea', .35, .55, .3, .02);
  }
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(.35, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(190,220,255,.1)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function paintSheet(b, seed, gu) {
  const k = LEAN ? .5 : 1, c = canvas(1024 * k, 1024 * k), g = c.getContext('2d'); g.scale(k, k);
  drawSign(g, 1024, 256, b);
  // pylon face
  g.save(); g.translate(0, 256); g.fillStyle = b.bg; g.fillRect(0, 0, 512, 384); g.save(); g.translate(0, 40); g.scale(.5, .5); drawSign(g, 1024, 256, b); g.restore();
  g.fillStyle = '#15171a'; g.fillRect(36, 200, 440, 150); word(g, b.drive ? 'ડ્રાઇવ-થ્રુ' : 'ખુલ્લું', 256, 236, 44, '#ffd76a', { font: 'guj', max: 420 }); word(g, b.drive ? 'DRIVE-THRU' : hoursText(b.hours).en, 256, 282, 36, '#fff', { max: 420 }); word(g, PROMOS[seed % PROMOS.length].gu, 256, 326, 26, '#9fe0ff', { font: 'guj', wt: 600, max: 420 }); g.restore();
  paintInside(g, 512, 256, 512, 384, b);
  for (const i of [0, 1]) { const p = PROMOS[(seed + i * 3 + 1) % PROMOS.length], x = i * 256; g.fillStyle = i ? '#fdf6e3' : b.bg; g.fillRect(x + 8, 648, 240, 304); const fg = i ? '#7c1230' : b.fg; const lines = []; let l = ''; for (const s of p.gu.split(' ')) { if ((l + ' ' + s).length > 13 && l) { lines.push(l); l = s; } else l = l ? l + ' ' + s : s; } lines.push(l); lines.forEach((t, n) => word(g, t, x + 128, 710 + n * 46, 34, fg, { font: 'guj', max: 220 })); word(g, p.en, x + 128, 920, 18, fg, { font: 'sans', wt: 600, max: 224 }); }
  g.fillStyle = '#fff'; g.fillRect(520, 648, 240, 240); word(g, gu ? gu : b.show, 640, 690, 30, '#111', { font: 'guj', max: 220 }); const t = hoursText(b.hours); word(g, t.gu, 640, 760, 30, '#111', { font: 'guj', max: 220 }); word(g, t.en, 640, 806, 24, '#333', { max: 220 }); word(g, '♿  VISA · Interac', 640, 852, 20, '#555', { font: 'sans', wt: 600, max: 220 });
  return c;
}
const sheets = new Map();
function takeSheet(b, seed) {
  let s = sheets.get(b.id); if (s) { s.n++; return s; }
  const t = texture(paintSheet(b, seed));
  const art = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .2, vertexColors: true, alphaTest: .4, roughness: .5 });
  const side = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, alphaTest: .4 });
  s = { n: 1, t, art, side, id: b.id }; sheets.set(b.id, s); return s;
}
const giveSheet = s => { if (--s.n) return; s.t.dispose(); s.art.dispose(); s.side.dispose(); sheets.delete(s.id); };

const THEME_WALL = { fastfood: '#8c8076', coffee: '#6e5546', pizza: '#a0503c', restaurant: '#4a4038', supermarket: '#cfc8ba', bigbox: '#b9b4aa', electronics: '#3d4450', pharmacy: '#e4e2dc', clothing: '#2f2f33', fuelshop: '#d8d4cb', furniture: '#d5cec2', boutique: '#b7a48e', bank: '#c9c6bf' };

export class Storefronts {
  constructor(G) { this.G = G; this.live = new Map(); this.t = 0; this.list = null; }
  update(dt) {
    const G = this.G, F = G.focus;
    if (G.inside) return;
    if ((this.t -= dt) < 0) { this.t = .25; this.stream(F); }
    const night = G.sky.U.night.value, M = sharedMats(); M.glow.color.setScalar(.45 + night * .75);
    for (const f of this.live.values()) {
      f.sheet.art.emissiveIntensity = .14 + night * .85;
      const d = Math.hypot(f.s.x - F.x, f.s.z - F.z), want = d < 3.4 && G.shops.open(f.s) ? 1 : 0;
      if (f.doors && Math.abs(f.open - want) > .001) { f.open += (want - f.open) * Math.min(1, dt * 5); f.doors[0].position.x = -.5 - f.open * .8; f.doors[1].position.x = .5 + f.open * .8; }
    }
  }
  // nearest first, chains a little ahead of independents; one new front per tick so nothing hitches
  stream(F) {
    this.list ||= this.G.shops.list.filter(s => s.brand && s.sy !== undefined && !['vault', 'office', 'dc', 'tune'].includes(s.kind));
    const want = [];
    for (const s of this.list) { const d = Math.hypot(s.x - F.x, s.z - F.z); if (d < (this.live.has(s) ? FAR : NEAR)) want.push([d * (s.brand.chain ? .7 : 1) * (this.live.has(s) ? .9 : 1), s]); }
    want.sort((a, b) => a[0] - b[0]); if (want.length > MAX) want.length = MAX;
    const keep = new Set(want.map(w => w[1]));
    for (const [s, f] of this.live) if (!keep.has(s)) this.free(s, f);
    for (const [, s] of want) if (!this.live.has(s)) { this.live.set(s, this.make(s)); break; }
  }
  free(s, f) { this.G.scene.remove(f.g); for (const g of f.geos) g.dispose(); for (const w of f.walls) this.G.walls.remove(w); giveSheet(f.sheet); this.live.delete(s); }
  clear() { for (const [s, f] of this.live) this.free(s, f); }
  // how far the wall runs each side of the sign, and how close the next sign is
  room(sx, sz, a) {
    const M = this.G.M, ux = Math.cos(a), uz = -Math.sin(a), nx = Math.sin(a), nz = Math.cos(a); let half = 3.2;
    for (const b of M.blds) { if (Math.abs(b.x - sx) > b.r + 2 || Math.abs(b.z - sz) > b.r + 2) continue; const p = b.p, n = p.length / 2;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = p[i * 2] - sx, z0 = p[i * 2 + 1] - sz, x1 = p[j * 2] - sx, z1 = p[j * 2 + 1] - sz; if (Math.abs(x0 * nx + z0 * nz) > .6 || Math.abs(x1 * nx + z1 * nz) > .6) continue; const u0 = x0 * ux + z0 * uz, u1 = x1 * ux + z1 * uz, lo = Math.min(u0, u1), hi = Math.max(u0, u1); if (lo < 0 && hi > 0) half = Math.min(-lo, hi); } }
    for (const s of M.signs) { const dx = s[0] / 10 - sx, dz = s[1] / 10 - sz; if (Math.abs(dx) > 16 || Math.abs(dz) > 16 || !dx && !dz || Math.abs(dx * nx + dz * nz) > 1) continue; const u = Math.abs(dx * ux + dz * uz); if (u > .5) half = Math.min(half, u / 2); }
    return half;
  }
  make(s) {
    const G = this.G, b = s.brand, a = s.yaw, sn = Math.sin(a), cs = Math.cos(a), ox = s.x - sn * 1.7, oz = s.z - cs * 1.7, sheet = takeSheet(b, s.seed), k = new Kit(), walls = [];
    const world = (x, z) => [ox + x * cs + z * sn, oz - x * sn + z * cs];
    const free = (x, z, r = .3) => { const [wx, wz] = world(x, z), p = { x: wx, z: wz }; if (G.walls.push(p, r) || G.walls.inside(G.M, wx, wz)) return false; const q = G.roads.near(wx, wz, null); return !q || q.d > q.e.w / 2 + r + .2; };
    const solid = (x, z, w, d) => { const c = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]].map(q => world(...q)); for (let i = 0; i < 4; i++) walls.push(G.walls.add(...c[i], ...c[(i + 1) % 4], 1.1)); };
    const big = !!b.big, W = Math.max(Math.min(this.room(ox, oz, a) - .05, big ? 7.5 : 4.6), s.sw / 2 + .12, 1.75), fb = Math.max(2.45, s.sy - .12), fh = Math.max(s.sy + 1.2 - fb, big ? 1.55 : 1.2), top = fb + fh;
    const wall = b.wall || THEME_WALL[b.theme] || '#9a948a';
    // fascia, parapet and cladding
    k.box(b.bg, 0, fb, .2, W * 2, fh, .44);
    k.box('#2b2d31', 0, top, .2, W * 2 + .1, .09, .52); k.box('#2b2d31', 0, fb - .06, .2, W * 2 + .06, .06, .5);
    if (b.stripes) b.stripes.forEach((c, i) => k.box(c, 0, fb + .05 + i * .075, .425, W * 2, .07, .01));
    for (const x of [-W + .13, W - .13]) { k.box(wall, x, 0, .09, .26, fb, .2); k.box('#34373c', x, 0, .1, .3, .32, .24); }
    k.box('#34373c', -(W + 1.06) / 2, 0, .07, W - 1.06, .42, .14); k.box('#34373c', (W + 1.06) / 2, 0, .07, W - 1.06, .42, .14);
    k.box(wall, 0, 2.38, .06, W * 2 - .5, fb - 2.38, .12);
    if (b.roof) { k.box(b.acc, 0, top, .2, W * 1.7, .22, .8, 0, 'solid', 0, 0); k.box(b.acc, 0, top + .22, .2, W * 1.15, .3, .62); for (const s of [-1, 1]) k.box(b.acc, s * W * .72, top + .14, .2, W * .5, .16, .7, 0, 'solid', 0, -s * .34); }
    // lit letters, standing off the fascia in layers so their edges show
    let lw = Math.min(W * 2 - .2, (fh - .06) * 4), lh = lw / 4; if (b.solo && lh < fh * .8) { lh = fh * .92; lw = lh * 4; if (lw > W * 2 + .4) { lw = W * 2 + .4; lh = lw / 4; } }
    const ly = fb + fh / 2;
    for (let i = 0; i < (LEAN ? 1 : 3); i++) k.quad('side', 0, ly, .435 + i * .022, lw, lh, UV.sign, 0, '#5a5a5a');
    k.quad('art', 0, ly, .505, lw, lh, UV.sign);
    for (let x = -W + .5; x <= W - .4; x += 1.1) k.box('#fff2cf', x, fb - .09, .4, .2, .03, .09, 0, 'glow');
    // entrance: frame, mat and the dark hall behind the sliding doors
    k.quad('art', 0, 1.18, .045, 2.02, 2.32, UV.inside, 0, '#8a8a8a');
    for (const x of [-1.07, 1.07]) k.box('#c9ced2', x, 0, .13, .12, 2.4, .26);
    k.box('#c9ced2', 0, 2.34, .14, 2.26, .14, .28); k.box('#111316', 0, 2.37, .29, .3, .08, .02); k.box('#5dff9a', 0, 2.4, .302, .04, .03, .01, 0, 'glow');
    k.box('#3a3d42', 0, 0, .55, 1.9, .025, .8);
    // windows either side
    const ww = W - .26 - 1.13;
    if (ww > .35) for (const sd of [-1, 1]) {
      const cx = sd * (1.13 + ww / 2), crop = [...UV.inside]; const du = crop[2] - crop[0], f = Math.min(1, ww / 2.6); crop[0] += du * (sd < 0 ? 0 : 1 - f); crop[2] = crop[0] + du * f;
      k.quad('art', cx, 1.36, .05, ww, 1.9, crop);
      const n = Math.max(1, Math.round(ww / 1.3)); for (let i = 0; i <= n; i++) k.box('#2e3135', sd * (1.13 + i * ww / n), .41, .11, .055, 1.92, .1);
      k.box('#2e3135', cx, 2.3, .11, ww, .08, .1); k.box('#8e9398', cx, .38, .14, ww + .05, .07, .2); k.box('#2e3135', cx, 1.9, .09, ww, .035, .06);
      // something real just behind the glass
      for (let i = 0; i < Math.min(5, ww * 2.2 | 0); i++) { const x = sd * (1.4 + i * .42); if (b.theme === 'clothing') { k.cyl('#d8d2c8', x, .45, .09, .015, .7); k.box(['#c97b84', '#4a5a78', '#d9a441', '#8ba888'][i % 4], x, .85, .09, .26, .52, .09); k.ball('#d8c4ac', x, 1.52, .09, .09); } else if (!/coffee|fastfood|pizza|restaurant|bank/.test(b.theme)) { k.box('#cfd2d4', x, .45, .09, .36, .04, .1); k.box(['#d9443a', '#f0b429', '#2f7fc1', '#3f9b5b'][(i + s.seed) % 4], x, .49, .09, .24, .2 + (i % 3) * .08, .08); } }
    }
    if (ww > 1) { k.quad('art', -(W - .75), 1.2, .17, .56, .7, UV.poster); k.quad('art', W - .75, 1.2, .17, .56, .7, UV.poster2); }
    k.quad('art', 1.4, 1.45, .175, .36, .36, UV.hours);
    if (/coffee|restaurant|pizza|boutique|clothing/.test(b.theme) && !big) for (const sd of ww > .35 ? [-1, 1] : []) { const cx = sd * (1.13 + ww / 2); for (let i = 0, n = Math.max(2, ww / .3 | 0); i < n; i++) { const x = sd * (1.13 + (i + .5) * ww / n); k.box(i % 2 ? '#f4efe6' : b.bg === '#f4f1ea' || b.bg === '#fbf7ee' ? b.acc : b.bg, x, 2.27, .48, ww / n + .005, .04, .74, 0, 'solid', .38); k.box(i % 2 ? '#f4efe6' : b.acc, x, 2.04, .82, ww / n - .02, .15, .02); } k.box('#555a60', cx, 2.42, .14, ww, .05, .05); }
    // outside: seasonal pots, bins, bollards, trolleys, propane
    const snow = SZ.sno.value > .25;
    for (const x of [-1.38, 1.38]) if (free(x, .45, .18)) { k.cyl('#5c554d', x, 0, .45, .2, .42); if (snow) { k.ball('#2f5d40', x, .66, .45, .17, 'solid', .34); k.ball('#f2f5f8', x, .92, .45, .09); k.ball('#c8102e', x + .1, .62, .58, .04, 'glow'); } else { k.ball('#3f7d4c', x, .5, .45, .2, 'solid', .14); for (let i = 0; i < 7; i++) k.ball(['#e8477c', '#f0b429', '#f4f0f8', '#8e5bd1'][(i + s.seed) % 4], x + Math.cos(i * .9) * .13, .6 + (i % 3) * .02, .45 + Math.sin(i * .9) * .13, .05); } }
    if (W > 2.4 && free(-2, .4)) { k.cyl('#2f4a3a', -2, 0, .42, .2, .85); k.cyl('#1c1f22', -2, .85, .42, .23, .06); solid(-2, .42, .4, .4); }
    if (big || b.pylon && b.theme !== 'coffee') for (const x of [-2.7, -1.6, 1.6, 2.7]) if (Math.abs(x) < W && free(x, 1.35, .16)) { k.cyl('#e6b422', x, 0, 1.35, .09, .95); k.ball('#e6b422', x, .97, 1.35, .09); solid(x, 1.35, .14, .14); }
    if (b.trolley && W > 2.6) { const x = W - .9; if (free(x, .95, .7)) { for (let i = 0; i < 4; i++) { const z = .55 + i * .24; k.box('#9aa0a6', x, .38, z, .52, .04, .3); for (const u of [-.25, .25]) { k.box('#b8bec4', x + u, .42, z, .03, .34, .28); k.box('#63686e', x + u, .08, z, .03, .3, .03); k.cyl('#111', x + u, 0, z, .05, .08); } k.box('#b8bec4', x, .42, z - .13, .52, .34, .02); k.box(b.trolley, x, .8, z + .17, .56, .045, .045); } for (const u of [-.42, .42]) k.box('#8d939a', x + u, 0, .9, .045, .95, 1.1); solid(x, .9, .9, 1.1); } }
    if (b.cage && W > 2.6) { const x = -(W - .85); if (free(x, .75, .6)) { for (const u of [-.55, 0, .55]) for (const z of [.5, 1]) k.box('#6d737a', x + u, 0, z, .04, 1.4, .04); for (const y of [.05, .7, 1.36]) { k.box('#6d737a', x, y, 1, 1.14, .04, .04); k.box('#6d737a', x, y, .75, 1.14, .025, .5); } for (let i = 0; i < 4; i++) for (const y of [.09, .73]) { k.cyl('#e7e9ea', x - .41 + i * .27, y, .75, .12, .38); k.ball('#e7e9ea', x - .41 + i * .27, y + .4, .75, .11, 'solid', .07); } k.box('#c8102e', x, 1.4, 1, .8, .18, .03); solid(x, .75, 1.2, .55); } }
    if (b.pylon) this.pylon(k, s, b, ox, oz, a, world, solid);
    const g = new THREE.Group(); g.position.set(ox, 0, oz); g.rotation.y = a;
    const geos = k.build(g, { ...sharedMats(), art: sheet.art, side: sheet.side });
    const leaf = new THREE.BoxGeometry(.98, 2.22, .04); geos.push(leaf);
    const doors = [-.5, .5].map(x => { const m = new THREE.Mesh(leaf, sharedMats().glass); m.position.set(x, 1.14, .14); g.add(m); return m; });
    G.scene.add(g);
    return { s, g, geos, walls, sheet, doors, open: 0 };
  }
  // a tall sign at the kerb, only on real streets (never among houses) with room between the shop and the road
  pylon(k, s, b, ox, oz, a, world, solid) {
    const G = this.G, q = G.roads.near(ox, oz, e => e.main && e.c < 3, 45); if (!q) return;
    const dx = q.x - ox, dz = q.z - oz, d = Math.hypot(dx, dz), back = q.e.w / 2 + 1.6; if (d - back < 6) return;
    const tx = -dz / d, tz = dx / d;
    for (const off of [6, -6, 9, -9]) {
      const px = q.x - dx / d * back + tx * off, pz = q.z - dz / d * back + tz * off; if (!G.clear(px, pz, 1.1, .3)) continue;
      const lx = (px - ox) * Math.cos(a) - (pz - oz) * Math.sin(a), lz = (px - ox) * Math.sin(a) + (pz - oz) * Math.cos(a);
      // faces look up and down the road
      const ry = Math.atan2(tx, tz) - a, ux = Math.cos(ry), uz = -Math.sin(ry), h = b.big ? 7 : 5.4, w = b.big ? 3.2 : 2.4, fh = w * .75;
      for (const u of [-w * .32, w * .32]) k.box('#8b9197', lx + ux * u, 0, lz + uz * u, .16, h - fh, .16, ry);
      k.box('#2b2e33', lx, h - fh - .06, lz, w + .14, fh + .12, .26, ry);
      for (const side of [0, Math.PI]) k.quad('art', lx + Math.sin(ry + side) * .14, h - fh / 2, lz + Math.cos(ry + side) * .14, w, fh, UV.pylon, ry + side);
      k.box('#4a4f55', lx, 0, lz, w * .8, .2, .5, ry);
      solid(lx - ux * w * .32, lz - uz * w * .32, .2, .2); solid(lx + ux * w * .32, lz + uz * w * .32, .2, .2); return;
    }
  }
}
