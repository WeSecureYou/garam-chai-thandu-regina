import { enhanceCabin, twillPng, svgPng, perfPng, frame, shift, turn, geo, V, hexLin } from './cab_enh.mjs';

const S = '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';

const amgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-weight="700">
  <rect width="1024" height="512" fill="#060709"/>
  <!-- Climate bar [0,0,1024,128] -->
  <g transform="translate(0,0)">
    <rect width="1024" height="128" fill="#050608"/>
    <rect x="6" y="8" width="1012" height="112" rx="12" fill="#090b0f" stroke="#2c3542" stroke-width="3"/>
    <text x="86" y="79" font-size="48" fill="#f0f5fa" text-anchor="middle">21.0</text>
    <text x="150" y="54" font-size="20" fill="#92a4b8">°C</text>
    <path d="M210 38L230 64L210 90" fill="none" stroke="#ff5e3a" stroke-width="5" stroke-linecap="round"/>
    <text x="315" y="74" font-size="30" fill="#ffb042" text-anchor="middle">AUTO</text>
    <text x="430" y="74" font-size="30" fill="#6ec8ff" text-anchor="middle">A/C</text>
    <rect x="490" y="32" width="44" height="64" rx="8" fill="#0e131b" stroke="#425062" stroke-width="2"/>
    <circle cx="512" cy="54" r="7" fill="#ff3c2e"/>
    <text x="512" y="84" font-size="13" fill="#a8b8c8" text-anchor="middle">SYNC</text>
    <text x="615" y="74" font-size="26" fill="#e0e8f2" text-anchor="middle">MENU</text>
    <text x="725" y="74" font-size="26" fill="#6ec8ff" text-anchor="middle">MAX</text>
    <path d="M815 38L795 64L815 90" fill="none" stroke="#5ab4ff" stroke-width="5" stroke-linecap="round"/>
    <text x="916" y="79" font-size="48" fill="#f0f5fa" text-anchor="middle">21.0</text>
    <text x="980" y="54" font-size="20" fill="#92a4b8">°C</text>
  </g>
  <!-- Start Engine Stop [0,128,256,256] -->
  <g transform="translate(0,128)">
    <rect width="256" height="256" fill="#0a0a0c"/>
    <circle cx="128" cy="128" r="108" fill="#180507" stroke="#c8cdd4" stroke-width="10"/>
    <circle cx="128" cy="128" r="92" fill="none" stroke="#ff2b2b" stroke-width="6"/>
    <path d="M128 58V92" stroke="#ff5252" stroke-width="8" stroke-linecap="round"/>
    <path d="M104 68A32 32 0 1 0 152 68" fill="none" stroke="#ff5252" stroke-width="7" stroke-linecap="round"/>
    <text x="128" y="150" font-size="34" fill="#ffffff" text-anchor="middle">ENGINE</text>
    <text x="128" y="182" font-size="26" fill="#ff7878" text-anchor="middle">START/STOP</text>
  </g>
  <!-- AMG Touchpad [256,128,256,256] -->
  <g transform="translate(256,128)">
    <rect width="256" height="256" fill="#07080a"/>
    <rect x="20" y="20" width="216" height="216" rx="28" fill="#0b0d12" stroke="#2c3440" stroke-width="3"/>
    <text x="128" y="128" font-size="42" fill="#e2e8f0" text-anchor="middle" letter-spacing="4" font-style="italic">AMG</text>
    <line x1="68" y1="152" x2="188" y2="152" stroke="#ff4a30" stroke-width="4" stroke-linecap="round"/>
    <path d="M84 186H172" stroke="#5a6b80" stroke-width="4" stroke-linecap="round"/>
    <circle cx="96" cy="208" r="5" fill="#70b8ff"/><circle cx="128" cy="208" r="5" fill="#70b8ff"/><circle cx="160" cy="208" r="5" fill="#70b8ff"/>
  </g>
  <!-- Console shortcut buttons [512,128,512,128] -->
  <g transform="translate(512,128)">
    <rect width="512" height="128" fill="#050608"/>
    ${['NAV','RADIO','MEDIA','TEL','VEH'].map((t,i)=>`<rect x="${6+i*101}" y="14" width="94" height="100" rx="12" fill="#0c0f14" stroke="#2d3540" stroke-width="2"/><text x="${53+i*101}" y="74" font-size="22" fill="#e6edf5" text-anchor="middle">${t}</text>`).join('')}
  </g>
  <!-- AMG wordmark [0,384,1024,128] -->
  <g transform="translate(0,384)">
    <rect width="1024" height="128" fill="#040507"/>
    <text x="512" y="84" font-size="68" fill="#f0f5fa" text-anchor="middle" letter-spacing="18" font-style="italic">/// AMG</text>
  </g>
</svg>`;

const carbPng = await twillPng({ a: 64, b: 22, tint: [0.95, 0.97, 1.0] });
const uiPng = await svgPng(amgSvg);
// Subtle dark brushed gunmetal speaker grille (NO white polka dots!)
const spkPng = await perfPng({ base: [64, 68, 74], hole: [10, 11, 13], n: 128, hex: false });

const newTextures = {
  tex_carb: { png: carbPng, rough: 0.22, metal: 0.16, key: 'amg_carb' },
  emi_amg: { png: uiPng, rough: 0.35, metal: 0.0, key: 'amg_emi' },
  tex_spk: { png: spkPng, rough: 0.34, metal: 0.65, key: 'amg_spk' },
};

const R = (x, y, w, h) => [x / 1024, y / 512, w / 1024, h / 512];
const stitchRed = hexLin('#c81e24');
const darkGloss = hexLin('#090b0e');
const chrome = hexLin('#b6bcc4');
const rubber = hexLin('#111214');

function buildAmg(X) {
  const { V, hit, add, addStrip, addStitch, lowPoly } = X;

  // 1) Wraparound AMG Dashboard Ambient Strip (amb) right on the passenger metal trim seam (y=-0.242)
  const passDash = [];
  for (let x = -0.49; x >= -1.02; x -= 0.04) {
    const h = hit([x, -0.244, 0.30], [0, 0, 1], 0.8);
    if (h && h.p.z > 0.60 && h.p.z < 0.78 && h.n.z < -0.5) {
      passDash.push(h.p.clone().addScaledVector(h.n, 0.0045));
    }
  }
  if (passDash.length >= 2) addStrip(X.smooth(passDash, 2, 0.45), 0.0027, 'amb', 6);

  // Under the wide floating twin-screen housing (x = 0.18 -> -0.47)
  const scrUnder = [];
  for (let x = 0.18; x >= -0.47; x -= 0.045) {
    const h = hit([x, -0.242, 0.35], [0, 0, 1], 0.65);
    if (h && h.p.z > 0.57 && h.p.z < 0.66) scrUnder.push(h.p.clone().addScaledVector(h.n, 0.0025));
  }
  if (scrUnder.length >= 2) addStrip(X.smooth(scrUnder, 2, 0.45), 0.0022, 'amb', 5);

  // Driver left dash wing under cluster edge
  const leftWing = [];
  for (let x = 0.29; x >= 0.19; x -= 0.025) {
    const h = hit([x, -0.244, 0.30], [0, 0, 1], 0.7);
    if (h && h.p.z > 0.58 && h.p.z < 0.72) leftWing.push(h.p.clone().addScaledVector(h.n, 0.0028));
  }
  if (leftWing.length >= 2) addStrip(X.smooth(leftWing, 1, 0.4), 0.0024, 'amb', 5);

  // 2) Signature Glowing AMG Turbine Air Vent Rings (3 center + 2 outer)
  for (const [vx, vy, vr] of [[-0.258, -0.292, 0.024], [-0.355, -0.292, 0.024], [-0.452, -0.292, 0.024]]) {
    const h = hit([vx, vy, 0.30], [0, 0, 1], 0.7);
    if (!h) continue;
    const M = frame(V(vx, vy, h.p.z - 0.002), [0, -0.22, -1]);
    add(geo.torus(vr, lowPoly ? 0.002 : 0.0017, 5, lowPoly ? 16 : 24), { M: shift(M, 0, 0, 0.001), k: 'amb' });
    add(geo.cyl(0.0055, 0.006, 12), { M: shift(M, 0, 0, -0.006), k: 'metal', c: chrome });
  }
  for (const [vx, vy, yaw] of [[0.262, -0.258, 0.25], [-0.952, -0.258, -0.25]]) {
    const h = hit([vx, vy, 0.25], [0, 0, 1], 0.7);
    if (!h) continue;
    const M = turn(frame(V(vx, vy, h.p.z - 0.005), [0, -0.15, -1]), [0, 1, 0], yaw);
    add(geo.torus(0.022, lowPoly ? 0.002 : 0.0017, 5, lowPoly ? 14 : 20), { M, k: 'amb' });
  }

  // 3) Left & Right Door Upper Ambient Light Blades (amb) + Lower Pocket Glow (amb2)
  for (const s of [1, -1]) {
    const doorX0 = s > 0 ? 0.15 : -0.75;
    const doorDir = [s, 0, 0];
    const upperPts = [];
    for (let z = 0.06; z <= 0.58; z += 0.05) {
      const h = hit([doorX0, -0.215, z], doorDir, 0.65);
      if (h && Math.abs(h.p.x) > 0.28) upperPts.push(h.p.clone().addScaledVector(h.n, 0.0052));
    }
    if (upperPts.length >= 2) addStrip(X.smooth(upperPts, 2, 0.45), 0.0027, 'amb', 5);

    const lowPts = [];
    for (let z = 0.14; z <= 0.52; z += 0.055) {
      const h = hit([doorX0, -0.425, z], doorDir, 0.7);
      if (h && Math.abs(h.p.x) > 0.28) lowPts.push(h.p.clone().addScaledVector(h.n, 0.0032));
    }
    if (lowPts.length >= 2) addStrip(X.smooth(lowPts, 2, 0.4), 0.0020, 'amb2', 5);
  }

  // 4) Sweeping Center Console Waterfall Ambient Rails (amb2)
  for (const side of [-1, 1]) {
    const railPts = [];
    const xProbe = -0.355 + side * 0.130;
    for (let z = 0.16; z <= 0.535; z += 0.035) {
      const h = hit([xProbe, -0.25, z], [0, -1, 0], 0.5);
      if (h && h.p.y < -0.40 && h.p.y > -0.60) {
        railPts.push(V(h.p.x, h.p.y + 0.0032, h.p.z - 0.0018));
      }
    }
    if (railPts.length >= 2) addStrip(X.smooth(railPts, 2, 0.45), 0.0020, 'amb2', 5);
  }

  // 5) Illuminated Climate OLED Bar & Shortcut Buttons — flush on exact sloped bezel face
  {
    const hc = hit([-0.355, -0.355, 0.35], [0, 0, 1], 0.5);
    if (hc) {
      const M = frame(V(-0.355, -0.354, hc.p.z - 0.002), [0, 0.58, -0.815]);
      add(geo.box(0.178, 0.024, 0.003, 0.001, 1), { M: shift(M, 0, 0, -0.001), k: 'gloss', c: darkGloss });
      add(geo.plane(0.172, 0.021), { M: shift(M, 0, 0, 0.0012), k: 'emi_amg', rect: R(0, 0, 1024, 128) });
    }
    const hb = hit([-0.355, -0.415, 0.35], [0, 0, 1], 0.5);
    if (hb) {
      const M = frame(V(-0.355, -0.415, hb.p.z - 0.003), [0, 0.55, -0.835]);
      add(geo.box(0.148, 0.021, 0.003, 0.001, 1), { M: shift(M, 0, 0, -0.001), k: 'gloss', c: darkGloss });
      add(geo.plane(0.142, 0.018), { M: shift(M, 0, 0, 0.0012), k: 'emi_amg', rect: R(512, 128, 512, 128) });
    }
  }
  // Glowing AMG Touchpad overlay flush at z=0.24
  {
    const ht = hit([-0.355, -0.30, 0.24], [0, -1, 0], 0.4);
    if (ht) {
      const M = frame(V(-0.355, ht.p.y + 0.0025, 0.24), ht.n, [0, 0, 1]);
      add(geo.plane(0.052, 0.052), { M, k: 'emi_amg', rect: R(256, 128, 256, 256) });
    }
  }
  // Passenger dash subtle illuminated /// AMG emblem (aligned on y=-0.24 metal trim)
  {
    const hp = hit([-0.72, -0.240, 0.30], [0, 0, 1], 0.7);
    if (hp) {
      const M = frame(hp.p.clone().addScaledVector(hp.n, 0.0025), hp.n);
      add(geo.plane(0.095, 0.013), { M, k: 'emi_amg', rect: R(0, 384, 1024, 128) });
    }
  }

  // 6) Subtle Dark Brushed Gunmetal Burmester Speaker Grilles on Doors
  for (const s of [1, -1]) {
    const hs = hit([s > 0 ? 0.15 : -0.75, -0.325, 0.42], [s, 0, 0], 0.65);
    if (!hs) continue;
    const M = frame(hs.p.clone().addScaledVector(hs.n, 0.0020), hs.n);
    add(geo.torus(0.036, 0.0026, 6, lowPoly ? 16 : 24), { M, k: 'metal', c: chrome });
    add(geo.disc(0.035, lowPoly ? 16 : 24), { M: shift(M, 0, 0, -0.0005), k: 'tex_spk', uvFn: (x, y, z) => [z * 58, y * 58] });
  }

  // 7) Contrast Red Topstitching along Passenger Dash Brow
  const stPts = [];
  for (let x = -0.49; x >= -0.98; x -= 0.045) {
    const h = hit([x, -0.175, 0.30], [0, 0, 1], 0.8);
    if (h) stPts.push(h.p.clone().addScaledVector(h.n, 0.0018));
  }
  if (stPts.length >= 2) addStitch(X.smooth(stPts, 2, 0.4), stitchRed, 0.007, 0.004, 0.0011);

  // 8) Clean Brushed Aluminum Sports Pedals tucked down on firewall (NOT floating behind wheel!)
  for (const [px, pw, ph, tilt] of [[-0.085, 0.034, 0.095, -0.45], [0.025, 0.062, 0.062, -0.35], [0.125, 0.046, 0.095, -0.52]]) {
    const hf = hit([px, -0.68, 0.60], [0, 0, 1], 0.6);
    const pz = hf ? hf.p.z - 0.01 : 0.82;
    const M = turn(frame(V(px, -0.71, pz), [0, 0.36, -0.93]), [1, 0, 0], tilt);
    add(geo.box(pw, ph, 0.005, 0.002, 1), { M, k: 'metal', c: chrome });
    for (let i = 0; i < 3; i++) {
      const ry = -ph * 0.28 + i * ph * 0.28;
      add(geo.box(pw * 0.72, 0.005, 0.003, 0.001, 1), { M: shift(M, 0, ry, 0.0035), k: 'soft', c: rubber });
    }
  }
}

for (const lowPoly of [false, true]) {
  await enhanceCabin({
    name: 'gt63',
    inPath: `${S}/h-B2/orig/gt63${lowPoly ? '_m' : ''}.glb`,
    outPath: `${S}/h-B2/out/gt63${lowPoly ? '_m' : ''}.glb`,
    lowPoly,
    baseSimplify: lowPoly
      ? { cabin: { gloss: 0.72, soft: 0.78, metal: 0.65 }, wheel: { metal: 0.48, soft: 0.85 } }
      : { cabin: { gloss: 0.56, soft: 0.66, metal: 0.48 }, wheel: { metal: 0.36, soft: 0.72 } },
    newTextures,
    texResize: lowPoly ? [512, 512] : [1024, 1024],
    texQuality: lowPoly ? 70 : 78,
    enhance: buildAmg,
  });
}
