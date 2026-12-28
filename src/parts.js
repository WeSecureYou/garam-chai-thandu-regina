// Real body-shop customisation parts, carbon fibre weave, paint finishes/stripes, wheels, tint, lights & plates.
// Measures every car automatically from its GLB geometry so existing and future cars (m2c, c7, urus, gtr, r8, ghost) fit cleanly.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAN } from './lean.js';
import { paintLook, glassLook } from './vehicles-look.js';
import { lining, glass as BASE_GLASS, CABS } from './carmodels.js';
import { X } from './lifeui.js';
import { PIPES } from './pipes.js';

// ---- Catalog (prices scaled by vehicle multiplier in tune.js)
const O = (id, gu, en, c, extra) => ({ id, gu, en, c, ...extra });

export const BODY_CATS = {
  wing: {
    gu: 'પાછળનું સ્પોઇલર', en: 'Rear wing', cam: 'rear',
    l: [
      O(0, 'કંપનીનું', 'Stock', 0),
      O(1, 'બૂટ લિપ', 'Boot lip', 450),
      O(2, 'ડકટેલ', 'Ducktail', 850),
      O(3, 'GT વિંગ', 'GT wing', 1900),
      O(4, 'સ્વાન-નેક વિંગ', 'Swan-neck wing', 2600),
    ],
  },
  rwing: {
    gu: 'રૂફ સ્પોઇલર', en: 'Roof spoiler', cam: 'rear',
    l: [O(0, 'નથી', 'None', 0), O(1, 'કાર્બન રૂફ લિપ', 'Carbon roof spoiler', 550)],
  },
  front: {
    gu: 'આગળનો સ્પ્લિટર', en: 'Front aero', cam: 'front',
    l: [
      O(0, 'કંપનીનું', 'Stock', 0),
      O(1, 'ફ્રન્ટ સ્પ્લિટર', 'Splitter', 650),
      O(2, 'કેનાર્ડ્સ', 'Canards', 450),
      O(3, 'સ્પ્લિટર + કેનાર્ડ્સ', 'Splitter + canards', 980),
    ],
  },
  skirt: {
    gu: 'સાઇડ સ્કર્ટ', en: 'Side skirts', cam: 'side',
    l: [O(0, 'કંપનીનું', 'Stock', 0), O(1, 'કાર્બન સ્કર્ટ', 'Carbon side skirts', 720)],
  },
  diff: {
    gu: 'રિયર ડિફ્યુઝર', en: 'Rear diffuser', cam: 'rear',
    l: [O(0, 'કંપનીનું', 'Stock', 0), O(1, 'ફિન્સવાળું ડિફ્યુઝર', 'Diffuser with fins', 800)],
  },
  tip: {
    gu: 'એક્ઝોસ્ટ ટિપ્સ', en: 'Exhaust tips', cam: 'rear',
    l: [
      O(0, 'કંપનીની', 'Stock', 0),
      O(1, 'રાઉન્ડ ડ્યુઅલ', 'Round dual', 380),
      O(2, 'ક્વોડ ટિપ્સ', 'Quad tips', 680),
      O(3, 'ટાઇટેનિયમ બ્લુ', 'Titanium blue', 1150),
    ],
  },
  cbon: { gu: 'કાર્બન બોનેટ', en: 'Carbon bonnet', cam: 'front', l: [O(0, 'રંગનું', 'Painted', 0), O(1, '2×2 કાર્બન', '2×2 carbon', 1400)] },
  croof: { gu: 'કાર્બન રૂફ', en: 'Carbon roof', cam: 'top', l: [O(0, 'રંગનું', 'Painted', 0), O(1, '2×2 કાર્બન', '2×2 carbon', 1100)] },
  cboot: { gu: 'કાર્બન બૂટ', en: 'Carbon boot', cam: 'rear', l: [O(0, 'રંગનું', 'Painted', 0), O(1, '2×2 કાર્બન', '2×2 carbon', 1050)] },
  cmir: { gu: 'કાર્બન મિરર', en: 'Carbon mirrors', cam: 'side', l: [O(0, 'રંગના', 'Painted', 0), O(1, '2×2 કાર્બન', '2×2 carbon', 420)] },
};

export const FINISHES = [
  O(0, 'ગ્લોસ', 'Gloss', 0, { r: .14, m: .22, cc: 1, ccr: .03, p: 0 }),
  O(1, 'મેટાલિક', 'Metallic', 350, { r: .24, m: .68, cc: 1, ccr: .04, p: 0 }),
  O(2, 'પર્લ (રંગ બદલે)', 'Pearl shift', 950, { r: .20, m: .48, cc: 1, ccr: .03, p: 1 }),
  O(3, 'મેટ', 'Matte', 600, { r: .78, m: .12, cc: 0, ccr: .5, p: 0 }),
  O(4, 'સેટિન', 'Satin', 700, { r: .42, m: .40, cc: .35, ccr: .26, p: 0 }),
  O(5, 'ક્રોમ', 'Chrome', 2200, { r: .05, m: .98, cc: 1, ccr: .01, p: 0 }),
];

export const STRIPES = [
  O(0, 'નથી', 'None', 0),
  O(1, 'રેસિંગ સ્ટ્રાઇપ્સ', 'Racing stripes', 450),
  O(2, 'ઓફસેટ સ્ટ્રાઇપ', 'Offset stripe', 400),
  O(3, 'ટુ-ટોન બોડી', 'Two-tone', 850),
];

export const EXTRA_PAINTS = [
  ['#1d4d3a', 'બ્રિટિશ લીલો', 'Racing green'],
  ['#6c7378', 'નાર્ડો ગ્રે', 'Nardo grey'],
  ['#ff5e14', 'સનસેટ કેસરી', 'Sunset orange'],
  ['#331d52', 'મિડનાઇટ જાંબલી', 'Midnight purple'],
  ['#4a7ea6', 'ફ્રોઝન બ્લુ', 'Frozen blue'],
  ['#00a6d6', 'મિયામી બ્લુ', 'Miami blue'],
  ['#0d6b58', 'એમેરાલ્ડ', 'Emerald'],
  ['#f4f2ec', 'પર્લ સફેદ', 'Pearl white'],
];

export const RIMS = [
  O(0, 'કંપનીના', 'Stock', 0),
  O(1, '5-સ્પોક', '5-Spoke', 900),
  O(2, '10-સ્પોક', '10-Spoke', 1150),
  O(3, 'Y-સ્પોક GT', 'Y-Spoke', 1450),
  O(4, 'એરો ડિસ્ક', 'Aero disc', 1650),
  O(5, 'ડીપ ડિશ', 'Deep dish', 1800),
];

export const RIM_COLS = [
  ['', 'કંપનીનો', 'Stock', 0, .5, .5],
  ['#16181c', 'ગ્લોસ કાળો', 'Gloss black', 350, .18, .65],
  ['#222428', 'મેટ કાળો', 'Matte black', 350, .72, .25],
  ['#d2d6dc', 'સિલ્વર', 'Silver', 350, .24, .88],
  ['#8c6239', 'બ્રોન્ઝ', 'Bronze', 420, .28, .85],
  ['#c9a23f', 'ગોલ્ડ', 'Gold', 450, .24, .9],
  ['#4b5058', 'ગનમેટલ', 'Gunmetal', 380, .3, .82],
  ['#f0f2f4', 'સફેદ', 'White', 350, .22, .12],
  ['#eef2f6', 'ક્રોમ', 'Chrome', 650, .06, .98],
];

export const CAL_COLS = [
  ['', 'કંપનીના', 'Stock'],
  ['#d91e24', 'લાલ', 'Red'],
  ['#f2c21a', 'પીળો', 'Yellow'],
  ['#1677e8', 'ભૂરો', 'Blue'],
  ['#f06414', 'કેસરી', 'Orange'],
  ['#28bd4a', 'લીલો', 'Green'],
  ['#d4af37', 'ગોલ્ડ', 'Gold'],
  ['#eef1f4', 'સફેદ', 'White'],
  ['#1a1c20', 'કાળો', 'Black'],
];

export const TINTS = [
  O(0, 'સાફ (કંપની)', 'Clear', 0, { op: .8, col: '#0b0f12', r: .05 }),
  O(1, 'હલકું (50%)', 'Light 50%', 180, { op: .86, col: '#080c0f', r: .04 }),
  O(2, 'મધ્યમ (35%)', 'Medium 35%', 240, { op: .92, col: '#06080b', r: .035 }),
  O(3, 'ઘાટું (20%)', 'Dark 20%', 300, { op: .96, col: '#040507', r: .03 }),
  O(4, 'લિમો (5%)', 'Limo 5%', 380, { op: .99, col: '#020203', r: .025 }),
];

export const HEAD_COLS = [
  O(0, 'વોર્મ (3200K)', 'Warm', 0, { hex: '#fff0d1' }),
  O(1, 'વ્હાઇટ LED (5500K)', 'White', 220, { hex: '#f2f7ff' }),
  O(2, 'આઇસ બ્લુ (8000K)', 'Ice', 280, { hex: '#a6d4ff' }),
];

export const RIDE_STEPS = [
  O(0, 'કંપનીની', 'Stock', 0, { drop: 0 }),
  O(1, 'નીચી (−25 mm)', 'Lowered (−25 mm)', 300, { drop: .025 }),
  O(2, 'સ્લેમ્ડ (−48 mm)', 'Slammed (−48 mm)', 420, { drop: .048 }),
  O(3, 'ઊંચી (+25 mm)', 'Raised (+25 mm)', 320, { drop: -.025 }),
];

export const SPACERS = [
  O(0, 'કંપનીના', 'Stock', 0, { out: 0 }),
  O(1, '+15 mm', '+15 mm', 180, { out: .015 }),
  O(2, '+30 mm', '+30 mm', 240, { out: .030 }),
  O(3, '+45 mm', '+45 mm', 320, { out: .045 }),
];

export const LOOK_NEW = () => ({
  wing: 0, rwing: 0, front: 0, skirt: 0, diff: 0, tip: 0,
  cbon: 0, croof: 0, cboot: 0, cmir: 0,
  fin: 0, strp: 0, col2: '#111418',
  rim: 0, rcol: '', cal: '', tlet: 0,
  ride: 0, spc: 0, tint: 0, hl: 0, plate: '',
});

export const cleanPlate = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const cleanHex = s => /^#[0-9a-f]{6}$/i.test(String(s || '')) ? String(s).toLowerCase() : '';

// Per-car small corrections ONLY where a body quirk needs nudging (keys = glb base name from REAL)
const QUIRKS = {
  g63: { spareRear: 1, plateX: 0, plateY: -.30, wingMul: .92 },
  p911: { hasFactoryWing: 1, deckOffY: .01 },
  huracan: { deckOffY: -.005, wingMul: 1.0, mountMul: .78 },
  pickup: { isTruck: 1, deckOffY: -.01 },
  f90: { hasCarbonTex: 1 },
  rs6: { isWagonFix: 1 },
};

// Exhaust tip coordinates matching tune.js [x, y, zOff, sideYaw]
const TIPS = {
  g63: [[-.955, .352, 1.79, 1.32], [.955, .352, 1.79, -1.32]],
  m3: [[.47, .30, -.02, 0], [.56, .30, -.02, 0]],
  sedan: [[-.48, .28, -.02, 0], [.48, .28, -.02, 0]],
  suv: [[-.54, .34, -.02, 0], [.54, .34, -.02, 0]],
  police: [[-.54, .34, -.02, 0], [.54, .34, -.02, 0]],
  pickup: [[.68, .38, -.02, .25]],
};

// ---- Shared procedural 2×2 twill carbon fibre material (1 shared texture, small on phones)
let _carbonMat = null, _metalMat = null, _tiMat = null;
function makeCarbonTextures() {
  const S = LEAN ? 128 : 256, cell = S / 8; // 8x8 tows per tile
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const bc = LEAN ? null : document.createElement('canvas');
  if (bc) { bc.width = bc.height = S; }
  const bg = bc ? bc.getContext('2d') : null;
  const img = g.createImageData(S, S), d = img.data;
  const bimg = bg ? bg.createImageData(S, S) : null, bd = bimg?.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      const u = (x % cell) / cell, v = (y % cell) / cell;
      const warp = ((cx + cy) % 4) < 2; // 2x2 diagonal twill weave
      const t = warp ? v : u, s = warp ? u : v;
      const crown = Math.sin(t * Math.PI); // cylindrical tow curvature
      const gap = Math.min(1, Math.min(t, 1 - t) * 7.5);
      const micro = 0.92 + 0.08 * Math.sin(s * Math.PI * 10);
      // sRGB 24..62 = linear albedo about .01...05
      const lum = Math.round((warp ? 62 : 38) * (0.68 + 0.32 * crown) * (0.72 + 0.28 * gap) * micro);
      const i = (y * S + x) * 4;
      d[i] = lum; d[i + 1] = lum + 1; d[i + 2] = lum + 3; d[i + 3] = 255;
      if (bd) {
        const h = Math.max(0, Math.min(255, Math.round((0.18 + 0.82 * crown * gap) * (warp ? 240 : 195))));
        bd[i] = bd[i + 1] = bd[i + 2] = h; bd[i + 3] = 255;
      }
    }
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = LEAN ? 2 : 4;
  let bump = null;
  if (bc && bimg) {
    bg.putImageData(bimg, 0, 0);
    bump = new THREE.CanvasTexture(bc);
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.anisotropy = 4;
  }
  return { map, bump };
}
export function getCarbonMat() {
  if (_carbonMat) return _carbonMat;
  const { map, bump } = makeCarbonTextures();
  const base = { map, color: '#ffffff', metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
  _carbonMat = LEAN
    ? new THREE.MeshStandardMaterial({ ...base, roughness: .36, envMapIntensity: .6 })
    : new THREE.MeshPhysicalMaterial({ ...base, bumpMap: bump, bumpScale: .0026, roughness: .46, specularIntensity: .45, clearcoat: .45, clearcoatRoughness: .2, envMapIntensity: .6 });
  return _carbonMat;
}
function getMetalMat() {
  return _metalMat ||= new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: .72, roughness: .28, envMapIntensity: 1.35, side: THREE.DoubleSide,
  });
}
function getTiMat() {
  return _tiMat ||= new THREE.MeshStandardMaterial({
    vertexColors: true, metalness: .95, roughness: .18, envMapIntensity: 1.6, side: THREE.DoubleSide,
  });
}

// ---- Paint finish + stripe material cache (zero extra draw calls!)
const _paintCache = new Map();
const _glassCache = new Map();

export function getTintedGlass(level = 0) {
  if (!level) return null;
  if (_glassCache.has(level)) return _glassCache.get(level);
  const T = TINTS[level] || TINTS[0];
  const m = BASE_GLASS.clone();
  m.color.set(T.col); m.opacity = T.op; m.roughness = T.r;
  m.envMapIntensity = 1.65;
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vBack;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBack = position.z;');
    s.fragmentShader = 'varying float vBack;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.a = mix(${Math.min(.99, T.op + .08).toFixed(3)}, diffuseColor.a, smoothstep(-.75, -.45, vBack));`);
  };
  m.customProgramCacheKey = () => 'car-glass-tint-' + level;
  glassLook(m);
  _glassCache.set(level, m);
  return m;
}

export function getCustomPaint(hex, fin = 0, strp = 0, col2 = '#111418', beltY = .85, police = false) {
  if (police) return null; // preserve police livery
  const cHex = cleanHex(hex) || '#e9ecee';
  const c2 = cleanHex(col2) || '#111418';
  const key = `${cHex}|${fin}|${strp}|${c2}|${beltY.toFixed(2)}|${LEAN ? 1 : 0}`;
  if (_paintCache.has(key)) return _paintCache.get(key);
  const F = FINISHES[fin] || FINISHES[0];
  const Mat = LEAN ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
  const m = new Mat({
    color: cHex, metalness: F.m, roughness: F.r,
    envMapIntensity: fin === 5 ? 1.85 : fin === 3 ? .9 : 1.35,
    side: THREE.DoubleSide, shadowSide: THREE.BackSide,
  });
  if (!LEAN) { m.clearcoat = F.cc; m.clearcoatRoughness = F.ccr; }
  if (fin === 2 || strp > 0) {
    const uPearl = { value: new THREE.Color(cHex).offsetHSL(.14, .18, .12) };
    const uCol2 = { value: new THREE.Color(c2) };
    const uBelt = { value: beltY };
    m.onBeforeCompile = s => {
      s.uniforms.uPearl = uPearl;
      s.uniforms.uCol2 = uCol2;
      s.uniforms.uBelt = uBelt;
      s.vertexShader = 'varying vec3 vObjP; varying vec3 vObjN;\n' + s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvObjP = position; vObjN = normal;'
      );
      let patch = '#include <color_fragment>\n';
      if (fin === 2) {
        patch += `if (gl_FrontFacing) {
          float fres = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
          diffuseColor.rgb = mix(diffuseColor.rgb, uPearl, fres * .58);
        }\n`;
      }
      if (strp === 1) {
        // Classic twin racing stripes running down center of hood, roof, boot
        patch += `if (gl_FrontFacing && vObjN.y > .42) {
          float ax = abs(vObjP.x);
          float st = step(.032, ax) * (1. - step(.175, ax));
          diffuseColor.rgb = mix(diffuseColor.rgb, uCol2, st * .96);
        }\n`;
      } else if (strp === 2) {
        // Single asymmetric motorsport offset stripe (wide + pinstripe)
        patch += `if (gl_FrontFacing && vObjN.y > .42) {
          float w = step(.14, vObjP.x) * (1. - step(.31, vObjP.x));
          float p = step(.085, vObjP.x) * (1. - step(.112, vObjP.x));
          diffuseColor.rgb = mix(diffuseColor.rgb, uCol2, max(w, p) * .96);
        }\n`;
      } else if (strp === 3) {
        // Clean two-tone split along the car's beltline
        patch += `if (gl_FrontFacing) {
          float t2 = smoothstep(uBelt - .025, uBelt + .025, vObjP.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, uCol2, t2);
        }\n`;
      }
      s.fragmentShader = 'uniform vec3 uPearl; uniform vec3 uCol2; uniform float uBelt; varying vec3 vObjP; varying vec3 vObjN;\n' + lining(s.fragmentShader).replace('#include <color_fragment>', patch);
    };
    m.customProgramCacheKey = () => `car-paint-${fin}-${strp}-${LEAN ? 1 : 0}`;
  } else {
    m.onBeforeCompile = s => { s.fragmentShader = lining(s.fragmentShader); };
    m.customProgramCacheKey = () => 'car-lined';
  }
  if (_paintCache.size > 64) { const k = _paintCache.keys().next().value; _paintCache.get(k)?.dispose(); _paintCache.delete(k); }
  paintLook(m);
  _paintCache.set(key, m);
  return m;
}

const CARBON_UV = 11; // one weave tile is 9 cm, a tow about 11 mm
// ---- Geometry helpers (box-free lofting, proper tri-planar carbon UVs, vertex coloring)
function applyCarbonUV(g, scale = 18) {
  const P = g.attributes.position, N = g.attributes.normal;
  const n = P.count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const ax = N ? Math.abs(N.getX(i)) : 0, ay = N ? Math.abs(N.getY(i)) : 1, az = N ? Math.abs(N.getZ(i)) : 0;
    if (ay >= ax && ay >= az) { uv[i * 2] = x * scale; uv[i * 2 + 1] = z * scale; }
    else if (az >= ax) { uv[i * 2] = x * scale; uv[i * 2 + 1] = y * scale; }
    else { uv[i * 2] = z * scale; uv[i * 2 + 1] = y * scale; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
function prepCarbon(g, scale = CARBON_UV) {
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  g.deleteAttribute('color');
  applyCarbonUV(g, scale);
  return g;
}
function prepVC(g, hexOrFn) {
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  const P = g.attributes.position, n = P.count, arr = new Float32Array(n * 3), c = new THREE.Color();
  if (typeof hexOrFn === 'function') {
    for (let i = 0; i < n; i++) { hexOrFn(c, P.getX(i), P.getY(i), P.getZ(i), i); c.toArray(arr, i * 3); }
  } else {
    c.set(hexOrFn);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
// Build a closed manifold mesh from an array of cross-section rings [[ [x,y,z], ... ], ...]
function loftRings(rings, closeCaps = true) {
  const R = rings.length, K = rings[0].length, pos = [], idx = [];
  for (let r = 0; r < R; r++) for (let k = 0; k < K; k++) { const p = rings[r][k]; pos.push(p[0], p[1], p[2]); }
  for (let r = 0; r < R - 1; r++) {
    for (let k = 0; k < K; k++) {
      const k1 = (k + 1) % K;
      const a = r * K + k, b = r * K + k1, c = (r + 1) * K + k, d = (r + 1) * K + k1;
      idx.push(a, c, b, b, c, d);
    }
  }
  if (closeCaps && K >= 3) {
    // Left cap (ring 0)
    const c0 = pos.length / 3;
    let mx = 0, my = 0, mz = 0;
    for (let k = 0; k < K; k++) { mx += rings[0][k][0]; my += rings[0][k][1]; mz += rings[0][k][2]; }
    pos.push(mx / K, my / K, mz / K);
    for (let k = 0; k < K; k++) idx.push(c0, k, (k + 1) % K);
    // Right cap (ring R-1)
    const c1 = pos.length / 3, o = (R - 1) * K;
    mx = my = mz = 0;
    for (let k = 0; k < K; k++) { mx += rings[R - 1][k][0]; my += rings[R - 1][k][1]; mz += rings[R - 1][k][2]; }
    pos.push(mx / K, my / K, mz / K);
    for (let k = 0; k < K; k++) idx.push(c1, o + (k + 1) % K, o + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
// Build a smooth flat-extruded 2D shape in YZ plane (thickness along X)
function extrudeSide(ptsYZ, xCenter, thickness) {
  const sh = new THREE.Shape();
  sh.moveTo(ptsYZ[0][0], ptsYZ[0][1]);
  for (let i = 1; i < ptsYZ.length; i++) sh.lineTo(ptsYZ[i][0], ptsYZ[i][1]);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: thickness, bevelEnabled: !LEAN, bevelThickness: .003, bevelSize: .003, bevelSegments: 1, curveSegments: 4 });
  g.rotateY(-Math.PI / 2); // shape X -> world Z, shape Y -> world Y, depth -> -X
  g.translate(xCenter + thickness / 2, 0, 0);
  return g;
}

// ---- Surface grids: the body seen from the front, rear, side and top, 2 cm cells
const CELL = .02;
function makeGrid(u0, u1, v0, v1) {
  const nu = Math.ceil((u1 - u0) / CELL), nv = Math.ceil((v1 - v0) / CELL), d = new Float32Array(nu * nv).fill(-1e9);
  const put = (u, v, w) => { const i = Math.floor((u - u0) / CELL), j = Math.floor((v - v0) / CELL); if (i >= 0 && j >= 0 && i < nu && j < nv && w > d[j * nu + i]) d[j * nu + i] = w; };
  return {
    tri(au, av, aw, bu, bv, bw, cu, cv, cw) {
      put(au, av, aw); put(bu, bv, bw); put(cu, cv, cw); put((au + bu + cu) / 3, (av + bv + cv) / 3, (aw + bw + cw) / 3);
      const i0 = Math.max(0, Math.floor((Math.min(au, bu, cu) - u0) / CELL)), i1 = Math.min(nu - 1, Math.floor((Math.max(au, bu, cu) - u0) / CELL));
      const j0 = Math.max(0, Math.floor((Math.min(av, bv, cv) - v0) / CELL)), j1 = Math.min(nv - 1, Math.floor((Math.max(av, bv, cv) - v0) / CELL));
      const det = (bv - cv) * (au - cu) + (cu - bu) * (av - cv);
      if (Math.abs(det) < 1e-9) return;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const u = u0 + (i + .5) * CELL, v = v0 + (j + .5) * CELL;
        const l1 = ((bv - cv) * (u - cu) + (cu - bu) * (v - cv)) / det, l2 = ((cv - av) * (u - cu) + (au - cu) * (v - cv)) / det, l3 = 1 - l1 - l2;
        if (l1 < 0 || l2 < 0 || l3 < 0) continue;
        const w = l1 * aw + l2 * bw + l3 * cw, k = j * nu + i; if (w > d[k]) d[k] = w;
      }
    },
    // highest value inside a window; -1e9 when nothing is there
    max(a, b, c, e) {
      let m = -1e9;
      const i0 = Math.max(0, Math.floor((a - u0) / CELL)), i1 = Math.min(nu - 1, Math.floor((b - u0) / CELL));
      const j0 = Math.max(0, Math.floor((c - v0) / CELL)), j1 = Math.min(nv - 1, Math.floor((e - v0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (d[j * nu + i] > m) m = d[j * nu + i];
      return m;
    },
  };
}
function* surfaceGrids(made) {
  const front = makeGrid(-1.4, 1.4, 0, 1.4), rear = makeGrid(-1.4, 1.4, 0, 1.4), side = makeGrid(-3.2, 3.2, 0, 1.4), top = makeGrid(-1.4, 1.4, -3.2, 3.2);
  for (const q of made) {
    if (q.m.userData.k === 'glass') continue;
    const P = q.base.attributes.position, I = q.base.index, n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      if (i % 3000 === 2997) yield;
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
      const ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), bx = P.getX(b), by = P.getY(b), bz = P.getZ(b), cx = P.getX(c), cy = P.getY(c), cz = P.getZ(c);
      top.tri(ax, az, ay, bx, bz, by, cx, cz, cy);
      if (Math.max(az, bz, cz) > .6) front.tri(ax, ay, az, bx, by, bz, cx, cy, cz);
      if (Math.min(az, bz, cz) < -.6) rear.tri(ax, ay, -az, bx, by, -bz, cx, cy, -cz);
      if (Math.min(ay, by, cy) < .9) side.tri(az, ay, Math.abs(ax), bz, by, Math.abs(bx), cz, cy, Math.abs(cx));
    }
  }
  return { front, rear, side, top };
}
// median of 5 then a light average, kept near the typical value
const smooth = (a, near) => {
  const mid = [...a].sort((x, y) => x - y)[a.length >> 1];
  const m = a.map((_, i) => [-2, -1, 0, 1, 2].map(k => a[THREE.MathUtils.clamp(i + k, 0, a.length - 1)]).sort((x, y) => x - y)[2]);
  return m.map((v, i) => { const s = (v * 2 + m[Math.max(0, i - 1)] + m[Math.min(m.length - 1, i + 1)]) / 4; return near ? THREE.MathUtils.clamp(s, mid - near, mid + near) : s; });
};
const along = (arr, t) => { const f = THREE.MathUtils.clamp(t, 0, 1) * (arr.length - 1), i = Math.min(arr.length - 2, Math.floor(f)); return arr[i] + (arr[i + 1] - arr[i]) * (f - i); };
// Lower edge of a bumper across the car: how low it reaches and how far out its lip is (in the grid's own direction)
function bumperLine(grid, halfMax) {
  const N = 33, ys = [], ws = [], mid = Math.max(grid.max(-.3, .3, .1, .75), -1e8);
  const col = x => {
    const out = grid.max(x - .025, x + .025, .08, .75);
    if (out < mid - .45) return null;
    let y = .07; while (y < .6 && grid.max(x - .025, x + .025, y, y + .001) < out - .2) y += CELL;
    return [Math.floor(y / CELL) * CELL, grid.max(x - .025, x + .025, y, y + .07), out];
  };
  let hw = .5; for (let x = .5; x <= halfMax; x += .02) { const a = col(x), b = col(-x); if (!a || !b || Math.min(a[1], b[1]) < mid - .34) break; hw = x; }
  for (let i = 0; i < N; i++) {
    const x = Math.abs(i / (N - 1) * 2 - 1) * hw, a = col(x), b = col(-x);
    ys.push(((a?.[0] ?? .25) + (b?.[0] ?? .25)) / 2); ws.push(Math.max(a?.[1] ?? mid - .3, b?.[1] ?? mid - .3));
  }
  const Y = smooth(ys, .05), W = smooth(ws);
  return { hw, y: x => along(Y, (x / hw + 1) / 2), w: x => along(W, (x / hw + 1) / 2) };
}

// ---- Automatic car body measurement (cached per GLB name + LOD)
const _measCache = new Map();
const pct = (arr, p) => { if (!arr.length) return 0; const a = Float64Array.from(arr).sort(); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; }; // typed sort: several times quicker than a comparator
const interpBin = (bins, x, halfW, fallback) => {
  const t = THREE.MathUtils.clamp((x / Math.max(.05, halfW) + 1) * .5, 0, 1) * (bins.length - 1);
  const i = Math.min(bins.length - 2, Math.floor(t)), f = t - i;
  const a = bins[i] ?? fallback, b = bins[i + 1] ?? fallback;
  return a + (b - a) * f;
};
const fillBins = (arr, def) => {
  let last = def;
  const out = arr.map(v => (v !== null && Number.isFinite(v) ? (last = v) : null));
  let next = def;
  for (let i = out.length - 1; i >= 0; i--) { if (out[i] === null) out[i] = next; else next = out[i]; }
  // Smooth symmetrically across X so left/right stay balanced
  const sym = out.map((v, i) => (v + out[out.length - 1 - i]) * .5);
  return sym.map((v, i) => {
    const a = sym[Math.max(0, i - 1)], b = sym[Math.min(sym.length - 1, i + 1)];
    return a * .22 + v * .56 + b * .22;
  });
};

// The measuring reads every vertex of the car (30 ms and more), so it yields: done a little each frame
// while the player walks up (measureAhead), and only run through in one go if the car is wanted before that.
const _measRun = new Map(), measKey = (real, carId) => `${carId}|${real.name}|${real.level}`;
export function measureCar(real, carId) {
  const key = measKey(real, carId);
  if (_measCache.has(key)) return _measCache.get(key);
  const it = _measRun.get(key) || measuring(real, carId, key); _measRun.delete(key);
  let r; do r = it.next(); while (!r.done);
  return r.value;
}
export function measureAhead(real, carId, ms = 2) {
  const key = measKey(real, carId);
  if (_measCache.has(key) || !real.made?.length) return;
  let it = _measRun.get(key); if (!it) _measRun.set(key, it = measuring(real, carId, key));
  const t0 = performance.now();
  do { if (it.next().done) { _measRun.delete(key); return; } } while (performance.now() - t0 < ms);
}
function* measuring(real, carId, key) {
  const Q = QUIRKS[real.name] || {};
  const bodyPts = [], paintTris = [], glassPts = [];
  const made = real.made || [];
  for (const q of made) {
    const k = q.m.userData.k, g = q.base, P = g.attributes.position, N = g.attributes.normal, I = g.index;
    const isPaint = k === 'paint' || (Q.hasCarbonTex && q.m.material?.name === 'tex_carbon');
    const step = P.count > 12000 ? 2 : 1;
    yield;
    for (let i = 0; i < P.count; i += step) {
      if (i % 4000 < step) yield;
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      bodyPts.push([x, y, z, k]);
      if (k === 'glass') glassPts.push([x, y, z]);
    }
    if (isPaint) {
      const cnt = I ? I.count : P.count;
      const tStep = cnt > 30000 ? 6 : 3;
      for (let i = 0, k = 0; i < cnt; i += tStep) {
        if (++k % 1500 === 0) yield;
        const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
        const ax = P.getX(a), ay = P.getY(a), az = P.getZ(a);
        const bx = P.getX(b), by = P.getY(b), bz = P.getZ(b);
        const cx = P.getX(c), cy = P.getY(c), cz = P.getZ(c);
        const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
        const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
        let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        // Prefer stored vertex normal Y if flipped winding
        if (N) { const vny = (N.getY(a) + N.getY(b) + N.getY(c)) / 3; if (vny * ny < 0) { nx = -nx; ny = -ny; nz = -nz; } }
        paintTris.push([mx, my, mz, nx, ny, nz]);
      }
    }
  }
  // Exact wheel measurements from real.wheels
  const fw = real.wheels.filter(w => w.h.front), rw = real.wheels.filter(w => !w.h.front);
  const fz = fw.length ? fw.reduce((s, w) => s + w.h.c.z, 0) / fw.length : 1.4;
  const rz = rw.length ? rw.reduce((s, w) => s + w.h.c.z, 0) / rw.length : -1.4;
  const fr = fw.length ? fw.reduce((s, w) => s + w.h.r, 0) / fw.length : .34;
  const rr = rw.length ? rw.reduce((s, w) => s + w.h.r, 0) / rw.length : .34;
  const fx = fw.length ? Math.abs(fw[0].h.c.x) : .8;
  const rx = rw.length ? Math.abs(rw[0].h.c.x) : .8;

  yield;
  const H = pct(bodyPts.map(p => p[1]), .995) || 1.4;
  yield;
  const frontMaxZ = pct(bodyPts.map(p => p[2]), .998) || 2.3;
  yield;
  const rearMinZ = pct(bodyPts.map(p => p[2]), .002) || -2.3;
  yield;
  const bodyW = pct(bodyPts.filter(p => p[1] > .25 && p[1] < H * .75).map(p => Math.abs(p[0])), .985) || .92;

  // Sill height & width strictly between wheel arches (avoids stray low vertices like p911)
  yield;
  const sillYs = bodyPts.filter(p => p[2] > rz + rr * .92 && p[2] < fz - fr * .92 && Math.abs(p[0]) > .35 && p[1] > .08 && p[1] < .55).map(p => p[1]);
  const sillY = THREE.MathUtils.clamp(pct(sillYs, .08) || .16, .10, .44);
  yield;
  const sillWs = bodyPts.filter(p => p[2] > rz + rr * 1.0 && p[2] < fz - fr * 1.0 && p[1] >= sillY - .02 && p[1] <= sillY + .20).map(p => Math.abs(p[0]));
  const sillW = Math.max(.68, pct(sillWs, .97) || bodyW * .94);

  // Cabin / roof detection (restricted to mid-car z so factory GT wings like p911 never count as roof!)
  yield;
  const midRoof = paintTris.filter(t => t[2] > rz * .65 && t[2] < fz * .65 && t[1] > H * .78 && t[4] > .65 && Math.abs(t[0]) < sillW * .78);
  const roofY = midRoof.length ? pct(midRoof.map(t => t[1]), .88) : H * .97;
  yield;
  const roofAll = paintTris.filter(t => t[2] > rearMinZ + .25 && t[1] > roofY - .14 && t[4] > .62 && Math.abs(t[0]) < sillW * .78);
  const cab = CABS[real.name];
  const roofEndZ = roofAll.length ? Math.min(cab ? cab.top[1] - .25 : -.5, pct(roofAll.map(t => t[2]), .03)) : (cab ? cab.top[1] - .8 : -1.2);
  const roofFrontZ = roofAll.length ? pct(roofAll.map(t => t[2]), .97) : (cab ? cab.top[1] : .3);
  const roofW = roofAll.length ? pct(roofAll.filter(t => t[2] > roofEndZ + .05 && t[2] < roofFrontZ - .05).map(t => Math.abs(t[0])), .95) : (cab?.rw || sillW * .66);
  const isWagon = !Q.hasFactoryWing && !Q.isTruck && (roofEndZ - rearMinZ) < .68;

  yield;
  // Rear & front glass bounds
  const gMinZ = glassPts.length ? pct(glassPts.filter(p => p[1] > sillY + .45).map(p => p[2]), .03) : roofEndZ - .4;
  yield;
  const gMaxZ = glassPts.length ? pct(glassPts.filter(p => p[1] > sillY + .45).map(p => p[2]), .97) : roofFrontZ + .5;
  const cowlZ = cab ? cab.cowl[1] : Math.max(.45, gMaxZ - .15);
  const beltY = THREE.MathUtils.clamp((cab ? cab.cowl[0] : sillY + (H - sillY) * .56), sillY + .4, H * .85);

  // Rear deck / boot edge profile (11 X bins) — use roofEndZ (never corrupted by stray rear glass verts like m3c!)
  const NBIN = 11;
  const deckCutZ = isWagon ? rearMinZ + .45 : (Q.hasFactoryWing ? rearMinZ + .72 : Math.max(rearMinZ + .35, roofEndZ - .28));
  yield;
  const deckTris = paintTris.filter(t => t[2] < deckCutZ && t[4] > .60 && t[1] > (Q.isTruck ? H * .58 : H * .54) && t[1] < (Q.hasFactoryWing ? H * .82 : H * .92) && Math.abs(t[0]) < sillW * .82);
  const deckEndZ = deckTris.length ? pct(deckTris.map(t => t[2]), .05) : rearMinZ + .12;
  const deckEdge = deckTris.filter(t => t[2] < deckEndZ + .24);
  const deckW = THREE.MathUtils.clamp(deckEdge.length ? pct(deckEdge.map(t => Math.abs(t[0])), .92) : sillW * .72, .52, sillW * .88);
  const deckY0 = (deckEdge.length ? pct(deckEdge.map(t => t[1]), .78) : H * .68) + (Q.deckOffY || 0);

  const deckZBins = Array(NBIN).fill(null), deckYBins = Array(NBIN).fill(null);
  for (const t of deckTris) {
    // Reject triangles far below/above the true boot deck plane (prevents tail-light/bumper dips like m3c!)
    if (Math.abs(t[1] - deckY0) > .085) continue;
    const b = THREE.MathUtils.clamp(Math.floor(((t[0] / deckW + 1) * .5) * NBIN), 0, NBIN - 1);
    if (deckZBins[b] === null || t[2] < deckZBins[b]) { deckZBins[b] = t[2]; deckYBins[b] = t[1]; }
  }
  const deckZProf = fillBins(deckZBins, deckEndZ).map(z => THREE.MathUtils.clamp(z, deckEndZ - .06, deckEndZ + .14));
  const deckYProf = fillBins(deckYBins, deckY0).map(y => THREE.MathUtils.clamp(y + (Q.deckOffY || 0), deckY0 - .035, deckY0 + .035));

  yield;
  // Roof trailing edge profile (11 X bins)
  const rEdgeTris = roofAll.filter(t => t[2] < roofEndZ + .24 && Math.abs(t[0]) < roofW * 1.02 && t[4] > .65);
  const roofZBins = Array(NBIN).fill(null), roofYBins = Array(NBIN).fill(null);
  for (const t of rEdgeTris) {
    if (Math.abs(t[1] - roofY) > .12) continue;
    const b = THREE.MathUtils.clamp(Math.floor(((t[0] / Math.max(.2, roofW) + 1) * .5) * NBIN), 0, NBIN - 1);
    if (roofZBins[b] === null || t[2] < roofZBins[b]) { roofZBins[b] = t[2]; roofYBins[b] = t[1]; }
  }
  const roofZProf = fillBins(roofZBins, roofEndZ).map(z => THREE.MathUtils.clamp(z, roofEndZ - .06, roofEndZ + .10));
  const roofYProf = fillBins(roofYBins, roofY).map(y => THREE.MathUtils.clamp(y, roofY - .06, roofY + .025));

  // Bumper, sill and top surfaces taken from the real triangles
  const G = yield* surfaceGrids(made);
  yield;
  const chin = bumperLine(G.front, Math.min(bodyW, sillW * 1.02)), tail = bumperLine(G.rear, Math.min(bodyW, sillW * 1.02));
  const frontY = chin.y(0), frontW = chin.hw, diffY = tail.y(0), rearW = tail.hw;
  const topAt = (x, z, def) => { const y = G.top.max(x - .025, x + .025, z - .025, z + .025); return y > -1e8 ? y : def; };
  const sz0 = rz + rr + .07, sz1 = fz - fr - .07, sys = [], sxs = [];
  for (let i = 0; i <= 16; i++) {
    const z = sz0 + (sz1 - sz0) * i / 16;
    let y = .07; while (y < .6 && G.side.max(z - .03, z + .03, y, y + .001) < sillW - .14) y += CELL;
    y = Math.floor(y / CELL) * CELL;
    sys.push(y); sxs.push(Math.max(sillW - .14, G.side.max(z - .03, z + .03, y, y + .08)));
  }
  const skirtY = smooth(sys, .035), skirtX = smooth(sxs, .05);
  const sill = { z0: sz0, z1: sz1, y: t => along(skirtY, t), x: t => along(skirtX, t) };

  // Side mirror clusters (for carbon mirror caps)
  const mirrors = [];
  for (const side of [-1, 1]) {
    yield;
    const mp = bodyPts.filter(p => p[3] === 'paint' && p[0] * side > sillW + .04 && p[1] > sillY + .45 && p[1] < H * .85 && p[2] > -.15 && p[2] < 1.35);
    if (mp.length >= 6) {
      const mx = mp.reduce((s, p) => s + p[0], 0) / mp.length;
      const my = mp.reduce((s, p) => s + p[1], 0) / mp.length;
      const mz = mp.reduce((s, p) => s + p[2], 0) / mp.length;
      mirrors.push({ x: mx, y: my, z: mz, side });
    }
  }

  // Plate spots
  const rPlateY = Q.spareRear
    ? THREE.MathUtils.clamp(diffY + .11, .34, .56)
    : THREE.MathUtils.clamp((diffY + deckY0) * .56 + (Q.plateY || 0), diffY + .18, Math.max(diffY + .24, deckY0 - .08));
  const rPlateX = Q.plateX || 0;
  const rz0 = G.rear.max(rPlateX - .16, rPlateX + .16, rPlateY - .078, rPlateY + .078);
  const rPlateZ = (rz0 > -1e8 ? -rz0 : rearMinZ) - .008;
  const fPlateY = THREE.MathUtils.clamp(frontY + .22, frontY + .15, Math.min(frontY + .38, beltY - .22));
  const fz0 = G.front.max(-.15, .15, fPlateY - .072, fPlateY + .072);
  const fPlateZ = (fz0 > -1e8 ? fz0 : frontMaxZ) + .008;

  const M = {
    name: real.name, Q, H, sillY, sillW, bodyW, beltY, cowlZ,
    frontMaxZ, rearMinZ, fz, rz, fr, rr, fx, rx,
    roofY, roofEndZ, roofFrontZ, roofW, isWagon,
    deckEndZ, deckY0, deckW,
    frontY, frontW, diffY, rearW,
    deckZAt: x => interpBin(deckZProf, x, deckW, deckEndZ),
    deckYAt: x => interpBin(deckYProf, x, deckW, deckY0),
    roofZAt: x => interpBin(roofZProf, x, roofW, roofEndZ),
    roofYAt: x => interpBin(roofYProf, x, roofW, roofY),
    frontZAt: chin.w, rearZAt: x => -tail.w(x), chin, tail, sill, topAt, G, mirrors,
    plateRear: { x: rPlateX, y: rPlateY, z: rPlateZ, w: .32, h: .155 },
    plateFront: { x: 0, y: fPlateY, z: fPlateZ, w: .30, h: .145 },
  };
  _measCache.set(key, M);
  return M;
}

// ---- Carbon panels: the paint triangles themselves, cut along straight edges (follows real bodywork and damage)
function clipPoly(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push(a.map((v, k) => v + (b[k] - v) * t)); }
  }
  return out;
}
function extractPanel(bases, planes, accept) {
  const pos = [], nor = [];
  for (const base of bases) {
    const P = base.attributes.position, N = base.attributes.normal, I = base.index;
    if (!P || !N) continue;
    const cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) {
      let poly = [0, 1, 2].map(j => { const v = I ? I.getX(i + j) : i + j; return [P.getX(v), P.getY(v), P.getZ(v), N.getX(v), N.getY(v), N.getZ(v)]; });
      if (planes.some(f => poly.every(p => f(p) < 0))) continue;
      const c = [0, 1, 2, 3, 4, 5].map(k => (poly[0][k] + poly[1][k] + poly[2][k]) / 3);
      if (!accept(c)) continue;
      for (const f of planes) if (poly.length) poly = clipPoly(poly, f);
      for (let j = 1; j + 1 < poly.length; j++) for (const p of [poly[0], poly[j], poly[j + 1]]) {
        pos.push(p[0] + p[3] * .003, p[1] + p[4] * .003, p[2] + p[5] * .003); nor.push(p[3], p[4], p[5]);
      }
    }
  }
  if (pos.length < 18) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  applyCarbonUV(g, CARBON_UV);
  return g;
}

// ---- Sculpted Aero Part Builders
// Where the boot lid (or hatch) ends at this x, on the real surface
function deckLine(M, hw) {
  const N = 17, zs = [];
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) * 2 - 1) * hw;
    let z = M.deckEndZ - .1; while (z < M.deckEndZ + .2 && M.topAt(x, z, -9) < M.deckY0 - .09) z += CELL;
    zs.push(z);
  }
  const Z = smooth(zs.map((v, i) => (v + zs[N - 1 - i]) / 2), .09);
  return x => along(Z, (x / hw + 1) / 2);
}

function buildLip(M) {
  if (M.isWagon || M.Q.isWagonFix) return buildRoofSpoiler(M);
  const hw = M.deckW * .94, N = LEAN ? 8 : 16, rings = [], line = deckLine(M, hw);
  for (let i = 0; i <= N; i++) {
    const u = i / N * 2 - 1, x = u * hw, edge = 1 - u * u * u * u;
    const z = line(x), yE = M.topAt(x, z + .035, M.deckYAt(x)), yF = M.topAt(x, z + .1, yE);
    const h = .034 * (.4 + .6 * edge);
    rings.push([[x, yF - .012, z + .11], [x, yF + .004, z + .085], [x, yE + h, z + .008], [x, yE + h * .7, z - .01], [x, yE - .022, z + .012]]);
  }
  return { carbon: [prepCarbon(loftRings(rings))], metal: [] };
}

function buildDucktail(M) {
  if (M.isWagon || M.Q.isWagonFix) return buildRoofSpoiler(M, 1.7); // a hatch has no boot lid: a bigger roof piece instead
  const hw = M.deckW * .95, N = LEAN ? 8 : 16, rings = [], line = deckLine(M, hw);
  for (let i = 0; i <= N; i++) {
    const u = i / N * 2 - 1, x = u * hw, edge = 1 - u * u * u * u;
    const z = line(x), yE = M.topAt(x, z + .035, M.deckYAt(x)), yF = M.topAt(x, z + .17, yE);
    const h = .092 * (.45 + .55 * edge);
    rings.push([[x, yF - .012, z + .18], [x, yF + .008, z + .14], [x, yE + h * .75, z + .012], [x, yE + h, z - .035], [x, yE + h * .65, z - .042], [x, yE - .024, z + .02]]);
  }
  return { carbon: [prepCarbon(loftRings(rings))], metal: [] };
}

// Cambered NACA-inspired airfoil cross-section along Z/Y centered at (0,0)
function airfoil(chord, thick, alphaRad, flip = 1) {
  const pts = [
    [.46, .04], [.28, .22], [0, .28], [-.28, .19], [-.54, .05],
    [-.54, -.04], [-.26, -.02], [0, -.05], [.28, -.08], [.46, -.04],
  ];
  const cs = Math.cos(alphaRad), sn = Math.sin(alphaRad);
  return pts.map(([pz, py]) => {
    const lz = pz * chord, ly = py * thick * flip;
    return [lz * cs - ly * sn, lz * sn + ly * cs];
  });
}

function buildGTWing(M, swan = false) {
  const isW = M.isWagon || M.Q.isWagonFix;
  const hw = M.bodyW * (M.Q.wingMul || .92) * (swan ? .93 : .88);
  const baseZ = isW ? M.roofEndZ + .02 : M.deckEndZ + .17;
  const wingZ = isW ? M.roofEndZ - .13 : M.deckEndZ + (swan ? .02 : .04);
  const mountX = Math.min(hw * .46, M.deckW * .58) * (M.Q.mountMul || 1);
  const deckY = M.topAt(mountX, isW ? M.roofZAt(mountX) + .04 : baseZ, isW ? M.roofY : M.deckY0);
  const wingY = deckY + (isW ? .14 : swan ? .20 : .17);
  const chord = swan ? .26 : .23, thick = swan ? .125 : .11;
  // Negative angle of attack: leading edge (+Z) low, trailing edge (-Z) raised for real downforce!
  const prof = airfoil(chord, thick, swan ? -.15 : -.13);
  const N = LEAN ? 6 : 12, rings = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N * 2 - 1, x = u * hw;
    const sweep = -Math.abs(u) * (swan ? .04 : .025) - u * u * .012;
    const arch = Math.cos(u * 1.1) * .012;
    const sc = 1 - Math.abs(u) * .08;
    rings.push(prof.map(([pz, py]) => [x, wingY + arch + py * sc, wingZ + sweep + pz * sc]));
  }
  const carbon = [prepCarbon(loftRings(rings))], metal = [];

  // End plates centered tightly on the airfoil chord at the swept wingtips
  const endSc = .92, epOffZ = -(swan ? .04 : .025) - .012;
  const cz = wingZ + epOffZ, ch = chord * endSc;
  const epPts = swan
    ? [[cz + ch * .52, wingY + .035], [cz + ch * .10, wingY + .068], [cz - ch * .56, wingY + .082], [cz - ch * .62, wingY - .01], [cz - ch * .50, wingY - .062], [cz + ch * .24, wingY - .052], [cz + ch * .54, wingY - .012]]
    : [[cz + ch * .52, wingY + .032], [cz - ch * .56, wingY + .074], [cz - ch * .58, wingY - .046], [cz + ch * .44, wingY - .042]];
  for (const s of [-1, 1]) carbon.push(prepCarbon(extrudeSide(epPts, s * hw, .011)));

  // Stanchions / Uprights seated flush on the exact sampled boot/roof surface
  for (const s of [-1, 1]) {
    const mx = s * mountX;
    const mz = isW ? M.roofZAt(mx) + .04 : baseZ;
    // the foot goes down to the lowest point of the surface under it, so no gap shows
    const def = isW ? M.roofY : M.deckY0, hs = [-.04, -.02, 0, .02, .045].map(d => M.topAt(mx, mz + d, def));
    const top = M.topAt(mx, mz + .01, def), localY = Math.max(top - .06, Math.min(...hs));
    const pad = new THREE.BoxGeometry(.052, .02 + top - localY, .11).translate(mx, (top + localY) / 2, mz);
    metal.push(prepVC(pad, '#15181c'));
    if (swan) {
      // Sleek CNC top-mounted swan-neck pylon arching cleanly over the airfoil leading edge
      const pyPts = [
        [mz + .032, localY - .014],
        [mz - .014, localY - .014],
        [wingZ + chord * .10, wingY + .068],
        [wingZ - chord * .05, wingY + .062],
        [wingZ - chord * .16, wingY + .034],
        [wingZ - chord * .06, wingY + .022],
        [wingZ + chord * .02, wingY + .040],
        [mz + .032, localY + .028],
      ];
      metal.push(prepVC(extrudeSide(pyPts, mx, .014), '#1c2026'));
      metal.push(prepVC(new THREE.BoxGeometry(.026, .014, .085).translate(mx, wingY + .025, wingZ - .01), '#252a32'));
    } else {
      // Sleek swept GT uprights anchoring right into the wing underside
      const pyPts = [
        [mz + .042, localY - .014],
        [mz - .022, localY - .014],
        [wingZ - chord * .24, wingY - .005],
        [wingZ + chord * .16, wingY - .005],
        [mz + .042, localY + .034],
      ];
      metal.push(prepVC(extrudeSide(pyPts, mx, .014), '#1a1e24'));
      metal.push(prepVC(new THREE.BoxGeometry(.030, .012, .09).translate(mx, wingY - .012, wingZ - .005), '#2a2f38'));
    }
  }
  return { carbon, metal };
}

function buildRoofSpoiler(M, size = 1) {
  const hw = M.roofW * .96, N = LEAN ? 7 : 13, rings = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N * 2 - 1, x = u * hw, edge = 1 - u * u * u * u;
    const z = M.roofZAt(x) + .04, y = M.topAt(x, z, M.roofYAt(x)) - .012;
    const d = (M.isWagon ? .17 : .11) * (.75 + .25 * edge) * (.4 + .6 * size);
    const lift = .028 * (.5 + .5 * edge) * size;
    rings.push([
      [x, y - .010, z + .075],
      [x, y + .016, z + .018],
      [x, y + lift + .012, z - d],
      [x, y + lift - .010, z - d * 1.02],
      [x, y - .010, z - d * .35],
    ]);
  }
  const carbon = [prepCarbon(loftRings(rings))];
  for (const s of [-1, 1]) {
    const x = s * hw, z = M.roofZAt(x), y = M.topAt(x, z + .04, M.roofYAt(x));
    carbon.push(prepCarbon(extrudeSide([[z + .065, y + .008], [z - .10, y + .024], [z - .11, y - .036], [z - .01, y - .018]], x, .009)));
  }
  return { carbon, metal: [] };
}

// Thin blade under the chin, following the bumper's lower edge and curve
function buildSplitter(M, race) {
  const C = M.chin, hw = C.hw, N = LEAN ? 12 : 24, rings = [];
  const out = x => .036 - .012 * (x / hw) ** 2;
  for (let i = 0; i <= N; i++) {
    const x = (i / N * 2 - 1) * hw, y = C.y(x), zF = C.w(x) + out(x), zB = C.w(x) - .12;
    rings.push([[x, y + .006, zF - .006], [x, y + .012, zB], [x, y - .002, zB], [x, y - .006, zF - .006], [x, y, zF]]);
  }
  const carbon = [prepCarbon(loftRings(rings))], metal = [];
  for (const s of [-1, 1]) {
    const x = s * (hw - .004), z = C.w(x), y = C.y(x);
    carbon.push(prepCarbon(extrudeSide([[z + out(x), y - .006], [z - .09, y - .004], [z - .075, y + .042], [z - .01, y + .028]], x, .007)));
    if (!race) continue;
    const rx = s * hw * .4, a = new THREE.Vector3(rx, C.y(rx) + .004, C.w(rx) + out(rx) - .012);
    const hit = M.G.front.max(rx - .02, rx + .02, a.y + .08, a.y + .1);
    const b = new THREE.Vector3(rx, a.y + .09, Math.min(a.z - .01, Math.max(a.z - .12, hit > -1e8 ? hit - .004 : a.z - .05)));
    const d = b.clone().sub(a), rod = new THREE.CylinderGeometry(.0035, .0035, d.length(), 6);
    rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    rod.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    metal.push(prepVC(rod, '#8d96a0'));
  }
  return { carbon, metal };
}

// Small dive planes on the side of the bumper corner: inner edge sunk into the skin, wider and higher to the rear
function buildCanards(M) {
  const carbon = [], hw = M.chin.hw, y0 = M.chin.y(hw * .85), zTip = M.chin.w(hw * .93);
  const zEnd = Math.max(M.fz + M.fr + .03, zTip - .2), N = 6;
  if (zTip - zEnd < .07) return { carbon, metal: [] };
  for (const s of [-1, 1]) {
    for (const [dy, reach] of [[.12, .042], [.215, .032]]) {
      const pts = []; let last = 0;
      for (let i = 0; i <= N; i++) {
        const t = i / N, z = zTip + (zEnd - zTip) * t, y = y0 + dy + t * .045;
        const hit = M.G.side.max(z - .012, z + .012, y - .015, y + .015);
        last = hit > last - .06 ? hit : last;
        pts.push([last || hw * .9, y, z]);
      }
      const rings = pts.map(([x, y, z], i) => {
        const o = .004 + reach * Math.sin(Math.PI * .62 * i / N);
        const r = [[x - .03, y + .006], [x + o, y + .002], [x + o, y - .004], [x - .03, y - .004]].map(([a, b]) => [s * a, b, z]);
        return s > 0 ? r : r.reverse();
      });
      carbon.push(prepCarbon(loftRings(rings)));
    }
  }
  return { carbon, metal: [] };
}

// Blade along the sill between the arches, 3 cm proud of the bodywork
function buildSkirts(M) {
  const carbon = [], S = M.sill, N = LEAN ? 10 : 20;
  if (S.z1 - S.z0 < .4) return { carbon, metal: [] };
  for (const s of [-1, 1]) {
    const rings = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, z = S.z0 + (S.z1 - S.z0) * t, x = S.x(t), y = S.y(t);
      const r = [[x - .09, y + .056], [x - .006, y + .034], [x + .004, y + .032], [x + .03, y + .004], [x + .028, y - .008], [x - .09, y - .004]].map(([a, b]) => [s * a, b, z]);
      rings.push(s > 0 ? r : r.reverse());
    }
    carbon.push(prepCarbon(loftRings(rings)));
  }
  return { carbon, metal: [] };
}

// Panel under the rear bumper with fins hanging from it
function buildDiffuser(M) {
  const C = M.tail, hw = C.hw * .8, N = LEAN ? 8 : 16, rings = [];
  for (let i = 0; i <= N; i++) {
    const x = (i / N * 2 - 1) * hw, y = C.y(x), zR = -C.w(x) - .006, zF = zR + .26;
    rings.push([[x, y + .022, zR + .012], [x, y + .012, zF], [x, y - .018, zF], [x, y - .008, zR]]);
  }
  const carbon = [prepCarbon(loftRings(rings))];
  for (const f of [-.62, -.22, .22, .62]) {
    const x = f * hw, z = -C.w(x), y = C.y(x);
    carbon.push(prepCarbon(extrudeSide([[z + .25, y - .012], [z + .004, y - .004], [z - .012, y - .05], [z + .09, y - .052]], x, .008)));
  }
  return { carbon, metal: [] };
}

function buildExhaustTips(M, carId, kind) {
  if (!kind) return { metal: [], tip: [] };
  const own = PIPES[carId];
  if (own) { // right where the factory pipes were
    const pts = []; for (const sd of [-1, 1]) {
      const l = own.filter(p => p.x * sd > 0), n = l.length; if (!n) continue;
      if (kind === 1) pts.push([l.reduce((q, p) => q + p.x, 0) / n, l.reduce((q, p) => q + p.y, 0) / n, Math.min(...l.map(p => p.z)), n > 1 ? Math.min(.066, l[0].r * 1.28) : l[0].r * 1.12]);
      else if (n > 1) for (const p of l) pts.push([p.x, p.y, p.z, p.r * 1.03]); else for (const o of [-1, 1]) pts.push([l[0].x + o * l[0].r * .98, l[0].y, l[0].z, l[0].r * .9]);
    }
    return tipSet(pts, kind);
  }
  const raw = TIPS[carId] || [[-M.rearW * .56, M.diffY + .07, -.02, 0], [M.rearW * .56, M.diffY + .07, -.02, 0]];
  const pts = [];
  if (kind === 1) {
    const sides = raw.filter(p => p[0] < 0), other = raw.filter(p => p[0] > 0);
    if (sides.length) pts.push([sides.reduce((s, p) => s + p[0], 0) / sides.length, sides[0][1], sides[0][2], sides[0][3] || 0, .050]);
    if (other.length) pts.push([other.reduce((s, p) => s + p[0], 0) / other.length, other[0][1], other[0][2], other[0][3] || 0, .050]);
  } else {
    if (raw.length >= 4) for (const p of raw) pts.push([p[0], p[1], p[2], p[3] || 0, .040]);
    else for (const p of raw) {
      const s = p[0] >= 0 ? 1 : -1;
      pts.push([p[0] - s * .046, p[1], p[2], p[3] || 0, .038]);
      pts.push([p[0] + s * .046, p[1], p[2], p[3] || 0, .038]);
    }
  }
  for (const p of pts) { // no measured pipes: flush with the bumper as found
    const [tx, ty, tz, , r] = p, hit = M.G.rear.max(tx - .02, tx + .02, ty - .02, ty + .02), edge = M.rearZAt(tx);
    const z = THREE.MathUtils.clamp(hit > -1e8 ? -hit : edge, edge - .03, edge + .12) + tz; p.splice(0, 5, tx, ty, z, r, p[3]);
  }
  return tipSet(pts, kind);
}
// A set of round tips: wall, rolled lip and a dark bore. [x, height, z of the end, radius, turned to the side]
function tipSet(pts, kind) {
  const metal = [], tip = [], n = LEAN ? 14 : 32, prof = [[.19, .93], [.03, .985], [.012, 1], [.004, .995], [0, .97], [.001, .93], [.008, .9], [.03, .885]];
  for (const [tx, ty, tz, r, sy] of pts) {
    const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[1] * r, p[0])), n), bore = new THREE.CylinderGeometry(r * .885, r * .87, .12, n, 1, true), end = new THREE.CircleGeometry(r * .88, n), z = tz - .022;
    bore.translate(0, .09, 0); bore.scale(-1, 1, 1); end.rotateX(-Math.PI / 2); end.translate(0, .15, 0); // inside faces, looking back at you
    for (const q of [g, bore, end]) { q.rotateX(Math.PI / 2); if (sy) q.rotateY(sy); q.translate(tx, ty, z); }
{ const N = g.attributes.normal, P = g.attributes.position; if (N.getX(0) * (P.getX(0) - tx) + N.getY(0) * (P.getY(0) - ty) < 0) { for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); const I = g.index; for (let i = 0; i < I.count; i += 3) { const q = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, q); } } } // facing outwards
    metal.push(prepVC(bore, '#0b0b0d'), prepVC(end, '#030304'));
    if (kind === 3) tip.push(prepVC(g, (c, x, y, pz) => { const t = THREE.MathUtils.clamp((pz - z) / .11, 0, 1); // heat colours: blue at the hot end, straw further in
      if (t < .3) c.setRGB(.1, .3 + t * .5, .85 - t * .3); else if (t < .6) c.setRGB(.34, .16, .62); else c.setRGB(.62, .5, .34); }));
    else metal.push(prepVC(g, kind === 2 ? '#2a2e35' : '#d3d9e0'));
  }
  return { metal, tip };
}
// ---- License plate canvas texture (max 8 chars, A-Z 0-9)
function makePlateTex(text) {
  const txt = cleanPlate(text);
  const W = LEAN ? 256 : 512, H = LEAN ? 128 : 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, '#f5f8f9'); q.addColorStop(.5, '#eef2f3'); q.addColorStop(1, '#dce3e6');
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#1e5b34'; g.lineWidth = H * .045;
  g.strokeRect(H * .03, H * .03, W - H * .06, H - H * .06);
  // Subtle wheat-sheaf emblem stripe
  g.fillStyle = '#c89d2a'; g.fillRect(W * .08, H * .22, W * .84, H * .035);
  g.fillStyle = '#1e5b34';
  g.font = `700 ${Math.round(H * .14)}px -apple-system,Arial,sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('SASKATCHEWAN · SK', W / 2, H * .14);
  g.fillStyle = '#173e25';
  g.font = `800 ${Math.round(H * (txt.length > 6 ? .34 : .40))}px ui-monospace,SFMono-Regular,Menlo,monospace`;
  g.fillText(txt, W / 2, H * .58);
  g.fillStyle = '#2d6e42';
  g.font = `600 ${Math.round(H * .09)}px -apple-system,Arial,sans-serif`;
  g.fillText('REGINA', W / 2, H * .86);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = LEAN ? 2 : 4;
  return t;
}

function buildPlates(M, text) {
  const txt = cleanPlate(text);
  if (!txt) return null;
  const geos = [];
  const pR = M.plateRear;
  const rQ = new THREE.PlaneGeometry(pR.w, pR.h);
  rQ.rotateY(Math.PI); rQ.translate(pR.x, pR.y, pR.z);
  geos.push(rQ);
  const pF = M.plateFront;
  const fQ = new THREE.PlaneGeometry(pF.w, pF.h);
  fQ.translate(pF.x, pF.y, pF.z);
  geos.push(fQ);
  const g = mergeGeometries(geos);
  for (const x of geos) x.dispose();
  const tex = makePlateTex(txt);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .35, metalness: .15 });
  return { g, mat, tex };
}

// ---- Rim design face + tyre lettering + brake caliper builder (replaces rim mesh -> ~0 net extra draws!)
// The stock wheel with the front of its rim cut away: the tyre and the brake behind it stay.
function withoutFace(g, r, w, side) {
  const P = g.attributes.position, I = g.index; if (!P?.count) return null; const n = I ? I.count : P.count, keep = [], R = r * .8, x0 = w * .06;
  for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(j => I ? I.getX(i + j) : i + j); if (v.every(q => Math.hypot(P.getY(q), P.getZ(q)) < R && P.getX(q) * side > x0)) continue; keep.push(...v); }
  if (keep.length === n) return null; const o = new THREE.BufferGeometry(), used = new Map(); for (const v of keep) if (!used.has(v)) used.set(v, used.size);
  for (const [k, a] of Object.entries(g.attributes)) { const b = new Float32Array(used.size * a.itemSize); for (const [v, i] of used) for (let c = 0; c < a.itemSize; c++) b[i * a.itemSize + c] = a.getComponent(v, c); o.setAttribute(k, new THREE.BufferAttribute(b, a.itemSize)); }
  o.setIndex(keep.map(v => used.get(v))); return o;
}
// Built like a real wheel: a turned lip, a barrel going in, spokes that taper, bend inward to the hub and carry a bevel.
function buildRimFace(design, r, w, side) {
  const parts = [], R = r * .755, X0 = w * .5, seg = LEAN ? 28 : 48;
  const lathe = (pts, n = seg) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n); g.rotateZ(-Math.PI / 2); parts.push(g.toNonIndexed()); g.dispose(); }; // profile: [radius, distance outwards]
  const deep = design === 5 ? w * .2 : design === 4 ? .012 : r * .13, foot = X0 - (design === 5 ? w * .13 : .012);
  lathe([[R * .93, X0 - w * .8], [R * .93, X0 - .03], [R * .955, X0 - .012], [R * .985, X0 - .002], [R * 1.02, X0 - .004], [R * 1.035, X0 - .016]]);
  // a spoke from the hub to the rim: a0/a1 the angle at either end, w0/w1 the widths
  const spoke = (a0, a1, w0, w1, r0 = r * .1, r1 = R * .965, thick = r * .075) => {
    const n = LEAN ? 4 : 7, ring = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, rr = r0 + (r1 - r0) * t, a = a0 + (a1 - a0) * t * t * (3 - 2 * t), hw = (w0 + (w1 - w0) * t) / 2, x = foot - deep * (1 - t) ** 2.2, c = Math.cos(a), q = Math.sin(a), at = (d, o) => [x - d, rr * c - o * q, rr * q + o * c];
      ring.push([at(thick, -hw * 1.25), at(hw * .3, -hw), at(0, -hw * .62), at(0, hw * .62), at(hw * .3, hw), at(thick, hw * 1.25)]);
    }
    const pos = [], tri = (A, B, C) => pos.push(...A, ...B, ...C); for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const A = ring[i][j], B = ring[i][j + 1], C = ring[i + 1][j], D = ring[i + 1][j + 1]; tri(A, B, C); tri(B, D, C); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); parts.push(g);
  };
  const T = Math.PI * 2;
  if (design === 1) for (let i = 0; i < 5; i++) spoke(i / 5 * T, i / 5 * T, r * .15, r * .2);
  else if (design === 2) for (let i = 0; i < 10; i++) spoke(i / 10 * T, i / 10 * T, r * .075, r * .06);
  else if (design === 3) for (let i = 0; i < 7; i++) { const a = i / 7 * T; spoke(a, a, r * .085, r * .075, r * .1, R * .52); for (const d of [-.2, .2]) spoke(a, a + d, r * .06, r * .055, R * .46); }
  else if (design === 4) { lathe([[r * .12, foot - .012], [R * .42, foot - .004], [R * .72, foot + .002], [R * .9, foot - .006], [R * .95, foot - .02]]); for (let i = 0; i < 20; i++) spoke(i / 20 * T, i / 20 * T + .1, r * .02, r * .034, R * .5, R * .93, .02); }
  else if (design === 5) for (let i = 0; i < 5; i++) for (const d of [-.1, .1]) spoke(i / 5 * T + d * .8, i / 5 * T + d * 1.25, r * .07, r * .075, r * .08, R * .93);
  const hx = foot - deep; lathe([[r * .165, hx - r * .06], [r * .165, hx - .004], [r * .15, hx + .006], [r * .085, hx + .008]], 24); lathe([[r * .075, hx + .002], [r * .072, hx + .016], [r * .05, hx + .02], [.0001, hx + .021]], 20);
  for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * T, g = new THREE.CylinderGeometry(r * .02, r * .022, .016, 6); g.rotateZ(-Math.PI / 2); g.translate(hx + .012, Math.cos(a) * r * .118, Math.sin(a) * r * .118); parts.push(g.toNonIndexed()); g.dispose(); }
  const merged = mergeGeometries(parts); for (const g of parts) g.dispose();
  if (side < 0) merged.rotateY(Math.PI);
  return merged;
}

// Tyre sidewall lettering arcs (white "GARAM SPEC") baked into vertex-colored thin ring — merged into wheel metal/caliper or overlay!
let _tyreTex = null;
function getTyreLetterTex() {
  if (_tyreTex) return _tyreTex;
  const S = LEAN ? 128 : 256, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.clearRect(0, 0, S, S);
  const cx = S / 2, r = S * .41;
  g.save(); g.translate(cx, cx);
  g.font = `800 ${Math.round(S * .054)}px -apple-system,Arial,sans-serif`;
  g.fillStyle = '#eceff2'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const drawArc = (txt, a0) => {
    const step = .145;
    for (let i = 0; i < txt.length; i++) {
      const a = a0 + (i - (txt.length - 1) / 2) * step;
      g.save(); g.rotate(a); g.fillText(txt[i], 0, -r); g.restore();
    }
  };
  drawArc('GARAM SPEC', 0);
  drawArc('REGINA GT', Math.PI);
  g.restore();
  _tyreTex = new THREE.CanvasTexture(c);
  _tyreTex.colorSpace = THREE.SRGBColorSpace;
  return _tyreTex;
}

function buildCalipers(real, calHex) {
  if (!calHex) return [];
  const out = [];
  for (const w of real.wheels) {
    const s = Math.sign(w.h.c.x), r = w.h.r, hw = w.h.w * .14;
    const cal = new THREE.BoxGeometry(r * .12, r * .36, r * .16);
    cal.translate(w.h.c.x + s * hw, w.h.c.y + r * .04, w.h.c.z + (w.h.front ? -r * .36 : r * .36));
    out.push(prepVC(cal, calHex));
  }
  return out;
}

// ---- Main apply / dispose engine
function disposePartsState(v) {
  const st = v?._parts; if (!st) return;
  if (st.group) st.group.removeFromParent();
  for (const g of st.geos) g.dispose();
  for (const m of st.mats) m.dispose();
  for (const tx of st.texs) tx.dispose();
  for (const r of st.rimAdded || []) r.removeFromParent();
  for (const m of st.rimHidden || []) m.visible = true;
  if (st.rimOrig) for (const [mesh, mat] of st.rimOrig) mesh.material = mat;
  if (st.tyreAdded) for (const q of st.tyreAdded) q.removeFromParent();
  v._parts = null;
}

export function disposeParts(v) {
  disposePartsState(v);
}

// Build a clean deterministic key for visual parts so unchanged cars cost 0 CPU!
export function partsKey(t) {
  if (!t) return '';
  return [
    t.sus || 0, t.col || '', t.fin || 0, t.strp || 0, t.col2 || '',
    t.wing || 0, t.rwing || 0, t.front || 0, t.skirt || 0, t.diff || 0, t.tip || 0,
    t.cbon ? 1 : 0, t.croof ? 1 : 0, t.cboot ? 1 : 0, t.cmir ? 1 : 0,
    t.rim || 0, t.rcol || '', t.cal || '', t.tlet ? 1 : 0,
    t.ride || 0, t.spc || 0, t.tint || 0, t.hl || 0, cleanPlate(t.plate),
  ].join('|');
}

function buildPanelGeos(real, M, t) {
  const bases = (real.made || []).filter(q => q.m.userData.k === 'paint').map(q => q.base);
  if (!bases.length) return [];
  const out = [], add = g => g && out.push(g);
  // only the surface seen from above, never a second skin underneath
  const onTop = p => p[1] > M.topAt(p[0], p[2], p[1]) - .035;
  const panel = (z0, z1, x0, x1, y0, y1, ny) => {
    const k = z => (z - z0) / Math.max(.05, z1 - z0), hx = z => x0 + (x1 - x0) * k(z), ly = z => y0 + (y1 - y0) * k(z);
    add(extractPanel(bases, [p => p[2] - z0, p => z1 - p[2], p => hx(p[2]) - p[0], p => hx(p[2]) + p[0], p => p[1] - ly(p[2]), p => p[4] - ny], onTop));
  };
  if (t.cbon) {
    const ref = M.topAt(0, M.fz - .1, M.beltY), limit = M.frontMaxZ - .14;
    let z1 = M.fz - .1; while (z1 < limit && M.topAt(0, z1 + CELL, -9) > ref - .14) z1 += CELL;
    const z0 = M.cowlZ + .03;
    panel(z0, z1, M.sillW * .72, M.sillW * .56, M.topAt(0, z0 + .1, M.beltY) - .17, M.topAt(0, z1 - .03, ref) - .1, .3); for (const g of out) g.userData.bonnet = 1;
  }
  if (t.croof) panel(M.roofEndZ + .02, M.roofFrontZ, M.roofW * .9, M.roofW * .9, M.roofY - .14, M.roofY - .14, .55);
  if (t.cboot && M.isWagon) { // tailgate below the window: only the outermost rear-facing skin
    const y0 = M.diffY + .42, y1 = M.beltY + .02, hx = M.deckW * .72;
    add(extractPanel(bases, [p => p[1] - y0, p => y1 - p[1], p => hx - p[0], p => hx + p[0], p => -.9 - p[2]], p => p[5] < -.6 && -p[2] > M.G.rear.max(p[0] - .02, p[0] + .02, p[1] - .02, p[1] + .02) - .05));
  } else if (t.cboot) panel(M.rearMinZ - .02, M.deckEndZ + .6, M.deckW * .92, M.deckW * .92, M.deckY0 - .1, M.deckY0 - .1, .45);
  if (t.cmir) for (const m of M.mirrors) add(extractPanel(bases, [], p => Math.hypot(p[0] - m.x, p[1] - m.y, p[2] - m.z) < .19));
  return out;
}

export function applyParts(v, carId, look, dmg = 0) {
  if (!v?.real) return;
  const real = v.real, t = { ...LOOK_NEW(), ...look };
  const sig = partsKey(t);

  // Register automatic re-apply on async GLB load / LOD change / damage update
  real.onDress = () => {
    v._pSig = '';
    if (real.level < 2 && real.on) applyParts(v, carId, t, v._pDmg || 0);
    else disposePartsState(v);
  };
  real.onDamage = d => {
    v._pDmg = d;
    const st = v._parts; if (!st?.panelMeshes?.length) return;
    return st.panelMeshes; // bent together with the rest of the car
  };
  // Always keep target look on v so future async dress applies it
  v._pLook = t;
  if (!real.on || real.level >= 2) { disposePartsState(v); return; }
  if (v._pSig === sig && v._parts) return;
  v._pSig = sig; v._pDmg = dmg;
  disposePartsState(v);

  const M = measureCar(real, carId);

  // 1. Paint colour / finish / stripes (instant, 0 extra draw calls!)
  const hasCustomPaint = !!(t.col || t.fin || t.strp);
  if (hasCustomPaint && !real.police) {
    const baseHex = cleanHex(t.col) || ('#' + (real.baseCol || 0xe9ecee).toString(16).padStart(6, '0'));
    real.setPaintMat(getCustomPaint(baseHex, t.fin || 0, t.strp || 0, t.col2, M.beltY, real.police));
  } else {
    real.setPaintMat(null);
  }
  const bodyMat = (real.made || []).find(q => q.m.userData.k === 'paint')?.m.material;
  const wheelMat = t.strp && !real.police ? getCustomPaint(cleanHex(t.col) || '#' + (real.baseCol || 0xe9ecee).toString(16).padStart(6, '0'), t.fin || 0, 0) : bodyMat;
  if (wheelMat) for (const w of real.wheels) for (const ch of w.s.children) if (ch.isMesh && ch.userData.k === 'paint') ch.material = wheelMat;

  // 2. Window tint (0 extra draw calls!)
  real.setGlassMat(t.tint ? getTintedGlass(t.tint) : null);

  // 3. Headlight colour (0 extra draw calls!)
  real.setHeadCol(t.hl ? (HEAD_COLS[t.hl]?.hex || null) : null);

  // 4. Ride height & wheel spacers (keep tyres firmly planted on y = 0!)
  const drop = (RIDE_STEPS[t.ride || 0]?.drop || 0) + (SUS_LOW[t.sus] || 0); // the body comes down, the wheels stay on the road
  const spc = SPACERS[t.spc || 0]?.out || 0;
  for (const w of real.wheels) {
    w.g.position.set(w.h.c.x + Math.sign(w.h.c.x) * spc, w.h.c.y + drop, w.h.c.z);
  }

  // 5. Build merged aero + carbon + exhaust + plate + caliper meshes (<= 4 extra draw calls total!)
  const geos = [], mats = [], texs = [], panelMeshes = [], rimAdded = [], rimHidden = [], rimOrig = [], tyreAdded = [];
  const carbonParts = [], metalParts = [], tipParts = [];

  if (t.wing === 1) { const p = buildLip(M); carbonParts.push(...p.carbon); }
  else if (t.wing === 2) { const p = buildDucktail(M); carbonParts.push(...p.carbon); }
  else if (t.wing === 3) { const p = buildGTWing(M, false); carbonParts.push(...p.carbon); metalParts.push(...p.metal); }
  else if (t.wing === 4) { const p = buildGTWing(M, true); carbonParts.push(...p.carbon); metalParts.push(...p.metal); }
  if (t.rwing) { const p = buildRoofSpoiler(M); carbonParts.push(...p.carbon); }
  if (t.front === 1 || t.front === 3) { const p = buildSplitter(M, t.front === 3); carbonParts.push(...p.carbon); metalParts.push(...p.metal); }
  if (t.front === 2 || t.front === 3) { const p = buildCanards(M); carbonParts.push(...p.carbon); }
  if (t.skirt) { const p = buildSkirts(M); carbonParts.push(...p.carbon); }
  if (t.diff) { const p = buildDiffuser(M); carbonParts.push(...p.carbon); }
  if (t.tip) for (const q of real.made || []) if (q.m.userData.k === 'tips') { q.m.visible = false; rimHidden.push(q.m); } // the factory pipes come off
  if (t.tip) { const p = buildExhaustTips(M, carId, t.tip); metalParts.push(...p.metal); tipParts.push(...p.tip); }
  if (t.cal) metalParts.push(...buildCalipers(real, cleanHex(t.cal)));

  // Surface-following carbon panels merged right into carbon mesh!
  const cPanels = buildPanelGeos(real, M, t);
  const group = new THREE.Group(); group.name = 'parts';
  const cMat = getCarbonMat();
  // in a crash what sits on the bonnet goes with the bonnet and what hangs on the bumper goes with the bumper
  const seat = (g, list) => { if (real.sheet === undefined || !real.known) return; const P = g.attributes.position, m = g.userData.lid = new Uint8Array(P.count); let i = 0; for (const [n, on] of list || [[P.count, 0]]) for (const e = i + n; i < e; i++) m[i] = on ? real.sheet & 1 : P.getZ(i) > M.fz + .3 && P.getY(i) < .75 ? real.sheet & 2 : 0; };
  const allCarbon = [...carbonParts, ...cPanels], runs = allCarbon.map(q => [q.attributes.position.count, q.userData.bonnet]);
  if (allCarbon.length) {
    // Keep damage-synced panels in the same draw call if no damage, or split only when damaged
    const cg = allCarbon.length > 1 ? mergeGeometries(allCarbon) : allCarbon[0];
    if (allCarbon.length > 1) for (const q of allCarbon) if (q !== cg) q.dispose();
    seat(cg, runs); const cm = new THREE.Mesh(cg, cMat);
    cm.castShadow = !LEAN; cm.receiveShadow = true; cm.userData.parts = 1;
    group.add(cm); geos.push(cg);
    panelMeshes.push({ m: cm, base: cg }); // a splitter goes in with the bumper it hangs on
    if (dmg > .02 && real.deform) cm.geometry = real.deform(cg, dmg);
  }
  if (metalParts.length) {
    const mg = metalParts.length > 1 ? mergeGeometries(metalParts) : metalParts[0];
    if (metalParts.length > 1) for (const q of metalParts) if (q !== mg) q.dispose();
    seat(mg); const mm = new THREE.Mesh(mg, getMetalMat());
    mm.castShadow = !LEAN; mm.receiveShadow = true; mm.userData.parts = 1;
    group.add(mm); geos.push(mg); if (!t.cal) { // calipers sit in the wheels, which stay where they are
      panelMeshes.push({ m: mm, base: mg }); if (dmg > .02 && real.deform) mm.geometry = real.deform(mg, dmg); }
  }
  if (tipParts.length) {
    const tg = tipParts.length > 1 ? mergeGeometries(tipParts) : tipParts[0];
    if (tipParts.length > 1) for (const q of tipParts) if (q !== tg) q.dispose();
    const tm = new THREE.Mesh(tg, getTiMat());
    tm.receiveShadow = true; tm.userData.parts = 1;
    group.add(tm); geos.push(tg);
  }
  const plate = buildPlates(M, t.plate);
  if (plate) {
    seat(plate.g); const pm = new THREE.Mesh(plate.g, plate.mat);
    pm.userData.parts = 1; group.add(pm); panelMeshes.push({ m: pm, base: plate.g }); if (dmg > .02 && real.deform) pm.geometry = real.deform(plate.g, dmg);
    geos.push(plate.g); mats.push(plate.mat); texs.push(plate.tex);
  }

  // 6. Wheel rim colour / finish + sculpted rim designs + tyre lettering
  const rimColInfo = RIM_COLS.find(r => r[0] === t.rcol) || RIM_COLS[0];
  let customRimMat = null;
  if (t.rim || t.rcol) {
    customRimMat = new THREE.MeshStandardMaterial({
      color: t.rcol || '#c6ccd2',
      roughness: rimColInfo[4] ?? .24,
      metalness: rimColInfo[5] ?? .85,
      envMapIntensity: 1.4, side: THREE.DoubleSide,
    });
    mats.push(customRimMat);
  }
  for (const w of real.wheels) {
    if (t.rcol && !t.rim) {
      // Recolour native rim mesh (chrome/aurum/paint inside wheel) with 0 extra draw calls
      for (const ch of w.s.children) {
        if (!ch.isMesh) continue;
        if (ch.userData.k === 'chrome' || ch.userData.k === 'paint' || /aurum/.test(ch.material?.name || '')) {
          rimOrig.push([ch, ch.material]); ch.material = customRimMat;
        }
      }
    }
    if (t.rim) {
      // Hide replaceable bright rim mesh so our custom rim design takes its place (~0 net extra draws)
      for (const ch of w.s.children) {
        if (!ch.isMesh) continue;
        if (ch.userData.k === 'chrome' || /aurum/.test(ch.material?.name || '')) {
          ch.visible = false; rimHidden.push(ch);
        }
      }
      for (const ch of [...w.s.children]) {
        if (!ch.isMesh || !ch.visible || ch.userData.parts) continue; const g = withoutFace(ch.geometry, w.h.r, w.h.w, Math.sign(w.h.c.x)); if (!g) continue;
        const m = new THREE.Mesh(g, ch.material); m.castShadow = ch.castShadow; m.receiveShadow = ch.receiveShadow; m.userData.parts = 1; m.userData.k = ch.userData.k; ch.visible = false; rimHidden.push(ch); w.s.add(m); geos.push(g); rimAdded.push(m);
      }
      const rg = buildRimFace(t.rim, w.h.r, w.h.w, Math.sign(w.h.c.x));
      const rm = new THREE.Mesh(rg, customRimMat);
      rm.receiveShadow = true; rm.userData.parts = 1;
      w.s.add(rm); geos.push(rg); rimAdded.push(rm);
    }
    if (t.tlet) {
      const s = Math.sign(w.h.c.x);
      const tq = new THREE.RingGeometry(w.h.r * .72, w.h.r * .985, LEAN ? 16 : 24);
      tq.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2);
      tq.translate(s * (w.h.w * .505), 0, 0);
      const tm = new THREE.MeshBasicMaterial({ map: getTyreLetterTex(), transparent: true, alphaTest: .25, depthWrite: false });
      const tmesh = new THREE.Mesh(tq, tm);
      tmesh.userData.parts = 1;
      w.s.add(tmesh); geos.push(tq); mats.push(tm); tyreAdded.push(tmesh);
    }
  }

  real.root.add(group);
  v._parts = { group, geos, mats, texs, panelMeshes, rimAdded, rimHidden, rimOrig, tyreAdded };
}

// ---- Inline SVG icons for rim designs
export const RIM_SVG = [
  '<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="24" cy="24" r="5" fill="currentColor"/><path d="M24 6v13M24 29v13M6 24h13M29 24h13" stroke="currentColor" stroke-width="2"/>',
  '<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="4" fill="currentColor"/><path d="M24 6v14M41 18L28 23M35 39L26 27M13 39L22 27M7 18L20 23" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  '<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="4" fill="currentColor"/>' + Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return `<line x1="${(24 + Math.sin(a) * 5).toFixed(1)}" y1="${(24 - Math.cos(a) * 5).toFixed(1)}" x2="${(24 + Math.sin(a) * 17).toFixed(1)}" y2="${(24 - Math.cos(a) * 17).toFixed(1)}" stroke="currentColor" stroke-width="2.2"/>`; }).join(''),
  '<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="4" fill="currentColor"/>' + Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2, b1 = a - .24, b2 = a + .24; const x0 = (24 + Math.sin(a) * 5).toFixed(1), y0 = (24 - Math.cos(a) * 5).toFixed(1), xm = (24 + Math.sin(a) * 10).toFixed(1), ym = (24 - Math.cos(a) * 10).toFixed(1); return `<path d="M${x0} ${y0}L${xm} ${ym}M${xm} ${ym}L${(24 + Math.sin(b1) * 17).toFixed(1)} ${(24 - Math.cos(b1) * 17).toFixed(1)}M${xm} ${ym}L${(24 + Math.sin(b2) * 17).toFixed(1)} ${(24 - Math.cos(b2) * 17).toFixed(1)}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`; }).join(''),
  '<circle cx="24" cy="24" r="18" fill="currentColor" opacity=".85"/><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="24" cy="24" r="4" fill="none" stroke="#fff" stroke-width="2"/>',
  '<circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width="4.5"/><circle cx="24" cy="24" r="13.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="24" cy="24" r="4" fill="currentColor"/>' + Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2, d = .14; return `<line x1="${(24 + Math.sin(a - d) * 5).toFixed(1)}" y1="${(24 - Math.cos(a - d) * 5).toFixed(1)}" x2="${(24 + Math.sin(a - d) * 13.5).toFixed(1)}" y2="${(24 - Math.cos(a - d) * 13.5).toFixed(1)}" stroke="currentColor" stroke-width="2"/><line x1="${(24 + Math.sin(a + d) * 5).toFixed(1)}" y1="${(24 - Math.cos(a + d) * 5).toFixed(1)}" x2="${(24 + Math.sin(a + d) * 13.5).toFixed(1)}" y2="${(24 - Math.cos(a + d) * 13.5).toFixed(1)}" stroke="currentColor" stroke-width="2"/>`; }).join(''),
].map(s => `<svg viewBox="0 0 48 48">${s}</svg>`);

// Compact network packing/unpacking for multiplayer (multi.js)
export function packLook(t) {
  if (!t) return '';
  const has = t.wing || t.rwing || t.front || t.skirt || t.diff || t.tip || t.cbon || t.croof || t.cboot || t.cmir
    || t.fin || t.strp || t.rim || t.rcol || t.cal || t.tlet || t.ride || t.spc || t.tint || t.hl || t.plate
    || (t.col && /^#[0-9a-f]{6}$/i.test(t.col));
  if (!has) return '';
  return JSON.stringify([
    cleanHex(t.col), t.fin | 0, t.strp | 0, cleanHex(t.col2),
    t.wing | 0, t.rwing | 0, t.front | 0, t.skirt | 0, t.diff | 0, t.tip | 0,
    ((t.cbon ? 1 : 0) | (t.croof ? 2 : 0) | (t.cboot ? 4 : 0) | (t.cmir ? 8 : 0) | (t.tlet ? 16 : 0)),
    t.rim | 0, cleanHex(t.rcol), cleanHex(t.cal),
    t.ride | 0, t.spc | 0, t.tint | 0, t.hl | 0, cleanPlate(t.plate),
  ]);
}
export function unpackLook(raw) {
  if (!raw || typeof raw !== 'string' || raw.length > 220) return null;
  try {
    const a = JSON.parse(raw);
    if (!Array.isArray(a) || a.length < 19) return null;
    const cl = (v, hi) => Math.max(0, Math.min(hi, Math.floor(+v || 0)));
    const bits = cl(a[10], 31);
    return {
      col: cleanHex(a[0]), fin: cl(a[1], 5), strp: cl(a[2], 3), col2: cleanHex(a[3]) || '#111418',
      wing: cl(a[4], 4), rwing: cl(a[5], 1), front: cl(a[6], 3), skirt: cl(a[7], 1), diff: cl(a[8], 1), tip: cl(a[9], 3),
      cbon: bits & 1 ? 1 : 0, croof: bits & 2 ? 1 : 0, cboot: bits & 4 ? 1 : 0, cmir: bits & 8 ? 1 : 0, tlet: bits & 16 ? 1 : 0,
      rim: cl(a[11], 5), rcol: cleanHex(a[12]), cal: cleanHex(a[13]),
      ride: cl(a[14], 3), spc: cl(a[15], 3), tint: cl(a[16], 4), hl: cl(a[17], 2), plate: cleanPlate(a[18]),
    };
  } catch { return null; }
}

export const SUS_LOW = [0, .035, .055];
export const lookLow = t => RIDE_STEPS[t?.ride || 0]?.drop || 0;
export const bodyPrice = (k, v) => {
  if (BODY_CATS[k]) return BODY_CATS[k].l[v]?.c || 0;
  if (k === 'fin') return FINISHES[v]?.c || 0;
  if (k === 'strp') return STRIPES[v]?.c || 0;
  if (k === 'col2') return 220;
  if (k === 'rim') return RIMS[v]?.c || 0;
  if (k === 'rcol') return v ? (RIM_COLS.find(r => r[0] === v)?.[3] || 350) : 0;
  if (k === 'cal') return v ? 280 : 0;
  if (k === 'tlet') return v ? 180 : 0;
  if (k === 'ride') return RIDE_STEPS[v]?.c || 0;
  if (k === 'spc') return SPACERS[v]?.c || 0;
  if (k === 'tint') return TINTS[v]?.c || 0;
  if (k === 'hl') return HEAD_COLS[v]?.c || 0;
  if (k === 'plate') return v ? 150 : 0;
  return 0;
};
