// Upgrade script for cabins: m4c (m4c, x5m), f80 (m3, m3c), a7b (rs6).
// Preserves node names, extras, eye at (0,0,0), nose +Z, left +X, right -X.
// Produces both laptop (.glb) and phone (_m.glb) meshopt-compressed files.
import path from 'path';
import {
  THREE, V, openCabin, saveCabin, makeTwillPNG, svgToWebp, regradeImage,
  fitSweep, frameOn, shiftM, rotM, boxG, cylG, ringG, planeG, discG, tubeG, shapeG,
} from './cab_kit.mjs';

const REPO = '/Users/dap711/.t3/scratch/2026-12-23-build-a-gta-6-type-783cc5ca';
const S = '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';
const ORIG_DIR = process.env.CAB_ORIG || path.join(S, 'h-B1/orig');
const OUT_DIR = process.env.CAB_OUT || path.join(S, 'h-B1/out');

// Planar UV helpers for 2x2 diagonal carbon twill
const uvXY = (s = 58) => (x, y, z) => [x * s + z * s * 0.55, y * s];
const uvXZ = (s = 58) => (x, y, z) => [x * s, z * s + y * s * 0.55];
const uvZY = (s = 58) => (x, y, z) => [z * s, y * s];

// =========================================================================
// SVG badge/button texture atlases (rendered at 512px via sharp -> crisp & tiny)
// =========================================================================
const makeBmwAtlasSVG = (model = 'M3') => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-weight="800">
  <rect width="512" height="256" fill="#060709"/>
  <!-- M badge + model (0..256, 0..128) -->
  <g transform="translate(8,8)">
    <rect width="240" height="112" rx="10" fill="#0b0d10" stroke="#2a2f36" stroke-width="3"/>
    <path d="M22 92L48 20H70L44 92Z" fill="#2bd4ff"/>
    <path d="M46 92L72 20H94L68 92Z" fill="#1e42b0"/>
    <path d="M70 92L96 20H118L92 92Z" fill="#e2252b"/>
    <text x="166" y="79" font-size="68" fill="#eef3f8" text-anchor="middle" font-style="italic">${model}</text>
  </g>
  <!-- Red M1 button (256..384, 0..128) -->
  <g transform="translate(256,0)">
    <rect x="6" y="6" width="116" height="116" rx="18" fill="#b80f18"/>
    <text x="64" y="82" font-size="56" fill="#fff" text-anchor="middle">M1</text>
  </g>
  <!-- Red M2 button (384..512, 0..128) -->
  <g transform="translate(384,0)">
    <rect x="6" y="6" width="116" height="116" rx="18" fill="#b80f18"/>
    <text x="64" y="82" font-size="56" fill="#fff" text-anchor="middle">M2</text>
  </g>
  <!-- START/STOP red button (0..128, 128..256) -->
  <g transform="translate(0,128)">
    <rect width="128" height="128" fill="#a80c12"/>
    <circle cx="64" cy="36" r="14" fill="none" stroke="#fff" stroke-width="6"/>
    <path d="M64 16V36" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <text x="64" y="78" font-size="24" fill="#fff" text-anchor="middle">START</text>
    <text x="64" y="104" font-size="20" fill="#ffd8da" text-anchor="middle">STOP</text>
  </g>
  <!-- Drive mode / console icons (128..512, 128..256) -->
  <g transform="translate(128,128)">
    <rect x="6" y="6" width="116" height="116" rx="10" fill="#0d0f13" stroke="#2c3138" stroke-width="3"/>
    <text x="64" y="54" font-size="22" fill="#2bd4ff" text-anchor="middle">M MODE</text>
    <text x="64" y="88" font-size="18" fill="#d8e0e8" text-anchor="middle">SETUP</text>
  </g>
  <g transform="translate(256,128)">
    <rect x="6" y="6" width="116" height="116" rx="10" fill="#0d0f13" stroke="#2c3138" stroke-width="3"/>
    <path d="M64 26L104 94H24Z" fill="none" stroke="#ff4535" stroke-width="9" stroke-linejoin="round"/>
  </g>
  <g transform="translate(384,128)">
    <rect x="6" y="6" width="116" height="116" rx="10" fill="#0d0f13" stroke="#2c3138" stroke-width="3"/>
    <text x="64" y="52" font-size="20" fill="#dfe5ec" text-anchor="middle">SPORT+</text>
    <text x="64" y="84" font-size="18" fill="#ff9a3c" text-anchor="middle">TRACK</text>
  </g>
</svg>`;

const makeRsAtlasSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-weight="800">
  <rect width="512" height="256" fill="#07080a"/>
  <!-- RS6 rhombus badge (0..256, 0..128) -->
  <g transform="translate(8,8)">
    <rect width="240" height="112" rx="8" fill="#0a0b0e" stroke="#2d3036" stroke-width="3"/>
    <path d="M22 92L50 20H82L54 92Z" fill="#e01e26"/>
    <text x="152" y="80" font-size="70" fill="#f0f3f7" text-anchor="middle" font-style="italic">RS6</text>
  </g>
  <!-- Start/Stop red button (256..384, 0..128) -->
  <g transform="translate(256,0)">
    <circle cx="64" cy="64" r="58" fill="#181a1f" stroke="#9ea4ac" stroke-width="6"/>
    <circle cx="64" cy="64" r="46" fill="#b8141c"/>
    <text x="64" y="58" font-size="17" fill="#fff" text-anchor="middle">START</text>
    <text x="64" y="78" font-size="17" fill="#fff" text-anchor="middle">ENGINE</text>
    <text x="64" y="96" font-size="14" fill="#ffd8d8" text-anchor="middle">STOP</text>
  </g>
  <!-- RS MODE button (384..512, 0..128) -->
  <g transform="translate(384,0)">
    <rect x="10" y="10" width="108" height="108" rx="18" fill="#c4121b" stroke="#2b2e33" stroke-width="4"/>
    <text x="64" y="64" font-size="40" fill="#fff" text-anchor="middle" font-style="italic">RS</text>
    <text x="64" y="92" font-size="18" fill="#ffe2e2" text-anchor="middle">MODE</text>
  </g>
  <!-- Console switch bar: DRIVE / ESC / CAM / PARK / HAZARD (0..512, 128..256) -->
  <g transform="translate(0,128)">
    ${['DRIVE', 'P', 'CAM', 'ESP'].map((t, i) => `
      <rect x="${6 + i * 128}" y="12" width="116" height="104" rx="10" fill="#0e1014" stroke="#30343c" stroke-width="3"/>
      <text x="${64 + i * 128}" y="74" font-size="${t === 'P' ? 46 : 26}" fill="${i === 0 ? '#ff4a3d' : '#dfe5ec'}" text-anchor="middle">${t}</text>
    `).join('')}
  </g>
</svg>`;

const R512 = (x, y, w, h) => [x / 512, y / 256, w / 512, h / 256];

// Helper: add dashed contrast stitch line along a 3D curve (subtle, sleek, low-poly)
function addStitchLine(cab, nodeName, pts, r = 0.0012, col = [0.45, 0.04, 0.05], dashEvery = 0.014, mat = 'gloss') {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p)));
  const len = curve.getLength();
  const n = Math.max(4, Math.floor(len / dashEvery));
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = Math.min(1, (i + 0.56) / n);
    if (t1 <= t0) continue;
    const p0 = curve.getPoint(t0), p1 = curve.getPoint(t1);
    const d = p1.clone().sub(p0);
    const l = d.length();
    if (l < 0.001) continue;
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const g = new THREE.CylinderGeometry(r, r, l, 4);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    const M = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
    cab.addGeo(nodeName, mat, g, { M, col });
  }
}

// Helper: add BMW M tri-color accent stripe (light blue, dark blue, red)
function addMStripe(cab, M, w = 0.007, h = 0.018, d = 0.0022, mat = 'gloss') {
  const cols = [[0.14, 0.62, 0.92], [0.06, 0.18, 0.62], [0.68, 0.03, 0.05]];
  for (let i = 0; i < 3; i++) {
    cab.addGeo('cabin', mat, boxG(w, h, d, 0.0005, 1), {
      M: shiftM(M, (i - 1) * (w * 1.08), 0, d * 0.5),
      col: cols[i],
    });
  }
}

// Helper: add a crisp rectangular air-vent fin array with brushed chrome surround & adjuster tab
function addVentDetail(cab, p, n, w, h, fins = 3, tab = true, up = [0, 1, 0], matFrame = 'metal') {
  const M = frameOn(p, n, up);
  // Thin brushed outer bezel bars (top, bottom, left, right — never a solid block!)
  const t = 0.0028, d = 0.004;
  cab.addGeo('cabin', matFrame, boxG(w + t, t, d, 0.0008, 1), { M: shiftM(M, 0, h * 0.5, 0.0015), col: [0.36, 0.37, 0.40] });
  cab.addGeo('cabin', matFrame, boxG(w + t, t, d, 0.0008, 1), { M: shiftM(M, 0, -h * 0.5, 0.0015), col: [0.36, 0.37, 0.40] });
  cab.addGeo('cabin', matFrame, boxG(t, h + t, d, 0.0008, 1), { M: shiftM(M, -w * 0.5, 0, 0.0015), col: [0.36, 0.37, 0.40] });
  cab.addGeo('cabin', matFrame, boxG(t, h + t, d, 0.0008, 1), { M: shiftM(M, w * 0.5, 0, 0.0015), col: [0.36, 0.37, 0.40] });
  // Horizontal louver fins
  for (let i = 0; i < fins; i++) {
    const fy = -h * 0.32 + (h * 0.64 * i) / Math.max(1, fins - 1);
    cab.addGeo('cabin', 'gloss', boxG(w * 0.94, 0.0024, 0.008, 0.0006, 1), { M: shiftM(M, 0, fy, 0.0005), col: [0.025, 0.026, 0.028] });
    cab.addGeo('cabin', 'metal', boxG(w * 0.90, 0.0010, 0.0015, 0, 1), { M: shiftM(M, 0, fy, 0.0046), col: [0.28, 0.29, 0.31] });
  }
  if (tab) {
    cab.addGeo('cabin', 'metal', boxG(0.011, 0.009, 0.007, 0.0015, 1), { M: shiftM(M, 0, 0, 0.005), col: [0.55, 0.56, 0.58] });
    cab.addGeo('cabin', 'gloss', boxG(0.005, 0.004, 0.003, 0.0005, 1), { M: shiftM(M, 0, 0, 0.008), col: [0.01, 0.01, 0.012] });
  }
}

// =========================================================================
// 1) M4C (BMW M4 Competition & X5 M)
// =========================================================================
async function buildM4C(mobile = false) {
  const src = path.join(ORIG_DIR, mobile ? 'm4c_m.glb' : 'm4c.glb');
  const out = path.join(OUT_DIR, mobile ? 'm4c_m.glb' : 'm4c.glb');
  const cab = await openCabin(src);

  const m4Atlas = await svgToWebp(makeBmwAtlasSVG('M4'));
  const extraTex = {
    emi_m4: { image: m4Atlas, mime: 'image/webp', rough: 0.4, metal: 0.0, name: 'm4_badge' },
  };

  // Refine existing wheel metal vertex colour from bright flat silver to richer brushed satin M titanium
  cab.remapNode('wheel', (cx, cy, cz, nx, ny, nz, mn) => {
    if (mn === 'metal') return { colMul: [0.68, 0.70, 0.74] };
    return null;
  });

  // Slightly deepen overly bright gray lower door/dash soft panels so contrast rivals m5cs
  cab.remapNode('cabin', (cx, cy, cz, nx, ny, nz, mn) => {
    if (mn === 'soft' && cy < -0.25 && cz > 0.2) return { colMul: [0.82, 0.82, 0.84] };
    return null;
  });

  // 1. Sleek screen bezel frame around scr_map (matches m5cs crispness)
  cab.addScreenBezel('scr_map', { pad: 0.006, rim: 0.0022, depth: 0.011, backOffset: -0.0065, rimCol: [0.28, 0.29, 0.32] });

  // 2. Crisp ambient light strips: amb (upper dash + doors), amb2 (lower console + footwell + pockets)
  // Passenger dash trim lower lip sweep (probe verified flush on trim surface!)
  const dashPts = [];
  for (let x = -0.22; x >= -0.84; x -= 0.03) {
    let low = null;
    for (let y = -0.20; y >= -0.35; y -= 0.003) {
      const h = cab.hit([x, y, 0.2], [0, 0, 1]);
      if (h && h.n.z < -0.55 && h.p.z < 0.70) low = h.p;
    }
    if (low) dashPts.push(V(low.x, low.y + 0.068, low.z - 0.015));
  }
  // Better: raycast directly along the visible dash carbon edge at y=-0.24..-0.29
  const m4DashStrip = [];
  for (let x = -0.23; x >= -0.83; x -= 0.03) {
    const h = cab.hit([x, -0.255, 0.2], [0, 0, 1]);
    if (h && h.n.z < -0.45 && h.p.z < 0.72) {
      m4DashStrip.push(V(h.p.x, h.p.y - 0.004, h.p.z - 0.004));
    }
  }
  if (m4DashStrip.length >= 4) {
    const sw = fitSweep(m4DashStrip, 'x', -0.23, -0.83, mobile ? 14 : 26);
    cab.addGeo('cabin', 'amb', tubeG(sw, 0.0017, 5, mobile ? 18 : 36));
  }

  // Driver-side dash vent strip (+X side left of wheel)
  const m4DrvStrip = [];
  for (let x = 0.16; x <= 0.30; x += 0.025) {
    const h = cab.hit([x, -0.235, 0.2], [0, 0, 1]);
    if (h && h.n.z < -0.4) m4DrvStrip.push(V(h.p.x, h.p.y - 0.004, h.p.z - 0.005));
  }
  if (m4DrvStrip.length >= 3) {
    cab.addGeo('cabin', 'amb', tubeG(m4DrvStrip, 0.0016, 5, 12));
  }

  // Both door beltlines (primary 'amb') & lower door pockets ('amb2')
  for (const s of [1, -1]) {
    const baseX = s > 0 ? 0.05 : -0.78;
    const dir = [s, 0, 0];
    const beltPts = [];
    const lowPts = [];
    for (let z = -0.10; z <= 0.56; z += 0.045) {
      const h = cab.hit([baseX, -0.25, z], dir);
      if (h) beltPts.push(V(h.p.x - s * 0.004, h.p.y + 0.006, h.p.z));
      const hl = cab.hit([baseX, -0.48, z], dir);
      if (hl && z >= 0.02 && z <= 0.48) lowPts.push(V(hl.p.x - s * 0.005, hl.p.y, hl.p.z));
    }
    if (beltPts.length >= 4) {
      cab.addGeo('cabin', 'amb', tubeG(fitSweep(beltPts, 'z', -0.08, 0.54, mobile ? 10 : 20), 0.0016, 5, mobile ? 14 : 28));
    }
    if (lowPts.length >= 4) {
      cab.addGeo('cabin', 'amb2', tubeG(fitSweep(lowPts, 'z', 0.02, 0.48, mobile ? 8 : 14), 0.0017, 5, mobile ? 10 : 18));
    }
  }

  // Lower center console edge strips ('amb2')
  for (const sx of [-0.215, -0.525]) {
    const cPts = [];
    for (let z = 0.14; z <= 0.50; z += 0.04) {
      const h = cab.hit([sx, -0.28, z], [0, -1, 0]);
      if (h && h.p.y < -0.40 && h.p.y > -0.58) cPts.push(V(h.p.x, h.p.y + 0.003, h.p.z));
    }
    if (cPts.length >= 4) {
      cab.addGeo('cabin', 'amb2', tubeG(cPts, 0.0016, 5, 16));
    }
  }

  // Footwell ambient bars ('amb2') raycast-snapped directly under the dash overhang (never floating!)
  const addFootAmb = (x0, x1, z) => {
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const x = x0 + (x1 - x0) * i / 4;
      const h = cab.hit([x, -0.58, z], [0, 1, 0.25]);
      if (h && h.p.y < -0.34 && h.p.y > -0.54) pts.push(V(h.p.x, h.p.y - 0.004, h.p.z - 0.004));
    }
    if (pts.length >= 2) cab.addGeo('cabin', 'amb2', tubeG(pts, 0.0022, 5, 10));
  };
  addFootAmb(-0.10, 0.12, 0.66);
  addFootAmb(-0.88, -0.60, 0.66);

  // 3. M4 Competition passenger dash badge + M tricolor stripe
  {
    const h = cab.hit([-0.68, -0.245, 0.2], [0, 0, 1]);
    if (h && h.n.z < -0.5) {
      const M = frameOn(h.p, h.n);
      cab.addGeo('cabin', 'gloss', boxG(0.056, 0.022, 0.004, 0.0015, 1), { M: shiftM(M, 0, 0, 0.0015), col: [0.010, 0.010, 0.012] });
      cab.addGeo('cabin', 'emi_m4', planeG(0.048, 0.018), { M: shiftM(M, 0, 0, 0.0038), rect: R512(10, 10, 236, 108) });
    }
  }
  // Small M tricolor stripe on lower center console carbon plate ahead of shifter
  {
    const h = cab.hit([-0.37, -0.2, 0.50], [0, -1, 0]);
    if (h) {
      const M = frameOn(h.p, h.n, [0, 0, 1]);
      addMStripe(cab, shiftM(M, 0, 0, 0.0015), 0.008, 0.020, 0.002);
    }
  }

  // 4. Subtle Marina Bay Blue / M contrast piping along bucket seat shoulder wings
  for (const sx of [0, -0.74]) {
    for (const side of [1, -1]) {
      const pts = [];
      for (let y = -0.38; y <= -0.05; y += 0.05) {
        const h = cab.hit([sx + side * 0.17, y, 0.12], [0, 0, -1]);
        if (h && h.p.z > -0.32 && h.p.z < -0.05) pts.push(V(h.p.x, h.p.y, h.p.z + 0.0025));
      }
      if (pts.length >= 3) {
        cab.addGeo('cabin', 'gloss', tubeG(pts, 0.0021, 5, 12), { col: [0.06, 0.28, 0.72] });
      }
    }
  }

  // 5. Brushed metal circular speaker accents on both doors
  for (const s of [1, -1]) {
    const h = cab.hit([s > 0 ? 0.05 : -0.78, -0.45, 0.44], [s, 0, 0]);
    if (h) cab.addSpeaker(h.p, h.n, 0.052, [0.36, 0.37, 0.40]);
  }

  // 6. Red 12-o'clock centering stripe wrapped tightly around steering wheel top rim
  {
    const wc = cab.nodes.wheel.extras.c || [0.0054, -0.2215, 0.4586];
    const r = cab.nodes.wheel.extras.r || 0.187;
    const tilt = cab.nodes.wheel.extras.tilt || 0.394;
    const WM = frameOn(wc, [0, Math.sin(tilt), -Math.cos(tilt)], [0, Math.cos(tilt), Math.sin(tilt)]);
    cab.addGeo('wheel', 'gloss', boxG(0.013, 0.029, 0.029, 0.007, 2), { M: shiftM(WM, 0, r * 0.915, 0.0), col: [0.58, 0.02, 0.025] });
  }

  // 7. Brushed stainless M pedal set tucked low & flush against real firewall
  cab.addPedalSet({ baseX: 0.0, footY: -0.71, wallZ: 0.96, pitch: -0.35 });

  await saveCabin(cab, out, extraTex, mobile ? { simplifyRatio: 0.88, simplifyError: 0.006 } : {});
}

// =========================================================================
// 2) F80 (BMW M3 F80 & M3 Competition)
// =========================================================================
async function buildF80(mobile = false) {
  const src = path.join(ORIG_DIR, mobile ? 'f80_m.glb' : 'f80.glb');
  const out = path.join(OUT_DIR, mobile ? 'f80_m.glb' : 'f80.glb');
  const cab = await openCabin(src);

  const carbPNG = await makeTwillPNG({ a: 56, b: 22, size: 256, tile: 32, webp: true });
  const m3Atlas = await svgToWebp(makeBmwAtlasSVG('M3'));
  const extraTex = {
    tex_carb: { image: carbPNG, mime: 'image/webp', rough: 0.22, metal: 0.15, name: 'tex_carb' },
    emi_m3: { image: m3Atlas, mime: 'image/webp', rough: 0.38, metal: 0.0, name: 'm3_badge' },
  };

  // 1. Rich multi-material remap on f80 cabin (was 90% flat matte grey 'soft'!)
  cab.remapNode('cabin', (cx, cy, cz, nx, ny, nz, mn) => {
    if (mn === 'paint' || mn === 'tex_2') return null;
    if (mn === 'soft') {
      // Carbon twill blade across passenger dash & center vent surround
      if (cy > -0.335 && cy < -0.270 && cz > 0.61 && cz < 0.72 && cx < -0.17 && cx > -0.97 && nz < -0.4) {
        return { mat: 'tex_carb', col: [1, 1, 1], uv: uvXY(56) };
      }
      // Driver left dash carbon blade
      if (cy > -0.320 && cy < -0.260 && cz > 0.64 && cz < 0.75 && cx > 0.17 && cx < 0.34 && nz < -0.4) {
        return { mat: 'tex_carb', col: [1, 1, 1], uv: uvXY(56) };
      }
      // Center console shifter plate & lower tray -> glossy carbon twill!
      if (cy > -0.58 && cy < -0.48 && cz > 0.20 && cz < 0.62 && cx < -0.23 && cx > -0.51 && ny > 0.65) {
        return { mat: 'tex_carb', col: [1, 1, 1], uv: uvXZ(56) };
      }
      // Screen bezel & center vent face -> piano black gloss!
      if (cy > -0.23 && cy < -0.09 && cz > 0.72 && cz < 0.85 && cx < -0.24 && cx > -0.52) {
        return { mat: 'gloss', col: [0.011, 0.011, 0.013], keepAO: true, aoRef: 0.04 };
      }
      // Deepen flat upper dash, headliner & door slabs to rich BMW M obsidian charcoal
      if (cy > 0.05) return { col: [0.022, 0.022, 0.025], keepAO: true, aoRef: 0.045 };
      if (ny > 0.5 && cz > 0.45 && cy > -0.26) return { col: [0.017, 0.017, 0.019], keepAO: true, aoRef: 0.045 };
      if (Math.abs(cx + 0.37) > 0.56) return { col: [0.022, 0.022, 0.025], keepAO: true, aoRef: 0.05 };
      // Darken warm brown-ish center console sides to cohesive BMW charcoal
      if (cy < -0.35 && cz > 0.0) return { col: [0.019, 0.019, 0.022], keepAO: true, aoRef: 0.045 };
      // Seats: crisp deep Dakota black leather
      if (cz <= 0.15 && cy < -0.1) return { col: [0.021, 0.021, 0.024], keepAO: true, aoRef: 0.045 };
      return { colMul: [0.72, 0.72, 0.76] };
    }
    if (mn === 'metal') {
      return { colMul: [0.85, 0.87, 0.90] };
    }
    return null;
  });

  // Steering wheel: richer dark leather + gloss inner hub + brushed aluminum spoke accents
  cab.remapNode('wheel', (cx, cy, cz, nx, ny, nz, mn) => {
    if (mn === 'soft') {
      return { col: [0.020, 0.020, 0.023], keepAO: true, aoRef: 0.045 };
    }
    if (mn === 'metal') {
      return { col: [0.36, 0.37, 0.40] };
    }
    return null;
  });

  // Replace super-dense mir_l / mir_r (1,495 tris EACH for flat mirror glass!) on mobile
  if (mobile) {
    for (const mn of ['mir_l', 'mir_r']) {
      const nd = cab.nodes[mn];
      if (!nd) continue;
      const b = nd.buckets.values().next().value;
      if (!b || b.ix.length < 300) continue;
      // Keep node extras & approximate flat quad from bounding vertices
      const pos = new Float32Array(b.pos);
      const ix = new Uint32Array(b.ix);
      const [newIx] = (await import('./cab_kit.mjs')).MeshoptSimplifier.simplify(ix, pos, 3, 60, 0.01);
      if (newIx.length > 0 && newIx.length < ix.length) {
        b.ix = Array.from(newIx);
      }
    }
  }

  // 2. Crisp floating scr_map gloss bezel + brushed rim
  cab.addScreenBezel('scr_map', { pad: 0.008, rim: 0.0024, depth: 0.013, backOffset: -0.007, rimCol: [0.34, 0.35, 0.38] });

  // 3. Ambient light strips ('amb' along dash carbon blade & door beltlines, 'amb2' low on console/pockets/footwell)
  const f80DashPts = [];
  for (let x = -0.19; x >= -0.94; x -= 0.03) {
    const h = cab.hit([x, -0.320, 0.2], [0, 0, 1]);
    if (h && h.n.z < -0.5) f80DashPts.push(V(h.p.x, h.p.y - 0.003, h.p.z - 0.006));
  }
  if (f80DashPts.length >= 4) {
    cab.addGeo('cabin', 'amb', tubeG(fitSweep(f80DashPts, 'x', -0.19, -0.94, mobile ? 14 : 26), 0.0019, 5, mobile ? 18 : 36));
  }
  // Driver left dash strip
  const f80DrvPts = [];
  for (let x = 0.16; x <= 0.32; x += 0.03) {
    const h = cab.hit([x, -0.295, 0.2], [0, 0, 1]);
    if (h && h.n.z < -0.45) f80DrvPts.push(V(h.p.x, h.p.y - 0.003, h.p.z - 0.006));
  }
  if (f80DrvPts.length >= 3) {
    cab.addGeo('cabin', 'amb', tubeG(f80DrvPts, 0.0018, 5, 12));
  }
  // Both doors ('amb' upper beltline + 'amb2' lower pocket)
  for (const s of [1, -1]) {
    const baseX = s > 0 ? 0.05 : -0.78;
    const dir = [s, 0, 0];
    const beltPts = [], lowPts = [];
    for (let z = -0.08; z <= 0.56; z += 0.05) {
      const h = cab.hit([baseX, -0.275, z], dir);
      if (h) beltPts.push(V(h.p.x - s * 0.005, h.p.y, h.p.z));
      const hl = cab.hit([baseX, -0.50, z], dir);
      if (hl && z >= 0.0 && z <= 0.48) lowPts.push(V(hl.p.x - s * 0.005, hl.p.y, hl.p.z));
    }
    if (beltPts.length >= 4) {
      cab.addGeo('cabin', 'amb', tubeG(fitSweep(beltPts, 'z', -0.06, 0.54, mobile ? 10 : 18), 0.0018, 5, mobile ? 14 : 26));
    }
    if (lowPts.length >= 4) {
      cab.addGeo('cabin', 'amb2', tubeG(fitSweep(lowPts, 'z', 0.02, 0.46, mobile ? 8 : 14), 0.0018, 5, mobile ? 10 : 16));
    }
    // Carbon door beltline trim blade + brushed metal inner door handle + Harman/Kardon speaker grille
    const trimPts = [];
    for (let z = 0.02; z <= 0.54; z += 0.05) {
      const h = cab.hit([baseX, -0.258, z], dir);
      if (h) trimPts.push(V(h.p.x - s * 0.003, h.p.y, h.p.z));
    }
    if (trimPts.length >= 4) {
      cab.addGeo('cabin', 'tex_carb', tubeG(trimPts, 0.009, 6, 16), { col: [1, 1, 1], uv: uvZY(56) });
    }
    const hh = cab.hit([baseX, -0.28, 0.40], dir);
    if (hh) {
      const M = frameOn(hh.p, hh.n);
      cab.addGeo('cabin', 'gloss', boxG(0.088, 0.032, 0.006, 0.003, 1), { M: shiftM(M, 0, 0, 0.003), col: [0.010, 0.010, 0.012] });
      cab.addGeo('cabin', 'metal', boxG(0.070, 0.014, 0.009, 0.004, 2), { M: shiftM(M, 0, 0, 0.007), col: [0.46, 0.47, 0.50] });
    }
    const hs = cab.hit([baseX, -0.45, 0.44], dir);
    if (hs) cab.addSpeaker(hs.p, hs.n, 0.056, [0.40, 0.41, 0.44]);
  }
  // Center console lower ambient edge strips ('amb2') + footwell bars
  for (const sx of [-0.23, -0.51]) {
    const cPts = [];
    for (let z = 0.14; z <= 0.56; z += 0.045) {
      const h = cab.hit([sx, -0.35, z], [0, -1, 0]);
      if (h && h.p.y < -0.45) cPts.push(V(h.p.x, h.p.y + 0.004, h.p.z));
    }
    if (cPts.length >= 4) cab.addGeo('cabin', 'amb2', tubeG(cPts, 0.0017, 5, 16));
  }
  // Footwell ambient bars ('amb2') raycast-snapped directly under the dash overhang
  const addFootAmb = (x0, x1, z) => {
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const x = x0 + (x1 - x0) * i / 4;
      const h = cab.hit([x, -0.58, z], [0, 1, 0.25]);
      if (h && h.p.y < -0.34 && h.p.y > -0.54) pts.push(V(h.p.x, h.p.y - 0.004, h.p.z - 0.004));
    }
    if (pts.length >= 2) cab.addGeo('cabin', 'amb2', tubeG(pts, 0.0022, 5, 10));
  };
  addFootAmb(-0.10, 0.12, 0.67);
  addFootAmb(-0.88, -0.60, 0.67);

  // 4. Proper air vent fin arrays & brushed chrome adjusters
  {
    const hcL = cab.hit([-0.29, -0.24, 0.2], [0, 0, 1]);
    if (hcL) addVentDetail(cab, hcL.p, hcL.n, 0.115, 0.058, 3, true);
    const hcR = cab.hit([-0.46, -0.24, 0.2], [0, 0, 1]);
    if (hcR) addVentDetail(cab, hcR.p, hcR.n, 0.115, 0.058, 3, true);
    const hp = cab.hit([-0.86, -0.24, 0.2], [0, 0, 1]);
    if (hp) addVentDetail(cab, hp.p, hp.n, 0.105, 0.048, 3, true);
    const hl = cab.hit([0.26, -0.25, 0.2], [0, 0, 1]);
    if (hl) addVentDetail(cab, hl.p, hl.n, 0.088, 0.048, 3, true);
  }

  // 5. Passenger dash carbon lip + M3 illuminated badge + M tricolor stripe
  {
    const h = cab.hit([-0.68, -0.295, 0.2], [0, 0, 1]);
    if (h && h.n.z < -0.5) {
      const M = frameOn(h.p, h.n);
      cab.addGeo('cabin', 'gloss', boxG(0.062, 0.024, 0.004, 0.002, 1), { M: shiftM(M, 0, 0, 0.002), col: [0.009, 0.009, 0.011] });
      cab.addGeo('cabin', 'emi_m3', planeG(0.054, 0.020), { M: shiftM(M, 0, 0, 0.0044), rect: R512(10, 10, 236, 108) });
    }
    const hs = cab.hit([-0.24, -0.30, 0.2], [0, 0, 1]);
    if (hs) addMStripe(cab, frameOn(hs.p, hs.n), 0.006, 0.024, 0.003);
  }

  // 6. Red START/STOP button to the right of the wheel
  {
    const hs = cab.hit([-0.19, -0.285, 0.2], [0, 0, 1]);
    if (hs) {
      const M = frameOn(hs.p, hs.n);
      cab.addGeo('cabin', 'metal', ringG(0.0135, 0.002, 20), { M: shiftM(M, 0, 0, 0.003), col: [0.46, 0.47, 0.50] });
      cab.addGeo('cabin', 'emi_m3', discG(0.012, 20), { M: shiftM(M, 0, 0, 0.004), rect: R512(4, 132, 120, 120) });
    }
  }

  // 7. Center console M upgrades: brushed iDrive ring, cupholder trim rings, drive-mode switches, M stripe
  {
    const hi = cab.hit([-0.37, -0.2, 0.34], [0, -1, 0]);
    if (hi) {
      const M = frameOn(hi.p, hi.n, [0, 0, 1]);
      cab.addGeo('cabin', 'metal', ringG(0.028, 0.0032, 24), { M: shiftM(M, 0, 0, 0.005), col: [0.44, 0.45, 0.48] });
      cab.addGeo('cabin', 'gloss', cylG(0.025, 0.011, 24), { M: shiftM(M, 0, 0, 0.006), col: [0.012, 0.012, 0.014] });
    }
    const hc = cab.hit([-0.37, -0.2, 0.54], [0, -1, 0]);
    if (hc) {
      const M = frameOn(hc.p, hc.n, [0, 0, 1]);
      // Dual recessed cupholder rings
      for (const ox of [-0.036, 0.036]) {
        cab.addGeo('cabin', 'soft', discG(0.028, 20), { M: shiftM(M, ox, 0.01, 0.002), col: [0.008, 0.008, 0.010] });
        cab.addGeo('cabin', 'metal', ringG(0.029, 0.0022, 20), { M: shiftM(M, ox, 0.01, 0.0035), col: [0.36, 0.37, 0.40] });
      }
      // M drive mode switches & hazard button plaque
      cab.addGeo('cabin', 'emi_m3', planeG(0.036, 0.026), { M: shiftM(M, -0.052, -0.075, 0.003), rect: R512(134, 134, 116, 116) });
      cab.addGeo('cabin', 'emi_m3', planeG(0.036, 0.026), { M: shiftM(M, 0.052, -0.075, 0.003), rect: R512(390, 134, 116, 116) });
      addMStripe(cab, shiftM(M, 0, 0.045, 0.0025), 0.008, 0.018, 0.002);
    }
  }

  // 8. Steering wheel M upgrades: red M1/M2 buttons, red 12-o'clock stripe, aluminum paddles BEHIND spokes, carbon lower spoke, stitched rim
  {
    const wc = cab.nodes.wheel.extras.c || [-0.0081, -0.255, 0.5273];
    const r = cab.nodes.wheel.extras.r || 0.184;
    const tilt = cab.nodes.wheel.extras.tilt || 0.3775;
    const wN = [0, Math.sin(tilt), -Math.cos(tilt)];
    const wUp = [0, Math.cos(tilt), Math.sin(tilt)];
    const WM = frameOn(wc, wN, wUp);
    // Red 12-o'clock centering stripe wrapped tightly around rim top
    cab.addGeo('wheel', 'gloss', boxG(0.013, 0.030, 0.030, 0.008, 2), { M: shiftM(WM, 0, r * 0.905, 0.0), col: [0.58, 0.02, 0.025] });
    // M1 & M2 red thumb buttons nestled cleanly on upper spokes facing driver
    cab.addGeo('wheel', 'emi_m3', boxG(0.020, 0.014, 0.008, 0.003, 1), { M: shiftM(WM, -0.090, 0.020, 0.007), rect: R512(262, 6, 116, 116) });
    cab.addGeo('wheel', 'emi_m3', boxG(0.020, 0.014, 0.008, 0.003, 1), { M: shiftM(WM, 0.090, 0.020, 0.007), rect: R512(390, 6, 116, 116) });
    // Brushed aluminum shift paddles tucked BEHIND wheel spokes (-Z local!)
    for (const s of [-1, 1]) {
      const pM = rotM(shiftM(WM, s * 0.118, 0.030, -0.036), [0, 0, 1], s * 0.18);
      cab.addGeo('wheel', 'metal', boxG(0.026, 0.088, 0.005, 0.003, 2), { M: pM, col: [0.46, 0.47, 0.50] });
      cab.addGeo('wheel', 'gloss', boxG(0.009, 0.018, 0.006, 0.001, 1), { M: shiftM(pM, 0, 0.025, 0.001), col: [0.58, 0.02, 0.025] });
    }
    // Carbon lower spoke trim inlay facing driver
    cab.addGeo('wheel', 'tex_carb', boxG(0.032, 0.062, 0.006, 0.002, 1), { M: shiftM(WM, 0, -0.095, 0.012), col: [1, 1, 1], uv: uvXY(75) });
    // Subtle M blue/red inner rim stitch dashes
    const rimPtsL = [], rimPtsR = [];
    for (let a = 0.25; a <= 1.3; a += 0.18) {
      rimPtsL.push(V(Math.cos(a + Math.PI * 0.5) * r * 0.85, Math.sin(a + Math.PI * 0.5) * r * 0.85, 0.008).applyMatrix4(WM));
      rimPtsR.push(V(Math.cos(-a + Math.PI * 0.5) * r * 0.85, Math.sin(-a + Math.PI * 0.5) * r * 0.85, 0.008).applyMatrix4(WM));
    }
    addStitchLine(cab, 'wheel', rimPtsL, 0.0013, [0.10, 0.42, 0.82], 0.018);
    addStitchLine(cab, 'wheel', rimPtsR, 0.0013, [0.62, 0.03, 0.04], 0.018);
  }

  // 9. Seat bolster contrast stitching & M3 headrest badges
  for (const sx of [0, -0.74]) {
    const stitchPts = [];
    for (let z = -0.05; z <= 0.25; z += 0.06) {
      const h = cab.hit([sx + 0.16, -0.4, z], [0, -1, 0]);
      if (h) stitchPts.push(V(h.p.x, h.p.y + 0.003, h.p.z));
    }
    if (stitchPts.length >= 3) addStitchLine(cab, 'cabin', stitchPts, 0.0016, [0.12, 0.40, 0.78], 0.020);
    const hHead = cab.hit([sx, -0.18, 0.1], [0, 0, -1]);
    if (hHead && hHead.p.z > -0.35 && hHead.p.z < -0.05) {
      const M = frameOn(hHead.p, hHead.n);
      cab.addGeo('cabin', 'emi_m3', planeG(0.044, 0.018), { M: shiftM(M, 0, 0, 0.004), rect: R512(10, 10, 236, 108) });
    }
  }

  // 10. Brushed stainless M pedal set tucked low & flush against real firewall
  cab.addPedalSet({ baseX: 0.0, footY: -0.72, wallZ: 0.94, pitch: -0.38 });

  // Target: laptop <120k tris / <1.3MB, phone <45k tris / <650KB
  await saveCabin(cab, out, extraTex, mobile ? { simplifyRatio: 0.74, wheelRatio: 0.78, simplifyError: 0.009 } : {});
}

// =========================================================================
// 3) A7B (Audi RS 6 Avant)
// =========================================================================
async function buildA7B(mobile = false) {
  const src = path.join(ORIG_DIR, mobile ? 'a7b_m.glb' : 'a7b.glb');
  const out = path.join(OUT_DIR, mobile ? 'a7b_m.glb' : 'a7b.glb');
  const cab = await openCabin(src);

  const carbPNG = await makeTwillPNG({ a: 54, b: 20, size: 256, tile: 32, webp: true });
  const rsAtlas = await svgToWebp(makeRsAtlasSVG());

  // Fix washed-out khaki-tan perforated steering wheel leather -> rich obsidian charcoal!
  // (Remember src/cabins.js multiplies tex_* color by 1.6x, so keep luminance dark & crisp.)
  const darkWheelTex = cab.texData['tex_39']
    ? await regradeImage(cab.texData['tex_39'].image, { brightness: 0.28, saturation: 0.15, contrast: 1.25, webpQuality: 84 })
    : null;
  // Slightly deepen emi_35/tex_37 white background margin & boost contrast so lower climate screen pops
  const rsEmi35 = cab.texData['emi_35']
    ? await regradeImage(cab.texData['emi_35'].image, { brightness: 0.78, saturation: 1.08, contrast: 1.15, webpQuality: 86 })
    : null;

  const extraTex = {
    tex_carb: { image: carbPNG, mime: 'image/webp', rough: 0.22, metal: 0.15, name: 'tex_carb' },
    emi_rs: { image: rsAtlas, mime: 'image/webp', rough: 0.36, metal: 0.0, name: 'rs_badge' },
  };
  if (darkWheelTex) extraTex['tex_39'] = { ...cab.texData['tex_39'], image: darkWheelTex, mime: 'image/webp', rough: 0.55, metal: 0.0 };
  if (rsEmi35) {
    extraTex['emi_35'] = { ...cab.texData['emi_35'], image: rsEmi35, mime: 'image/webp', rough: 0.28, metal: 0.08, key: 'a7_dash' };
    extraTex['tex_37'] = { ...cab.texData['tex_37'], image: rsEmi35, mime: 'image/webp', rough: 0.32, metal: 0.1, key: 'a7_dash' };
  }

  // 1. Transform washed-out orange-brown seats & flat gray slabs into menacing obsidian Audi RS6 leather!
  cab.remapNode('cabin', (cx, cy, cz, nx, ny, nz, mn) => {
    if (mn === 'paint' || mn === 'emi_35' || mn === 'tex_37') return null;
    if (mn === 'soft') {
      // Seats (were flat bright orange-brown!) -> deep Valcona obsidian charcoal leather!
      if (cz < 0.42 && cy < -0.35 && (cx > -0.22 || cx < -0.52) && Math.abs(cx + 0.37) < 0.58) {
        return { col: [0.018, 0.019, 0.022], keepAO: true, aoRef: 0.05 };
      }
      // Door slabs -> deep matte charcoal leather/Alcantara
      if (Math.abs(cx + 0.37) > 0.62) {
        return { col: [0.019, 0.020, 0.023], keepAO: true, aoRef: 0.05 };
      }
      // Center console box -> deep satin charcoal with piano-black gloss deck added separately
      if (cx <= -0.19 && cx >= -0.55 && cy < -0.48 && cz > -0.2 && cz < 0.72) {
        return { col: [0.016, 0.017, 0.020], keepAO: true, aoRef: 0.05 };
      }
      // Upper dash & headliner
      if (cy > 0.05) return { col: [0.019, 0.020, 0.023], keepAO: true, aoRef: 0.05 };
      // Footwell floor / carpet
      if (cy < -0.78) return { col: [0.011, 0.011, 0.013], keepAO: true, aoRef: 0.04 };
      return { col: [0.018, 0.019, 0.022], keepAO: true, aoRef: 0.05 };
    }
    if (mn === 'metal') {
      // Audi crisp brushed satin aluminum
      return { colMul: [0.82, 0.84, 0.88] };
    }
    if (mn === 'gloss') {
      return { col: [0.010, 0.010, 0.012], keepAO: true, aoRef: 0.03 };
    }
    return null;
  });

  // Darken steering wheel rim & airbag pad
  cab.remapNode('wheel', (cx, cy, cz, nx, ny, nz, mn) => {
    if (mn === 'soft') return { col: [0.018, 0.019, 0.022], keepAO: true, aoRef: 0.05 };
    if (mn === 'tex_39') return { col: [0.55, 0.55, 0.58] }; // rich charcoal perforated leather
    if (mn === 'metal') return { col: [0.36, 0.37, 0.40] };
    return null;
  });

  // 2. Crisp gloss surrounds around MMI upper screen (`scr_map`) & Virtual Cockpit (`scr_cluster`)
  cab.addScreenBezel('scr_map', { pad: 0.008, rim: 0.0024, depth: 0.011, backOffset: -0.006, rimCol: [0.38, 0.39, 0.42] });

  // 3. Sleek Audi RS6 2x2 Carbon Twill dash trim blade + continuous air-vent bar + RS6 badge!
  {
    const dashCurve = [];
    for (let x = -0.56; x >= -0.99; x -= 0.04) {
      const h = cab.hit([x, -0.185, 0.2], [0, 0, 1]);
      if (h && h.n.z < -0.5) dashCurve.push(V(h.p.x, h.p.y, h.p.z - 0.004));
    }
    if (dashCurve.length >= 4) {
      // Carbon twill blade across passenger dash
      cab.addGeo('cabin', 'tex_carb', tubeG(dashCurve, 0.018, 6, 20), { col: [1, 1, 1], uv: uvXY(56) });
      // Brushed aluminum horizontal accent line above carbon blade
      const topAl = dashCurve.map(p => V(p.x, p.y + 0.020, p.z - 0.004));
      cab.addGeo('cabin', 'metal', tubeG(topAl, 0.0032, 6, 20), { col: [0.46, 0.47, 0.50] });
      // Razor-thin Audi RS ambient light strip ('amb') running right under carbon blade
      const ambLine = dashCurve.map(p => V(p.x, p.y - 0.020, p.z - 0.008));
      cab.addGeo('cabin', 'amb', tubeG(ambLine, 0.0020, 5, 24));
    }
    // RS6 badge on passenger dash carbon trim
    const hb = cab.hit([-0.74, -0.185, 0.2], [0, 0, 1]);
    if (hb && hb.n.z < -0.5) {
      const M = frameOn(hb.p, hb.n);
      cab.addGeo('cabin', 'gloss', boxG(0.068, 0.026, 0.005, 0.002, 1), { M: shiftM(M, 0, 0, 0.018), col: [0.008, 0.008, 0.010] });
      cab.addGeo('cabin', 'emi_rs', planeG(0.060, 0.022), { M: shiftM(M, 0, 0, 0.021), rect: R512(10, 10, 236, 108) });
    }
    // Continuous Audi RS6 vent slats across passenger dash band
    const hv = cab.hit([-0.76, -0.255, 0.2], [0, 0, 1]);
    if (hv) addVentDetail(cab, shiftM(frameOn(hv.p, hv.n), 0, 0, 0.004).getPosition ? hv.p.clone().add(hv.n.clone().multiplyScalar(0.004)) : hv.p, hv.n, 0.28, 0.036, 2, true);
    // Driver left vent fin detail + ambient strip
    const hl = cab.hit([0.33, -0.21, 0.2], [0, 0, 1]);
    if (hl) {
      addVentDetail(cab, hl.p.clone().add(hl.n.clone().multiplyScalar(0.004)), hl.n, 0.092, 0.036, 2, true);
      cab.addGeo('cabin', 'amb', tubeG([
        V(hl.p.x - 0.055, hl.p.y - 0.024, hl.p.z - 0.006),
        V(hl.p.x + 0.055, hl.p.y - 0.024, hl.p.z - 0.006),
      ], 0.0019, 5, 8));
    }
    // Upper driver horizon ambient line flanking cluster
    cab.addGeo('cabin', 'amb', tubeG([[-0.22, -0.18, 0.81], [-0.56, -0.18, 0.86]], 0.0018, 5, 10));
  }

  // 4. Complete RS6 Center Console (transforms the empty gray box!)
  {
    const cTopY = -0.594;
    const cCenter = [-0.37, cTopY, 0.36];
    const CM = frameOn(cCenter, [0, 1, 0], [0, 0, 1]);
    // Main beveled piano-black gloss console deck framing the controls
    cab.addGeo('cabin', 'gloss', boxG(0.285, 0.56, 0.014, 0.005, 2), { M: shiftM(CM, 0, 0, 0.004), col: [0.009, 0.009, 0.011] });
    // Carbon twill upper deck inlay surrounding shifter & cupholders
    cab.addGeo('cabin', 'tex_carb', boxG(0.245, 0.44, 0.015, 0.004, 1), { M: shiftM(CM, 0, 0.03, 0.005), col: [1, 1, 1], uv: uvXZ(55) });
    // Brushed aluminum side rails flanking the console deck
    for (const sx of [-0.144, 0.144]) {
      cab.addGeo('cabin', 'metal', boxG(0.010, 0.57, 0.016, 0.003, 1), { M: shiftM(CM, sx, 0, 0.006), col: [0.42, 0.43, 0.46] });
      // Razor-thin glowing 'amb2' console edge light strips!
      cab.addGeo('cabin', 'amb2', tubeG([
        V(-0.37 + sx * 1.07, cTopY + 0.004, 0.07),
        V(-0.37 + sx * 1.07, cTopY + 0.004, 0.64),
      ], 0.0022, 5, 16));
    }
    // Dual recessed cupholders with brushed aluminum trim rings (passenger side of console)
    for (const oz of [0.11, 0.015]) {
      cab.addGeo('cabin', 'soft', discG(0.034, 20), { M: shiftM(CM, 0.058, oz, 0.0135), col: [0.007, 0.007, 0.009] });
      cab.addGeo('cabin', 'metal', ringG(0.036, 0.0030, 20), { M: shiftM(CM, 0.058, oz, 0.0145), col: [0.44, 0.45, 0.48] });
    }
    // Sculpted RS6 yacht-style gear selector (driver side of console, replacing tiny stub!)
    const shM = shiftM(CM, -0.055, 0.08, 0.025);
    cab.addGeo('cabin', 'gloss', boxG(0.078, 0.115, 0.016, 0.005, 2), { M: shiftM(shM, 0, 0, -0.012), col: [0.009, 0.009, 0.011] });
    cab.addGeo('cabin', 'metal', boxG(0.056, 0.036, 0.046, 0.006, 2), { M: shiftM(shM, 0, 0.02, 0.016), col: [0.40, 0.41, 0.44] });
    cab.addGeo('cabin', 'soft', boxG(0.064, 0.072, 0.028, 0.010, 2), { M: shiftM(shM, 0, 0.018, 0.040), col: [0.022, 0.023, 0.026] });
    cab.addGeo('cabin', 'gloss', boxG(0.066, 0.006, 0.006, 0.002, 1), { M: shiftM(shM, 0, -0.018, 0.050), col: [0.68, 0.03, 0.04] }); // RS red stripe
    // Illuminated red RS Engine Start/Stop button
    cab.addGeo('cabin', 'metal', ringG(0.017, 0.0025, 20), { M: shiftM(CM, -0.062, 0.195, 0.015), col: [0.48, 0.49, 0.52] });
    cab.addGeo('cabin', 'emi_rs', discG(0.0155, 20), { M: shiftM(CM, -0.062, 0.195, 0.0165), rect: R512(262, 6, 116, 116) });
    // Knurled brushed aluminum rotary volume knob
    cab.addGeo('cabin', 'metal', cylG(0.015, 0.014, 20), { M: shiftM(CM, 0.060, 0.200, 0.019), col: [0.46, 0.47, 0.50] });
    cab.addGeo('cabin', 'gloss', discG(0.011, 20), { M: shiftM(CM, 0.060, 0.200, 0.0265), col: [0.010, 0.010, 0.012] });
    // Backlit Audi Drive Select / P / CAM / ESP button bar
    cab.addGeo('cabin', 'emi_rs', planeG(0.165, 0.042), { M: shiftM(CM, -0.005, 0.242, 0.014), rect: R512(4, 134, 504, 116) });
    // Padded leather center armrest cushion + red contrast stitching
    cab.addGeo('cabin', 'soft', boxG(0.24, 0.20, 0.055, 0.022, 2), { M: shiftM(CM, 0, -0.22, 0.028), col: [0.020, 0.021, 0.024] });
    addStitchLine(cab, 'cabin', [
      [-0.255, cTopY + 0.056, 0.045],
      [-0.255, cTopY + 0.056, 0.23],
    ], 0.0016, [0.68, 0.03, 0.04], 0.018);
    addStitchLine(cab, 'cabin', [
      [-0.485, cTopY + 0.056, 0.045],
      [-0.485, cTopY + 0.056, 0.23],
    ], 0.0016, [0.68, 0.03, 0.04], 0.018);
  }

  // 5. Complete RS6 Door Panels (transforms those completely empty dark slabs!)
  for (const s of [1, -1]) {
    const baseX = s > 0 ? 0.1 : -0.84;
    const dir = [s, 0, 0];
    // Carbon twill beltline trim blade + brushed aluminum upper rail + 'amb' light strip below
    const trimPts = [];
    for (let z = -0.10; z <= 0.64; z += 0.06) {
      const h = cab.hit([baseX, -0.215, z], dir);
      if (h) trimPts.push(V(h.p.x - s * 0.006, h.p.y, h.p.z));
    }
    if (trimPts.length >= 4) {
      const sw = fitSweep(trimPts, 'z', -0.08, 0.62, mobile ? 10 : 18);
      cab.addGeo('cabin', 'tex_carb', tubeG(sw, 0.014, 6, mobile ? 12 : 20), { col: [1, 1, 1], uv: uvZY(54) });
      cab.addGeo('cabin', 'metal', tubeG(sw.map(p => V(p.x - s * 0.006, p.y + 0.016, p.z)), 0.0028, 5, mobile ? 10 : 18), { col: [0.46, 0.47, 0.50] });
      cab.addGeo('cabin', 'amb', tubeG(sw.map(p => V(p.x - s * 0.008, p.y - 0.016, p.z)), 0.0020, 5, mobile ? 12 : 22));
    }
    // Sculpted gloss pocket + brushed aluminum angled RS door handle
    const hh = cab.hit([baseX, -0.285, 0.36], dir);
    if (hh) {
      const M = frameOn(hh.p, hh.n);
      cab.addGeo('cabin', 'gloss', boxG(0.115, 0.038, 0.008, 0.004, 1), { M: shiftM(M, 0, 0, 0.004), col: [0.009, 0.009, 0.011] });
      cab.addGeo('cabin', 'metal', boxG(0.088, 0.016, 0.012, 0.004, 2), { M: shiftM(M, 0, 0, 0.010), col: [0.48, 0.49, 0.52] });
    }
    // Padded leather door armrest + red contrast stitch
    const armPts = [];
    for (let z = -0.05; z <= 0.45; z += 0.07) {
      const h = cab.hit([baseX, -0.40, z], dir);
      if (h) armPts.push(V(h.p.x - s * 0.028, h.p.y, h.p.z));
    }
    if (armPts.length >= 3) {
      cab.addGeo('cabin', 'soft', tubeG(armPts, 0.024, 6, 12), { col: [0.022, 0.023, 0.026] });
      addStitchLine(cab, 'cabin', armPts.map(p => V(p.x - s * 0.022, p.y + 0.014, p.z)), 0.0014, [0.68, 0.03, 0.04], 0.022);
    }
    // Window/mirror switch cluster on driver door armrest
    if (s > 0) {
      const hsw = cab.hit([baseX, -0.37, 0.28], dir);
      if (hsw) {
        const M = frameOn(hsw.p, hsw.n, [0, 1, 0]);
        cab.addGeo('cabin', 'gloss', boxG(0.11, 0.010, 0.042, 0.003, 1), { M: shiftM(M, 0, 0, 0.035), col: [0.010, 0.010, 0.012] });
        for (const ox of [-0.03, -0.01, 0.015, 0.035]) {
          cab.addGeo('cabin', 'metal', boxG(0.013, 0.007, 0.018, 0.002, 1), { M: shiftM(M, ox, 0.006, 0.036), col: [0.44, 0.45, 0.48] });
        }
      }
    }
    // Bang & Olufsen brushed aluminum mid-woofer speaker grille + tweeter near mirror sail
    const hs = cab.hit([baseX, -0.52, 0.50], dir);
    if (hs) cab.addSpeaker(hs.p, hs.n, 0.068, [0.44, 0.45, 0.48]);
    const ht = cab.hit([baseX, -0.18, 0.58], dir);
    if (ht) cab.addSpeaker(ht.p, ht.n, 0.020, [0.44, 0.45, 0.48], [0.02, 0.02, 0.024], 16);
    // Lower door pocket ambient strip ('amb2')
    const lp = [];
    for (let z = 0.02; z <= 0.54; z += 0.07) {
      const h = cab.hit([baseX, -0.59, z], dir);
      if (h) lp.push(V(h.p.x - s * 0.008, h.p.y, h.p.z));
    }
    if (lp.length >= 3) cab.addGeo('cabin', 'amb2', tubeG(lp, 0.0020, 5, 12));
  }

  // Footwell ambient bars ('amb2') raycast-snapped directly under the dash overhang (never floating!)
  const addFootAmb = (x0, x1, z) => {
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const x = x0 + (x1 - x0) * i / 4;
      const h = cab.hit([x, -0.58, z], [0, 1, 0.25]);
      if (h && h.p.y < -0.22 && h.p.y > -0.54) pts.push(V(h.p.x, h.p.y - 0.005, h.p.z - 0.005));
    }
    if (pts.length >= 2) cab.addGeo('cabin', 'amb2', tubeG(pts, 0.0022, 5, 10));
  };
  addFootAmb(-0.10, 0.12, 0.72);
  addFootAmb(-0.88, -0.60, 0.72);

  // 6. Steering wheel RS6 upgrades: red 12-o'clock marker, red RS MODE button, brushed aluminum paddles BEHIND spokes, red stitch rim
  {
    const wc = cab.nodes.wheel.extras.c || [0.0085, -0.2011, 0.5655];
    const r = cab.nodes.wheel.extras.r || 0.181;
    const tilt = cab.nodes.wheel.extras.tilt || 0.3942;
    const WM = frameOn(wc, [0, Math.sin(tilt), -Math.cos(tilt)], [0, Math.cos(tilt), Math.sin(tilt)]);
    // Red 12-o'clock centering stripe wrapped tightly around rim top
    cab.addGeo('wheel', 'gloss', boxG(0.014, 0.028, 0.028, 0.007, 2), { M: shiftM(WM, 0, r * 0.905, 0.0), col: [0.68, 0.03, 0.04] });
    // Red RS MODE button on front right spoke facing driver (+Z local)
    cab.addGeo('wheel', 'emi_rs', boxG(0.023, 0.019, 0.009, 0.003, 1), { M: shiftM(WM, 0.070, -0.008, 0.014), rect: R512(394, 10, 108, 108) });
    // Brushed aluminum shift paddles tucked BEHIND wheel spokes (-Z local!)
    for (const s of [-1, 1]) {
      const pM = rotM(shiftM(WM, s * 0.102, 0.020, -0.032), [0, 0, 1], s * 0.18);
      cab.addGeo('wheel', 'metal', boxG(0.024, 0.086, 0.005, 0.003, 2), { M: pM, col: [0.46, 0.47, 0.50] });
    }
    // Red contrast stitching along upper inner rim
    const rPts = [];
    for (let a = 0.3; a <= 1.25; a += 0.18) {
      rPts.push(V(Math.cos(a + Math.PI * 0.5) * r * 0.80, Math.sin(a + Math.PI * 0.5) * r * 0.80, 0.008).applyMatrix4(WM));
    }
    addStitchLine(cab, 'wheel', rPts, 0.0014, [0.68, 0.03, 0.04], 0.016);
    const rPts2 = [];
    for (let a = 0.3; a <= 1.25; a += 0.18) {
      rPts2.push(V(Math.cos(-a + Math.PI * 0.5) * r * 0.80, Math.sin(-a + Math.PI * 0.5) * r * 0.80, 0.008).applyMatrix4(WM));
    }
    addStitchLine(cab, 'wheel', rPts2, 0.0014, [0.68, 0.03, 0.04], 0.016);
  }

  // 7. Audi RS6 Seat bolsters & red contrast piping (makes seats look sculpted Valcona RS sport seats!)
  for (const sx of [0, -0.74]) {
    for (const side of [1, -1]) {
      const pts = [];
      for (let z = -0.04; z <= 0.34; z += 0.06) {
        const h = cab.hit([sx + side * 0.21, -0.4, z], [0, -1, 0]);
        if (h) pts.push(V(h.p.x, h.p.y + 0.006, h.p.z));
      }
      if (pts.length >= 3) {
        // Sculpted side bolster roll + RS red piping
        cab.addGeo('cabin', 'soft', tubeG(pts, 0.022, 6, 12), { col: [0.022, 0.023, 0.026] });
        addStitchLine(cab, 'cabin', pts.map(p => V(p.x - side * 0.014, p.y + 0.018, p.z)), 0.0018, [0.68, 0.03, 0.04], 0.020);
      }
    }
  }

  // 8. Frameless Audi rearview mirror (`mir_c`) grounded firmly onto the roof header (y=0.236, z=0.493)!
  cab.addMirrorNode([-0.37, 0.118, 0.50], [0.0, -0.18, -0.98], 0.235, 0.056);

  // 9. Audi RS brushed stainless pedal set tucked low & flush against real firewall
  cab.addPedalSet({ baseX: 0.0, footY: -0.72, wallZ: 0.99, pitch: -0.25 });

  // Target: laptop <120k tris / <1.3MB, phone <45k tris / <650KB
  await saveCabin(cab, out, extraTex, mobile ? { simplifyRatio: 0.62, wheelRatio: 0.45, simplifyError: 0.012 } : {});
}

const which = process.argv.slice(2);
const targets = which.length ? which : ['m4c', 'f80', 'a7b'];
for (const t of targets) {
  if (t === 'm4c') { await buildM4C(false); await buildM4C(true); }
  if (t === 'f80') { await buildF80(false); await buildF80(true); }
  if (t === 'a7b') { await buildA7B(false); await buildA7B(true); }
}
