// Shared PBR materials, quality detection, procedural winter-wear texture & shader, and muted real-world palettes.
import { SZ } from './season.js';
import * as THREE from 'three';

function detectQuality() {
  try {
    const q = new URLSearchParams(location.search).get('q');
    if (q === 'low' || q === 'med' || q === 'high') return q;
    const saved = JSON.parse(localStorage.getItem('gctr-set') || '{}');
    if (saved.q === 'low' || saved.q === 'med' || saved.q === 'high') return saved.q;
    const mob = (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) || (navigator.deviceMemory || 8) < 4;
    return mob ? 'low' : 'med';
  } catch {
    return 'med';
  }
}

export const VEH_QUALITY = detectQuality();
export const HIGH_PAINT = VEH_QUALITY !== 'low';

// ---------------------------------------------------------------- procedural wear texture (256x256 tileable)
// R = salt / road grime blotches, G = fine snow grain / frost crystals, B = vertical rust streaks & chips
function makeWearTexture() {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S);
  const d = img.data;

  const hash = (ix, iy, seed) => {
    const x = ((ix % S) + S) % S, y = ((iy % S) + S) % S;
    let n = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  };
  const vnoise = (x, y, freq, seed) => {
    const fx = x * freq / S, fy = y * freq / S;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = fx - ix, ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const p = (dx, dy) => hash(((ix + dx) % freq + freq) % freq, ((iy + dy) % freq + freq) % freq, seed);
    const a = p(0, 0), b = p(1, 0), c = p(0, 1), e = p(1, 1);
    return (a + (b - a) * sx) + ((c + (e - c) * sx) - (a + (b - a) * sx)) * sy;
  };
  const fbm = (x, y, seed, stretchX = 1, stretchY = 1) =>
    vnoise(x * stretchX, y * stretchY, 4, seed) * 0.5 +
    vnoise(x * stretchX, y * stretchY, 8, seed + 11) * 0.28 +
    vnoise(x * stretchX, y * stretchY, 16, seed + 23) * 0.14 +
    vnoise(x * stretchX, y * stretchY, 32, seed + 37) * 0.08;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const salt = Math.min(1, Math.max(0, fbm(x, y, 3, 1, 1) * 1.15 - 0.12));
      const frost = Math.min(1, Math.max(0, vnoise(x, y, 16, 41) * 0.55 + vnoise(x, y, 32, 59) * 0.45));
      const streak = Math.min(1, Math.max(0, fbm(x, y, 71, 2, 1) * 0.72 + vnoise(x, y, 24, 83) * 0.28));
      const i = (y * S + x) * 4;
      d[i] = Math.round(salt * 255);
      d[i + 1] = Math.round(frost * 255);
      d[i + 2] = Math.round(streak * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  return tex;
}

const WEAR_TEX = makeWearTexture();

function patch(mat, key, fn) {
  mat.onBeforeCompile = fn;
  mat.customProgramCacheKey = () => key;
  return mat;
}

// ---------------------------------------------------------------- shared materials
const bodyParams = {
  vertexColors: true,
  envMapIntensity: HIGH_PAINT ? 1.40 : 0.95,
  roughness: 0.28,
  metalness: 0.38,
};
if (HIGH_PAINT) {
  Object.assign(bodyParams, {
    clearcoat: 1.0,
    clearcoatRoughness: 0.085,
    reflectivity: 0.92,
  });
}

export const BODY_MAT = patch(
  HIGH_PAINT ? new THREE.MeshPhysicalMaterial(bodyParams) : new THREE.MeshStandardMaterial(bodyParams),
  HIGH_PAINT ? 'veh-body-phys-v6' : 'veh-body-std-v6',
  (s) => {
    s.uniforms.uWearTex = { value: WEAR_TEX };
    s.uniforms.uSno = SZ.sno;
    s.vertexShader =
      `uniform float uSno;
attribute vec3 rm;
attribute vec4 wear;
varying vec3 vRm;
varying vec4 vWear;
varying vec3 vObjPos;
varying vec3 vObjNorm;
` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vRm = rm;
vWear = wear;
vObjPos = position;
vObjNorm = normalize(normal);
if (uSno < .5 && abs(rm.x - .89) < .0008 && rm.y < .01 && rm.z > .03) transformed = vec3(0., -60., 0.);`
      );

    s.fragmentShader =
      `uniform float uSno;
uniform sampler2D uWearTex;
varying vec3 vRm;
varying vec4 vWear;
varying vec3 vObjPos;
varying vec3 vObjNorm;
` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
// Single procedural winter-wear lookup (fast on integrated GPUs & phones)
vec2 wuv = vObjPos.zy * vec2(0.55, 0.85) + vec2(vObjPos.x * 0.42, 0.0);
vec3 wNoise = texture2D(uWearTex, wuv).rgb;
float isRubber = 1.0 - smoothstep(0.008, 0.018, abs(vRm.x - 0.90));
float isCanvas = 1.0 - smoothstep(0.008, 0.018, abs(vRm.x - 0.87));
float wSalt = smoothstep(0.24, 0.84, vWear.x * (0.55 + 0.85 * wNoise.r)) * mix(0.45, 1.0, uSno);
float wSlush = smoothstep(0.54, 0.96, vWear.x * (0.4 + 0.9 * (1.0 - wNoise.r)));
float wRust = smoothstep(0.48, 0.90, vWear.z * (0.42 + 0.95 * wNoise.b));
float upFace = smoothstep(0.58, 0.94, vObjNorm.y);
float wSnow = smoothstep(0.42, 0.86, upFace * vWear.y * (0.48 + 0.85 * wNoise.g)) * uSno;
// Baked vertex ambient occlusion & realistic restrained enamel saturation
diffuseColor.rgb = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, 1.12));
diffuseColor.rgb *= vWear.w * mix(.72, 1., smoothstep(.0, .75, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))));
// Procedural canvas weave micro-grain & rubber sidewall dust / tread blocks (zero extra tris)
if (isCanvas > 0.5) {
  float weave = (sin(vObjPos.z * 95.0) * sin(vObjPos.x * 95.0 + vObjPos.y * 95.0)) * 0.045;
  diffuseColor.rgb *= (1.0 + weave + (wNoise.g - 0.5) * 0.08);
}
if (isRubber > 0.5) {
  float tread = smoothstep(0.35, 0.75, abs(sin(vObjPos.z * 48.0 + vObjPos.y * 48.0))) * 0.14;
  diffuseColor.rgb *= (0.88 + tread * 0.55);
}
// Rust streaks & chipped paint (trucks, commercial rigs, plow, aged rickshaw)
vec3 rustCol = mix(vec3(0.24, 0.10, 0.042), vec3(0.13, 0.072, 0.042), wNoise.r);
diffuseColor.rgb = mix(diffuseColor.rgb, rustCol, wRust * 0.68);
// Summer brownish road dust / winter prairie salt film along lower body & wheel arches
vec3 dirtCol = mix(vec3(0.36, 0.32, 0.26), vec3(0.22, 0.19, 0.16), wSlush * 0.65);
vec3 saltCol = mix(vec3(0.64, 0.63, 0.59), vec3(0.26, 0.25, 0.22), wSlush * 0.68);
diffuseColor.rgb = mix(diffuseColor.rgb, mix(dirtCol, saltCol, uSno), wSalt * mix(0.26, 0.34, uSno));
// Subtle frost/snow powder on upward-facing exterior edges
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.90, 0.95), wSnow * 0.42);
`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = vRm.x;
roughnessFactor = mix(roughnessFactor, 0.88, wRust * 0.78);
roughnessFactor = mix(roughnessFactor, 0.90, wSalt * 0.82);
roughnessFactor = mix(roughnessFactor, 0.92, wSnow * 0.7);
roughnessFactor = clamp(roughnessFactor, 0.07, 0.98);`
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `float metalnessFactor = vRm.y;
metalnessFactor *= (1.0 - wSalt * 0.88) * (1.0 - wRust * 0.82) * (1.0 - wSnow * 0.92);`
        );

    if (HIGH_PAINT) {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
float cleanCoat = saturate(vRm.z * (1.0 - wSalt * 0.92 - wSnow * 0.88 - wRust * 0.95));
float flake = fract(sin(dot(floor(vObjPos * 190.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
float metFlake = smoothstep(0.22, 0.6, vRm.y) * step(0.55, flake) * cleanCoat;
material.clearcoat = cleanCoat;
material.clearcoatRoughness = max(mix(0.075, 0.55, max(wSalt, wRust * 0.6)), 0.04) + geometryRoughness;
material.clearcoatRoughness = min(material.clearcoatRoughness, 1.0);
material.specularColor = mix(material.specularColor, material.specularColor * 1.18, metFlake * 0.5);`
      );
    }
  }
);

const glassParams = {
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  roughness: 0.03,
  metalness: HIGH_PAINT ? 0.18 : 0.32,
  side: THREE.DoubleSide,
  forceSinglePass: true,
  envMapIntensity: HIGH_PAINT ? 1.65 : 1.15,
};
if (HIGH_PAINT) {
  Object.assign(glassParams, { ior: 1.52, reflectivity: 0.95, clearcoat: 1.0, clearcoatRoughness: 0.025 });
}
export const GLASS_MAT = HIGH_PAINT
  ? new THREE.MeshPhysicalMaterial(glassParams)
  : new THREE.MeshStandardMaterial(glassParams);

// Multi-channel emissive lamp material
export const HEAD = 0, TAIL = 1, INDL = 2, INDR = 3, BEACA = 4, BEACB = 5, MARK = 6;

export function lampMaterial(uniforms) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.09,
    metalness: 0.18,
    envMapIntensity: 1.65,
  });
  return patch(m, 'veh-lamp-v2', (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader =
      'attribute float lamp;\nvarying float vLamp;\nvarying vec3 vLampView;\nvarying vec3 vLampNorm;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vLamp = lamp;
vLampNorm = normalize(normalMatrix * normal);
vLampView = -(modelViewMatrix * vec4(transformed, 1.0)).xyz;`
      );
    s.fragmentShader =
      'varying float vLamp;\nvarying vec3 vLampView;\nvarying vec3 vLampNorm;\nuniform float uLamp[7];\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
int li = int(vLamp + 0.5);
float lk = 0.0;
for (int i = 0; i < 7; i++) if (i == li) lk = uLamp[i];
vec3 lv = normalize(vLampView);
float fres = pow(1.0 - abs(dot(normalize(vLampNorm), lv)), 2.4);
float hotspot = mix(1.22, 0.70, fres);
totalEmissiveRadiance += vColor.rgb * lk * hotspot;`
      );
  });
}

// ---------------------------------------------------------------- finish presets [roughness, metalness, clearcoat]
export const PAINT = [0.24, 0.38, 0.96];
export const PAINT_SOLID = [0.26, 0.18, 0.92];
export const PAINT_AGED = [0.34, 0.22, 0.62];
export const PAINT_MATTE = [0.62, 0.12, 0.08];
export const PLASTIC = [0.56, 0.0, 0.08];
export const TRIM = [0.68, 0.0, 0.02];
export const CHROME = [0.10, 0.98, 0.0];
export const REFLECTOR = [0.06, 0.98, 0.0];
export const BRUSHED = [0.32, 0.88, 0.0];
export const RUBBER = [0.90, 0.0, 0.0];
export const SNOW = [0.89, 0.0, 0.05];
export const CLOTH = [0.94, 0.0, 0.0];
export const CANVAS = [0.87, 0.0, 0.0];
export const LEATHER = [0.56, 0.0, 0.12];
export const STEEL = [0.46, 0.72, 0.0];
export const UNDERBODY = [0.86, 0.24, 0.0];
export const WOOD = [0.82, 0.0, 0.0];
export const GLOSS = [0.16, 0.10, 0.82];
export const BRAKE_DISC = [0.38, 0.82, 0.0];
export const CALIPER = [0.36, 0.45, 0.55];

// Muted realistic neutral colours
export const BLACK = 0x16181c;
export const DARK = 0x262930;
export const CHARCOAL = 0x32363d;
export const CHR = 0xd2d7dd;
export const STEELC = 0x868c94;
export const ALUM = 0xb4bbc2;
export const SNOWC = 0xe9eef4;
export const INTERIOR = 0x202227;
export const INTERIOR_LT = 0x32353c;
export const SEAT = 0x3d3531;
export const SEAT_RED = 0x5c2429;
export const SEAT_BLUE = 0x243b52;
export const RUST_DARK = 0x4b3124;

// Muted real-world automotive palettes
export const CAR_COLORS = [
  0x7c2529, // metallic maroon
  0xd8dad6, // pearl winter white
  0x243f63, // slate navy
  0x7e848a, // pewter silver
  0x4f2030, // deep plum
  0x254f4b, // forest teal
  0x8c6d3e, // desert bronze
  0x2d3238, // charcoal graphite
];

export const DEFAULT_COLOR = {
  rickshaw: [0x1c5e3c],
  hatch: CAR_COLORS,
  sedan: CAR_COLORS,
  suv: [0x6e2724, 0x3b4d38, 0x2d425c, 0x3a3d42, 0x8f8878],
  scooter: [0x266f6e, 0x852a2b, 0x4f3e66, 0x2a4974, 0xd4cec0],
  bike: [0x752122, 0x202328, 0x224163],
  chakdo: [0x214e82, 0x1e5c40, 0x8a3328],
  tempo: [0xd9d6cc, 0xc49024, 0x28547d],
  truck: [0x8f2822],
  bus: [0x8c2a24],
  citybus: [0x185c60],
  police: [0xdde0e4],
  plow: [0xc45e12],
  m5: [0x1b3f7a, 0x15171b, 0xe9ecee, 0x6d1015, 0x3f4a44],
  m3c: [0x14366e, 0x15171b, 0xe9ecee, 0xc9a21a],
  m2c: [0xe9ecee, 0x1f6fb8, 0x15171b, 0xe5580e, 0x5b6066],
  m4c: [0x1f6fb8, 0x0b0c0e, 0xe3c313, 0x5b6066],
  x5m: [0x18325e, 0x0b0c0e, 0xe9ecee, 0x5a1014],
  gt63: [0x2c2f33, 0xd9dcdf, 0x0b0c0e, 0x8a1016, 0x16324f],
  g63: [0x0b0c0e, 0xe9ecee, 0x3a4334, 0x5b6066],
  rs6: [0x5e6468, 0x0f3a26, 0x9c1217, 0x101215],
  p911: [0xf0c312, 0xe6e8ea, 0xa31219, 0x2b4a63, 0x111316],
  c7: [0xb3121c, 0xf0c312, 0x101215, 0xe9ecee, 0x1b4f9c],
  gtr: [0x8b9196, 0x5c1a78, 0x15171b, 0xa31219, 0xe9ecee],
  r8: [0xc9ced2, 0x9c1217, 0x15171b, 0x2b4a63, 0xe9ecee],
  urus: [0xf0b312, 0x15171b, 0x6ab01e, 0xe9ecee, 0x5b6066],
  ghost: [0x101319, 0xe6e3db, 0x4a1220, 0x1d3557, 0x8b8f92],
  huracan: [0x6ab01e, 0xe58a10, 0xf0c312, 0xe9ecee, 0x15171b],
};

const _tmpC = new THREE.Color();
const _hsl = { h: 0, s: 0, l: 0 };
export function muteCarColor(hex, maxSat = 0.62, maxLum = 0.78) {
  _tmpC.setHex(hex).getHSL(_hsl);
  if (_hsl.s > maxSat) _hsl.s = maxSat + (_hsl.s - maxSat) * 0.25;
  if (_hsl.l > maxLum) _hsl.l = maxLum;
  if (_hsl.l < 0.09) _hsl.l = 0.09;
  return _tmpC.setHSL(_hsl.h, _hsl.s, _hsl.l).getHex();
}
