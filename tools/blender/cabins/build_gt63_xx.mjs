// Ground-up bespoke Mercedes-AMG Performance Hyperscreen interior for gt63.glb / gt63_m.glb
// Faithfully matches the owner's reference images (amg-ref-main.png & amg-ref-wheel.png).
// Keeps exact eye=(0,0,0), nose=+z, nodes (cabin, wheel, scr_cluster, scr_map, mir_c, mir_l, mir_r),
// and original gt63 mirror/envelope alignment so it mounts seamlessly in both gt63 & g63.
import fs from 'node:fs';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { twillPng, perfPng, svgPng, hexLin, V, frame, shift, turn } from './cab_enh.mjs';

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

// ---- 1) Custom procedural textures matching the reference look ----

// Plush diamond-quilted black Nappa leather with crimson-red contrast stitching
async function diamondQuiltPng(n = 512, tiles = 6) {
  const buf = Buffer.alloc(n * n * 3);
  const step = n / tiles;
  const s = Math.SQRT1_2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (((x + y) % step) + step) % step / step;
      const v = (((x - y) % step) + step) % step / step;
      const du = Math.min(u, 1 - u) * 2;
      const dv = Math.min(v, 1 - v) * 2;
      const dEdge = Math.min(du, dv);
      const puff = Math.pow(Math.sin(Math.min(1, dEdge) * Math.PI * 0.5), 0.55);
      const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grain = ((h - Math.floor(h)) - 0.5) * 4.0;
      let r = 13 + puff * 18 + grain;
      let g = 14 + puff * 18 + grain;
      let b = 17 + puff * 20 + grain;
      if (dEdge < 0.09) {
        const c = 0.42 + (dEdge / 0.09) * 0.58;
        r *= c; g *= c; b *= c;
      }
      const alongU = (((x + y) / 10) % 1 + 1) % 1;
      const alongV = (((x - y) / 10) % 1 + 1) % 1;
      const stitchU = du < 0.042 && alongU < 0.56;
      const stitchV = dv < 0.042 && alongV < 0.56;
      if (stitchU || stitchV) {
        r = 165; g = 18; b = 22;
      }
      const i = (y * n + x) * 3;
      buf[i] = Math.max(0, Math.min(255, Math.round(r)));
      buf[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      buf[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
    }
  }
  return sharp(buf, { raw: { width: n, height: n, channels: 3 } }).png().toBuffer();
}

// High-impact AMG Hyperscreen Passenger Display + Wheel Knobs + Console Rotary Rings + Overhead Console
const emiSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-weight="800">
  <defs>
    <radialGradient id="redAura" cx="62%" cy="54%" r="62%">
      <stop offset="0%" stop-color="#e81c24" stop-opacity="0.72"/>
      <stop offset="40%" stop-color="#6e0a10" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#050608" stop-opacity="1"/>
    </radialGradient>
    <linearGradient id="streak1" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#ff1a22" stop-opacity="0"/>
      <stop offset="38%" stop-color="#ff2e32" stop-opacity="0.98"/>
      <stop offset="68%" stop-color="#ff7440" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#ff1a22" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="streak2" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#e4edf6" stop-opacity="0"/>
      <stop offset="50%" stop-color="#f2f6fa" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#e4edf6" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="redArc" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0%" stop-color="#7a0a10"/>
      <stop offset="50%" stop-color="#ff1c24"/>
      <stop offset="100%" stop-color="#ff623a"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="512" fill="#040507"/>

  <!-- [0,0,768,256]: Passenger Hyperscreen Display — rich black glass + crimson laser swooshes + ///AMG -->
  <g transform="translate(0,0)">
    <rect width="768" height="256" fill="#050608"/>
    <rect width="768" height="256" fill="url(#redAura)"/>
    <!-- Sweeping silk-like light ribbons like amg-ref-main.png -->
    <path d="M-20 112 Q240 24 790 92" stroke="url(#streak1)" stroke-width="24" fill="none" opacity="0.65"/>
    <path d="M-20 202 Q310 116 790 66" stroke="url(#streak1)" stroke-width="32" fill="none" opacity="0.72"/>
    <path d="M-20 230 Q350 165 790 130" stroke="url(#streak1)" stroke-width="11" fill="none" opacity="0.92"/>
    <path d="M40 164 Q360 98 760 156" stroke="url(#streak2)" stroke-width="7" fill="none" opacity="0.52"/>
    <path d="M10 220 Q290 210 780 184" stroke="url(#streak1)" stroke-width="14" fill="none" opacity="0.55"/>
    <!-- Dark crisp bezel vignette -->
    <rect x="0" y="0" width="768" height="256" fill="none" stroke="#030406" stroke-width="18"/>
    <!-- Signature ///AMG logo -->
    <g transform="translate(384,132)">
      <path d="M-196 24L-162 -28H-145L-179 24Z" fill="#e8eef4"/>
      <path d="M-170 24L-136 -28H-119L-153 24Z" fill="#ff2c32"/>
      <path d="M-144 24L-110 -28H-93L-127 24Z" fill="#ffffff"/>
      <text x="-76" y="20" font-size="70" fill="#ffffff" letter-spacing="8" font-style="italic">AMG</text>
    </g>
  </g>

  <!-- [768,0,256,256]: Steering Wheel Right Drive-Unit Knob (S+ red glowing ring) -->
  <g transform="translate(896,128)">
    <circle r="118" fill="#08090c"/>
    <circle r="102" fill="#0a0b0f" stroke="url(#redArc)" stroke-width="16"/>
    <circle r="84" fill="#050608" stroke="#3c0b10" stroke-width="3"/>
    <text y="20" font-size="72" fill="#ffffff" text-anchor="middle" font-style="italic">S+</text>
    <text y="64" font-size="20" fill="#ff4838" text-anchor="middle" letter-spacing="3">RACE</text>
  </g>

  <!-- [0,256,256,256]: Steering Wheel Left Drive-Unit Knob (Damper/Exhaust red ring) -->
  <g transform="translate(128,384)">
    <circle r="118" fill="#08090c"/>
    <circle r="102" fill="#0a0b0f" stroke="url(#redArc)" stroke-width="16"/>
    <circle r="84" fill="#050608" stroke="#3c0b10" stroke-width="3"/>
    <line x1="0" y1="-48" x2="0" y2="48" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/>
    <path d="M-24 -26L24 -14L-24 -2L24 10L-24 22" fill="none" stroke="#ff3c30" stroke-width="8" stroke-linejoin="round"/>
    <rect x="-19" y="-56" width="38" height="10" rx="4" fill="#e2e8f0"/>
    <rect x="-19" y="44" width="38" height="10" rx="4" fill="#e2e8f0"/>
  </g>

  <!-- [256,256,256,256]: Console Knurled Rotary Dial Face (red ring + knurl ticks) -->
  <g transform="translate(384,384)">
    <circle r="118" fill="#090a0d"/>
    <circle r="98" fill="#101216" stroke="#ff2028" stroke-width="16"/>
    ${Array.from({length:24},(_,i)=>{const a=i*15*Math.PI/180;return `<line x1="${Math.sin(a)*106}" y1="${-Math.cos(a)*106}" x2="${Math.sin(a)*118}" y2="${-Math.cos(a)*118}" stroke="#d6dce4" stroke-width="3.5"/>`;}).join('')}
    <circle r="66" fill="#07080a" stroke="#3a404a" stroke-width="3"/>
    <circle r="13" fill="#ff2e2c"/>
  </g>

  <!-- [512,256,256,128]: Wheel Capacitive Spoke Icons -->
  <g transform="translate(512,256)">
    <rect width="256" height="128" fill="#060709"/>
    <text x="64" y="48" font-size="22" fill="#e6edf5" text-anchor="middle">SET  +</text>
    <text x="64" y="96" font-size="22" fill="#d8e0e8" text-anchor="middle">RES  −</text>
    <text x="192" y="48" font-size="22" fill="#e6edf5" text-anchor="middle">VOL  ▲</text>
    <text x="192" y="96" font-size="22" fill="#d8e0e8" text-anchor="middle">TEL  ▼</text>
    <line x1="128" y1="16" x2="128" y2="112" stroke="#282d36" stroke-width="3"/>
  </g>

  <!-- [512,384,256,128]: Silver AMG Plaque -->
  <g transform="translate(512,384)">
    <rect width="256" height="128" fill="#5e6670" rx="14"/>
    <rect x="6" y="6" width="244" height="116" rx="10" fill="none" stroke="#5a626c" stroke-width="4"/>
    <text x="128" y="84" font-size="56" fill="#eef2f6" text-anchor="middle" letter-spacing="6" font-style="italic">///AMG</text>
  </g>

  <!-- [768,256,256,256]: Overhead Console Warm Amber Switches -->
  <g transform="translate(768,256)">
    <rect width="256" height="256" fill="#08090c"/>
    <rect x="52" y="136" width="152" height="44" rx="8" fill="#2b1204" stroke="#ff7a28" stroke-width="3"/>
    <text x="128" y="165" font-size="21" fill="#ff9e38" text-anchor="middle">PASS AIRBAG</text>
    <circle cx="52" cy="76" r="14" fill="#ff3c2e"/>
    <text x="52" y="82" font-size="11" fill="#fff" text-anchor="middle">SOS</text>
    <rect x="98" y="62" width="60" height="28" rx="6" fill="#dce6f2"/>
    <circle cx="204" cy="76" r="12" fill="#e8eff8"/>
  </g>
</svg>`;

const spkPng = await perfPng({ base: [58, 62, 68], hole: [9, 10, 12], n: 128, hex: false });
// Rich dark glossy 2x2 diagonal carbon fiber twill (matching amg-ref-main.png!)
const carbPng = await twillPng({ a: 42, b: 11, tint: [0.96, 0.98, 1.0], t: 32, n: 256 });
const quiltPng = await diamondQuiltPng(512, 6);
const emiPng = await svgPng(emiSvg);

const R = (x, y, w, h) => [x / 1024, y / 512, w / 1024, h / 512];

const C = {
  suede: hexLin('#141518'),      // deep black Alcantara/suede
  dashLth: hexLin('#18191d'),    // rich matte black leather dash top
  pillar: hexLin('#22242a'),     // charcoal A-pillar / sun visors
  roof: hexLin('#121316'),       // dark Alcantara roof lining
  carpet: hexLin('#0d0e10'),     // deep black carpet/footwell
  redAcc: hexLin('#dc1820'),     // AMG crimson accent / stitching
  glossBlk: hexLin('#07080a'),   // piano black Hyperscreen glass
  darkMet: hexLin('#383d44'),    // dark gunmetal anodized wheel spokes / dials
  chrome: hexLin('#b4bcc6'),     // brushed chrome star / handles / rims
  rubber: hexLin('#0f1012'),     // pedal rubber grips
};

function createBuilder(lowPoly) {
  const buckets = { cabin: new Map(), wheel: new Map() };
  const s = lowPoly ? 0.65 : 1.0;
  const seg = (n, min = 4) => Math.max(min, Math.round(n * s));

  function add(geometry, { k = 'soft', c = null, M = null, node = 'cabin', uvFn = null, rect = null } = {}) {
    const map = buckets[node];
    let b = map.get(k);
    if (!b) map.set(k, b = { pos: [], nor: [], col: [], uv: [], ix: [] });
    let g = geometry.index ? geometry.clone() : mergeVertices(geometry.clone());
    if (M) g.applyMatrix4(M);
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
    const col = c || (/^(tex_|emi_|amb)/.test(k) ? [1, 1, 1] : C.suede);
    const off = b.pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      b.pos.push(x, y, z);
      b.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      b.col.push(col[0], col[1], col[2], 1);
      let u = 0, v = 0;
      if (uvFn) [u, v] = uvFn(x, y, z);
      else if (UV) {
        if (rect) {
          u = rect[0] + UV.getX(i) * rect[2];
          v = rect[1] + (1 - UV.getY(i)) * rect[3];
        } else { u = UV.getX(i); v = 1 - UV.getY(i); }
      }
      b.uv.push(u, v);
    }
    const ia = g.index.array;
    for (let i = 0; i < ia.length; i++) b.ix.push(off + ia[i]);
  }

  const rbox = (w, h, d, r = 0.004, sv = 2) => new RoundedBoxGeometry(w, h, d, lowPoly ? 1 : sv, r);
  const cyl = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, seg(n, 8)).rotateX(Math.PI / 2);
  const tor = (r, t, rs = 8, ts = 32, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, seg(rs, 4), seg(ts, 12), arc);
  const plane = (w, h, sw = 1, sh = 1) => new THREE.PlaneGeometry(w, h, sw, sh);
  const disc = (r, n = 28) => new THREE.CircleGeometry(r, seg(n, 10));
  const tube = (pts, r, rs = 6, ts = 24, closed = false) => {
    const vpts = pts.map(p => p.isVector3 ? p.clone() : V(p));
    const curve = vpts.length === 2 ? new THREE.LineCurve3(vpts[0], vpts[1]) : new THREE.CatmullRomCurve3(vpts, closed, 'catmullrom', 0.45);
    return new THREE.TubeGeometry(curve, seg(ts, 6), r, seg(rs, 4), closed);
  };
  const stitch = (pts, col = C.redAcc, dash = 0.008, gap = 0.004, r = 0.001) => {
    const vpts = pts.map(p => p.isVector3 ? p.clone() : V(p));
    const curve = new THREE.CatmullRomCurve3(vpts, false, 'catmullrom', 0.4);
    const len = curve.getLength(), step = dash + gap;
    const count = Math.max(2, Math.floor(len / step));
    for (let i = 0; i < count; i++) {
      if (lowPoly && i % 2) continue;
      const t0 = i * step / len, t1 = Math.min(1, (i * step + dash) / len);
      if (t1 <= t0) continue;
      add(tube([curve.getPointAt(t0), curve.getPointAt(t1)], r, 4, 2), { k: 'soft', c: col });
    }
  };
  return { buckets, add, rbox, cyl, tor, plane, disc, tube, stitch, seg, lowPoly };
}

async function buildGt63XX(lowPoly) {
  const B = createBuilder(lowPoly);
  const { add, rbox, cyl, tor, plane, disc, tube, stitch } = B;

  // Exact gt63 frame: eye=(0,0,0), nose=+z, driver left=+x, passenger right=-x
  const CX = -0.355;
  const WC = [-0.0007, -0.2562, 0.4858];
  const WT = 0.2998;
  const WR = 0.192;

  // =========================================================================
  // A. WIDE GLOSSY HYPERSCREEN PANEL (FIXED DEPTH: front face z=0.692, ALL screens & vents sit in FRONT!)
  // =========================================================================
  const hsY = -0.194;
  // Glass front surface plane sits at z = 0.694 (tilted slightly back toward roof: normal [0, 0.08, -1])
  const hsGlassZ = 0.696;
  const hsN = [0, 0.06, -0.998];
  const hsBackM = frame(V(CX, hsY, hsGlassZ + 0.022), hsN);

  // Main wide rounded piano-black Hyperscreen housing (sits strictly BEHIND z=0.696!)
  add(rbox(1.36, 0.172, 0.036, 0.018, 3), { M: hsBackM, k: 'gloss', c: C.glossBlk });
  // Outer rounded pill endcaps framing the two turbine air vents
  for (const s of [1, -1]) {
    add(cyl(0.086, 0.036, 28), { M: shift(hsBackM, s * 0.635, 0, 0), k: 'gloss', c: C.glossBlk });
  }
  // Thin brushed chrome upper crown moulding framing the Hyperscreen brow
  add(rbox(1.30, 0.0045, 0.008, 0.002, 1), { M: frame(V(CX, hsY + 0.085, hsGlassZ - 0.001), hsN), k: 'metal', c: C.chrome });

  // **Continuous glowing RED ambient light bar hugging underneath the Hyperscreen (`amb`)!**
  const hsAmbPts = [
    V(0.33, -0.278, 0.684), V(0.18, -0.283, 0.686), V(0.0, -0.284, 0.686),
    V(-0.20, -0.284, 0.686), V(-0.355, -0.283, 0.686), V(-0.56, -0.284, 0.686),
    V(-0.78, -0.284, 0.686), V(-1.03, -0.278, 0.684),
  ];
  add(tube(hsAmbPts, lowPoly ? 0.004 : 0.0034, 6, 36), { k: 'amb' });

  // **PASSENGER ///AMG DISPLAY (`emi_amg`)** — clearly visible in FRONT of glass at z=0.691!
  {
    const pM = frame(V(-0.745, hsY, hsGlassZ - 0.004), hsN);
    add(plane(0.365, 0.132), { M: pM, k: 'emi_amg', rect: R(0, 0, 768, 256) });
    // Sleek dark border frame flush behind
    add(rbox(0.376, 0.142, 0.004, 0.005, 1), { M: shift(pM, 0, 0, -0.003), k: 'gloss', c: hexLin('#050608') });
  }

  // **OUTER LEFT & RIGHT ROUND AMG TURBINE AIR VENTS** — clearly in FRONT of Hyperscreen ends!
  for (const s of [1, -1]) {
    const vx = s > 0 ? 0.278 : -0.988;
    const vm = frame(V(vx, hsY, hsGlassZ - 0.008), [s * -0.14, 0.06, -0.988]);
    // Deep black turbine cavity
    add(disc(0.052, 24), { M: shift(vm, 0, 0, -0.004), k: 'gloss', c: hexLin('#020305') });
    // Brushed chrome outer bezel ring
    add(tor(0.055, 0.0068, 8, 28), { M: shift(vm, 0, 0, 0.004), k: 'metal', c: C.chrome });
    // Inner dark gunmetal step ring
    add(tor(0.045, 0.0038, 6, 24), { M: shift(vm, 0, 0, 0.003), k: 'metal', c: C.darkMet });
    // SIGNATURE glowing RED turbine light ring (`amb`!)
    add(tor(0.041, lowPoly ? 0.004 : 0.0034, 6, 28), { M: shift(vm, 0, 0, 0.005), k: 'amb' });
    // 8 radial AMG turbine jet blades
    const nb = lowPoly ? 6 : 8;
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * Math.PI * 2;
      const bm = turn(vm, [0, 0, 1], a);
      add(rbox(0.036, 0.0028, 0.010, 0.0006, 1), { M: shift(bm, 0.022, 0, 0.001), k: 'metal', c: C.chrome });
    }
    // Center chrome turbine spinner cap + inner red glow ring
    add(cyl(0.0125, 0.010, 16, 0.0065), { M: shift(vm, 0, 0, 0.004), k: 'metal', c: C.chrome });
    add(tor(0.0135, 0.0020, 5, 16), { M: shift(vm, 0, 0, 0.007), k: 'amb' });
  }

  // Thin center air vent slot tucked cleanly beneath center Hyperscreen + subtle red glow
  {
    const vm = frame(V(CX, -0.312, 0.678), [0, 0.16, -0.987]);
    add(rbox(0.36, 0.022, 0.022, 0.007, 1), { M: vm, k: 'gloss', c: C.glossBlk });
    add(rbox(0.34, 0.004, 0.006, 0.001, 1), { M: shift(vm, 0, 0, 0.010), k: 'metal', c: C.chrome });
    add(tube([V(CX + 0.16, -0.326, 0.670), V(CX - 0.16, -0.326, 0.670)], 0.0024, 5, 16), { k: 'amb' });
  }

  // =========================================================================
  // B. BLACK LEATHER DASH TOP + RED STITCHING + LOWER DASH / FOOTWELLS / PEDALS
  // =========================================================================
  add(rbox(1.46, 0.25, 0.056, 0.022, 2), { M: frame(V(CX, -0.118, 0.805), [0, 0.96, -0.28]), k: 'soft', c: C.dashLth });
  // Lower dash bolsters flanking the center console
  add(rbox(0.48, 0.30, 0.16, 0.018, 1), { M: frame(V(0.08, -0.43, 0.76), [0, -0.2, -0.98]), k: 'soft', c: C.dashLth });
  add(rbox(0.56, 0.30, 0.18, 0.020, 1), { M: frame(V(-0.82, -0.43, 0.76), [0, -0.2, -0.98]), k: 'soft', c: C.dashLth });
  // Red contrast stitching along upper dash leading brow!
  stitch([V(0.34, -0.104, 0.728), V(0.05, -0.101, 0.724), V(-0.355, -0.100, 0.722), V(-0.74, -0.101, 0.724), V(-1.04, -0.104, 0.728)], C.redAcc, 0.009, 0.005, 0.0012);
  // Subtle passenger glovebox seam stitch
  stitch([V(-0.56, -0.35, 0.678), V(-0.78, -0.35, 0.678), V(-0.98, -0.355, 0.675)], C.redAcc, 0.008, 0.004, 0.001);

  // Dark firewall, floor pan, carpet
  add(plane(1.66, 0.80), { M: frame(V(CX, -0.48, 0.92), [0, 0, -1]), k: 'soft', c: C.carpet });
  add(plane(1.66, 1.48), { M: frame(V(CX, -0.74, 0.25), [0, 1, 0], [0, 0, 1]), k: 'soft', c: C.carpet });
  // Side kick panels closing lower front corners cleanly
  for (const s of [1, -1]) {
    add(plane(0.65, 0.55), { M: frame(V(s > 0 ? 0.38 : -1.09, -0.48, 0.74), [-s, 0, 0]), k: 'soft', c: C.carpet });
  }
  // **Red footwell ambient bars (`amb2`)** tucked under both dash overhangs!
  add(tube([V(0.22, -0.565, 0.72), V(-0.14, -0.565, 0.72)], 0.0042, 5, 10), { k: 'amb' });
  add(tube([V(-0.58, -0.565, 0.72), V(-0.96, -0.565, 0.72)], 0.0042, 5, 10), { k: 'amb' });

  // AMG brushed stainless sports pedals with dark rubber grip studs
  for (const [px, pw, ph, tilt] of [[-0.085, 0.036, 0.11, -0.42], [0.025, 0.070, 0.068, -0.32], [0.135, 0.052, 0.105, -0.50]]) {
    const pM = turn(frame(V(px, -0.635, 0.855), [0, 0.38, -0.92]), [1, 0, 0], tilt);
    add(rbox(pw, ph, 0.006, 0.002, 1), { M: pM, k: 'metal', c: C.chrome });
    const rows = px === 0.025 ? 3 : 4;
    for (let r = 0; r < rows; r++) {
      const ry = -ph * 0.3 + (r * ph * 0.6) / (rows - 1);
      add(rbox(pw * 0.72, 0.0055, 0.003, 0.001, 1), { M: shift(pM, 0, ry, 0.0045), k: 'soft', c: C.rubber });
    }
  }

  // =========================================================================
  // C. CARBON-FIBER SLOPING CENTER CONSOLE + 3 ROTARY DIALS + 2 CUPHOLDERS + AMG PLATE
  // =========================================================================
  const conSlope = frame(V(CX, -0.468, 0.445), [0, 0.90, -0.435]);
  add(rbox(0.31, 0.56, 0.24, 0.026, 2), { M: shift(conSlope, 0, -0.02, -0.12), k: 'soft', c: C.suede });
  // Glossy dark 2x2 diagonal Carbon-Fiber deck plate
  add(rbox(0.28, 0.50, 0.016, 0.008, 2), {
    M: shift(conSlope, 0, 0.01, -0.004),
    k: 'tex_carb',
    uvFn: (x, y, z) => [x * 26, (y + z) * 26],
  });
  for (const s of [-1, 1]) {
    add(rbox(0.005, 0.48, 0.008, 0.002, 1), { M: shift(conSlope, s * 0.140, 0.01, 0.004), k: 'metal', c: C.chrome });
    // Glowing under-console ambient rails (`amb2`!)
    const railPts = [
      V(CX + s * 0.162, -0.60, 0.18), V(CX + s * 0.162, -0.53, 0.34),
      V(CX + s * 0.162, -0.44, 0.52), V(CX + s * 0.162, -0.35, 0.65),
    ];
    add(tube(railPts, 0.0032, 5, 16), { k: 'amb' });
  }
  // Recessed dual wireless charger tray at top of console
  {
    const wcM = shift(conSlope, 0, 0.175, 0.004);
    add(rbox(0.21, 0.105, 0.010, 0.006, 1), { M: wcM, k: 'soft', c: hexLin('#111215') });
    add(rbox(0.004, 0.09, 0.006, 0.001, 1), { M: shift(wcM, 0, 0, 0.005), k: 'metal', c: C.darkMet });
  }

  // **LEFT SIDE OF CONSOLE**: 3 crisp round chrome/red rotary control dials!
  for (let i = 0; i < 3; i++) {
    const dy = 0.058 - i * 0.072;
    const dm = shift(conSlope, -0.072, dy, 0.015);
    add(cyl(0.026, 0.022, 22), { M: dm, k: 'metal', c: C.darkMet });
    add(tor(0.0245, 0.0034, 6, 22), { M: shift(dm, 0, 0, 0.011), k: 'metal', c: C.chrome });
    add(disc(0.022, 22), { M: shift(dm, 0, 0, 0.0125), k: 'emi_amg', rect: R(256, 256, 256, 256) });
  }

  // **RIGHT SIDE OF CONSOLE**: 2 deep recessed round cup holders with chrome rims & glowing red rings!
  for (let i = 0; i < 2; i++) {
    const cy = 0.032 - i * 0.098;
    const cm = shift(conSlope, 0.068, cy, 0.008);
    add(disc(0.039, 24), { M: shift(cm, 0, 0, -0.014), k: 'gloss', c: hexLin('#020304') });
    add(cyl(0.041, 0.026, 24), { M: shift(cm, 0, 0, -0.008), k: 'gloss', c: hexLin('#040507') });
    add(tor(0.0415, 0.0032, 6, 28), { M: shift(cm, 0, 0, 0.003), k: 'metal', c: C.chrome });
    add(tor(0.0365, lowPoly ? 0.0036 : 0.0032, 6, 28), { M: shift(cm, 0, 0, 0.0032), k: 'amb' });
  }

  // **Silver `///AMG` Plaque** below dials & cupholders
  {
    const pm = shift(conSlope, 0, -0.145, 0.0075);
    add(rbox(0.076, 0.036, 0.003, 0.002, 1), { M: shift(pm, 0, 0, -0.001), k: 'metal', c: C.chrome });
    add(plane(0.070, 0.032), { M: shift(pm, 0, 0, 0.0012), k: 'emi_amg', rect: R(512, 384, 256, 128) });
  }

  // Split black leather center armrest with red seam stitching
  {
    const arM = frame(V(CX, -0.56, 0.08), [0, 1, 0], [0, 0, 1]);
    add(rbox(0.28, 0.34, 0.08, 0.026, 2), { M: arM, k: 'soft', c: C.suede });
    add(rbox(0.003, 0.30, 0.006, 0.001, 1), { M: shift(arM, 0, 0, 0.042), k: 'gloss', c: C.glossBlk });
    stitch([V(CX + 0.12, -0.517, 0.22), V(CX + 0.12, -0.517, -0.06)], C.redAcc, 0.008, 0.004, 0.001);
    stitch([V(CX - 0.12, -0.517, 0.22), V(CX - 0.12, -0.517, -0.06)], C.redAcc, 0.008, 0.004, 0.001);
  }

  // =========================================================================
  // D. BLACK DIAMOND-QUILTED DOOR PANELS + RED LIGHT LINES + CHROME HANDLE + SPEAKER
  // =========================================================================
  for (const s of [1, -1]) {
    const dx = s > 0 ? 0.362 : -1.072;
    const dm = frame(V(dx, -0.35, 0.34), [-s, 0, 0]);
    // Outer leather door card shell
    add(rbox(0.94, 0.56, 0.045, 0.018, 1), { M: shift(dm, 0, -0.05, -0.026), k: 'soft', c: C.dashLth });
    // **Black Diamond-Quilted Leather with Red Stitching (`tex_quilt`)**
    add(plane(0.78, 0.25), {
      M: shift(dm, 0, 0.02, 0.002),
      k: 'tex_quilt',
      uvFn: (x, y, z) => [z * 3.0, y * 3.0],
    });
    // **Upper RED Ambient Light Line (`amb`)** sweeping along door shoulder!
    const upPts = [V(dx - s * 0.006, -0.175, -0.06), V(dx - s * 0.006, -0.190, 0.28), V(dx - s * 0.006, -0.218, 0.58), V(dx - s * 0.006, -0.245, 0.69)];
    add(tube(upPts, lowPoly ? 0.0038 : 0.0032, 6, 20), { k: 'amb' });
    // **Lower RED Pocket Glow (`amb2`)** under carbon armrest
    add(tube([V(dx - s * 0.012, -0.455, 0.06), V(dx - s * 0.012, -0.455, 0.50)], 0.003, 5, 14), { k: 'amb' });

    // Sculpted **Glossy Carbon-Fiber Door Armrest / Grab Bridge** (`tex_carb`)
    const am = turn(shift(dm, s * 0.02, -0.088, 0.038), [0, 0, 1], s * -0.08);
    add(rbox(0.46, 0.048, 0.072, 0.014, 2), { M: am, k: 'tex_carb', uvFn: (x, y, z) => [z * 32, (x + y) * 32] });
    // Chrome window switch strip
    add(rbox(0.11, 0.005, 0.032, 0.002, 1), { M: shift(am, -s * 0.04, 0.025, 0.0), k: 'metal', c: C.chrome });

    // Curved **Chrome Door Handle** (`metal`)
    const hm = shift(dm, -s * 0.06, 0.048, 0.014);
    add(tor(0.030, 0.006, 6, 16, Math.PI * 1.1), { M: turn(hm, [0, 0, 1], Math.PI * 0.72), k: 'metal', c: C.chrome });
    add(cyl(0.010, 0.012, 12), { M: shift(hm, 0, 0.008, -0.006), k: 'metal', c: C.chrome });

    // **Perforated Metal Speaker Grille** — placed visibly on the forward door triangle just under the Hyperscreen!
    const sm = shift(dm, s * 0.23, -0.035, 0.008);
    add(rbox(0.145, 0.105, 0.008, 0.016, 1), { M: shift(sm, 0, 0, -0.002), k: 'metal', c: C.chrome });
    add(plane(0.135, 0.095), { M: shift(sm, 0, 0, 0.003), k: 'tex_spk', uvFn: (x, y, z) => [z * 62, y * 62] });
  }

  // =========================================================================
  // E. BLACK SUEDE SPORT SEATS WITH RED ACCENTS
  // =========================================================================
  for (const sx of [0.0, -0.71]) {
    const sm = frame(V(sx, -0.62, 0.08), [0, 1, 0], [0, 0, 1]);
    add(rbox(0.32, 0.44, 0.08, 0.028, 2), { M: sm, k: 'soft', c: C.suede });
    for (const bs of [-1, 1]) {
      add(rbox(0.085, 0.44, 0.115, 0.030, 2), { M: shift(sm, bs * 0.195, 0, 0.025), k: 'soft', c: C.dashLth });
      add(rbox(0.022, 0.34, 0.068, 0.008, 1), { M: shift(sm, bs * 0.165, 0.02, 0.055), k: 'soft', c: C.redAcc });
    }
    add(rbox(0.46, 0.09, 0.62, 0.030, 1), { M: frame(V(sx, -0.26, -0.26), [0, -0.22, 0.97]), k: 'soft', c: C.suede });
  }

  // =========================================================================
  // F. DARK ROOF LINING + A-PILLARS + OVERHEAD CONSOLE + SUN VISORS
  // =========================================================================
  add(plane(1.48, 0.95), { M: frame(V(CX, 0.285, 0.18), [0, -1, 0], [0, 0, 1]), k: 'soft', c: C.roof });
  for (const s of [1, -1]) {
    const px = s > 0 ? 0.38 : -1.09;
    add(tube([V(px, -0.10, 0.72), V(px - s * 0.05, 0.12, 0.44), V(px - s * 0.09, 0.275, 0.26)], 0.038, 8, 12), { k: 'soft', c: C.pillar });
  }
  for (const sx of [0.02, -0.72]) {
    add(rbox(0.38, 0.14, 0.014, 0.006, 1), { M: frame(V(sx, 0.265, 0.28), [0, -0.82, -0.57]), k: 'soft', c: C.pillar });
  }
  {
    const om = frame(V(CX, 0.258, 0.295), [0, -0.88, -0.47]);
    add(rbox(0.19, 0.15, 0.036, 0.014, 2), { M: om, k: 'gloss', c: C.glossBlk });
    add(plane(0.12, 0.095), { M: shift(om, 0, 0, 0.019), k: 'emi_amg', rect: R(768, 256, 256, 256) });
  }
  add(rbox(0.282, 0.068, 0.028, 0.012, 1), { M: frame(V(CX, 0.112, 0.258), [0, 0, -1]), k: 'gloss', c: C.glossBlk });
  add(cyl(0.011, 0.14, 10), { M: frame(V(CX, 0.185, 0.29), [0, 0.86, 0.51]), k: 'gloss', c: C.glossBlk });

  // =========================================================================
  // G. FLAT-BOTTOM AMG PERFORMANCE STEERING WHEEL (node: 'wheel')
  // Left/right orientation fixed to match amg-ref-wheel.png!
  // In wM: +x = driver's RIGHT (world -x), -x = driver's LEFT (world +x)!
  // =========================================================================
  const wM = frame(V(WC), [0, Math.sin(WT), -Math.cos(WT)]);
  const wAdd = (g, o) => add(g, { ...o, node: 'wheel' });

  const arcSub = (start, end, step) => {
    const pts = [];
    for (let i = 0; i <= step; i++) {
      const a = start + (end - start) * (i / step);
      let rx = Math.cos(a) * WR, ry = Math.sin(a) * (WR * 0.96);
      if (ry < -WR * 0.77) ry = -WR * 0.77;
      if (ry > WR * 0.89) ry = WR * 0.89;
      pts.push(V(rx, ry, 0).applyMatrix4(wM));
    }
    return pts;
  };
  // Thick black Alcantara/suede left & right grips
  wAdd(tube(arcSub(-0.82, 0.92, 12), 0.0205, 10, 14), { k: 'soft', c: C.suede });
  wAdd(tube(arcSub(Math.PI - 0.92, Math.PI + 0.82, 12), 0.0205, 10, 14), { k: 'soft', c: C.suede });
  // Glossy dark 2x2 Carbon-Fiber top & bottom flat arches
  wAdd(tube(arcSub(0.88, Math.PI - 0.88, 12), 0.019, 10, 14), { k: 'tex_carb', uvFn: (x, y, z) => [x * 36, (y + z) * 36] });
  wAdd(tube(arcSub(Math.PI + 0.78, Math.PI * 2 - 0.78, 12), 0.019, 10, 14), { k: 'tex_carb', uvFn: (x, y, z) => [x * 36, (y + z) * 36] });
  // Red 12 o'clock centering ring
  wAdd(tor(0.020, 0.0022, 6, 16), { M: turn(shift(wM, 0, WR * 0.89, 0), [0, 1, 0], Math.PI / 2), k: 'soft', c: C.redAcc });

  // Round sculpted black airbag center hub + brushed chrome ring + crisp 3D Mercedes three-pointed star
  wAdd(cyl(0.068, 0.056, 26, 0.060), { M: shift(wM, 0, 0, -0.018), k: 'soft', c: C.suede });
  wAdd(tor(0.032, 0.0028, 6, 24), { M: shift(wM, 0, 0, 0.012), k: 'metal', c: C.chrome });
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + i * (Math.PI * 2 / 3);
    const sm = turn(shift(wM, 0, 0, 0.0125), [0, 0, 1], a);
    wAdd(rbox(0.029, 0.0055, 0.004, 0.001, 1), { M: shift(sm, 0.0145, 0, 0), k: 'metal', c: C.chrome });
  }
  wAdd(cyl(0.006, 0.005, 12), { M: shift(wM, 0, 0, 0.0125), k: 'metal', c: C.chrome });

  // **TWO PAIRS OF DOUBLE HORIZONTAL SPOKES** — SET/RES on driver's LEFT (-x), VOL/TEL on driver's RIGHT (+x)!
  for (const s of [1, -1]) {
    for (const dy of [0.022, -0.020]) {
      const spM = turn(shift(wM, s * 0.112, dy, -0.004), [0, 0, 1], s * (dy > 0 ? 0.06 : -0.10));
      wAdd(rbox(0.116, 0.022, 0.018, 0.005, 1), { M: spM, k: 'metal', c: C.darkMet });
      wAdd(rbox(0.108, 0.016, 0.006, 0.003, 1), { M: shift(spM, 0, 0, 0.008), k: 'gloss', c: C.glossBlk });
    }
    const im = shift(wM, s * 0.116, 0.001, 0.0085);
    // s < 0 = driver's LEFT (SET/RES), s > 0 = driver's RIGHT (VOL/TEL)
    wAdd(plane(0.056, 0.044), { M: im, k: 'emi_amg', rect: s < 0 ? R(512, 256, 128, 128) : R(640, 256, 128, 128) });
  }

  // **LOWER SPLIT DOUBLE-BAR SPOKE** in brushed titanium + `///AMG` badge
  for (const s of [-1, 1]) {
    const bm = turn(shift(wM, s * 0.028, -0.105, -0.006), [0, 0, 1], s * -0.16);
    wAdd(rbox(0.024, 0.115, 0.016, 0.004, 1), { M: bm, k: 'metal', c: C.chrome });
  }
  wAdd(rbox(0.088, 0.020, 0.014, 0.004, 1), { M: shift(wM, 0, -0.132, -0.005), k: 'metal', c: C.darkMet });
  wAdd(plane(0.048, 0.016), { M: shift(wM, 0, -0.132, 0.003), k: 'emi_amg', rect: R(512, 384, 256, 128) });

  // **TWO ROUND RED-RINGED AMG DRIVE UNIT KNOBS** — Damper on LEFT (-x), S+ RACE on RIGHT (+x)!
  for (const s of [1, -1]) {
    const km = shift(wM, s * 0.078, -0.068, 0.006);
    wAdd(cyl(0.009, 0.032, 12), { M: shift(turn(km, [0, 1, 0], s * 0.5), 0, 0.01, -0.018), k: 'metal', c: C.darkMet });
    wAdd(cyl(0.0225, 0.024, 22), { M: km, k: 'gloss', c: C.glossBlk });
    wAdd(tor(0.022, 0.0024, 6, 22), { M: shift(km, 0, 0, 0.012), k: 'metal', c: C.darkMet });
    wAdd(disc(0.0205, 22), {
      M: shift(km, 0, 0, 0.0125),
      k: 'emi_amg',
      rect: s < 0 ? R(0, 256, 256, 256) : R(768, 0, 256, 256),
    });
  }

  // **LONG SCULPTED DARK-METAL SHIFT PADDLES** behind the spokes
  for (const s of [1, -1]) {
    const pdM = turn(shift(wM, s * 0.122, 0.018, -0.038), [0, 0, 1], s * -0.10);
    wAdd(rbox(0.028, 0.145, 0.006, 0.003, 1), { M: pdM, k: 'metal', c: C.chrome });
    wAdd(rbox(0.018, 0.006, 0.007, 0.001, 1), { M: shift(pdM, 0, 0.054, 0.001), k: 'soft', c: C.redAcc });
  }

  // ---- 4) Export GLTF document ----
  const doc = new Document();
  const buf = doc.createBuffer();
  const scene = doc.createScene();
  doc.createExtension(EXTMeshoptCompression).setRequired(true);

  const mats = new Map();
  const texs = new Map();
  const getTex = (key, png) => {
    let t = texs.get(key);
    if (!t) { t = doc.createTexture(key).setImage(png).setMimeType('image/png'); texs.set(key, t); }
    return t;
  };
  const getMat = k => {
    let m = mats.get(k);
    if (m) return m;
    m = doc.createMaterial(k).setDoubleSided(true);
    if (k === 'amb') m.setMetallicFactor(0).setRoughnessFactor(0.12).setBaseColorFactor([1, 0.12, 0.16, 1]).setExtras({ amb: 1 });
    else if (k === 'amb2') m.setMetallicFactor(0).setRoughnessFactor(0.18).setBaseColorFactor([0.85, 0.08, 0.12, 1]).setExtras({ amb: 2 });
    else if (k === 'metal') m.setMetallicFactor(0.92).setRoughnessFactor(0.28);
    else if (k === 'gloss') m.setMetallicFactor(0.06).setRoughnessFactor(0.16);
    else if (k === 'soft') m.setMetallicFactor(0).setRoughnessFactor(0.84);
    else if (k === 'tex_carb') m.setBaseColorTexture(getTex('amg_carb', carbPng)).setRoughnessFactor(0.20).setMetallicFactor(0.18);
    else if (k === 'tex_quilt') m.setBaseColorTexture(getTex('amg_quilt', quiltPng)).setRoughnessFactor(0.62).setMetallicFactor(0.02);
    else if (k === 'tex_spk') m.setBaseColorTexture(getTex('amg_spk', spkPng)).setRoughnessFactor(0.30).setMetallicFactor(0.72);
    else if (k === 'emi_amg') m.setBaseColorTexture(getTex('amg_emi', emiPng)).setRoughnessFactor(0.25).setMetallicFactor(0);
    else if (k === 'scr') m.setMetallicFactor(1).setRoughnessFactor(1);
    mats.set(k, m);
    return m;
  };
  const acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
  let totalTris = 0;
  const matTotals = {};

  for (const [nodeName, map] of Object.entries(B.buckets)) {
    const origin = nodeName === 'wheel' ? WC : [0, 0, 0];
    const ex = nodeName === 'wheel' ? { c: WC, tilt: WT, r: WR } : {};
    const nd = doc.createNode(nodeName).setTranslation(origin).setExtras(ex);
    const mesh = doc.createMesh(nodeName);
    nd.setMesh(mesh);
    scene.addChild(nd);
    for (const [mn, b] of map) {
      const nv = b.pos.length / 3;
      const P = new Float32Array(nv * 3);
      for (let i = 0; i < nv; i++) {
        P[i * 3] = b.pos[i * 3] - origin[0];
        P[i * 3 + 1] = b.pos[i * 3 + 1] - origin[1];
        P[i * 3 + 2] = b.pos[i * 3 + 2] - origin[2];
      }
      const ix = nv < 65535 ? new Uint16Array(b.ix) : new Uint32Array(b.ix);
      const pr = doc.createPrimitive()
        .setIndices(acc('SCALAR', ix))
        .setAttribute('POSITION', acc('VEC3', P))
        .setAttribute('NORMAL', acc('VEC3', new Float32Array(b.nor)))
        .setAttribute('COLOR_0', acc('VEC4', new Float32Array(b.col)))
        .setMaterial(getMat(mn));
      if (/^(tex_|emi_)/.test(mn)) pr.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(b.uv)));
      mesh.addPrimitive(pr);
      const t = ix.length / 3;
      totalTris += t;
      matTotals[mn] = (matTotals[mn] || 0) + t;
    }
  }

  function addQuadNode(name, center, nDir, w, h) {
    const qM = frame(V(center), nDir);
    const hw = w / 2, hh = h / 2;
    const pts = [
      V(-hw, -hh, 0).applyMatrix4(qM),
      V(hw, -hh, 0).applyMatrix4(qM),
      V(hw, hh, 0).applyMatrix4(qM),
      V(-hw, hh, 0).applyMatrix4(qM),
    ];
    const P = new Float32Array(pts.flatMap(p => [p.x - center[0], p.y - center[1], p.z - center[2]]));
    const N = new Float32Array(4 * 3);
    const nn = V(nDir).normalize();
    for (let i = 0; i < 4; i++) N.set([nn.x, nn.y, nn.z], i * 3);
    // Notice UVs: in qM facing -z, local -x is driver's LEFT (+world x), local +x is driver's RIGHT (-world x)!
    // So u=0 at local -x (LEFT), u=1 at local +x (RIGHT); v=0 at top (+hh), v=1 at bottom (-hh)!
    const UV = new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]);
    const IX = new Uint16Array([0, 1, 2, 0, 2, 3]);
    const pr = doc.createPrimitive()
      .setIndices(acc('SCALAR', IX))
      .setAttribute('POSITION', acc('VEC3', P))
      .setAttribute('NORMAL', acc('VEC3', N))
      .setAttribute('TEXCOORD_0', acc('VEC2', UV))
      .setMaterial(getMat('scr'));
    scene.addChild(doc.createNode(name).setTranslation(center).setExtras({ w, h }).setMesh(doc.createMesh(name).addPrimitive(pr)));
    totalTris += 2;
    matTotals.scr = (matTotals.scr || 0) + 2;
  }

  // **ALL SCREENS IN FRONT OF Hyperscreen glass (`z = 0.692` < `0.696`)!**
  addQuadNode('scr_cluster', [0.004, -0.194, 0.691], hsN, 0.33, 0.122);
  addQuadNode('scr_map', [-0.355, -0.194, 0.691], hsN, 0.35, 0.144);
  // Mirrors (preserving exact original gt63 coordinates for car body match!)
  addQuadNode('mir_c', [-0.355, 0.112, 0.243], [0, 0, -1], 0.267, 0.055);
  addQuadNode('mir_l', [0.562, -0.107, 0.603], [-0.42, 0.05, -0.91], 0.206, 0.155);
  addQuadNode('mir_r', [-1.272, -0.107, 0.603], [0.42, 0.05, -0.91], 0.206, 0.155);

  await doc.transform(
    dedup(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: lowPoly ? [512, 512] : [1024, 1024],
      quality: lowPoly ? 74 : 84,
    }),
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
      quantizePosition: 14,
      quantizeNormal: 10,
      quantizeColor: 8,
      quantizeTexcoord: 12,
    })
  );

  const outPath = `/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad/h-B2/out/gt63${lowPoly ? '_m' : ''}.glb`;
  await io.write(outPath, doc);
  const bytes = fs.statSync(outPath).size;
  console.log(`OK gt63_xx_v2${lowPoly ? '_m' : ''}: ${(bytes / 1024).toFixed(1)} KB, ${totalTris} tris, ${doc.getRoot().listMaterials().length} mats`);
  console.log('   mats:', JSON.stringify(matTotals));
}

await buildGt63XX(false);
await buildGt63XX(true);
