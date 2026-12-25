// Clean, topology-preserving converter: raw GLB -> game car GLB (<id>.glb and <id>_m.glb)
// Exact format of public/models/cars/m4c.glb & gt634.glb:
// - metres, nose +z, wheels standing on y=0
// - nodes: body, wheel_fl, wheel_fr, wheel_rl, wheel_rr (wheel pivot at wheel centre)
// - materials: paint, glass, head, tail, chrome, trim (linear COLOR_0 on trim & chrome)
// - meshopt compressed (high)
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, meshopt, prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const S = '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';
const OUT_DIR = process.env.OUT_DIR || `${S}/h-A2/out`;
fs.mkdirSync(OUT_DIR, { recursive: true });

const mul = (m, v, w) => [
  m[0]*v[0] + m[4]*v[1] + m[8]*v[2] + m[12]*w,
  m[1]*v[0] + m[5]*v[1] + m[9]*v[2] + m[13]*w,
  m[2]*v[0] + m[6]*v[1] + m[10]*v[2] + m[14]*w,
];

function bboxOf(pts) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const v of pts) for (let a = 0; a < 3; a++) {
    if (v[a] < lo[a]) lo[a] = v[a];
    if (v[a] > hi[a]) hi[a] = v[a];
  }
  return { lo, hi, sz: [hi[0]-lo[0], hi[1]-lo[1], hi[2]-lo[2]], c: [(lo[0]+hi[0])/2, (lo[1]+hi[1])/2, (lo[2]+hi[2])/2] };
}

function makeBox(cx, cy, cz, sx, sy, sz, color) {
  const hx = sx/2, hy = sy/2, hz = sz/2;
  const faces = [
    { n: [0,0,1],  v: [[-hx,-hy,hz],[hx,-hy,hz],[hx,hy,hz],[-hx,hy,hz]] },
    { n: [0,0,-1], v: [[hx,-hy,-hz],[-hx,-hy,-hz],[-hx,hy,-hz],[hx,hy,-hz]] },
    { n: [1,0,0],  v: [[hx,-hy,hz],[hx,-hy,-hz],[hx,hy,-hz],[hx,hy,hz]] },
    { n: [-1,0,0], v: [[-hx,-hy,-hz],[-hx,-hy,hz],[-hx,hy,hz],[-hx,hy,-hz]] },
    { n: [0,1,0],  v: [[-hx,hy,hz],[hx,hy,hz],[hx,hy,-hz],[-hx,hy,-hz]] },
    { n: [0,-1,0], v: [[-hx,-hy,-hz],[hx,-hy,-hz],[hx,-hy,hz],[-hx,hy,hz]] },
  ];
  const pos = [], nor = [], col = [], ix = [];
  for (const f of faces) {
    const b = pos.length / 3;
    for (const v of f.v) { pos.push(cx + v[0], cy + v[1], cz + v[2]); nor.push(...f.n); col.push(...color); }
    ix.push(b, b+1, b+2, b, b+2, b+3);
  }
  return { pos, nor, col, ix };
}

// Recompute smooth vertex normals respecting hard creases (cosThresh = cos(angleDeg))
function computeCreaseNormals(posFlat, ix, angleDeg = 50) {
  const cosT = Math.cos(angleDeg * Math.PI / 180);
  const nTris = ix.length / 3;
  // Quantized position key so welded/split edges share smooth normals properly
  const vCount = posFlat.length / 3;
  const pKey = new Array(vCount);
  const buckets = new Map();
  for (let i = 0; i < vCount; i++) {
    const k = Math.round(posFlat[i*3]*2000) + ',' + Math.round(posFlat[i*3+1]*2000) + ',' + Math.round(posFlat[i*3+2]*2000);
    pKey[i] = k;
  }
  const fNorm = new Float32Array(nTris * 3);
  const fUnit = new Float32Array(nTris * 3);
  for (let t = 0; t < nTris; t++) {
    const a = ix[t*3]*3, b = ix[t*3+1]*3, c = ix[t*3+2]*3;
    const ux = posFlat[b]-posFlat[a], uy = posFlat[b+1]-posFlat[a+1], uz = posFlat[b+2]-posFlat[a+2];
    const wx = posFlat[c]-posFlat[a], wy = posFlat[c+1]-posFlat[a+1], wz = posFlat[c+2]-posFlat[a+2];
    const nx = uy*wz - uz*wy, ny = uz*wx - ux*wz, nz = ux*wy - uy*wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    fNorm[t*3]=nx; fNorm[t*3+1]=ny; fNorm[t*3+2]=nz;
    fUnit[t*3]=nx/l; fUnit[t*3+1]=ny/l; fUnit[t*3+2]=nz/l;
    for (let j = 0; j < 3; j++) {
      const k = pKey[ix[t*3+j]];
      let list = buckets.get(k);
      if (!list) buckets.set(k, list = []);
      list.push(t);
    }
  }
  // Emit split corners only when face normal diverges past crease angle
  const outPos = [], outNor = [], outIx = [];
  for (let t = 0; t < nTris; t++) {
    const ux = fUnit[t*3], uy = fUnit[t*3+1], uz = fUnit[t*3+2];
    for (let j = 0; j < 3; j++) {
      const vi = ix[t*3+j];
      const list = buckets.get(pKey[vi]);
      let sx = 0, sy = 0, sz = 0;
      for (const ft of list) {
        if (fUnit[ft*3]*ux + fUnit[ft*3+1]*uy + fUnit[ft*3+2]*uz >= cosT) {
          sx += fNorm[ft*3]; sy += fNorm[ft*3+1]; sz += fNorm[ft*3+2];
        }
      }
      const l = Math.hypot(sx, sy, sz) || 1;
      outIx.push(outPos.length / 3);
      outPos.push(posFlat[vi*3], posFlat[vi*3+1], posFlat[vi*3+2]);
      outNor.push(sx/l, sy/l, sz/l);
    }
  }
  return { pos: outPos, nor: outNor, ix: outIx };
}

// Position-weld -> topology-preserving MeshoptSimplifier.simplify -> optional crease normals
function simplifyPart(posVecs, norVecs, ixArr, targetTris, { lockBorder = false, maxErr = 0.03, creaseDeg = null } = {}) {
  const srcTris = ixArr.length / 3;
  if (srcTris <= targetTris * 1.05 || srcTris < 12) {
    // Keep original untouched!
    const pos = [], nor = [];
    for (let i = 0; i < posVecs.length; i++) { pos.push(...posVecs[i]); nor.push(...norVecs[i]); }
    return { pos, nor, ix: ixArr };
  }
  // Quantized position welding (0.25mm) removes split-edge locks so hard-edged meshes simplify cleanly!
  const map = new Map();
  const wPos = [], wNor = [], remap = new Int32Array(posVecs.length);
  for (let i = 0; i < posVecs.length; i++) {
    const v = posVecs[i], n = norVecs[i];
    const k = Math.round(v[0]*4000) + ',' + Math.round(v[1]*4000) + ',' + Math.round(v[2]*4000);
    let wi = map.get(k);
    if (wi === undefined) {
      wi = wPos.length / 3;
      map.set(k, wi);
      wPos.push(v[0], v[1], v[2]);
      wNor.push(n[0], n[1], n[2]);
    } else {
      wNor[wi*3] += n[0]; wNor[wi*3+1] += n[1]; wNor[wi*3+2] += n[2];
    }
    remap[i] = wi;
  }
  for (let i = 0; i < wNor.length; i += 3) {
    const l = Math.hypot(wNor[i], wNor[i+1], wNor[i+2]) || 1;
    wNor[i] /= l; wNor[i+1] /= l; wNor[i+2] /= l;
  }
  const wIx = [];
  for (let i = 0; i < ixArr.length; i += 3) {
    const a = remap[ixArr[i]], b = remap[ixArr[i+1]], c = remap[ixArr[i+2]];
    if (a !== b && b !== c && a !== c) wIx.push(a, b, c);
  }
  if (wIx.length / 3 <= targetTris) {
    return creaseDeg !== null ? computeCreaseNormals(wPos, wIx, creaseDeg) : { pos: wPos, nor: wNor, ix: wIx };
  }
  const posF = new Float32Array(wPos);
  const norF = new Float32Array(wNor);
  const ixU = new Uint32Array(wIx);
  const tCount = Math.max(12, Math.floor(targetTris)) * 3;
  const flags = lockBorder ? ['LockBorder'] : [];
  let [dst] = MeshoptSimplifier.simplify(ixU, posF, 3, Math.min(tCount, ixU.length), maxErr, flags);
  if (dst.length < 9) dst = ixU;
  // Always use smooth crease normals after position-welded simplify for crisp lighting
  if (creaseDeg !== null) {
    return computeCreaseNormals(wPos, dst, creaseDeg);
  }
  return { pos: wPos, nor: wNor, ix: Array.from(dst) };
}

// Note: ALL COLOR_0 values below are LINEAR (glTF spec). sRGB -> linear ~ c^2.2
const LIN = {
  tire:       [0.008, 0.008, 0.010], // rich matte black rubber
  trim:       [0.011, 0.011, 0.013], // dark satin black plastic/grille
  carbon:     [0.018, 0.020, 0.024], // charcoal carbon / R8 sideblade
  grille:     [0.006, 0.006, 0.008], // deep black honeycomb grille
  interior:   [0.008, 0.008, 0.009], // dark cabin blocker
  gunmetal:   [0.055, 0.058, 0.068], // GTR dark gunmetal forged alloy
  alloy:      [0.20,  0.21,  0.24],  // real aluminium alloy grey (not blown-out white under metalness 0.92)
  satinSilv:  [0.42,  0.44,  0.47],  // satin silver reference
  chrome:     [0.78,  0.80,  0.84],  // mirror chrome
  brakeDisc:  [0.18,  0.19,  0.22],  // steel brake rotors
  caliperRed: [0.58,  0.015, 0.015], // Brembo red calipers
  amber:      [0.78,  0.18,  0.005], // amber front side marker
  markerRed:  [0.55,  0.012, 0.012], // red rear side marker
  badgeRed:   [0.65,  0.015, 0.015], // GT-R red R
  white:      [0.85,  0.85,  0.88],  // white emblem/reverse lens
};

const CARS = {
  gtr: {
    src: `${S}/gt/raw/gtr.glb`,
    len: 4.710,
    yaw: 0,
    real: { length: 4.710, width: 1.895, height: 1.370, wheelbase: 2.780 },
    drop: (mn, nn, bb) => {
      if (/^aluminium_engine_[1-4]$/.test(mn)) return true;
      if (/^(underfoot_rubber|sound_grid)$/.test(mn)) return true;
      if (/^(leather|interier1|interier_plastic|interier_black|adadasd_)/.test(mn)) return true;
      if (mn === 'RedMet' && bb.hi[2] > -1.5) return true;
      // Drop opaque outer headlight Glass lens so the crisp smoked housing + projectors shine!
      if (mn === 'Glass' && bb.lo[2] > 1.2) return true;
      // Drop WhiteLightGlass disc covering the iconic red GT-R taillight rings
      if (mn === 'WhiteLightGlass') return true;
      return false;
    },
    classify: (mn, nn, bb) => {
      if (mn === 'lambert1') return { mat: 'paint', lock: true, crease: 58 };
      if (mn === 'Glass' || mn === 'dark_glassw') return { mat: 'glass', crease: 65 };
      if (mn === 'RedightGlass' || mn === 'RedLights' || mn === 'RedMet') return { mat: 'tail', crease: 60 };
      if (mn === 'chrome_light') return { mat: 'head', crease: 55 };
      if (mn === 'side_light') {
        return bb.c[2] > 0
          ? { mat: 'trim', col: LIN.amber }
          : { mat: 'trim', col: LIN.markerRed };
      }
      if (mn === 'stop_red') return { mat: 'trim', col: LIN.caliperRed, role: 'body' };
      if (mn === 'symbol_red') return { mat: 'trim', col: LIN.badgeRed };
      if (mn === 'symbol_white') return { mat: 'chrome', col: LIN.white };
      if (mn === 'symbol_Gray' || mn === 'symbol_gray') return { mat: 'chrome', col: LIN.alloy };
      if (mn === 'chrome' || mn === 'mirror' || mn === 'Default_Material') return { mat: 'chrome', col: LIN.chrome, crease: 50 };
      if (mn === 'aluminium') return { mat: 'chrome', col: LIN.brakeDisc, crease: 50 };
      if (mn === 'wheel') return { mat: 'chrome', col: LIN.gunmetal, role: 'wheel-quad', crease: 48 };
      if (mn === 'tire') return { mat: 'trim', col: LIN.tire, role: 'wheel-quad', crease: 65 };
      if (mn === 'carbon') return { mat: 'trim', col: LIN.carbon, crease: 48 };
      if (mn === 'black_aluminium') return { mat: 'trim', col: LIN.trim, crease: 48 };
      if (mn === 'bottomBumpers') return { mat: 'trim', col: LIN.grille, crease: 48 };
      return { mat: 'trim', col: LIN.trim, crease: 48 };
    },
    ratio: (isMid, mn, srcTris) => {
      if (mn === 'lambert1') return isMid ? 0.082 : 0.25;
      if (mn === 'Glass' || mn === 'dark_glassw') return isMid ? 0.08 : 0.25;
      if (mn === 'RedightGlass' || mn === 'RedLights') return isMid ? 0.04 : 0.14;
      if (mn === 'chrome_light') return isMid ? 0.04 : 0.14;
      if (mn === 'wheel') return isMid ? 0.05 : 0.14;
      if (mn === 'tire') return isMid ? 0.032 : 0.095;
      if (mn === 'stop_red') return isMid ? 0.03 : 0.09;
      if (mn === 'chrome') return isMid ? 0.025 : 0.075;
      if (mn === 'aluminium') return isMid ? 0.022 : 0.065;
      if (mn === 'plastic' || mn === 'bottomBumpers' || mn === 'black_aluminium') return isMid ? 0.018 : 0.055;
      if (mn === 'carbon') return isMid ? 0.06 : 0.18;
      if (srcTris < 800) return isMid ? 0.18 : 0.6;
      return isMid ? 0.04 : 0.14;
    },
    extras: () => [
      makeBox(0, 0.25, -0.05, 1.38, 0.08, 2.50, LIN.interior),
      makeBox(0, 0.68, -1.00, 1.36, 0.56, 0.10, LIN.interior),
      makeBox(0, 0.60, 0.92, 1.36, 0.50, 0.10, LIN.interior),
    ],
    exhaustHint: (mn, bb) => mn === 'chrome' && bb.lo[2] < -2.1,
    exhaustFilter: v => v[2] < -2.15 && v[1] < 0.42 && v[1] > 0.16 && Math.abs(v[0]) > 0.35,
  },

  r8: {
    src: `${S}/gt/raw/r8.glb`,
    len: 4.431,
    yaw: 0,
    real: { length: 4.431, width: 1.904, height: 1.249, wheelbase: 2.650 },
    drop: (mn, nn) => {
      if (mn === 'license_plate') return true;
      if (/^license_plate(\.006)?_[01]$/.test(nn)) return true;
      if (/_wheel_2$/.test(nn)) return true;
      if (mn === 'Material.001') return true;
      return false;
    },
    classify: (mn, nn) => {
      if (/^front_left_wheel_0$/.test(nn)) return { mat: 'trim', col: LIN.tire, role: 'wheel-fl', crease: 65 };
      if (/^front_right_wheel_0$/.test(nn)) return { mat: 'trim', col: LIN.tire, role: 'wheel-fr', crease: 65 };
      if (/^back_left_wheel_0$/.test(nn)) return { mat: 'trim', col: LIN.tire, role: 'wheel-rl', crease: 65 };
      if (/^back_right_wheel_0$/.test(nn)) return { mat: 'trim', col: LIN.tire, role: 'wheel-rr', crease: 65 };
      if (/^front_left_wheel_[13]$/.test(nn)) return { mat: 'chrome', col: LIN.alloy, role: 'wheel-fl', crease: 45 };
      if (/^front_right_wheel_[13]$/.test(nn)) return { mat: 'chrome', col: LIN.alloy, role: 'wheel-fr', crease: 45 };
      if (/^back_left_wheel_[13]$/.test(nn)) return { mat: 'chrome', col: LIN.alloy, role: 'wheel-rl', crease: 45 };
      if (/^back_right_wheel_[13]$/.test(nn)) return { mat: 'chrome', col: LIN.alloy, role: 'wheel-rr', crease: 45 };
      if (/^back_nets_0$/.test(nn)) return { mat: 'trim', col: LIN.grille, crease: 45 };
      if (/^gas_supply_sides_0$/.test(nn)) return { mat: 'trim', col: LIN.carbon, crease: 58 };
      if (mn === 'material') return { mat: 'paint', lock: true, crease: 66 };
      if (mn === 'glass') return { mat: 'glass', crease: 65 };
      if (mn === 'glass_lights') return { mat: 'head', crease: 55 };
      if (/^(Material\.003|Material\.004|Material\.005|Material\.009)$/.test(mn)) return { mat: 'head', crease: 50 };
      if (/^(BACK_LIGHTS_BACK|back_lights(\.001|\.002)?|backlight(\.001|\.002)?)$/.test(mn)) return { mat: 'tail', crease: 55 };
      if (mn === 'Material.007' || mn === 'Material.012' || mn === 'mirror') {
        if (nn === 'front_plate_metal_0') return { mat: 'trim', col: LIN.grille };
        return { mat: 'chrome', col: LIN.chrome, crease: 48 };
      }
      if (mn === 'Material.008') return { mat: 'trim', col: LIN.trim, crease: 48 };
      if (mn === 'Material.011') return { mat: 'trim', col: LIN.grille, crease: 45 };
      if (mn === 'rubber') return { mat: 'trim', col: LIN.tire, crease: 60 };
      return { mat: 'trim', col: LIN.trim, crease: 48 };
    },
    ratio: (isMid, mn, srcTris, nn) => {
      // Keep R8 doors & rear wheel arch silky smooth on mobile too!
      if (mn === 'material') return isMid ? 0.145 : 0.36;
      if (mn === 'glass') return isMid ? 0.16 : 0.45;
      if (/^gas_supply_sides_0$/.test(nn)) return isMid ? 0.22 : 0.85;
      if (/_wheel_0$/.test(nn)) return isMid ? 0.08 : 0.22;
      if (/_wheel_1$/.test(nn)) return isMid ? 0.032 : 0.095;
      if (/_wheel_3$/.test(nn)) return isMid ? 0.025 : 0.08;
      if (mn === 'Material.011') return isMid ? 0.015 : 0.045;
      if (mn === 'Material.008') return isMid ? 0.05 : 0.18;
      if (mn === 'Material.007') return isMid ? 0.028 : 0.085;
      if (/back_lights|BACK_LIGHTS|backlight/i.test(mn)) return isMid ? 0.03 : 0.10;
      if (/^Material\.00[3459]$/.test(mn)) return isMid ? 0.03 : 0.09;
      if (srcTris < 600) return isMid ? 0.2 : 0.65;
      return isMid ? 0.04 : 0.14;
    },
    extras: () => [
      makeBox(0, 0.23, -0.05, 1.38, 0.08, 2.75, LIN.interior),
      makeBox(0, 0.56, 0.86, 1.36, 0.50, 0.10, LIN.interior),
      makeBox(0, 0.66, -0.58, 1.38, 0.64, 0.10, LIN.interior),
      makeBox(0, 0.64, -1.20, 1.30, 0.10, 1.16, LIN.interior),
      makeBox(0, 0.66, -1.72, 1.48, 0.28, 0.08, LIN.interior),
      makeBox(0, 0.36, 1.76, 1.38, 0.32, 0.08, LIN.interior),
      makeBox(0, 0.42, -1.80, 1.38, 0.34, 0.08, LIN.interior),
    ],
    exhaustHint: (mn, bb, nn) => nn === 'exhaust_pipes_0',
  },

  ghost: {
    src: `${S}/gt/raw/ghost.glb`,
    len: 5.546,
    yaw: 0,
    real: { length: 5.546, width: 1.978, height: 1.571, wheelbase: 3.295 },
    drop: () => false,
    classify: (mn) => {
      if (mn === 'primary_paint_shad') return { mat: 'paint', lock: true, crease: 58 };
      if (mn === 'secondary_paint_shad') return { mat: 'paint', lock: true, crease: 56 };
      if (mn === 'ext_chrome_shad') return { mat: 'chrome', col: LIN.chrome, crease: 48 };
      if (mn === 'hdlight_inner_chrome_shad' || mn === 'tailight_int_chrome_shad') return { mat: 'chrome', col: LIN.chrome, crease: 48 };
      if (mn === 'rim_shad') return { mat: 'chrome', col: LIN.alloy, role: 'wheel-quad', crease: 48 };
      if (mn === 'brake_shad') return { mat: 'chrome', col: LIN.brakeDisc, role: 'body', crease: 48 };
      if (mn === 'mirror_glass_shad') return { mat: 'chrome', col: LIN.chrome, crease: 48 };
      if (mn === 'windshield_shad1') return { mat: 'glass', crease: 65 };
      if (/^(light_glass_shad|hdlight_inner_glass_shad|small_light_shad|headlight_beam_shad|extra_light_glass_shad)$/.test(mn)) return { mat: 'head', crease: 55 };
      if (/^(brake_light_glass_shad|tailight_red_strip_shad|tailinght_inner_glass_shad)$/.test(mn)) return { mat: 'tail', crease: 55 };
      if (mn === 'ext_light_shad') return { mat: 'trim', col: LIN.trim };
      if (mn === 'wheel_rubber_shad') return { mat: 'trim', col: LIN.tire, role: 'wheel-quad', crease: 65 };
      if (mn === 'ext_gloss_shad') return { mat: 'trim', col: LIN.trim, crease: 48 };
      if (mn === 'ext_matte_shad') return { mat: 'trim', col: LIN.grille, crease: 48 };
      if (mn === 'int_blocking_shad') return { mat: 'trim', col: LIN.interior, crease: 48 };
      return { mat: 'trim', col: LIN.trim, crease: 48 };
    },
    ratio: (isMid, mn, srcTris) => {
      if (mn === 'primary_paint_shad') return isMid ? 0.068 : 0.28;
      if (mn === 'secondary_paint_shad') return isMid ? 0.08 : 0.30;
      if (mn === 'ext_chrome_shad') return isMid ? 0.032 : 0.11;
      if (mn === 'windshield_shad1') return isMid ? 0.11 : 0.32;
      if (mn === 'wheel_rubber_shad') return isMid ? 0.09 : 0.26;
      if (mn === 'rim_shad') return isMid ? 0.08 : 0.24;
      if (mn === 'int_blocking_shad') return isMid ? 0.025 : 0.07;
      if (mn === 'ext_matte_shad') return isMid ? 0.03 : 0.10;
      if (mn === 'brake_shad') return isMid ? 0.03 : 0.08;
      if (mn === 'hdlight_inner_chrome_shad' || mn === 'tailight_int_chrome_shad') return isMid ? 0.022 : 0.07;
      if (/light|beam/i.test(mn)) return isMid ? 0.045 : 0.15;
      if (srcTris < 500) return isMid ? 0.2 : 0.65;
      return isMid ? 0.04 : 0.12;
    },
    extras: () => [
      makeBox(0, 0.26, 0.0, 1.38, 0.06, 2.90, LIN.interior),
    ],
    exhaustHint: (mn, bb) => mn === 'ext_chrome_shad' && bb.lo[2] < -2.4,
    exhaustFilter: v => v[2] < -2.50 && v[1] < 0.42 && v[1] > 0.14 && Math.abs(v[0]) > 0.40,
  },
};

function measureCab(parts, len, width, height) {
  const glassPts = [], paintPts = [];
  for (const p of parts) {
    if (p._cls?.mat === 'glass') for (const v of p.pos) glassPts.push(v);
    else if (p._cls?.mat === 'paint') for (const v of p.pos) paintPts.push(v);
  }
  const centerGlass = glassPts.filter(v => Math.abs(v[0]) < 0.35 && v[2] > -0.1);
  let cowl = [height * 0.72, len * 0.20];
  let top = [height * 0.96, len * 0.04];
  if (centerGlass.length > 10) {
    centerGlass.sort((a, b) => a[1] - b[1]);
    const avg = (arr, idx) => arr.reduce((s, v) => s + v[idx], 0) / arr.length;
    const minY = centerGlass[0][1];
    const maxY = centerGlass[centerGlass.length - 1][1];
    const bot = centerGlass.filter(v => v[1] < minY + (maxY - minY) * 0.10);
    const tp = centerGlass.filter(v => v[1] > maxY - (maxY - minY) * 0.08);
    if (bot.length) cowl = [avg(bot, 1), Math.max(...bot.map(v => v[2]))];
    if (tp.length) top = [avg(tp, 1), avg(tp, 2)];
  }
  const beltPts = paintPts.filter(v => Math.abs(v[1] - cowl[0]) < 0.06 && v[2] > top[1] - 0.35 && v[2] < top[1] + 0.2);
  const roofPts = [...paintPts, ...glassPts].filter(v => v[1] > top[0] - 0.05 && Math.abs(v[2] - top[1]) < 0.30);
  const hw = beltPts.length > 5 ? Math.min(width * 0.43, Math.max(...beltPts.map(v => Math.abs(v[0]))) * 0.94) : width * 0.40;
  const rw = roofPts.length > 5 ? Math.max(...roofPts.map(v => Math.abs(v[0]))) * 0.96 : width * 0.31;
  const eyeX = Math.min(0.41, Math.max(0.36, hw * 0.47));
  const eyeY = Math.min(top[0] - 0.19, height * 0.84);
  const eyeZ = top[1] - 0.36;
  const r = x => +x.toFixed(2);
  return { eye: [r(eyeX), r(eyeY), r(eyeZ)], cowl: [r(cowl[0]), r(cowl[1])], top: [r(top[0]), r(top[1])], hw: r(hw), rw: r(rw) };
}

function measureLamps(parts) {
  const headPts = [], tailPts = [];
  for (const p of parts) {
    if (p._cls?.mat === 'head') for (const v of p.pos) if (v[0] > 0.25 && v[2] > 0) headPts.push(v);
    if (p._cls?.mat === 'tail') for (const v of p.pos) if (v[0] > 0.25 && v[2] < 0) tailPts.push(v);
  }
  const summarize = (pts, front) => {
    if (!pts.length) return null;
    const b = bboxOf(pts);
    return [+b.c[0].toFixed(3), +b.c[1].toFixed(3), +(front ? b.hi[2] : b.lo[2]).toFixed(3)];
  };
  return { head: summarize(headPts, true), tail: summarize(tailPts, false) };
}

function measureExhaust(parts, cfg) {
  const tips = [];
  for (const p of parts) {
    if (cfg.exhaustHint && cfg.exhaustHint(p.mn, p._bb, p.nn)) {
      const f = cfg.exhaustFilter;
      for (const v of p.pos) if (!f || f(v)) tips.push(v);
    }
  }
  if (!tips.length) return [];
  const left = tips.filter(v => v[0] > 0.1), right = tips.filter(v => v[0] < -0.1);
  const out = [];
  for (const side of [left, right]) {
    if (!side.length) continue;
    const b = bboxOf(side);
    out.push([+b.c[0].toFixed(3), +b.c[1].toFixed(3), +b.lo[2].toFixed(3)]);
  }
  return out;
}

async function convertOne(id, variant) {
  const isMid = variant === 'm';
  const cfg = CARS[id];
  const d = await io.read(cfg.src);
  const cy = Math.cos(cfg.yaw * Math.PI / 180), sy = Math.sin(cfg.yaw * Math.PI / 180);
  const rot = v => [v[0]*cy + v[2]*sy, v[1], -v[0]*sy + v[2]*cy];

  const parts = [];
  for (const n of d.getRoot().listNodes()) {
    const me = n.getMesh(); if (!me) continue;
    const M = n.getWorldMatrix();
    const det = M[0]*(M[5]*M[10]-M[6]*M[9]) - M[4]*(M[1]*M[10]-M[2]*M[9]) + M[8]*(M[1]*M[6]-M[2]*M[5]);
    const nn = n.getName() || me.getName() || '';
    for (const p of me.listPrimitives()) {
      if (p.getMode() !== 4) continue;
      const mt = p.getMaterial();
      const mn = mt?.getName() || '';
      const P = p.getAttribute('POSITION'); if (!P) continue;
      const N = p.getAttribute('NORMAL');
      const I = p.getIndices();
      const k = P.getCount();
      const pos = [], nor = [], e = [];
      for (let i = 0; i < k; i++) {
        pos.push(rot(mul(M, P.getElement(i, e), 1)));
        let q = N ? rot(mul(M, N.getElement(i, e), 0)) : [0, 1, 0];
        const l = Math.hypot(...q) || 1;
        nor.push([q[0]/l, q[1]/l, q[2]/l]);
      }
      const ix = I ? [...I.getArray()] : [...Array(k).keys()];
      if (det < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i+1]] = [ix[i+1], ix[i]];
      parts.push({ mn, nn, pos, nor, ix });
    }
  }

  // Normalise to real length
  const rawLo = [1e9,1e9,1e9], rawHi = [-1e9,-1e9,-1e9];
  for (const p of parts) for (const v of p.pos) for (let a = 0; a < 3; a++) {
    if (v[a] < rawLo[a]) rawLo[a] = v[a];
    if (v[a] > rawHi[a]) rawHi[a] = v[a];
  }
  const s = cfg.len / (rawHi[2] - rawLo[2]);
  const cx = (rawLo[0] + rawHi[0]) / 2, cz = (rawLo[2] + rawHi[2]) / 2;
  for (const p of parts) {
    for (const v of p.pos) {
      v[0] = (v[0] - cx) * s;
      v[1] = (v[1] - rawLo[1]) * s;
      v[2] = (v[2] - cz) * s;
    }
    p._bb = bboxOf(p.pos);
  }

  // Ghost fix: FL wheel/rim/brake sat 5.4 cm below the other 3 wheels
  if (id === 'ghost') {
    const tireYs = parts.filter(p => p.mn === 'wheel_rubber_shad').map(p => p._bb.lo[1]);
    const targetTireY = Math.max(...tireYs);
    const flY = Math.min(...tireYs);
    const lift = targetTireY - flY;
    if (lift > 0.01) {
      for (const p of parts) {
        if (/^(wheel_rubber_shad|rim_shad|brake_shad)$/.test(p.mn) && p._bb.c[0] > 0.5 && p._bb.c[2] > 1.0) {
          for (const v of p.pos) v[1] += lift;
          p._bb = bboxOf(p.pos);
        }
      }
      for (const p of parts) {
        for (const v of p.pos) v[1] -= targetTireY;
        p._bb = bboxOf(p.pos);
      }
    }
  }

  const kept = [];
  for (const p of parts) {
    if (cfg.drop(p.mn, p.nn, p._bb)) continue;
    p._cls = cfg.classify(p.mn, p.nn, p._bb);
    kept.push(p);
  }

  // Split wheel-quad primitives by quadrant BEFORE simplifying so each wheel simplifies independently & evenly!
  const splitParts = [];
  for (const p of kept) {
    if (p._cls.role === 'wheel-quad') {
      const quads = { fl: [], fr: [], rl: [], rr: [] };
      for (let i = 0; i < p.ix.length; i += 3) {
        const i0 = p.ix[i], i1 = p.ix[i+1], i2 = p.ix[i+2];
        const mx = (p.pos[i0][0] + p.pos[i1][0] + p.pos[i2][0]) / 3;
        const mz = (p.pos[i0][2] + p.pos[i1][2] + p.pos[i2][2]) / 3;
        quads[(mz > 0 ? 'f' : 'r') + (mx > 0 ? 'l' : 'r')].push(i0, i1, i2);
      }
      for (const [qk, qix] of Object.entries(quads)) {
        if (!qix.length) continue;
        // Compact vertex arrays for this wheel
        const vmap = new Map(), np = [], nn2 = [], ni = [];
        for (const idx of qix) {
          let j = vmap.get(idx);
          if (j === undefined) { j = np.length; vmap.set(idx, j); np.push(p.pos[idx]); nn2.push(p.nor[idx]); }
          ni.push(j);
        }
        splitParts.push({ mn: p.mn, nn: p.nn, pos: np, nor: nn2, ix: ni, _cls: { ...p._cls, role: 'wheel-' + qk }, _bb: bboxOf(np) });
      }
    } else {
      splitParts.push(p);
    }
  }

  // Simplify EACH primitive cleanly with topology-preserving MeshoptSimplifier.simplify + crease normals!
  const B = { body: new Map(), wheel_fl: new Map(), wheel_fr: new Map(), wheel_rl: new Map(), wheel_rr: new Map() };
  const appendSimp = (bucket, matName, col, simp) => {
    let o = B[bucket].get(matName);
    if (!o) B[bucket].set(matName, o = { pos: [], nor: [], col: [], ix: [] });
    const base = o.pos.length / 3;
    for (const x of simp.pos) o.pos.push(x);
    for (const x of simp.nor) o.nor.push(x);
    const nV = simp.pos.length / 3;
    for (let i = 0; i < nV; i++) o.col.push(col[0], col[1], col[2]);
    for (const idx of simp.ix) o.ix.push(base + idx);
  };

  for (const p of splitParts) {
    const srcTris = p.ix.length / 3;
    const HQ = +process.env.HQ || 1, ratio = HQ > 1 && /^wheel/.test(p._cls.role || '') ? 1 : Math.min(1, cfg.ratio(isMid, p.mn, srcTris, p.nn) * HQ);
    const targetTris = Math.max(12, Math.floor(srcTris * ratio));
    const role = p._cls.role || 'body';
    const maxErr = p._cls.mat === 'paint' ? (isMid ? 0.018 : 0.012) : (isMid ? 0.14 : 0.06);
    const simp = simplifyPart(p.pos, p.nor, p.ix, targetTris, {
      lockBorder: !!p._cls.lock,
      maxErr,
      creaseDeg: p._cls.crease ?? null,
    });
    const bucket = role.startsWith('wheel-') ? role.replace('-', '_') : 'body';
    appendSimp(bucket, p._cls.mat, p._cls.col || [0.5, 0.5, 0.5], simp);
  }

  // Compute wheel hubs from wheel geometry and center wheels around [0,0,0]
  const H = {};
  for (const wk of ['fl', 'fr', 'rl', 'rr']) {
    const map = B['wheel_' + wk];
    const lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9];
    for (const o of map.values()) for (let i = 0; i < o.pos.length; i += 3) {
      for (let a = 0; a < 3; a++) { if (o.pos[i+a] < lo[a]) lo[a] = o.pos[i+a]; if (o.pos[i+a] > hi[a]) hi[a] = o.pos[i+a]; }
    }
    const cxw = (lo[0]+hi[0])/2, cyw = (lo[1]+hi[1])/2, czw = (lo[2]+hi[2])/2;
    H[wk] = { x: cxw, y: cyw, z: czw, r: (hi[1]-lo[1])/2, w: hi[0]-lo[0], minY: lo[1] };
    for (const o of map.values()) for (let i = 0; i < o.pos.length; i += 3) {
      o.pos[i] -= cxw; o.pos[i+1] -= cyw; o.pos[i+2] -= czw;
    }
  }

  // Add dark interior tub boxes to body trim
  if (cfg.extras) {
    let o = B.body.get('trim');
    if (!o) B.body.set('trim', o = { pos: [], nor: [], col: [], ix: [] });
    for (const box of cfg.extras()) {
      const base = o.pos.length / 3;
      o.pos.push(...box.pos); o.nor.push(...box.nor); o.col.push(...box.col);
      for (const idx of box.ix) o.ix.push(base + idx);
    }
  }

  // Build output GLB (exact match to m4c.glb & gt634.glb)
  const out = new Document();
  const buf = out.createBuffer();
  const sc = out.createScene();
  const mats = new Map();
  const getMat = (k) => {
    if (mats.has(k)) return mats.get(k);
    const o = out.createMaterial(k);
    if (k === 'paint') o.setBaseColorFactor([0.7, 0.7, 0.72, 1]).setMetallicFactor(0.4).setRoughnessFactor(0.32);
    else if (k === 'glass') o.setBaseColorFactor([0.02, 0.03, 0.035, 0.5]).setAlphaMode('BLEND').setMetallicFactor(0).setRoughnessFactor(0.05);
    else if (k === 'head') o.setBaseColorFactor([0.92, 0.95, 1.0, 1]).setMetallicFactor(0.3).setRoughnessFactor(0.15);
    else if (k === 'tail') o.setBaseColorFactor([0.5, 0.01, 0.01, 1]).setMetallicFactor(0).setRoughnessFactor(0.2);
    else if (k === 'chrome') o.setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0.9).setRoughnessFactor(0.22);
    else o.setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0.05).setRoughnessFactor(0.62);
    mats.set(k, o);
    return o;
  };

  let totalTris = 0;
  const stats = {};
  for (const [nodeName, matMap] of Object.entries(B)) {
    const me = out.createMesh(nodeName);
    const nd = out.createNode(nodeName).setMesh(me);
    if (nodeName.startsWith('wheel_')) {
      const h = H[nodeName.slice(6)];
      nd.setTranslation([h.x, h.y, h.z]);
    }
    sc.addChild(nd);
    const pList = [];
    for (const [matName, o] of matMap) {
      if (!o.ix.length) continue;
      const A = (arr, type) => out.createAccessor().setArray(new Float32Array(arr)).setType(type).setBuffer(buf);
      const p = out.createPrimitive()
        .setAttribute('POSITION', A(o.pos, 'VEC3'))
        .setAttribute('NORMAL', A(o.nor, 'VEC3'))
        .setIndices(out.createAccessor().setArray(new Uint32Array(o.ix)).setType('SCALAR').setBuffer(buf))
        .setMaterial(getMat(matName));
      if (matName === 'trim' || matName === 'chrome') p.setAttribute('COLOR_0', A(o.col, 'VEC3'));
      me.addPrimitive(p);
      totalTris += o.ix.length / 3;
      pList.push(`${matName}:${(o.ix.length/3)|0}`);
    }
    stats[nodeName] = pList.join(' ');
  }

  await out.transform(weld(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));

  const outFile = `${OUT_DIR}/${id}${isMid ? '_m' : ''}.glb`;
  await io.write(outFile, out);
  const sizeKB = +(fs.statSync(outFile).size / 1024).toFixed(1);

  const fLo = [1e9,1e9,1e9], fHi = [-1e9,-1e9,-1e9];
  for (const p of kept) for (const v of p.pos) for (let a = 0; a < 3; a++) {
    if (v[a] < fLo[a]) fLo[a] = v[a];
    if (v[a] > fHi[a]) fHi[a] = v[a];
  }
  const dims = [fHi[0]-fLo[0], fHi[1]-fLo[1], fHi[2]-fLo[2]].map(x => +x.toFixed(3));
  const wheelbase = +Math.abs(H.fl.z - H.rl.z).toFixed(3);
  const cab = measureCab(kept, dims[2], dims[0], dims[1]);
  const lamps = measureLamps(kept);
  const exhaust = measureExhaust(kept, cfg);

  console.log(`\n## ${id}${isMid ? '_m' : ''}.glb  ${sizeKB} KB  ${totalTris|0} tris`);
  console.log(`   size: W=${dims[0]}m  H=${dims[1]}m  L=${dims[2]}m  wheelbase=${wheelbase}m  minY=${fLo[1].toFixed(4)}`);
  for (const [k, h] of Object.entries(H).sort()) {
    console.log(`   wheel_${k}: c=[${h.x.toFixed(3)},${h.y.toFixed(3)},${h.z.toFixed(3)}] r=${h.r.toFixed(3)} w=${h.w.toFixed(3)} minY=${h.minY.toFixed(4)}`);
  }
  console.log(`   body: ${stats.body}`);
  console.log(`   wheel_fl: ${stats.wheel_fl}`);
  if (!isMid) {
    console.log(`   lamps: head=${JSON.stringify(lamps.head)} tail=${JSON.stringify(lamps.tail)}`);
    console.log(`   exhaust: ${JSON.stringify(exhaust)}`);
    console.log(`   cab: ${JSON.stringify(cab)}`);
  }
  return { sizeKB, tris: totalTris | 0, dims, wheelbase, wheels: H, lamps, exhaust, cab };
}

for (const id of process.argv.slice(2)) {
  const full = await convertOne(id, 'full');
  if (process.env.HQ) continue; // only the detailed base for cars-finish.mjs
  const mid = await convertOne(id, 'm');
  fs.writeFileSync(`${OUT_DIR}/meta-${id}.json`, JSON.stringify({ id, real: CARS[id].real, full, mid }, null, 2));
}
