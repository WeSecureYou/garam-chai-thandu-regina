// Real car shapes (public/models/cars, credits in public/models/CREDITS.md). They load when first needed and lie over the
// built-in shape of vehicles.js, which stays as the fallback. Three levels: full, mid, and a sealed skin for far away (carskin.js).
import LIDS from './lids.json';
import { lidOf } from './crumple.js';
import { rimBands, spunWheel, rollWheel } from './spunwheel.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAN, leanModel, leanLoad } from './lean.js';
import { skinShape, skinCoat } from './carskin.js';
import { paintLook, grimeLook, glassLook } from './vehicles-look.js';

const DIR = 'models/cars/', RICH = !LEAN;
// file per vehicle; seats: where the driver sits; lamps: [x, y] of head and tail lights where the model has no lamp material
export const REAL = {
  sedan: { f: ['sedan', 'sedan', 'oldsedan'] }, hatch: { f: ['hatch'], head: [.66, .62] }, suv: { f: ['suv'] }, police: { f: ['suv'], police: 1 }, pickup: { f: ['pickup'], head: [.8, 1.16] },
  truck: { f: ['truck'], head: [.88, .55], tail: [.98, .38] }, m3: { f: ['m5'] }, m5: { f: ['f90'], def: 0x1e382a }, rs6: { f: ['rs6'] }, gt63: { f: ['gt634'] }, m3c: { f: ['m3c'] }, m4c: { f: ['m4c'] }, x5m: { f: ['x5m'] }, g63: { f: ['g63'] },
  p911: { f: ['p911'], head: [.68, .815], tail: [.6, .78] }, huracan: { f: ['huracan'] }, c7: { f: ['c7'] }, urus: { f: ['urus'] }, gtr: { f: ['gtr'] }, r8: { f: ['r8'] }, ghost: { f: ['ghost'] }, m2c: { f: ['m2c'] }, f1: { f: ['f1'], def: 0x0b1836 },
};
// cabin measurements taken from each shape: driver's eye [x,y,z], windscreen base and top [y,z], half widths at the doors and the roof
export const CABS = {
  sedan: { eye: [.37, 1.21, -.18], cowl: [.99, 1.12], top: [1.42, .14], hw: .84, rw: .64 }, oldsedan: { eye: [.36, 1.23, .05], cowl: [1, .9], top: [1.43, .4], hw: .77, rw: .62 },
  hatch: { eye: [.33, 1.36, -.02], cowl: [1.06, 1.15], top: [1.58, .28], hw: .78, rw: .63 }, suv: { eye: [.42, 1.47, .04], cowl: [1.27, 1.2], top: [1.71, .4], hw: .92, rw: .7 },
  pickup: { eye: [.45, 1.56, .62], cowl: [1.4, 1.6], top: [1.78, 1], hw: .9, rw: .68 }, truck: { eye: [-.55, 2.2, 2.62], cowl: [1.62, 3.42], top: [2.56, 3.36], hw: .97, rw: .93, flat: 1 },
  m5: { eye: [.35, 1.09, -.08], cowl: [.9, .88], top: [1.25, .28], hw: .7, rw: .53 }, gt63: { eye: [.37, 1.1, -.36], cowl: [.94, .56], top: [1.26, 0], hw: .78, rw: .6 },
  g63: { eye: [.4, 1.6, .12], cowl: [1.27, .98], top: [1.85, .56], hw: .88, rw: .83 }, p911: { eye: [.36, 1.08, -.12], cowl: [.93, .78], top: [1.25, .22], hw: .72, rw: .56 },
  huracan: { eye: [.36, .99, -.02], cowl: [.91, 1.1], top: [1.17, .36], hw: .76, rw: .6 }, f10: { eye: [.37, 1.2, -.14], cowl: [1, 1.02], top: [1.41, .2], hw: .8, rw: .64 },
  rs6: { eye: [.38, 1.21, -.14], cowl: [1.01, 1.1], top: [1.42, .2], hw: .8, rw: .65 }, f90: { eye: [.37, 1.18, -.08], cowl: [.94, 1.06], top: [1.38, .29], hw: .81, rw: .62 },
  m3c: { eye: [.37, 1.15, -.1], cowl: [.93, 1.06], top: [1.35, .32], hw: .79, rw: .62 }, m4c: { eye: [.37, 1.13, -.1], cowl: [.97, .98], top: [1.33, .32], hw: .78, rw: .63 },
  x5m: { eye: [.4, 1.45, -.06], cowl: [1.12, 1.14], top: [1.64, .28], hw: .87, rw: .68 }, gt634: { eye: [.37, 1.18, -.16], cowl: [1.0, 1.07], top: [1.4, .22], hw: .81, rw: .64 },
  c7: { eye: [.36, .97, -.22], cowl: [.82, .75], top: [1.13, .1], hw: .78, rw: .63 }, urus: { eye: [.4, 1.4, -.02], cowl: [1.17, 1.2], top: [1.59, .36], hw: .87, rw: .68 },
  gtr: { eye: [.41, 1.15, -.17], cowl: [.95, .99], top: [1.34, .19], hw: .87, rw: .63 }, r8: { eye: [.41, .95, .15], cowl: [.85, 1.13], top: [1.14, .51], hw: .88, rw: .6 },
  ghost: { eye: [.41, 1.27, .06], cowl: [1.11, 1.04], top: [1.46, .42], hw: .96, rw: .67 },
  m2c: { eye: [.37, 1.12, -.1], cowl: [.92, .92], top: [1.31, .29], hw: .77, rw: .63 },
  f1: { eye: [0, .88, .04], cowl: [.62, .42], top: [.92, -.3], hw: .3, rw: .24 },
};
// glare in front of the lamps: head x, y, z, width, tail x, y, z, width
const LAMPS = { f90: [.64, .7, 2.29, .32, .62, .88, -2.37, .28], m3c: [.62, .64, 2.22, .32, .55, .87, -2.3, .3], m4c: [.62, .67, 2.2, .3, .58, .89, -2.29, .3], x5m: [.66, .78, 2.36, .32, .62, 1.04, -2.37, .34], gt634: [.68, .68, 2.38, .32, .56, .88, -2.48, .34],
  m2c: [.651, .655, 2.04, .3, .616, .829, -2.065, .28], c7: [.683, .688, 2, .3, .606, .662, -2.2, .28], urus: [.718, .903, 2.34, .32, .643, 1.08, -2.4, .34], gtr: [.707, .737, 1.99, .3, .607, .913, -2.25, .26], r8: [.651, .569, 2.01, .3, .614, .745, -2.1, .28], ghost: [.731, .711, 2.58, .32, .71, .857, -2.65, .26], g63: [.668, .962, 2.29, .34, .785, .771, -2.2, .24] };
const loader = leanLoad(new GLTFLoader()).setMeshoptDecoder(MeshoptDecoder), got = new Map(), v3 = new THREE.Vector3();
// While the game opens, the spare cars wait here until the people have come down the line: the city cannot open without its people
export const cargo = { hold: null, live: 0 };
const file = async f => { while (cargo.hold) await cargo.hold; return loader.loadAsync(DIR + f + '?v=16'); }; // raise when a model file changes

// ---- shared materials
const Paint = RICH ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, paints = new Map();
// the inside of the bodywork is dark lining, so a car is never an empty shell seen through its own windows
export const lining = f => f.replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.014);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (!gl_FrontFacing) { roughnessFactor = 1.; metalnessFactor = 0.; }').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nif (!gl_FrontFacing) material.clearcoat = 0.;\n#endif');
const lined = m => { m.onBeforeCompile = s => { s.fragmentShader = lining(s.fragmentShader); }; m.customProgramCacheKey = () => 'car-lined'; };
const paint = (hex, police) => { const k = hex + '|' + !!police; let m = paints.get(k); if (m) return m; const froz = hex === 0x1e382a; m = new Paint({ color: hex, metalness: froz ? .5 : .58, roughness: froz ? .4 : .21, envMapIntensity: 1.55, side: THREE.DoubleSide, shadowSide: THREE.BackSide }); if (RICH) { m.clearcoat = froz ? .7 : 1; m.clearcoatRoughness = froz ? .2 : .03; } lined(m); if (police) livery(m); paintLook(m); if (paints.size > 40) paints.delete(paints.keys().next().value); paints.set(k, m); return m; };
export const glass = new Paint({ color: '#0b0f12', metalness: 0, roughness: .075, transparent: true, opacity: .51, envMapIntensity: 1.5, side: THREE.DoubleSide, forceSinglePass: true });
if (RICH) glass.opacity = .41;
// Broken glass is drawn here too (uBroke: 1 windscreen, 2 rear, 4 left, 8 right), so nothing new is compiled when it first shows.
// A windscreen is laminated: it stars and stays. The other windows are tempered: they fall out.
const BROKE = `
float gone = 0.; vec2 fine = fwidth(vGp.xy);
if (uBroke > .5 && abs(vGn.y) < .93) {
  bool side = abs(vGn.x) > .62; float bit = side ? (vGp.x > 0. ? 4. : 8.) : (vGp.z > 0. ? 1. : 2.);
  if (mod(floor(uBroke / bit + .01), 2.) > .5) {
    if (bit > 1.5) gone = 1.;
    else {
      vec2 q = vec2(vGp.x + .28, (vGp.y - 1.2) * 1.7); float r = length(q), w = (fine.x + fine.y) * .7, thin = clamp(.005 / (w + .001), .3, 1.);
      float a = atan(q.y, q.x) * 1.7507 + .16 * sin(r * 9.) + .05 * sin(r * 31.), id = mod(floor(a), 11.), h = ch(id), f = fract(a);
      float ray = (1. - smoothstep(w * .2, w * .8 + .0009, abs(f - .2 - .6 * h) * r * .5712)) * step(r, .07 + .5 * ch(id + 7.) * ch(id + 3.)) * thin;
      float g = r * (1. - .05 * sin(f * 3.1416)) / .07 + h * .7, ring = (1. - smoothstep(w * .3, w + .002, abs(fract(g) - .5) * .07)) * step(r, .12) * step(.55, ch(id + floor(g) * 13.)) * thin;
      float star = max(max(ray * .7, ring * .5), (1. - smoothstep(.004, .016, r)) * .7);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .37, .38), star); diffuseColor.a = mix(diffuseColor.a, .85, star);
    }
  }
}`;
glass.onBeforeCompile = s => { s.uniforms.uBroke = { value: 0 }; s.vertexShader = 'varying vec3 vGp, vGn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vGn = normal;'); s.fragmentShader = 'uniform float uBroke;\nvarying vec3 vGp, vGn;\nfloat ch(float n) { return fract(sin(n * 127.1 + 3.7) * 43758.5453); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a = mix(' + (RICH ? '.68' : '.76') + ', diffuseColor.a, smoothstep(-.75, -.45, vGp.z));' + BROKE).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= 1. - gone;'); }; // darker behind the front seats, as on real cars
glassLook(glass);
const dead = new THREE.MeshStandardMaterial({ color: '#1b1f22', emissive: '#000000', roughness: .5, metalness: .2, envMapIntensity: .7 }); // a lamp with its glass gone
let kneadT = 0, kneaded = 0; // milliseconds spent on bending metal in this frame, all cars together
const crazes = new Map(), crazed = k => { let m = crazes.get(k); if (m) return m; m = glass.clone(); m.onBeforeCompile = (s, r) => { glass.onBeforeCompile(s, r); s.uniforms.uBroke = { value: k }; }; m.customProgramCacheKey = glass.customProgramCacheKey; crazes.set(k, m); return m; };
const trim = grimeLook(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .08, roughness: .6, side: THREE.DoubleSide }));
const chrome = grimeLook(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .94, roughness: .18, envMapIntensity: 1.3 }));

// White police car with blue bands and lettering, laid on from the side so it follows the bodywork
let badge = null;
function livery(m) {
  if (!badge) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 256; g.fillStyle = '#143a86'; g.fillRect(0, 150, 1024, 34); g.fillStyle = '#c9a227'; g.fillRect(0, 190, 1024, 8);
    g.fillStyle = '#143a86'; g.font = '900 104px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 560, 92); g.font = '700 30px Arial, sans-serif'; g.fillText('REGINA', 200, 76); g.fillText('9-1-1', 200, 112); badge = new THREE.CanvasTexture(c); badge.colorSpace = THREE.SRGBColorSpace; badge.anisotropy = 4;
  }
  m.onBeforeCompile = s => {
    s.uniforms.uBadge = { value: badge }; s.vertexShader = 'varying vec3 vP;varying vec3 vNo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;');
    s.fragmentShader = 'uniform sampler2D uBadge;varying vec3 vP;varying vec3 vNo;\n' + lining(s.fragmentShader).replace('#include <color_fragment>', `#include <color_fragment>
if (gl_FrontFacing && abs(vNo.x) > .45) { vec2 q = vec2((vP.x > 0. ? -vP.z : vP.z) / 3.6 + .5, (vP.y - .42) / .62); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { vec4 b = texture2D(uBadge, q); diffuseColor.rgb = mix(diffuseColor.rgb, b.rgb, b.a); } }`);
  }; m.customProgramCacheKey = () => 'car-police';
}

// ---- seats, dash, wheel and floor for each shape, sized from its cabin measurements and its own windows
const TWO = new Set(['huracan', 'p911', 'c7', 'gtr', 'r8']);
function inside(name, body, mid) {
  const C = CABS[name]; if (!C) return null; const [ex, ey, ez] = C.eye, [cy, cz] = C.cowl, belt = cy - .04, W = C.hw - .07, out = [], c = new THREE.Color();
  let zr = 9; for (const p of body) if (p.k === 'glass') { const P = p.g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > belt + .06 && Math.abs(P.getX(i)) < W && P.getZ(i) < zr) zr = P.getZ(i); }
  const van = C.flat, back = van ? ez - .62 : Math.max(zr > ez ? ez - 1.5 : zr + .06, ez - 2.1), seat = Math.max(.42, ey - .62);
  const put = (g, x, y, z, rx, hex) => { if (g.index) g = g.toNonIndexed(); g.rotateX(rx || 0); g.translate(x, y, z); g.deleteAttribute('uv'); c.set(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); out.push(g); };
  const box = (w, h, d, r = .04) => mid ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const front = cz - (van ? .2 : .32), lo = .34;
  put(new THREE.BoxGeometry(W * 2, .1, front - back), 0, seat - .22, (front + back) / 2, 0, '#1a1b1d'); // floor
  if (belt - .1 > seat) put(box(W * 1.94, belt - seat + .1, .36, .08), 0, (belt + seat) / 2 - .08, front + .02, -.12, '#24262a'); // dash
  put(box(.22, .2, .9), 0, seat - .06, ez + .2, 0, '#202226'); // console
  const chair = (x, z, w, head) => { put(box(w, .16, .5, .06), x, seat - .02, z + .26, -.1, '#55595f'); put(box(w * .94, .62, .15, .06), x, seat + .3, z - .04, -.2, '#62666d'); if (head) put(box(w * .52, .19, .1, .05), x, Math.min(seat + .7, C.top[0] - .13), z - .15, -.12, '#55595f'); };
  for (const x of [-ex, ex]) chair(x, ez - .32, .5, 1);
  { const g = new THREE.TorusGeometry(.185, .016, mid ? 4 : 8, mid ? 12 : 26); g.rotateX(-.42); put(g, ex, ey - .3, ez + .42, 0, '#141517'); put(box(.12, .1, .05), ex, ey - .3, ez + .43, -.42, '#1c1e21'); }
  if (!van && !TWO.has(name) && ez - .32 - back > .75) { const z = Math.max(back + .32, ez - 1.18); put(box(W * 1.72, .16, .46, .06), 0, seat, z + .22, -.1, '#4b4f56'); put(box(W * 1.66, .56, .14, .06), 0, seat + .3, z - .06, -.24, '#585c64'); if (/^(suv|g63|hatch|rs6|pickup|x5m)$/.test(name)) for (const x of [-ex, ex]) put(box(.26, .16, .1, .04), x, seat + .64, z - .16, -.1, '#4b4f56'); if (z - .2 > back + .1) put(new THREE.BoxGeometry(W * 1.8, .05, z - .2 - back), 0, belt - .1, (z - .2 + back) / 2, 0, '#1b1d20'); }
  else if (!van) put(box(W * 1.8, belt - lo, .1), 0, (belt + lo) / 2, Math.max(back, ez - .62), 0, '#1b1d20');
  return mergeGeometries(out);
}
// where the windscreen starts, carried on the glass itself so one material serves every car
function cowl(name, parts) { const C = CABS[name]; if (!C) return; for (const p of parts) if (p.k === 'glass') { const n = p.g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([C.cowl[0], C.cowl[1], C.hw, C.top[0]], i * 4); p.g.setAttribute('aCowl', new THREE.BufferAttribute(a, 4)); } }
const plainColour = g => { const o = new THREE.BufferGeometry(), n = g.toNonIndexed(), P = n.attributes, k = P.position.count, a = new Float32Array(k * 3); for (let i = 0; i < k; i++) { a[i * 3] = P.color ? P.color.getX(i) : 1; a[i * 3 + 1] = P.color ? P.color.getY(i) : 1; a[i * 3 + 2] = P.color ? P.color.getZ(i) : 1; } o.setAttribute('position', P.position); o.setAttribute('normal', P.normal); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); return o; };
// it goes into the same mesh as the black trim, so it costs no extra draw
function furnish(name, t, mid) {
  if (name === 'f1') return;
  const g = inside(name, t.body, mid); if (!g) return; const own = t.body.find(p => p.k !== 'tex' && !['paint', 'glass', 'chrome', 'tips', 'head', 'tail'].includes(p.k));
  let m = own ? mergeGeometries([plainColour(own.g), g]) : g; const n = m.attributes.position.count, was = own?.g.userData.lid; if (was !== undefined) { const a = own.g.index, r = new Uint8Array(n); if (was) for (let i = 0; i < a.count; i++) r[i] = was[a.getX(i)]; m.userData.lid = was ? r : 0; }
  const I = n > 65535 ? new Uint32Array(n) : new Uint16Array(n); for (let i = 0; i < n; i++) I[i] = i; m.setIndex(new THREE.BufferAttribute(I, 1)); m.computeBoundingSphere();
  if (own) { own.g.dispose(); own.g = m; } else t.body.push({ g: m, k: 'trim', m: null });
}

// ---- templates
function bake(o) { // quantised + node transform -> plain metres, so damage and the livery can use the numbers directly
  const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, n = P.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), out = new THREE.BufferGeometry();
  const me = o.matrixWorld.elements, ne = nm.elements;
  const m0 = me[0], m4 = me[4], m8 = me[8], m12 = me[12];
  const m1 = me[1], m5 = me[5], m9 = me[9], m13 = me[13];
  const m2 = me[2], m6 = me[6], m10 = me[10], m14 = me[14];
  const n0 = ne[0], n3 = ne[3], n6 = ne[6];
  const n1 = ne[1], n4 = ne[4], n7 = ne[7];
  const n2 = ne[2], n5 = ne[5], n8 = ne[8];
  const fastP = !P.isInterleavedBufferAttribute && !P.normalized && P.array instanceof Float32Array;
  const fastN = N && !N.isInterleavedBufferAttribute && !N.normalized && N.array instanceof Float32Array;
  const pa = fastP ? P.array : null, na = fastN ? N.array : null;
  for (let i = 0; i < n; i++) {
    const k = i * 3;
    const px = pa ? pa[k] : P.getX(i), py = pa ? pa[k + 1] : P.getY(i), pz = pa ? pa[k + 2] : P.getZ(i);
    a[k] = m0 * px + m4 * py + m8 * pz + m12;
    a[k + 1] = m1 * px + m5 * py + m9 * pz + m13;
    a[k + 2] = m2 * px + m6 * py + m10 * pz + m14;
    if (N) {
      const nx0 = na ? na[k] : N.getX(i), ny0 = na ? na[k + 1] : N.getY(i), nz0 = na ? na[k + 2] : N.getZ(i);
      const rx = n0 * nx0 + n3 * ny0 + n6 * nz0, ry = n1 * nx0 + n4 * ny0 + n7 * nz0, rz = n2 * nx0 + n5 * ny0 + n8 * nz0;
      const rl = Math.hypot(rx, ry, rz) || 1;
      b[k] = rx / rl; b[k + 1] = ry / rl; b[k + 2] = rz / rl;
    }
  }
  out.setAttribute('position', new THREE.BufferAttribute(a, 3)); out.setAttribute('normal', new THREE.BufferAttribute(b, 3)); for (const k of ['uv', 'color']) if (g.attributes[k]) out.setAttribute(k, g.attributes[k]); out.setIndex(g.index); out.computeBoundingSphere(); g.dispose(); return out;
}
const lowSet = scene => { scene.updateMatrixWorld(true); const o = {}; scene.traverse(m => { if (m.isMesh) o[m.name] = bake(m); }); return o; };
// A single draw for all contact patches, shared by cars of the same model.
// Keep them on the road through body roll and fade them when the car jumps.
const tyreContact = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `
    varying vec2 vPatch;
    varying float vStrength;
    void main() {
      vPatch = uv * 2. - 1.;
      vec4 p = modelMatrix * vec4(position, 1.);
      vStrength = 1. - smoothstep(.025, .2, p.y);
      p.y = .014;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
  fragmentShader: `
    varying vec2 vPatch;
    varying float vStrength;
    void main() {
      float a = max(0., 1. - dot(vPatch, vPatch));
      gl_FragColor = vec4(.004, .006, .009, .86 * a * a * vStrength);
    }`,
});
function tyrePatches(wheels) {
  const planes = wheels.map(({ w, r, c }) => new THREE.PlaneGeometry(w * 2.25, r * 2.2)
    .rotateX(-Math.PI / 2).translate(c.x, 0, c.z));
  const geometry = mergeGeometries(planes);
  for (const g of planes) g.dispose();
  return geometry;
}
// During play one car at a time is put together, 3 ms a frame: a late one never stops the picture
let bench = Promise.resolve();
async function build(name, mid) {
  const { scene } = await file(name + (mid ? '_m' : '') + '.glb'), it = assemble(scene, name, mid); let r;
  if (!cargo.live) { do r = it.next(); while (!r.done); return r.value; }
  const turn = bench; let free; bench = new Promise(ok => { free = ok; }); await turn;
  try { do { await new Promise(ok => { const k = setTimeout(ok, 120); requestAnimationFrame(() => { clearTimeout(k); ok(); }); }); const end = performance.now() + 3; do r = it.next(); while (!r.done && performance.now() < end); } while (!r.done); return r.value; } finally { free(); }
}
function* assemble(scene, name, mid) {
  leanModel(scene); scene.updateMatrixWorld(true); const t = { body: [], wheels: [], n: 0, at: 0, tex: new Set(), sheet: 0 }, hubs = new Map(), known = LIDS[name + (mid ? '_m' : '')];
  const all = []; scene.traverse(o => { if (o.isMesh) all.push(o); }); yield;
  for (const o of all) {
    yield; let w = null; for (let q = o; q; q = q.parent) if (/^(body|wheel_)/.test(q.name)) w = q; /* the outermost name: two wheels may share one shape, and the shape carries the first one's name */ const nm = w?.name.match(/^wheel_([a-z]+)/)?.[1], k = o.material.name; let hub = null;
    if (nm && !(hub = hubs.get(nm))) hubs.set(nm, hub = { nm, parts: [] });
    const g = bake(o), tex = k.startsWith('tex'); g.userData.k = k; if (tex) for (const q of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) o.material[q] && t.tex.add(o.material[q]);
    if (tex && LEAN) { o.material.normalMap = null; } if (known && !nm) { const on = known[t.body.length], m = lidOf(known, t.body.length, g.attributes.position.array, k); g.userData.lid = m || 0; if (on) t.sheet |= (on[0] ? 1 : 0) | (on[1] ? 2 : 0); }
    if (k === 'tex_badge' && name === 'f90') g.scale(0, 0, 0); // a flat, mirrored M5 CS lay over the real raised letters. It stays in the list, empty: src/lids.json counts the parts
    (nm ? hub.parts : t.body).push({ g, k: tex ? 'tex' : k, m: tex ? o.material : null });
  }
  for (const h of hubs.values()) {
    yield; const b = new THREE.Box3();
    for (const p of h.parts) { p.g.computeBoundingBox(); b.union(p.g.boundingBox); }
    h.c = b.getCenter(new THREE.Vector3());
    h.r = (b.max.y - b.min.y) / 2;
    h.w = b.max.x - b.min.x;
    h.front = h.nm[0] === 'f';
    for (const p of h.parts) {
      p.g.translate(-h.c.x, -h.c.y, -h.c.z);
      p.g.computeBoundingSphere();
      const P = p.g.attributes.position, N = p.g.attributes.normal, a = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i), z = P.getZ(i);
        a[i * 3] = y; a[i * 3 + 1] = z; a[i * 3 + 2] = h.r;
        // Smooth the polygonal tread on simplified tyres. Keep the shoulder,
        // sidewall, lettering and recessed grooves at their authored angles.
        if (mid && y * y + z * z > .96 * h.r * h.r && Math.abs(N.getX(i)) < .22 &&
            N.getY(i) * y + N.getZ(i) * z > .93 * h.r) {
          const k = Math.sqrt((1 - N.getX(i) ** 2) / (y * y + z * z));
          N.setXYZ(i, N.getX(i), y * k, z * k);
        }
      }
      p.g.setAttribute('aHub', new THREE.BufferAttribute(a, 3));
    }
    t.wheels.push(h);
  }
  yield; if (t.wheels.length) t.patches = tyrePatches(t.wheels);
  const darkChrome = name === 'sedan'
    ? (x, y, z) => y > 1.00 && y < 1.36 && Math.abs(x) > 0.66 && ((z > -0.46 && z < -0.18) || (z > -1.28 && z < -1.04))
    : name === 'gt634'
      ? (x, y, z) => z > 2.22 && (y < 0.44 || (y < 0.74 && Math.abs(x) < 0.50 && !(Math.abs(x) < 0.14 && z > 2.41)))
      : null;
  if (darkChrome) moveChromeToTrim(t, darkChrome);
  yield; const box = new THREE.Box3(); for (const p of t.body) { p.g.computeBoundingBox(); box.union(p.g.boundingBox); } t.box = box; yield; t.spots = spots(t); yield; cowl(name, t.body); yield; try { furnish(name, t, mid); } catch (e) { console.warn('car seats', e.message); } return t;
}
// Move selected chrome triangles (e.g. bright side-window pillars or toothy grille slats) into satin dark trim without extra draws or tris.
function moveChromeToTrim(t, pred) {
  const ch = t.body.find(p => p.k === 'chrome' && p.g.index), tr = t.body.find(p => p.k === 'trim' && p.g.index);
  if (!ch || !tr) return;
  const gC = ch.g, gT = tr.g, PC = gC.attributes.position, NC = gC.attributes.normal, IC = gC.index;
  const PT = gT.attributes.position, NT = gT.attributes.normal, IT = gT.index;
  if (!NC || !NT) return;
  const keepI = [], moveI = [], remap = new Map(), mP = [], mN = [];
  for (let i = 0; i < IC.count; i += 3) {
    const a = IC.getX(i), b = IC.getX(i + 1), c = IC.getX(i + 2);
    const x = (PC.getX(a) + PC.getX(b) + PC.getX(c)) / 3, y = (PC.getY(a) + PC.getY(b) + PC.getY(c)) / 3, z = (PC.getZ(a) + PC.getZ(b) + PC.getZ(c)) / 3;
    if (pred(x, y, z)) {
      for (const v of [a, b, c]) {
        let k = remap.get(v);
        if (k === undefined) { k = PT.count + mP.length / 3; remap.set(v, k); mP.push(PC.getX(v), PC.getY(v), PC.getZ(v)); mN.push(NC.getX(v), NC.getY(v), NC.getZ(v)); }
        moveI.push(k);
      }
    } else keepI.push(a, b, c);
  }
  if (!moveI.length) return;
  gC.setIndex(keepI);
  const nPos = new Float32Array(PT.count * 3 + mP.length), nNrm = new Float32Array(NT.count * 3 + mN.length);
  nPos.set(PT.array); nPos.set(mP, PT.count * 3);
  nNrm.set(NT.array); nNrm.set(mN, NT.count * 3);
  const nCol = new Float32Array(nPos.length), CT = gT.attributes.color;
  if (CT) {
    for (let i = 0; i < PT.count; i++) { nCol[i * 3] = CT.getX(i); nCol[i * 3 + 1] = CT.getY(i); nCol[i * 3 + 2] = CT.getZ(i); }
  } else {
    for (let i = 0; i < PT.count; i++) { nCol[i * 3] = 0.032; nCol[i * 3 + 1] = 0.034; nCol[i * 3 + 2] = 0.038; }
  }
  for (let i = PT.count; i < nPos.length / 3; i++) { nCol[i * 3] = 0.032; nCol[i * 3 + 1] = 0.034; nCol[i * 3 + 2] = 0.038; }
  const nIdx = new (nPos.length / 3 > 65535 ? Uint32Array : Uint16Array)(IT.count + moveI.length);
  nIdx.set(IT.array); nIdx.set(moveI, IT.count);
  const ng = new THREE.BufferGeometry();
  ng.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
  ng.setAttribute('normal', new THREE.BufferAttribute(nNrm, 3));
  ng.setAttribute('color', new THREE.BufferAttribute(nCol, 3));
  ng.setIndex(new THREE.BufferAttribute(nIdx, 1));
  if (gT.userData.lid) {
    const nl = new Uint8Array(nPos.length / 3); nl.set(gT.userData.lid);
    if (gC.userData.lid) for (const [v, k] of remap) nl[k] = gC.userData.lid[v] || 0;
    ng.userData.lid = nl;
  }
  ng.userData.k = gT.userData.k;
  gT.dispose(); tr.g = ng;
}
// Where the bodywork is at the lamp corners, found by looking at the shape itself
function spots(t) {
  const half = t.box.max.x, H = t.box.max.y, o = {}; const find = (k, front) => { const b = new THREE.Box3(); for (const p of t.body) if (p.k === k) { const P = p.g.attributes.position; for (let i = 0; i < P.count; i++) if ((P.getZ(i) > 0) === front && P.getX(i) > half * .25) b.expandByPoint(v3.fromBufferAttribute(P, i)); } if (b.isEmpty()) return null; const c = b.getCenter(new THREE.Vector3()); c.z = front ? b.max.z - .06 : b.min.z + .06; return c; };
  const skin = (x, y, front) => { let z = null; for (const p of t.body) { const P = p.g.attributes.position; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x) < .13 && Math.abs(P.getY(i) - y) < .11) { const q = P.getZ(i); if (z === null || (front ? q > z : q < z)) z = q; } } return z ?? (front ? t.box.max.z : t.box.min.z); };
  const slab = (k, front) => { const pts = []; for (const p of t.body) if (p.k === k) { const P = p.g.attributes.position, N = p.g.attributes.normal; for (let i = 0; i < P.count; i++) { const x = P.getX(i), q = P.getZ(i); if (x > half * .2 && (q > 0) === !!front && N && (front ? N.getZ(i) > .5 : N.getZ(i) < -.5)) pts.push([x, P.getY(i), q]); } } if (pts.length < 8) return null; pts.sort((a, b) => a[1] - b[1]); const y0 = pts[Math.floor(pts.length * .12)][1], y1 = pts[Math.floor(pts.length * .92)][1]; let x0 = 1e9, x1 = -1e9, z = front ? -1e9 : 1e9; for (const [x, y, q] of pts) { if (y < y0 || y > y1) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z = front ? Math.max(z, q) : Math.min(z, q); } return x1 < x0 ? null : { x0, x1, y0, y1, z }; };
  o.head = find('head', true); o.tail = find('tail', false); o.hf = slab('head', 1); o.tf = slab('tail', 0); o.skin = skin; o.half = half; o.H = H; return o;
}
export const LAMP_AT = new Map(); // where each car's lamps sit: half the space between them, height, how far out
function take(name, mid) { const k = name + (mid ? '_m' : ''); let e = got.get(k); if (!e) { e = { k, t: null }; e.p = build(name, mid).then(t => { e.t = t; return t; }, () => { e.bad = 1; return null; }); got.set(k, e); } return e; }
let tick = 0; const KEEP = LEAN ? 5 : 14;
function drop(e) { e.t.n--; e.t.at = ++tick; const idle = [...got.values()].filter(q => q.t && q.t.n < 1).sort((a, b) => a.t.at - b.t.at); while (idle.length > KEEP) { const q = idle.shift(); got.delete(q.k); q.t.patches?.dispose(); for (const p of [...q.t.body, ...q.t.wheels.flatMap(h => h.parts)]) { p.g.dispose(); p.m?.dispose(); } for (const x of q.t.tex) x.dispose(); } }
// The proper body, wheels on, ready to be drawn many times over: one shape per material. For the parked cars right next to you.
export async function parkedClose(name) {
  const t = await take(name, true).p; if (!t) return null; t.n++; const by = new Map();
  const put = (p, c) => { const k = p.k === 'tex' ? p.m : ['paint', 'glass', 'chrome', 'head', 'tail'].includes(p.k) ? p.k : p.k === 'tips' ? 'chrome' : 'trim', col = k === 'trim' || k === 'chrome', src = p.g, g = new THREE.BufferGeometry(), n = src.attributes.position.count; g.setIndex(src.index || [...Array(n).keys()]); g.setAttribute('position', c ? src.attributes.position.clone() : src.attributes.position); g.setAttribute('normal', src.attributes.normal); if (p.k === 'tex') { if (!src.attributes.uv) return; const u = new Float32Array(n * 2); for (let i = 0; i < n; i++) { u[i * 2] = src.attributes.uv.getX(i); u[i * 2 + 1] = src.attributes.uv.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); } if (col) { const a = new Float32Array(n * 3).fill(1), q = src.attributes.color; if (q) for (let i = 0; i < n; i++) { a[i * 3] = q.getX(i); a[i * 3 + 1] = q.getY(i); a[i * 3 + 2] = q.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aHub', src.attributes.aHub || new THREE.BufferAttribute(new Float32Array(n * 3), 3)); } if (k === 'glass') g.setAttribute('aCowl', src.attributes.aCowl || new THREE.BufferAttribute(new Float32Array(n * 4), 4)); if (c) g.translate(c.x, c.y, c.z); let l = by.get(k); if (!l) by.set(k, l = []); l.push(g); };
  for (const p of t.body) put(p); for (const h of t.wheels) for (const p of h.parts) put(p, h.c);
  const M = { paint: white ||= paint(0xffffff).clone(), glass, chrome, trim, head: new THREE.MeshStandardMaterial({ color: '#536370', roughness: .095, metalness: .44, envMapIntensity: 1.75 }), tail: new THREE.MeshStandardMaterial({ color: '#5f0705', roughness: .22, metalness: .1, envMapIntensity: 1.2 }) }; if (white && !white.userData.ok) { lined(white); paintLook(white); white.userData.ok = 1; }
  return [...by].map(([k, l]) => { const g = l.length > 1 ? mergeGeometries(l) : l[0]; g.computeBoundingSphere(); return { g, k: typeof k === 'string' ? k : 'tex', m: typeof k === 'string' ? M[k] : k }; });
}
let white = null;
// Every mix of pictures, sides and see-through that the textured parts of the model files use (studio/motion/carmix.mjs checks the
// list). The files themselves may still be on their way when the city opens, their shaders are not. m map, n bumps, r shine,
// d both sides, b see-through, c cut out, l lacquer over painted corners
export const MIXES = ['m', 'md', 'd', '', 'mnrd', 'mnd', 'mrd', 'mb', 'mbd', 'bd', 'mcd', 'mdl'];
function mixes() {
  const px = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); px.needsUpdate = true;
  return MIXES.map(k => { const on = q => k.includes(q), m = new (on('l') ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ map: on('m') ? px : null, normalMap: on('n') ? px : null, roughnessMap: on('r') ? px : null, metalnessMap: on('r') ? px : null, side: on('d') ? THREE.DoubleSide : THREE.FrontSide });
    if (on('b')) { m.transparent = true; m.depthWrite = false; } if (on('c')) m.alphaTest = .5; if (on('l')) { m.clearcoat = 1; m.vertexColors = true; } return m; });
}
// one of each car material, single and instanced, for the loading screen to compile: none may first appear mid-drive
export async function warmCars() {
  const g = new THREE.PlaneGeometry(.01, .01), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const one = m => new THREE.Mesh(g, m), many = (m, tint) => { const q = new THREE.InstancedMesh(g, m, 1); if (tint) q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3).fill(1), 3); q.receiveShadow = true; return q; };
  white ||= paint(0xffffff).clone(); if (!white.userData.ok) { lined(white); paintLook(white); white.userData.ok = 1; }
  const out = [one(paint(0xffffff)), spunWheel(.01, .01, 1), one(tyreContact), one(paint(0xf2f4f6, true)), one(glass), one(trim), one(chrome), many(white, 1), many(glass), many(trim), many(chrome), ...mixes().map(one)];
  const skin = await skinCoat('sedan').catch(() => null); if (skin) out.push(one(skin), many(skin, 1));
  for (const m of out) m.receiveShadow = true; return out;
}
// snow lying on the parked cars
export const parkedSnow = () => file('snow.glb').then(({ scene }) => lowSet(scene), () => null);

const bar = new THREE.BoxGeometry(1, 1, 1);
// Lamp internals (LED points, DRL signature, indicators, reverse) in one mesh: aCh picks the channel, aDay is how the part looks with the lights off
// Channels: 0 projector, 1 daytime strip, 2/3 indicators, 4 reversing lamp, 5 light bar. aLed: how many small lamps lie side by side
// in a piece; those pieces are clear lenses over a row of LEDs, so unlit they all but vanish into the lamp instead of reading as stickers.
const detailMat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uProj: { value: 0 }, uDrl: { value: .3 }, uIndL: { value: 0 }, uIndR: { value: 0 }, uRev: { value: 0 }, uBar: { value: 0 }, uOut: { value: new THREE.Vector4(1, 1, 1, 1) }, uHeadC: { value: new THREE.Color(1, .96, .88) } },
  vertexShader: 'uniform vec4 uOut;attribute float aCh,aLed;attribute vec3 aDay;varying float vCh,vLed,vOn;varying vec3 vDay;varying vec2 vU;void main(){vOn=position.z>0.?(position.x>0.?uOut.x:uOut.z):(position.x>0.?uOut.y:uOut.w);vCh=aCh;vLed=aLed;vDay=aDay;vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float uProj,uDrl,uIndL,uIndR,uRev,uBar;uniform vec3 uHeadC;varying float vCh,vLed,vOn;varying vec3 vDay;varying vec2 vU;void main(){float i=vOn*(vCh<.5?uProj:vCh<1.5?uDrl:vCh<2.5?uIndL:vCh<3.5?uIndR:vCh<4.5?uRev:uBar);vec3 g=vCh<.5?uHeadC*3.2:vCh<1.5?mix(vec3(.9,.96,1.),uHeadC,.4)*1.9:vCh<3.5?vec3(1.,.42,.03)*2.6:vCh<4.5?vec3(1.)*1.7:vec3(1.,.045,.02)*1.15;
  vec3 c=vDay+g*i;float a=1.;
  if(vCh<.5){float r=length(vU-.5)*2.,h=exp(-dot(vU-vec2(.36,.66),vU-vec2(.36,.66))*70.);c=vDay*(.25+.9*smoothstep(1.,.1,r))+h*.35*(1.-i)+g*i*(.35+.9*exp(-r*r*2.2));c*=mix(1.,.3,smoothstep(.78,.9,r)*(1.-i));a=smoothstep(1.,.93,r);}
  else if(vCh<1.5||vCh>4.5){if(vLed>.5){float y=abs(vU.y-.5)*2.,e=min(vU.x,1.-vU.x);c*=.55+.6*(1.-y*y);a=smoothstep(1.,.62,y)*smoothstep(0.,vCh>4.5?.07:.8/vLed,e);}}
  else if(vLed>.5){vec2 q=vec2(fract(vU.x*vLed)-.5,vU.y-.5);float d=exp(-dot(q,q)*13.),e=smoothstep(0.,.9/vLed,min(vU.x,1.-vU.x))*smoothstep(0.,.3,min(vU.y,1.-vU.y));
    c=mix(vDay*(.6+d*1.5),g*(.45+d*1.3),clamp(i,0.,1.));a=e*mix(.10+.32*d,.95,clamp(i*1.5,0.,1.));}
  gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
// Soft glare in one merged mesh; each quad fades in only when the viewer is in front of (or behind) its lamp
const glareMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHead: { value: 0 }, uTail: { value: 0 }, uIndL: { value: 0 }, uIndR: { value: 0 }, uOut: { value: new THREE.Vector4(1, 1, 1, 1) }, uHeadC: { value: new THREE.Color(1, .94, .82) } },
  vertexShader: 'uniform vec4 uOut;attribute float aKind;attribute float aDir;attribute vec3 aCol;varying vec2 vUv;varying float vKind,vFade;varying vec3 vCol;void main(){vUv=uv;vKind=aKind;vCol=aCol;vec4 wp=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*vec3(0.,0.,aDir));float d=max(dot(n,normalize(cameraPosition-wp.xyz)),0.);vFade=pow(smoothstep(.3,.96,d),1.6)*(position.z>0.?(position.x>0.?uOut.x:uOut.z):(position.x>0.?uOut.y:uOut.w));gl_Position=projectionMatrix*viewMatrix*wp;}',
  fragmentShader: `uniform float uHead,uTail,uIndL,uIndR;uniform vec3 uHeadC;varying vec2 vUv;varying float vKind,vFade;varying vec3 vCol;void main(){float r=length(vUv-.5)*2.,a=pow(max(1.-r,0.),2.4);float u=vKind<.5?uHead:vKind<1.5?uTail:vKind<2.5?uIndL:uIndR;vec3 c=vKind<.5?uHeadC:vCol;gl_FragColor=vec4(c,a*u*vFade);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });

// What the outside of a body looks like straight from the front or back: depth and part at any point near the lamps.
function faceOf(t, front, y, h) { // only the band at lamp height is looked at
  const key = front ? 'fF' : 'fR'; if (t[key]) return t[key]; const C = .05, cells = new Map(), s = front ? 1 : -1;
  for (const p of t.body) { const P = p.g.attributes.position, I = p.g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) {
    const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2, az = P.getZ(a) * s, bz = P.getZ(b) * s, cz = P.getZ(c) * s; if (Math.max(az, bz, cz) < .9) continue; const ya = P.getY(a), yb = P.getY(b), yc = P.getY(c); if (Math.max(ya, yb, yc) < y - h || Math.min(ya, yb, yc) > y + h) continue;
    const q = [P.getX(a), P.getY(a), az, P.getX(b), P.getY(b), bz, P.getX(c), P.getY(c), cz, p.k], x0 = Math.floor(Math.min(q[0], q[3], q[6]) / C), x1 = Math.floor(Math.max(q[0], q[3], q[6]) / C), y0 = Math.floor(Math.min(q[1], q[4], q[7]) / C), y1 = Math.floor(Math.max(q[1], q[4], q[7]) / C);
    if (Math.abs((q[3] - q[0]) * (q[7] - q[1]) - (q[6] - q[0]) * (q[4] - q[1])) < 1e-9) continue;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) { const k = x * 1000 + y; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(q); } } }
  return t[key] = (x, y) => { let best = null; for (const q of cells.get(Math.floor(x / C) * 1000 + Math.floor(y / C)) || []) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz, k] = q, d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay), u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d; if (u < -.001 || v < -.001 || u + v > 1.002) continue;
    const z = az + (bz - az) * u + (cz - az) * v; if (!best || z > best.z) best = { z, k }; } return best && { z: best.z * s, k: best.k }; };
}
// Lays a small lamp detail onto that surface. Pieces that would hang in the air or land on the paintwork are left out.
function settle(g, face, front, z0, free) {
  const P = g.attributes.position, n = P.count, Z = []; let on = 0, lo = 9, hi = -9; for (let i = 0; i < n; i++) { const h = face(P.getX(i), P.getY(i)); if (!h) return false; if (h.k !== 'paint' && h.k !== 'trim') on++; Z.push(h.z); lo = Math.min(lo, h.z); hi = Math.max(hi, h.z); }
  if (!free && (on < n * .7 || hi - lo > .16)) return false; for (let i = 0; i < n; i++) P.setZ(i, Z[i] + (P.getZ(i) - z0) * (free ? 0 : 1) + (front ? .004 : -.004)); return true;
}

// The real body of one vehicle. show(level): 0 full, 1 mid, 2+ far. Returns null when this vehicle has none.
export function realCar(id, { col, seed, host, onReady, deform }) {
  const R = REAL[id]; if (!R) return null; const name = R.f[seed % R.f.length], root = new THREE.Group(), police = !!R.police; root.name = 'real'; host.add(root);
  const S = { root, name, level: -1, on: false, wheels: [], mats: null, made: [], paintMat: null, glassMat: null, headCol: null, onDress: null, onDamage: null }; let cur = null, held = null, steer = 0, turn = 0, rearTurn = 0, frontSpeed = 0, rearSpeed = 0, dmg = 0, made = [], shown = null, gone = false, want = 0, lamps = null;
  const mats = { head: new THREE.MeshStandardMaterial({ color: '#536370', emissive: '#fff3da', emissiveIntensity: 0, roughness: .095, metalness: .44, envMapIntensity: 1.75 }), tail: new THREE.MeshStandardMaterial({ color: '#5f0705', emissive: '#e00d06', emissiveIntensity: 0, roughness: .22, metalness: .1, envMapIntensity: 1.2 }) }; S.mats = mats; let lampGeos = [];
  const carCol = police ? 0xf2f4f6 : R.def && seed !== 7 ? R.def : col;
  const mat = p => p.m || (p.k === 'paint' ? (S.paintMat || paint(carCol, police)) : p.k === 'glass' ? (S.glassMat || glass) : p.k === 'chrome' || p.k === 'tips' ? chrome : mats[p.k] || trim);
  const add = (p, to, body) => { const m = new THREE.Mesh(p.g, mat(p)); m.userData.real = 1; m.userData.k = p.k; m.matrixAutoUpdate = false; m.castShadow = p.k !== 'glass' && p.k !== 'head' && p.k !== 'tail' && p.k !== 'chrome' && p.k !== 'tips'; m.receiveShadow = true; if (p.k === 'glass') m.renderOrder = 2; to.add(m); if (body) made.push({ m, base: p.g }); return m; };
  const clear = () => { job = again = null; for (const w of S.wheels) w.disc.material.dispose(); for (const q of made) if (q.m.geometry !== q.base) q.m.geometry.dispose(); made = []; S.made = made; for (const g of lampGeos) g.dispose(); lampGeos = []; for (const q of lampM) if (q.m.geometry !== q.base) q.m.geometry.dispose(); lampM.length = 0; root.clear(); S.wheels = []; if (held) { drop(held); held = null; } };
  const lampM = []; // they go in with the metal around them
  const lights = t => { // lamp internals and soft glare, fitted into each lamp's own face; plus the police bar
    const s = t.spots, L = {}, DP = [], GP = [];
    if (name === 'f1') { // open-wheel racer: only the rear FIA rain/brake light, zero front headlamps
      const tz = t.box.min.z - .025; LAMP_AT.set(id, { h: [0, -100, 0], t: [0, .24, +tz.toFixed(3)] });
      const g = new THREE.PlaneGeometry(.24, .32); g.rotateY(Math.PI); g.translate(0, .24, tz - .03);
      const n = g.attributes.position.count; g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('aDir', new THREE.BufferAttribute(new Float32Array(n).fill(-1), 1));
      const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([1, .08, .04], i * 3); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3));
      lampGeos = [g]; const gm = new THREE.Mesh(g, L.glare = glareMat()); gm.userData.real = 1; gm.userData.k = 'glare'; gm.castShadow = false; gm.renderOrder = 4; gm.frustumCulled = false; root.add(gm); return L;
    }
    const place = (sl, ov, front, dw, dh) => sl ? { cx: (sl.x0 + sl.x1) / 2, cy: (sl.y0 + sl.y1) / 2, w: Math.max(sl.x1 - sl.x0, .08), h: Math.max(sl.y1 - sl.y0, .05), z: sl.z } : { cx: ov?.[0] ?? s.half * .68, cy: ov?.[1] ?? s.H * .48, w: dw, h: dh, z: s.skin(ov?.[0] ?? s.half * .68, ov?.[1] ?? s.H * .48, front) };
    const H0 = place(R.head ? null : s.hf, R.head, true, .32, .18), T0 = place(R.tail ? null : s.tf, R.tail, false, .3, .2);
    { const q = LAMPS[name], r = v => +v.toFixed(3); LAMP_AT.set(id, q ? { h: [q[0], q[1], q[2]], t: [q[4], q[5], q[6]] } : { h: [r(H0.cx), r(H0.cy), r(H0.z)], t: [r(T0.cx), r(T0.cy), r(T0.z)] }); }
    const tag = (g, ch, day, led) => { const n = g.attributes.position.count, a = new Float32Array(n).fill(ch), d = new Float32Array(n * 3); for (let i = 0; i < n; i++) d.set(day, i * 3); g.setAttribute('aCh', new THREE.BufferAttribute(a, 1)); g.setAttribute('aDay', new THREE.BufferAttribute(d, 3)); g.setAttribute('aLed', new THREE.BufferAttribute(new Float32Array(n).fill(led), 1)); DP.push(g); };
    const piece = (g, ch, day, x, y, z, rz = 0, ry = 0, rx = 0, led = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); const f = z > 0; if (settle(g, f ? faceOf(t, 1, H0.cy, H0.h * .6 + .06) : faceOf(t, 0, T0.cy, T0.h * .6 + .06), f, z, ch === 5)) tag(g, ch, day, led); };
    const DAYP = [.16, .19, .22], DAYD = [.38, .42, .46], DAYI = [.42, .24, .1], DAYR = [.42, .43, .44], DAYB = [.2, .015, .012];
    const disc = (r, ch, day, x, y, z, ry, rx) => piece(new THREE.CircleGeometry(r, 14), ch, day, x, y, z, 0, ry, rx);
    const seg = (w, h, ch, day, x, y, z, rz, ry = 0) => piece(new THREE.PlaneGeometry(w, h, Math.max(1, Math.round(w / .04)), 1), ch, day, x, y, z, rz, ry, 0, Math.max(3, Math.round(w / .016)));
    const ring = (r, x, y, z) => { const g = new THREE.TorusGeometry(r, Math.max(.006, r * .22), 6, 20); g.scale(1, .82, 1); piece(g, 1, DAYD, x, y, z); };
    for (const sg of [-1, 1]) {
      const ind = sg > 0 ? 3 : 2, hz = H0.z + .012, tz = T0.z - .012, pr = Math.min(.042, Math.max(.015, H0.h * .3)), X = o => sg * (H0.cx + o);
      if (LAMPS[name]) { // lamps with their own insides: only the soft glare is added
        const [hx, hy, hz0, hw, tx, ty, tz0, tw0] = LAMPS[name];
        const quad = (x, y, z, w, h, front, kind, col) => { const g = new THREE.PlaneGeometry(1, 1); if (!front) g.rotateY(Math.PI); g.scale(w, h, 1); g.translate(x, y, z); const n = g.attributes.position.count; g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1)); g.setAttribute('aDir', new THREE.BufferAttribute(new Float32Array(n).fill(front ? 1 : -1), 1)); const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); GP.push(g); };
        quad(sg * hx, hy, hz0, hw, hw * .5, true, 0, name === 'f90' ? [1, .92, .62] : [1, .95, .85]);
        quad(sg * tx, ty, tz0, tw0, tw0 * .43, false, 1, [1, .11, .06]); quad(sg * (hx + .1), hy, hz0 - .04, .14, .08, true, sg > 0 ? 3 : 2, [1, .55, .08]); quad(sg * (tx + .1), ty, tz0, .14, .08, false, sg > 0 ? 3 : 2, [1, .55, .08]);
        continue;
      }
      if (name === 'rs6') { seg(H0.w * .42, .017, 1, DAYD, X(-H0.w * .08), H0.cy + H0.h * .16, hz, sg * .48); seg(H0.w * .3, .015, 1, DAYD, X(H0.w * .14), H0.cy - H0.h * .22, hz, sg * .48); disc(pr * .8, 0, DAYP, X(-H0.w * .26), H0.cy - H0.h * .05, hz); disc(pr * .8, 0, DAYP, X(H0.w * .02), H0.cy - H0.h * .05, hz); }
      else if (name === 'f10' || name === 'm3c') { for (const o of [-H0.w * .17, H0.w * .17]) { ring(Math.max(pr * 1.2, H0.w * .15), X(o), H0.cy, hz); disc(pr * .55, 0, DAYP, X(o), H0.cy, hz); } }
      else if (name === 'gt634') { seg(H0.w * .82, .018, 1, DAYD, X(0), H0.cy + H0.h * .34, hz, sg * .1); disc(pr, 0, DAYP, X(-H0.w * .16), H0.cy - H0.h * .14, hz); disc(pr, 0, DAYP, X(H0.w * .16), H0.cy - H0.h * .14, hz); }
      else if (name === 'g63') { ring(pr * 1.5, X(0), H0.cy, hz); disc(pr * .75, 0, DAYP, X(0), H0.cy, hz); seg(H0.w * .5, .014, 1, DAYD, X(0), H0.cy - H0.h * .42, hz, 0); }
      else if (name === 'p911') { for (const [dx, dy] of [[-.03, .024], [.03, .024], [-.03, -.024], [.03, -.024]]) disc(.02, 0, DAYP, X(dx), H0.cy + dy, hz, 0, -.5); }
      else if (name === 'huracan') { seg(.018, H0.h * .95, 1, DAYD, X(0), H0.cy - H0.h * .1, hz, sg * .5); seg(H0.w * .3, .016, 1, DAYD, X(-H0.w * .13), H0.cy + H0.h * .3, hz, -sg * .75); seg(H0.w * .3, .016, 1, DAYD, X(H0.w * .13), H0.cy + H0.h * .3, hz, sg * .2); disc(pr * .8, 0, DAYP, X(0), H0.cy - H0.h * .18, hz); }
      else { seg(H0.w * .78, .015, 1, DAYD, X(0), H0.cy + H0.h * .3, hz, 0); disc(pr * 1.15, 0, DAYP, X(-H0.w * .14), H0.cy - H0.h * .06, hz); disc(pr * .85, 0, DAYP, X(H0.w * .2), H0.cy - H0.h * .06, hz); }
      seg(Math.min(.16, H0.w * .42), .015, ind, DAYI, X(H0.w * .2), H0.cy - H0.h * .34, hz, 0);
      seg(Math.min(.17, T0.w * .42), .018, ind, DAYI, sg * (T0.cx + T0.w * .12), T0.cy + T0.h * .06, tz, 0, Math.PI);
      seg(Math.min(.1, T0.w * .26), .02, 4, DAYR, sg * (T0.cx - T0.w * .24), T0.cy - T0.h * .2, tz, 0, Math.PI);
      const quad = (x, y, z, w, h, front, kind, col) => { const g = new THREE.PlaneGeometry(1, 1); if (!front) g.rotateY(Math.PI); g.scale(w, h, 1); g.translate(x, y, z); const n = g.attributes.position.count; g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(kind), 1)); g.setAttribute('aDir', new THREE.BufferAttribute(new Float32Array(n).fill(front ? 1 : -1), 1)); const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); GP.push(g); };
      const gw = Math.min(.38, H0.w * 1.3); quad(sg * H0.cx, H0.cy, H0.z + .05, gw, Math.max(.13, gw * .55), true, 0, [1, .94, .82]);
      quad(X(H0.w * .36), H0.cy - H0.h * .3, H0.z + .04, .16, .1, true, ind, [1, .55, .08]);
      const tw = Math.min(.34, T0.w * 1.2); quad(sg * T0.cx, T0.cy, T0.z - .05, tw, Math.max(.11, tw * .5), false, 1, [1, .13, .07]);
      quad(sg * (T0.cx + T0.w * .18), T0.cy + T0.h * .08, T0.z - .04, .15, .09, false, ind, [1, .55, .08]);
    }
    if (name === 'rs6' || id === 'p911') { const y = T0.cy + T0.h * .3, hw2 = Math.max(.2, T0.cx - T0.w * .12); seg(hw2 * 2, .034, 5, DAYB, 0, y, s.skin(0, y, false) - .008, 0, Math.PI); }
    const dg = DP.length ? mergeGeometries(DP) : null, gg = mergeGeometries(GP); lampGeos = dg ? [dg, gg] : [gg];
    if (dg) { const dm = new THREE.Mesh(dg, L.det = detailMat()); dm.userData.real = 1; dm.userData.k = 'glare'; dm.castShadow = false; dm.renderOrder = 3; dm.frustumCulled = false; root.add(dm); lampM.push({ m: dm, base: dg }); }
    const gm = new THREE.Mesh(gg, L.glare = glareMat()); gm.userData.real = 1; gm.userData.k = 'glare'; gm.castShadow = false; gm.renderOrder = 4; gm.frustumCulled = false; root.add(gm); lampM.push({ m: gm, base: gg });
    if (police) { const y = t.box.max.y + .07; for (const [x, c, k] of [[-.32, '#ff1a22', 'a'], [.32, '#1f55ff', 'b']]) { const m = L[k] = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: .2 }), q = new THREE.Mesh(bar, m); q.userData.real = 1; q.scale.set(.56, .13, .26); q.position.set(x, y, -.15); root.add(q); } }
    return L;
  };
  const dress = (t, e) => {
    clear(); held = e; t.n++; for (const p of t.body) add(p, root, true);
    if (t.patches) {
      const m = new THREE.Mesh(t.patches, tyreContact);
      m.renderOrder = 3; root.add(m);
    }
    for (const h of t.wheels) {
      const g = new THREE.Group(), s = new THREE.Group(), disc = spunWheel(h.r, h.w, Math.sign(h.c.x) || 1, h.bands ||= rimBands(h));
      g.position.copy(h.c); g.add(s, disc); root.add(g);
      for (const p of h.parts) {
        const fixed = /rotor|caliper/i.test(p.m?.name || '');
        const m = add(p, fixed ? g : s);
        if (fixed) (disc.userData.brakes ||= []).push(m);
      }
      if (h.front) g.rotation.y = steer;
      const w = { g, s, h, disc }; S.wheels.push(w);
      rollWheel(w, ((h.front ? turn : rearTurn) / h.r) % (2 * Math.PI), h.front ? frontSpeed : rearSpeed);
    }
    if (lamps) for (const m of Object.values(lamps)) m.dispose(); lamps = lights(t); S.lamps = lamps; S.sheet = held.t.sheet; S.known = !!LIDS[name]; for (const q of lampM) if (LIDS[name]) q.base.userData.lid = 0; if (S.headCol) S.setHeadCol(S.headCol); S.box = t.box; S.on = true; S.made = made; S.update(); if (dmg) S.damage(dmg, 1); S.onDress?.(S); onReady();
  };
  S.baseCol = carCol; S.police = police; S.deform = deform;
  S.setPaintMat = m => { S.paintMat = m || null; const use = m || paint(carCol, police); for (const q of made) if (q.m.userData.k === 'paint') q.m.material = use; };
  S.setGlassMat = m => { S.glassMat = m || null; const use = m || glass; for (const q of made) if (q.m.userData.k === 'glass') q.m.material = use; };
  S.setHeadCol = hex => { S.headCol = hex || null; const c = hex || '#fff3da'; mats.head.emissive.set(c); if (lamps?.det?.uniforms?.uHeadC) lamps.det.uniforms.uHeadC.value.set(c); if (lamps?.glare?.uniforms?.uHeadC) lamps.glare.uniforms.uHeadC.value.set(hex || (name === 'f90' ? '#ffea9e' : '#fff0d1')); };
  S.show = async level => {
    // A sealed skin would fill in the F1's exposed suspension and wheels.
    // Its compact model already has the right silhouette at distance.
    want = level;
    const lv = name === 'f1' && level > 1 ? 1 : level > 1 ? Math.min(level, 3) : LEAN ? 1 : level; if (lv === S.level) return; S.level = lv;
    if (lv > 1) { let g, c; try { [g, c] = await Promise.all([skinShape(name, lv - 1), skinCoat(name, S.paintMat?.color?.getHex?.() ?? carCol)]); } catch { /* no net */ } if (gone || S.level !== lv || !g) return; clear(); const m = new THREE.Mesh(g, c); m.userData.real = 1; root.add(m); S.on = true; S.onDress?.(S); onReady(); return; }
    const e = take(name, lv === 1); if (!e.t) await e.p; if (gone || S.level !== lv) return; if (!e.t) { S.level = -1; return; } dress(e.t, e);
  };
  S.steer = r => { steer = r; for (const w of S.wheels) if (w.h.front) w.g.rotation.y = r; };
  S.spin = (front, rear, dt) => {
    turn += front; rearTurn += rear;
    frontSpeed = front / dt; rearSpeed = rear / dt;
    for (const w of S.wheels) rollWheel(w, ((w.h.front ? turn : rearTurn) / w.h.r) % (2 * Math.PI), w.h.front ? frontSpeed : rearSpeed);
  };
  let state = {}; S.set = s => { state = s; S.update(); };
  const _rp = new THREE.Vector3(), _rf = new THREE.Vector3(), _rq = new THREE.Quaternion(); let lastP = null, lastT = 0, revSm = 0;
  S.update = () => { const t = performance.now() / 1000, bl = t * 2.6 % 2 < 1.2, i = state.indicator || 0, indL = bl && (i === -1 || i === 2), indR = bl && (i === 1 || i === 2); const bk = state.broke || 0, bf = (bk & 5) === 5, br = (bk & 10) === 10; mats.head.emissiveIntensity = state.head && !bf ? .5 : 0; mats.tail.emissiveIntensity = br ? 0 : state.brake ? 1.7 : state.head ? .5 : .03;
    let rev = state.rev || state.reverse ? 1 : 0; // no reverse flag reaches here, so read it off the car's own motion
    if (root.parent) { root.getWorldPosition(_rp); if (lastP) { const dt = t - lastT; if (dt > .005 && dt < .25) { root.getWorldQuaternion(_rq); _rf.set(0, 0, 1).applyQuaternion(_rq); const sp = ((_rp.x - lastP.x) * _rf.x + (_rp.z - lastP.z) * _rf.z) / dt; if (Math.abs(sp) < 9) revSm += ((sp < -.4 ? 1 : 0) - revSm) * .35; } } else lastP = new THREE.Vector3(); lastP.copy(_rp); lastT = t; }
    if (!lamps) return; for (const m of [lamps.det, lamps.glare]) m?.uniforms.uOut.value.set(bk & 1 ? 0 : 1, bk & 2 ? 0 : 1, bk & 4 ? 0 : 1, bk & 8 ? 0 : 1); const u = lamps.det?.uniforms; if (u) { u.uProj.value = state.head && !bf ? 1 : 0; u.uDrl.value = bf ? 0 : state.head ? 1 : .3; u.uIndL.value = indL ? 1 : 0; u.uIndR.value = indR ? 1 : 0; u.uRev.value = Math.max(rev, revSm > .5 ? 1 : 0); u.uBar.value = br ? 0 : state.brake ? 1 : state.head ? .45 : .12; }
    const g = lamps.glare?.uniforms; if (g) { g.uHead.value = state.head && !bf ? .5 : 0; g.uTail.value = br ? 0 : state.brake ? .6 : state.head ? .3 : 0; g.uIndL.value = indL ? .55 : 0; g.uIndR.value = indR ? .55 : 0; }
    if (lamps.a) { const f = t * 8 % 8, on = a => state.beacon ? a && Math.floor(f) % 2 === 0 ? 5 : .5 : .05; lamps.a.emissiveIntensity = on(f < 4); lamps.b.emissiveIntensity = on(f >= 4); } };
  // The metal goes in part by part over a few frames, never in one: the old shape stays until the new one is ready. now: all at once.
  let job = null, again = null;
  const plain = q => { if (q.m.geometry !== q.base) q.m.geometry.dispose(); q.m.geometry = q.base; whole(q); }, whole = q => { if (Array.isArray(q.m.material)) q.m.material = q.m.material[0]; };
  // a smashed lamp on one side: its half of the lens goes dark, the other half stays as it was
  const smash = q => {
    whole(q); const k = /drl/i.test(q.m.material.name) ? 'head' : q.m.userData.k; if (k !== 'head' && k !== 'tail') return; const b = (state.broke || 0) >> (k === 'head' ? 0 : 1) & 5, g = q.m.geometry; if (!b || g === q.base || !g.index) return;
    const I = g.index, P = g.attributes.position, on = [], off = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); (b & (P.getX(a) > 0 ? 1 : 4) ? off : on).push(a, I.getX(i + 1), I.getX(i + 2)); }
    g.setIndex([...on, ...off]); g.clearGroups(); g.addGroup(0, on.length, 0); g.addGroup(on.length, off.length, 1); q.m.material = [q.m.material, dead];
  };
  S.damage = (d, now) => {
    if (d && made.length && shown === made && !S.stale) return; S.stale = 0; dmg = d; shown = made; for (const q of made) if (q.m.userData.k === 'glass') q.m.material = d > .02 && S.crazed ? crazed(S.crazed) : S.glassMat || glass;
    const all = [...made, ...lampM, ...(S.onDamage?.(d) || [])]; if (!(d > .02)) { job = again = null; all.forEach(plain); return; }
    if (job && !now) { again = all; return; } job = { all, k: 0, d, shape: deform.shot(d), part: null }; again = null; if (now) { while (job) S.knead(1); }
  };
  S.knead = now => {
    if (!job) return; const t = performance.now(); if (t - kneadT > 9) { kneadT = t; kneaded = 0; } if (!now && kneaded > 2.5) return;
    while (job) {
      const q = job.all[job.k]; if (!q) { job = null; if (again) { job = { all: again, k: 0, d: dmg, shape: deform.shot(dmg), part: null }; again = null; } break; }
      job.part ||= deform(q.base, job.d, undefined, job.shape, 1); if (!job.part.knead(now ? 0 : t + 2.5 - kneaded)) break;
      const g = job.part.g; job.part = null; job.k++; if (q.m.geometry !== q.base) q.m.geometry.dispose(); q.m.geometry = g; smash(q); if (!now && performance.now() - t + kneaded > 2.5) break;
    }
    kneaded += performance.now() - t;
  };
  S.dispose = () => { gone = true; clear(); for (const m of Object.values(mats)) m.dispose(); if (lamps) for (const m of Object.values(lamps)) m.dispose(); root.removeFromParent(); };
  return S;
}
