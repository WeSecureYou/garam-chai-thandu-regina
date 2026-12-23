// Real car shapes (public/models/cars, credits in public/models/CREDITS.md). They load when first needed and lie over the
// built-in shape of vehicles.js, which stays as the fallback. Three levels: full, mid, and one small merged mesh for far away.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAN } from './lean.js';

const DIR = 'models/cars/', RICH = !LEAN;
// file per vehicle; seats: where the driver sits; lamps: [x, y] of head and tail lights where the model has no lamp material
export const REAL = {
  sedan: { f: ['sedan', 'sedan', 'oldsedan'] }, hatch: { f: ['hatch'] }, suv: { f: ['suv'] }, police: { f: ['suv'], police: 1 }, pickup: { f: ['pickup'] },
  truck: { f: ['truck'], head: [.92, .95], tail: [.95, .95] }, m3: { f: ['m5'] }, gt63: { f: ['gt63'] }, g63: { f: ['g63'] },
  p911: { f: ['p911'], head: [.68, .66], tail: [.6, .78] }, huracan: { f: ['huracan'], head: [.72, .58], tail: [.66, .7] },
};
// cabin measurements taken from each shape: driver's eye [x,y,z], windscreen base and top [y,z], half widths at the doors and the roof
export const CABS = {
  sedan: { eye: [.37, 1.21, -.18], cowl: [.99, 1.12], top: [1.42, .14], hw: .84, rw: .64 }, oldsedan: { eye: [.36, 1.23, .05], cowl: [1, .9], top: [1.43, .4], hw: .77, rw: .62 },
  hatch: { eye: [-.33, 1.36, -.02], cowl: [1.06, 1.15], top: [1.58, .28], hw: .78, rw: .63 }, suv: { eye: [.4, 1.47, -.12], cowl: [1.21, 1.12], top: [1.67, .2], hw: .87, rw: .68 },
  pickup: { eye: [.45, 1.7, .3], cowl: [1.41, 1.18], top: [1.9, .84], hw: 1, rw: .9 }, truck: { eye: [-.55, 2.2, 2.62], cowl: [1.62, 3.42], top: [2.56, 3.36], hw: .97, rw: .93, flat: 1 },
  m5: { eye: [.35, 1.09, -.08], cowl: [.9, .88], top: [1.25, .28], hw: .7, rw: .53 }, gt63: { eye: [.37, 1.1, -.36], cowl: [.94, .56], top: [1.26, 0], hw: .78, rw: .6 },
  g63: { eye: [.4, 1.78, .14], cowl: [1.43, .95], top: [2.05, .6], hw: .88, rw: .8 }, p911: { eye: [.36, 1.08, -.12], cowl: [.93, .78], top: [1.25, .22], hw: .72, rw: .56 },
  huracan: { eye: [.36, .96, .02], cowl: [.86, 1.05], top: [1.11, .42], hw: .74, rw: .56 },
};
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), got = new Map(), v3 = new THREE.Vector3();
const file = f => loader.loadAsync(DIR + f);

// ---- shared materials
const Paint = RICH ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, paints = new Map();
const paint = (hex, police) => { const k = hex + '|' + !!police; let m = paints.get(k); if (m) return m; m = new Paint({ color: hex, metalness: .35, roughness: .36, envMapIntensity: 1.15 }); if (RICH) { m.clearcoat = 1; m.clearcoatRoughness = .06; } if (police) livery(m); if (paints.size > 40) paints.delete(paints.keys().next().value); paints.set(k, m); return m; };
const glass = new Paint({ color: '#0b0f12', metalness: .1, roughness: .05, transparent: true, opacity: .62, envMapIntensity: 1.5, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false });
const trim = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .08, roughness: .6, side: THREE.DoubleSide });
const chrome = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .92, roughness: .2, envMapIntensity: 1.3 });
export const far = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .2, roughness: .4 });
const fars = new Map(), farPaint = hex => { let m = fars.get(hex); if (!m) { m = far.clone(); m.color.set(hex); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = min(vColor.r, min(vColor.g, vColor.b)) > .97 ? diffuseColor.rgb : vColor.rgb;'); }; m.customProgramCacheKey = () => 'car-far'; if (fars.size > 40) fars.delete(fars.keys().next().value); fars.set(hex, m); } return m; };

// White police car with blue bands and lettering, laid on from the side so it follows the bodywork
let badge = null;
function livery(m) {
  if (!badge) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 256; g.fillStyle = '#143a86'; g.fillRect(0, 150, 1024, 34); g.fillStyle = '#c9a227'; g.fillRect(0, 190, 1024, 8);
    g.fillStyle = '#143a86'; g.font = '900 104px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 560, 92); g.font = '700 30px Arial, sans-serif'; g.fillText('REGINA', 200, 76); g.fillText('9-1-1', 200, 112); badge = new THREE.CanvasTexture(c); badge.colorSpace = THREE.SRGBColorSpace; badge.anisotropy = 4;
  }
  m.onBeforeCompile = s => {
    s.uniforms.uBadge = { value: badge }; s.vertexShader = 'varying vec3 vP;varying vec3 vNo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;');
    s.fragmentShader = 'uniform sampler2D uBadge;varying vec3 vP;varying vec3 vNo;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
if (abs(vNo.x) > .45) { vec2 q = vec2((vP.x > 0. ? -vP.z : vP.z) / 3.6 + .5, (vP.y - .42) / .62); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { vec4 b = texture2D(uBadge, q); diffuseColor.rgb = mix(diffuseColor.rgb, b.rgb, b.a); } }`);
  }; m.customProgramCacheKey = () => 'car-police';
}

// ---- templates
function bake(o) { // quantised + node transform -> plain metres, so damage and the livery can use the numbers directly
  const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), out = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { v3.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3); v3.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(b, i * 3); }
  out.setAttribute('position', new THREE.BufferAttribute(a, 3)); out.setAttribute('normal', new THREE.BufferAttribute(b, 3)); for (const k of ['uv', 'color']) if (g.attributes[k]) out.setAttribute(k, g.attributes[k]); out.setIndex(g.index); out.computeBoundingSphere(); g.dispose(); return out;
}
// the pickup model came on off-road tyres: road tyres and a lower body suit a Regina street
const TYRE = .7, DROP = .3;
const lowSet = scene => { scene.updateMatrixWorld(true); const o = {}; scene.traverse(m => { if (m.isMesh) o[m.name] = bake(m); }); return o; };
async function build(name, mid) {
  const { scene } = await file(name + (mid ? '_m' : '') + '.glb'); scene.updateMatrixWorld(true); const t = { body: [], wheels: [], n: 0, at: 0, tex: new Set() }, hubs = new Map();
  scene.traverse(o => {
    if (!o.isMesh) return; let w = o; while (w && !/^(body|wheel_)/.test(w.name)) w = w.parent; const nm = w?.name.match(/^wheel_([a-z]+)/)?.[1], k = o.material.name; let hub = null;
    if (nm && !(hub = hubs.get(nm))) hubs.set(nm, hub = { nm, parts: [] });
    const g = bake(o), tex = k.startsWith('tex'); if (tex) for (const q of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) o.material[q] && t.tex.add(o.material[q]);
    if (tex && LEAN) { o.material.normalMap = null; } (nm ? hub.parts : t.body).push({ g, k: tex ? 'tex' : k, m: tex ? o.material : null });
  });
  for (const h of hubs.values()) { const b = new THREE.Box3(); for (const p of h.parts) { p.g.computeBoundingBox(); b.union(p.g.boundingBox); } h.c = b.getCenter(new THREE.Vector3()); h.r = (b.max.y - b.min.y) / 2; h.w = b.max.x - b.min.x; h.front = h.nm[0] === 'f'; const k = name === 'pickup' ? TYRE : 1; for (const p of h.parts) { p.g.translate(-h.c.x, -h.c.y, -h.c.z); if (k < 1) p.g.scale(k, k, k); p.g.computeBoundingSphere(); } if (k < 1) { h.r *= k; h.w *= k; h.c.y = h.r; h.c.x *= .88; } t.wheels.push(h); }
  if (name === 'pickup') for (const p of t.body) p.g.translate(0, -DROP, 0);
  const box = new THREE.Box3(); for (const p of t.body) { p.g.computeBoundingBox(); box.union(p.g.boundingBox); } t.box = box; t.spots = spots(t); return t;
}
// Where the bodywork is at the lamp corners, found by looking at the shape itself
function spots(t) {
  const half = t.box.max.x, H = t.box.max.y, o = {}; const find = (k, front) => { const b = new THREE.Box3(); for (const p of t.body) if (p.k === k) { const P = p.g.attributes.position; for (let i = 0; i < P.count; i++) if ((P.getZ(i) > 0) === front && P.getX(i) > half * .25) b.expandByPoint(v3.fromBufferAttribute(P, i)); } if (b.isEmpty()) return null; const c = b.getCenter(new THREE.Vector3()); c.z = front ? b.max.z - .06 : b.min.z + .06; return c; };
  const skin = (x, y, front) => { let z = null; for (const p of t.body) { const P = p.g.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x) < .13 && Math.abs(P.getY(i) - y) < .11) { const q = P.getZ(i); if (z === null || (front ? q > z : q < z)) z = q; } } return z ?? (front ? t.box.max.z : t.box.min.z); };
  o.head = find('head', true); o.tail = find('tail', false); o.skin = skin; o.half = half; o.H = H; return o;
}
function take(name, mid) { const k = name + (mid ? '_m' : ''); let e = got.get(k); if (!e) { e = { k, t: null }; e.p = build(name, mid).then(t => { e.t = t; return t; }, () => { e.bad = 1; return null; }); got.set(k, e); } return e; }
let tick = 0; const KEEP = LEAN ? 5 : 14;
function drop(e) { e.t.n--; e.t.at = ++tick; const idle = [...got.values()].filter(q => q.t && q.t.n < 1).sort((a, b) => a.t.at - b.t.at); while (idle.length > KEEP) { const q = idle.shift(); got.delete(q.k); for (const p of [...q.t.body, ...q.t.wheels.flatMap(h => h.parts)]) { p.g.dispose(); p.m?.dispose(); } for (const x of q.t.tex) x.dispose(); } }
let lows = null; const low = () => lows ||= file('low.glb?v=3').then(({ scene }) => lowSet(scene), () => ({}));
export const parkedReal = small => file(LEAN || small ? 'low.glb?v=3' : 'park.glb?v=3').then(({ scene }) => lowSet(scene), () => null);

const halo = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();
const quad = new THREE.PlaneGeometry(1, 1), bar = new THREE.BoxGeometry(1, 1, 1);

// The real body of one vehicle. show(level): 0 full, 1 mid, 2+ far. Returns null when this vehicle has none.
export function realCar(id, { col, seed, host, onReady, deform }) {
  const R = REAL[id]; if (!R) return null; const name = R.f[seed % R.f.length], root = new THREE.Group(), police = !!R.police; root.name = 'real'; host.add(root);
  const S = { root, name, level: -1, on: false, wheels: [] }; let cur = null, held = null, steer = 0, turn = 0, dmg = 0, made = [], shown = null, gone = false, want = 0, lamps = null;
  const mats = { head: new THREE.MeshStandardMaterial({ color: '#dfe6ea', emissive: '#fff3da', emissiveIntensity: 0, roughness: .15, metalness: .3 }), tail: new THREE.MeshStandardMaterial({ color: '#6d0a0a', emissive: '#ff1a10', emissiveIntensity: 0, roughness: .25 }) };
  const mat = p => p.m || (p.k === 'paint' ? paint(police ? 0xf2f4f6 : col, police) : p.k === 'glass' ? glass : p.k === 'chrome' ? chrome : mats[p.k] || trim);
  const add = (p, to, body) => { const m = new THREE.Mesh(p.g, mat(p)); m.userData.real = 1; m.userData.k = p.k; m.castShadow = p.k !== 'glass'; m.receiveShadow = true; if (p.k === 'glass') m.renderOrder = 2; to.add(m); if (body) made.push({ m, base: p.g }); return m; };
  const clear = () => { for (const q of made) if (q.m.geometry !== q.base) q.m.geometry.dispose(); made = []; root.clear(); S.wheels = []; if (held) { drop(held); held = null; } };
  const lights = t => { // lamps that glow, blinkers and the police bar
    const s = t.spots, L = {}, spr = (c, k) => { const m = new THREE.MeshBasicMaterial({ map: halo(), color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }); L[k] = m; return m; };
    const put = (m, x, y, z, w, h, front) => { const q = new THREE.Mesh(quad, m); q.userData.real = 1; q.position.set(x, y, z + (front ? .06 : -.06)); if (!front) q.rotation.y = Math.PI; q.scale.set(w, h, 1); q.renderOrder = 4; root.add(q); };
    const h = R.head || [s.head?.x ?? s.half * .7, s.head?.y ?? s.H * .46], b = R.tail || [s.tail?.x ?? s.half * .72, s.tail?.y ?? s.H * .56], hz = R.head || !s.head ? s.skin(h[0], h[1], true) : s.head.z, bz = R.tail || !s.tail ? s.skin(b[0], b[1], false) : s.tail.z; const mh = spr('#fff1d6', 'head'), mt = spr('#ff2015', 'tail'), ml = spr('#ff9a1a', 'l'), mr = spr('#ff9a1a', 'r');
    for (const x of [-1, 1]) { put(mh, x * h[0], h[1], hz, .62, .5, true); put(mt, x * b[0], b[1], bz, .5, .36, false); const m = x > 0 ? ml : mr; put(m, x * Math.min(s.half * .86, h[0] + .14), h[1] - .06, hz - .06, .26, .2, true); put(m, x * Math.min(s.half * .86, b[0] + .1), b[1] - .02, bz, .26, .2, false); }
    if (police) { const y = t.box.max.y + .07; for (const [x, c, k] of [[-.32, '#ff1a22', 'a'], [.32, '#1f55ff', 'b']]) { const m = L[k] = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: .2 }), q = new THREE.Mesh(bar, m); q.userData.real = 1; q.scale.set(.56, .13, .26); q.position.set(x, y, -.15); root.add(q); } }
    return L;
  };
  const dress = (t, e) => {
    clear(); held = e; t.n++; for (const p of t.body) add(p, root, true);
    for (const h of t.wheels) { const g = new THREE.Group(), s = new THREE.Group(); g.position.copy(h.c); g.add(s); for (const p of h.parts) add(p, s); if (h.front) g.rotation.y = steer; s.rotation.x = turn / h.r % 6.2832; root.add(g); S.wheels.push({ g, s, h }); }
    if (lamps) for (const m of Object.values(lamps)) m.dispose(); lamps = lights(t); S.box = t.box; S.on = true; S.update(); if (dmg) S.damage(dmg); onReady();
  };
  S.show = async level => {
    want = level; const lv = level > 1 ? 2 : LEAN ? 1 : level; if (lv === S.level) return; S.level = lv;
    if (lv === 2) { const L = await low(), g = L[name]; if (gone || S.level !== 2 || !g) return; clear(); const m = new THREE.Mesh(g, farPaint(police ? 0xf2f4f6 : col)); m.userData.real = 1; root.add(m); S.on = true; onReady(); return; }
    const e = take(name, lv === 1); if (!e.t) await e.p; if (gone || S.level !== lv) return; if (!e.t) { S.level = -1; return; } dress(e.t, e);
  };
  S.steer = r => { steer = r; for (const w of S.wheels) if (w.h.front) w.g.rotation.y = r; };
  S.spin = d => { turn += d; for (const w of S.wheels) w.s.rotation.x = (w.s.rotation.x + d / w.h.r) % 6.2832; };
  let state = {}; S.set = s => { state = s; S.update(); };
  S.update = () => { const t = performance.now() / 1000, bl = t * 2.6 % 2 < 1.2, i = state.indicator || 0; mats.head.emissiveIntensity = state.head ? 2.4 : 0; mats.tail.emissiveIntensity = state.brake ? 3 : state.head ? .9 : .05; if (!lamps) return; lamps.head.opacity = state.head ? .85 : 0; lamps.tail.opacity = state.brake ? .9 : state.head ? .4 : 0; lamps.l.opacity = bl && (i === -1 || i === 2) ? .95 : 0; lamps.r.opacity = bl && (i === 1 || i === 2) ? .95 : 0; if (lamps.a) { const f = t * 8 % 8, on = a => state.beacon ? a && Math.floor(f) % 2 === 0 ? 5 : .5 : .05; lamps.a.emissiveIntensity = on(f < 4); lamps.b.emissiveIntensity = on(f >= 4); } };
  S.damage = d => { if (d && made.length && shown === made && Math.abs(d - dmg) < .04) return; dmg = d; shown = made; for (const q of made) { if (q.m.geometry !== q.base) q.m.geometry.dispose(); q.m.geometry = q.base; if (d > .02) { q.m.geometry = deform(q.base, d * 1.9 / (1 + d * .9)); if (d > .12 && q.m.userData.k !== 'glass') q.m.geometry.computeVertexNormals(); } } };
  S.dispose = () => { gone = true; clear(); for (const m of Object.values(mats)) m.dispose(); if (lamps) for (const m of Object.values(lamps)) m.dispose(); root.removeFromParent(); };
  return S;
}
