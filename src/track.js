// The Regina Grand Prix: a closed racing circuit on the open field beside Fleet Street, with pits, grandstands and lights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAN } from './lean.js';
import { X } from './lifeui.js';
const CX = 4879, CZ = -2483, HALF = 6.6, KERB = 7.7, OUT = 13;
const P = [[-260, 185], [-100, 188], [80, 188], [230, 182], [318, 140], [325, 70], [262, 28], [170, 40], [95, 75], [20, 62], [-5, 0], [55, -48], [160, -55], [270, -70], [325, -120], [300, -180], [215, -195], [100, -165], [0, -150], [-90, -185], [-200, -192], [-290, -165], [-318, -100], [-270, -45], [-190, -30], [-150, 20], [-190, 70], [-270, 75], [-335, 115], [-320, 170]];
const curve = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(CX + x, 0, CZ + z)), true, 'centripetal'), N = Math.round(curve.getLength() / 4), LINE = curve.getSpacedPoints(N).slice(0, N).map(p => [p.x, p.z]);
const WAY = [[4470, -2339], [4500, -2305], [4535, -2283], [4600, -2270], [4760, -2269], [5010, -2269]]; // the service road to the paddock
export const GATE = { x: 4470, z: -2339 }, GRID = { x: LINE[14][0], z: LINE[14][1] }, inVenue = (x, z) => Math.abs(x - CX) < 385 && Math.abs(z - CZ) < 250;
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };
const CELL = 24, cells = new Map(); LINE.forEach((p, i) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (Math.floor(p[0] / CELL) + a) + ',' + (Math.floor(p[1] / CELL) + b); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(i); } });
export function offLine(x, z) { let d = 99; for (const i of cells.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || []) d = Math.min(d, seg(x, z, LINE[i], LINE[(i + 1) % N])); return d; }
export function onTrack(x, z, pad = 0) { if (Math.abs(x - 4860) > 420 || !(Math.abs(z - CZ) < 260)) return false; if (offLine(x, z) < OUT + pad) return true; for (let i = 1; i < WAY.length; i++) if (seg(x, z, WAY[i - 1], WAY[i]) < (i > 3 ? 13 : 4.5) + pad) return true; return false; }
// the same line as many times as there are laps, for the race code
export const lapPoints = laps => { const o = []; for (let l = 0; l < laps; l++) for (let i = 0; i < N; i++) o.push(LINE[(i + 4) % N]); for (let i = 0; i < 12; i++) o.push(LINE[(i + 4) % N]); return o.filter((_, i) => !(i % 2)); };
const bend = i => { const a = LINE[(i + N - 4) % N], b = LINE[i % N], c = LINE[(i + 4) % N]; return Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])); };
function ribbon(pts, cols, closed) { // cols: [from, to, colour(i), height]; from and to may follow the line
  const pos = [], col = [], c = new THREE.Color(), n = pts.length, at = i => { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [pts[i % n][0], pts[i % n][1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const val = (f, i) => typeof f === 'function' ? f(i % n) : f;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i), b = at((i + 1) % n); for (const [f, t, k, y = .025] of cols) { const q = k(i); if (q === null) continue; c.set(q); const v = (p, o, h) => [p[0] + p[2] * o, h, p[1] + p[3] * o], h = Array.isArray(y) ? y : [y, y], A = v(a, val(f, i), h[0]), B = v(a, val(t, i), h[1]), C = v(b, val(f, i + 1), h[0]), D = v(b, val(t, i + 1), h[1]); pos.push(...A, ...C, ...B, ...B, ...C, ...D); for (let j = 0; j < 6; j++) col.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const up = new Float32Array(pos.length); for (let i = 1; i < up.length; i += 3) up[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); return g;
}
const paint = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (w, h, d, x, y, z, c, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return paint(g, c); };
// every letter and number around the circuit lives in one picture, so all boards are one draw
const ADS = [['ફાફડા ફ્યુઅલ', 'FAFDA FUEL', '#f0b429', '#1a1a1a'], ['ઢોકળા ટાયર્સ', 'DHOKLA TYRES', '#15161a', '#ffd23a'], ['કટિંગ ચા ઓઇલ', 'CUTTING CHAI OIL', '#7a3a1c', '#fff2dc'], ['કાકા બ્રેક્સ', 'KAKA BRAKES', '#c3202d', '#fff'], ['થેપલા ટર્બો', 'THEPLA TURBO', '#1f7a4d', '#fff'], ['જલેબી લેપ્સ', 'JALEBI LAPS', '#e8661c', '#fff'], ['ખમણ બેંક', 'KHAMAN BANK', '#1f4fa8', '#fff'], ['ગાંઠિયા મોટર્સ', 'GATHIYA MOTORS', '#e9e7df', '#8a1620']];
const CELLS = { gp: [0, 0, 1024, 72], name: [0, 72, 1024, 68], way: [512, 400, 512, 114], 150: [0, 400, 128, 128], 100: [128, 400, 128, 128], 50: [256, 400, 128, 128], flag: [384, 400, 96, 64] };
ADS.forEach((a, i) => CELLS['ad' + i] = [i % 2 * 512, 144 + (i >> 1) * 64, 512, 64]); for (let i = 1; i <= 10; i++) CELLS['n' + i] = [(i - 1) * 64, 528, 64, 80];
function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  const cell = (k, t, bg, fg, size = .62) => { const [u, v, w, h] = CELLS[k]; x.fillStyle = bg; x.fillRect(u, v, w, h); x.fillStyle = fg; x.font = `800 ${Math.round(h * size)}px "Baloo Bhai 2", sans-serif`; x.fillText(t, u + w / 2, v + h * .54, w * .94); };
  cell('gp', 'રેજાઈના ગ્રાં પ્રી  ·  REGINA GP', '#c3202d', '#fff'); cell('name', 'REGINA GRAND PRIX CIRCUIT', '#14161b', '#fff'); cell('way', '← F1  રેસ ટ્રેક', '#c3202d', '#fff');
  for (const d of [150, 100, 50]) cell(d, String(d), '#f1f0ea', '#14161b', .5); cell('flag', '', '#ffd21c', '#000');
  ADS.forEach(([gu, en, bg, fg], i) => cell('ad' + i, gu + '  ' + en, bg, fg, .56)); for (let i = 1; i <= 10; i++) cell('n' + i, String(i), '#e9e9e4', '#16181d', .7);
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.anisotropy = 4; return T;
}
const board = (k, w, h, x, y, z, yaw) => { const g = new THREE.PlaneGeometry(w, h), [u, v, a, b] = CELLS[k], uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (u + 1 + uv.getX(i) * (a - 2)) / 1024, 1 - (v + 1 + (1 - uv.getY(i)) * (b - 2)) / 1024); g.rotateY(yaw); g.translate(x, y, z); return g; };
function wires() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = 'rgba(96,104,112,.8)'; x.lineWidth = 1.8;
  for (let i = -64; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); }
  const T = new THREE.CanvasTexture(c); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = T.wrapT = THREE.RepeatWrapping; T.anisotropy = 4; return T;
}
function tyres() { // three tyres with pinched seams; the top one carries the painted belt
  const g = new THREE.CylinderGeometry(.43, .43, 1.14, 5, 6, true).translate(0, .57, 0).toNonIndexed(), P = g.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const r = Math.round(P.getY(i) / .19), k = r % 2 ? 1.07 : .86; P.setXYZ(i, P.getX(i) * k, P.getY(i), P.getZ(i) * k); }
  for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, v = y > .76 && y < .97 ? .8 : .012 + (Math.floor(y / .19) % 2) * .01; col.fill(v, i * 3, i * 3 + 9); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  const top = paint(new THREE.CircleGeometry(.37, 5).rotateX(-Math.PI / 2).translate(0, 1.14, 0), '#141416');
  return mergeGeometries([g, top]);
}
export class Track {
  constructor(G) { this.G = G; this.g = null; this.fl = { value: 0 }; }
  build() {
    const G = this.G, g = this.g = new THREE.Group(), W = G.walls, grey = ['#505358', '#53565b', '#4d5055', '#55585d'], at = i => LINE[((i % N) + N) % N];
    const K = LINE.map((_, i) => bend(i)), wide = (i, r) => { let s = 0; for (let j = -r; j <= r; j++) s += K[(i + j + N) % N]; return s / (2 * r + 1); };
    const dirs = LINE.map((_, i) => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const side = (i, s, o) => { const j = ((i % N) + N) % N, p = LINE[j], [ux, uz] = dirs[j]; return [p[0] - uz * s * o, p[1] + ux * s * o]; }; // s = which side, o = metres from the centre
    const gravel = (i, s) => { const k = wide(i, 2); return Math.abs(k) > .12 && (k > 0 ? s < 0 : s > 0); }, piled = (i, s) => gravel(i, s) && Math.abs(wide(i, 2)) > .34; // outside of a tight bend
    // ---- the ground: asphalt, rubber on the racing line, kerbs, gravel traps, painted lines, grid
    const ro = LINE.map((_, i) => Math.max(-3.9, Math.min(3.9, (wide(i, 3) * 2 - wide(i, 14)) * 22)));
    const brake = LINE.map((_, i) => { let m = 0; for (let j = 3; j < 16; j++) m = Math.max(m, Math.abs(K[(i + j) % N])); return Math.abs(K[i]) < .12 && m > .12 ? 1 : 0; });
    const c = new THREE.Color(), dark = (hex, k) => '#' + c.set(hex).multiplyScalar(k).getHexString(), tar = i => grey[i * 7 % 4], mark = k => i => dark(tar(i), 1 - k - brake[i] * .3 - (i * 13 % 5) * .012);
    const edge = () => '#dcdcd6', hasKerb = i => Math.abs(K[i]) > .09, shoulder = i => hasKerb(i) ? null : '#5b5f64';
    const run = s => i => gravel(i, s) ? ['#a8936f', '#9d8968', '#b29d79'][i * 5 % 3] : Math.abs(K[i]) > .16 ? i % 4 < 2 ? '#2d5f9e' : '#34689f' : '#64686d';
    const q = (i, d) => ro[i] + d, lay = [ribbon(LINE, [[-OUT, -KERB, run(-1)], [-KERB, -HALF, shoulder], [-HALF, -HALF + .22, edge], [-HALF + .22, i => q(i, -1.9), tar], [i => q(i, -1.9), i => q(i, -.75), mark(.3)], [i => q(i, -.75), i => q(i, .75), mark(.15)], [i => q(i, .75), i => q(i, 1.9), mark(.3)], [i => q(i, 1.9), HALF - .22, tar], [HALF - .22, HALF, edge], [HALF, KERB, shoulder], [KERB, OUT, run(1)]], true), ribbon(WAY.slice(0, 4), [[-4, 4, () => '#5c6065']]), ribbon(WAY.slice(3), [[-9, 9, () => '#6a6e73']])];
    const fine = curve.getSpacedPoints(N * 2).slice(0, N * 2).map(p => [p.x, p.z]), kc = i => hasKerb(i >> 1) ? dark(i % 2 ? '#c2222c' : '#e4e3dd', 1 - (i * 37 % 11) * .022 - (i * 17 % 29 < 3 ? .18 : 0)) : null;
    lay.push(ribbon(fine, [[-HALF - 1.2, -HALF, kc, [.075, .032]], [HALF, HALF + 1.2, kc, [.032, .075]]], true));
    { const [x, z] = LINE[17], n = LINE[18], a = Math.atan2(n[0] - x, n[1] - z); const flat = (w, d, ox, oz, col) => { const b = new THREE.PlaneGeometry(w, d); b.rotateX(-Math.PI / 2); b.translate(ox, 0, oz); b.rotateY(a); b.translate(x, .045, z); return paint(b, col); };
      for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) lay.push(flat(.62, .62, -5.9 + i * .62, j * .62, (i + j) % 2 ? '#f2f2ee' : '#15161a'));
      for (let i = 0; i < 8; i++) { const s = i % 2 ? 1.9 : -1.9, o = -6 - Math.floor(i / 2) * 8; lay.push(flat(2.4, .16, s, o + 2.9, '#efefec'), flat(.16, 1.4, s - 1.2, o + 2.2, '#efefec'), flat(.16, 1.4, s + 1.2, o + 2.2, '#efefec')); } this.start = { x, z, a }; }
    const road = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30, side: THREE.DoubleSide });
    road.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}').replace('#include <color_fragment>', '#include <color_fragment>\nfloat fd=smoothstep(60.,8.,length(cameraPosition-vWp));diffuseColor.rgb*=.86+.2*nn(vWp.xz*.35)+fd*.3*(nn(vWp.xz*38.)-.5);if(diffuseColor.r>diffuseColor.b*1.5&&diffuseColor.r<.5)diffuseColor.rgb*=1.+fd*.9*(nn(vWp.xz*14.)-.5);').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(1.,.95,.86)*uFl*(.75+.5*nn(vWp.xz*.028));\n#include <opaque_fragment>').replace('varying vec3 vWp;float hh', 'varying vec3 vWp;uniform float uFl;float hh'); s.uniforms.uFl = this.fl; };
    { const m = new THREE.Mesh(mergeGeometries(lay), road); m.receiveShadow = true; g.add(m); }
    // ---- three-rail barrier, catch fence, tyre stacks; all solid
    const B = [], S = [], rail = [], railC = [], posts = [], fp = [], fu = [], stacks = [], wall = (a, b, h) => W.add(a[0], a[1], b[0], b[1], h), O = OUT + 2.2;
    const nearWay = (x, z) => { for (let i = 1; i < WAY.length; i++) if (seg(x, z, WAY[i - 1], WAY[i]) < (i > 3 ? 10.5 : 6.5)) return true; return false; };
    const open = ([x, z]) => offLine(x, z) < OUT + 1 || nearWay(x, z) || x < 4560 && z > -2330 || x > 4740 && x < 5030 && z > CZ + 195 && z < CZ + 230; // other track, service road, gate, pit lane
    const quad = (out, a, b, y0, y1) => out.push(a[0], y0, a[1], b[0], y0, b[1], a[0], y1, a[1], a[0], y1, a[1], b[0], y0, b[1], b[0], y1, b[1]);
    for (const s of [-1, 1]) { let run = 0; for (let i = 0; i < N; i++) {
      const a = side(i, s, O), b = side(i + 1, s, O), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 9 || open(a) || open(b) || open([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) { run = 0; continue; }
      for (const [y, h, col] of [[.22, .24, .42], [.55, .24, .5], [.88, .24, .46]]) { quad(rail, a, b, y, y + h); for (let j = 0; j < 6; j++) railC.push(col, col * 1.03, col * 1.06); }
      const tall = !(run++ % 2); if (i % (LEAN ? 4 : 2) === 0) posts.push([a, tall ? 3.5 : 1.2]);
      const fa = side(i, s, O + .5), fb = side(i + 1, s, O + .5); quad(fp, fa, fb, 1.15, 3.4); fu.push(0, 0, l, 0, 0, 2.25, 0, 2.25, l, 0, l, 2.25);
      if (piled(i, s)) { const ta = side(i, s, O - .7), tb = side(i + 1, s, O - .7), n = Math.max(1, Math.round(l / (LEAN ? 2.2 : 1.1))); for (let j = 0; j < n; j++) stacks.push([ta[0] + (tb[0] - ta[0]) * j / n, ta[1] + (tb[1] - ta[1]) * j / n, Math.floor(i / 2) % 2]); wall(side(i, s, O - 1.1), side(i + 1, s, O - 1.1), 1.2); }
      else wall(a, b, 1.2);
      if (i % 11 === (s > 0 ? 3 : 8) && Math.abs(K[i]) < .06) { const m = side(i, s, O - .15), n = side(i + 1, s, O - .15); S.push(board('ad' + (posts.length + i) % 8, Math.min(6.4, l * 1.6), .8, (m[0] + n[0]) / 2, .68, (m[1] + n[1]) / 2, Math.atan2(dirs[i][1] * s, -dirs[i][0] * s))); }
    } }
    { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .65, side: THREE.DoubleSide }), r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(rail, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(railC, 3)); r.computeVertexNormals(); const R = new THREE.Mesh(r, m); R.receiveShadow = true; g.add(R);
      const pg = paint(new THREE.CylinderGeometry(.1, .1, 1, 3, 1, true).translate(0, .5, 0), '#6d7277'), I = new THREE.InstancedMesh(pg, m, posts.length), M = new THREE.Matrix4(); posts.forEach(([[x, z], h], i) => I.setMatrixAt(i, M.makeScale(1, h, 1).setPosition(x, 0, z))); g.add(I);
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); f.computeVertexNormals(); g.add(new THREE.Mesh(f, new THREE.MeshStandardMaterial({ map: wires(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .5, metalness: .4 })));
      const T = new THREE.InstancedMesh(tyres(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), stacks.length); stacks.forEach(([x, z, red], i) => { T.setMatrixAt(i, M.makeRotationY(i * 2.4).setPosition(x, 0, z)); T.setColorAt(i, c.set(red ? '#d02430' : '#f0efe8')); }); g.add(T); }
    // ---- distance boards before the heavy braking, marshal posts with a yellow flag at the bends
    let last = -99; for (let i = 0; i < N; i++) { if (!(Math.abs(K[i]) > .14 && Math.abs(K[(i + N - 1) % N]) <= .14 && i - last > 20)) continue; last = i; const s = K[i] > 0 ? -1 : 1;
      for (const [d, n] of [[150, 37], [100, 25], [50, 12]]) { const j = (i - n + N) % N, [x, z] = side(j, s, HALF + 3.4); if (Math.abs(K[j]) > .1 || offLine(x, z) < HALF + 3) continue; const yaw = Math.atan2(dirs[j][0], dirs[j][1]) + Math.PI; B.push(box(.1, .6, .1, x, .3, z, '#3a3d42')); S.push(board(d, 1.15, 1.15, x, 1.15, z, yaw)); }
      const [x, z] = side(i, s, O + 1.9); if (open([x, z])) continue; const ry = Math.atan2(dirs[i][0], dirs[i][1]); B.push(box(1.8, 1.25, 1.8, x, .62, z, '#d9641e', ry), box(2.2, .14, 2.2, x, 2.55, z, '#e8e6de', ry), box(.1, 1.3, .1, x, 1.9, z, '#3a3d42'), box(.06, 2, .06, x + dirs[i][0], 2.2, z + dirs[i][1], '#3a3d42')); S.push(board('flag', .9, .6, x + dirs[i][0] * 1.45, 2.9, z + dirs[i][1] * 1.45, ry + Math.PI / 2)); wall([x - .9, z], [x + .9, z], 2.5); wall([x, z - .9], [x, z + .9], 2.5); }
    // ---- pit wall, garages, start gantry
    const px = 4850, pz = -2255, rect = (x0, z0, x1, z1, h) => { wall([x0, z0], [x1, z0], h); wall([x1, z0], [x1, z1], h); wall([x1, z1], [x0, z1], h); wall([x0, z1], [x0, z0], h); };
    B.push(box(210, 4.2, 9, px, 2.1, pz, '#c9cbcc'), box(212, .5, 12, px, 4.5, pz - 1, '#1c1f25'), box(120, 3.2, 8, px, 6.3, pz, '#23272f'), box(122, .35, 10, px, 8.1, pz - .6, '#d4d5d4')); rect(px - 105, pz - 4.7, px + 105, pz + 4.5, 4.5);
    for (let i = 0; i < 20; i++) { const x = px - 97 + i * 10.2; B.push(box(7.4, 3.2, .3, x, 1.6, pz - 4.6, '#22252b'), box(7, .1, .1, x, 2.3, pz - 4.78, '#4a4f57'), box(7, .1, .1, x, 1.2, pz - 4.78, '#4a4f57'), box(.45, 4.2, .4, x + 5.1, 2.1, pz - 4.65, i % 2 ? '#c3202d' : '#e07a2c')); S.push(board('n' + (i % 10 + 1), .7, .85, x, 3.74, pz - 4.8, Math.PI)); }
    const wz = -2280.6; B.push(box(200, 1, .4, px, .5, wz, '#c4c4bf'), box(200, .12, .5, px, 1.06, wz, '#c3202d')); rect(px - 100, wz - .2, px + 100, wz + .2, 1.2);
    for (let i = 0; i < 6; i++) { const x = px - 62 + i * 25; B.push(box(3.4, .12, 1.6, x, 2.5, wz + .5, i % 2 ? '#1f4fa8' : '#c3202d'), box(.08, 1.4, .08, x - 1.5, 1.8, wz + .4, '#3a3d42'), box(.08, 1.4, .08, x + 1.5, 1.8, wz + .4, '#3a3d42'), box(2.6, .4, .3, x, 1.35, wz + .35, '#14161b')); }
    for (let i = 0; i < 4; i++) S.push(board('ad' + i * 2, 8, 1, px - 75 + i * 50, .55, wz - .22, Math.PI));
    const st = this.start, gx = Math.cos(st.a), gz = -Math.sin(st.a), fx = Math.sin(st.a), fz = Math.cos(st.a), gan = (o, col, w, h, d, y, back = 0) => box(w, h, d, st.x + gx * o - fx * back, y, st.z + gz * o - fz * back, col, st.a);
    B.push(gan(-9.6, '#30343a', .5, 7.4, .5, 3.7), gan(9.6, '#30343a', .5, 7.4, .5, 3.7), gan(0, '#14161b', 19.6, 1.5, .5, 7), gan(0, '#0d0e11', 5.6, 1, .35, 5.7, .15), gan(-2, '#30343a', .12, .5, .12, 6.2), gan(2, '#30343a', .12, .5, .12, 6.2));
    for (const o of [-9.6, 9.6]) { const x = st.x + gx * o, z = st.z + gz * o; wall([x - .3, z], [x + .3, z], 7); wall([x, z - .3], [x, z + .3], 7); }
    S.push(board('gp', 18, 1.3, st.x - fx * .27, 7, st.z - fz * .27, st.a + Math.PI), board('name', 46, 3, px, 6.3, pz - 4.15, Math.PI), board('way', 9, 2, 4478, 3.4, -2322, -Math.PI / 2));
    { const I = this.five = new THREE.InstancedMesh(new THREE.SphereGeometry(.32, 8, 5), new THREE.MeshBasicMaterial({ toneMapped: false }), 5), M = new THREE.Matrix4(); for (let i = 0; i < 5; i++) { const o = (2 - i) * 1.02; I.setMatrixAt(i, M.makeTranslation(st.x + gx * o - fx * .34, 5.7, st.z + gz * o - fz * .34)); I.setColorAt(i, c.set('#2a0606')); } g.add(I); this.lit = 0; }
    // ---- grandstands with a seated crowd
    const seats = [];
    for (const [sx, sz, len, ry] of [[30, 150, 150, 0], [368, 100, 90, -Math.PI / 2], [-20, -212, 130, 0]]) { const s = Math.sin(ry), co = Math.cos(ry), pos = (u, v) => [CX + sx + u * co - v * s, CZ + sz - u * s - v * co];
      for (let r = 0; r < 9; r++) { const [x, z] = pos(0, r); B.push(box(len, .5 + r * .55, 1, x, (.5 + r * .55) / 2, z, r % 2 ? '#7c8086' : '#6c7177', ry)); for (let u = -len / 2 + 1; u < len / 2 - 1; u += .8) if (Math.abs((u + len) % 18 - 9) > .8) { const [a, b] = pos(u, r); seats.push([a, .5 + r * .55, b, ry]); } }
      const [x, z] = pos(0, 7); B.push(box(len + 2, .25, 8, x, 9.4, z, '#d8d9d9', ry)); for (const e of [-1, -.33, .33, 1]) { const [a, b] = pos(e * len / 2, 9.2); B.push(box(.4, 9.4, .4, a, 4.7, b, '#4a4f56', ry)); }
      const A = pos(-len / 2, -.7), Bq = pos(len / 2, -.7), C2 = pos(len / 2, 9.5), D = pos(-len / 2, 9.5); wall(A, Bq, 10); wall(Bq, C2, 10); wall(C2, D, 10); wall(D, A, 10);
      for (let i = 0; i < 4; i++) { const [a, b] = pos((i - 1.5) * len / 4, -.55); S.push(board('ad' + (i + 4) % 8, len / 4 - 2, .45, a, .25, b, ry)); } }
    { const want = Math.min(seats.length, LEAN ? 260 : 620), sit = []; const main = seats.filter(q => q[3] === 0 && q[2] > CZ), rest = seats.filter(q => !main.includes(q)); for (let i = 0; i < want; i++) { const from = i < want * .6 || !rest.length ? main : rest; sit.push(...from.splice(Math.floor(Math.random() * from.length), 1)); } // most sit facing the pit straight
      const body = new THREE.InstancedMesh(new THREE.BoxGeometry(.52, .68, .3).translate(0, .34, 0), new THREE.MeshStandardMaterial({ roughness: .9 }), want), head = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.18, 0).translate(0, .86, 0), new THREE.MeshStandardMaterial({ roughness: .8 }), want), M = new THREE.Matrix4(), C = ['#a8342c', '#d9d6cc', '#2a4f9a', '#c99428', '#2c7a50', '#22252b', '#b86528', '#6d3a86', '#3d4652'], skin = ['#a2714f', '#8a5a3c', '#c08a64'];
      sit.forEach(([x, y, z, ry], i) => { M.makeRotationY(ry + (i % 7 - 3) * .12).setPosition(x, y + (i % 9 ? 0 : .22), z); body.setMatrixAt(i, M); head.setMatrixAt(i, M); body.setColorAt(i, c.set(C[Math.floor(Math.random() * C.length)])); head.setColorAt(i, c.set(skin[i % 3])); }); g.add(body, head); }
    // ---- floodlights: a glowing head on every mast; the asphalt shader adds the light itself
    for (let i = 0; i < 14; i++) { const a = LINE[Math.floor(i / 14 * N)], b = LINE[(Math.floor(i / 14 * N) + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const s of [1, -1]) { const x = a[0] - (b[1] - a[1]) / l * s * 19, z = a[1] + (b[0] - a[0]) / l * s * 19; if (offLine(x, z) < 17) continue; B.push(box(.5, 15, .5, x, 7.5, z, '#555a61'), box(4, 1.5, .5, x, 15.2, z, '#2b2e33', Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2)); wall([x - .25, z], [x + .25, z], 8); (this.lamps ||= []).push([x, z, a]); break; } }
    { const m = new THREE.Mesh(mergeGeometries(B), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })); m.castShadow = m.receiveShadow = true; g.add(m); }
    { const T = atlas(); g.add(new THREE.Mesh(mergeGeometries(S), new THREE.MeshStandardMaterial({ map: T, emissiveMap: T, emissive: '#ffffff', emissiveIntensity: .12, roughness: .65, side: THREE.DoubleSide }))); document.fonts?.load('800 40px "Baloo Bhai 2"', 'અA').then(() => { const n = atlas(); T.image = n.image; T.needsUpdate = true; n.dispose(); }); }
    { const L = this.lamps, h = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 1.1, .7), this.glow = new THREE.MeshBasicMaterial({ color: '#fff6dc' }), L.length), M = new THREE.Matrix4(); L.forEach(([x, z, p], i) => { M.makeRotationY(Math.atan2(p[0] - x, p[1] - z)).setPosition(x + (p[0] - x) * .03, 15.2, z + (p[1] - z) * .03); h.setMatrixAt(i, M); }); g.add(h); }
    for (const o of g.children) o.frustumCulled = false; G.scene.add(g);
  }
  update(dt) {
    const G = this.G, F = G.focus, d = Math.hypot(F.x - CX, F.z - CZ); if (G.demo) return; if (d < 1150 && !this.g) this.build(); if (!this.g) return;
    this.g.visible = Math.hypot(Math.max(0, Math.abs(F.x - CX) - 385), Math.max(0, Math.abs(F.z - CZ) - 250)) < 700; if (!this.g.visible) return; const n = G.U.night.value; this.fl.value = n * 1.15; this.lift = n * Math.max(0, Math.min(1, (560 - d) / 120)); this.glow.color.setScalar(.35 + n * 5); if (this.lift > 0) G.sky.hemi.intensity += this.lift * 1.7; // the floodlights brighten the cars and stands too
    // five red lights come on one by one while the race holds the grid, then all go out together
    const R = G.race.on, lit = R?.hold && R.C.free ? Math.max(0, Math.min(5, Math.floor((4.6 - R.cd) / .7) + 1)) : 0;
    if (lit !== this.lit) { this.lit = lit; const k = new THREE.Color(); for (let i = 0; i < 5; i++) this.five.setColorAt(i, i < lit ? k.setRGB(6, .12, .08) : k.set('#2a0606')); this.five.instanceColor.needsUpdate = true; }
    const P = G.player, c = P.car; if (d > 460 || G.act || G.talk || G.inside || G.race.on || P.ride || c && Math.abs(c.speed) > 5 || !(offLine(P.x, P.z) < 16 || onTrack(P.x, P.z))) return; G.hud.hint('E', X('ગ્રાં પ્રી: F1 રેસ કરો', 'Grand Prix: race here')); G.act = () => { G.phone.open('race'); G.phone.arg = 'gp'; G.phone.render(); };
  }
  blip() { return { x: GATE.x, z: GATE.z }; }
}
