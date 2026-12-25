import { enhanceCabin, twillPng, perfPng, svgPng, frame, shift, turn, geo, V, hexLin } from './cab_enh.mjs';

const S = '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';

const lamboSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-weight="800">
  <rect width="1024" height="512" fill="#060708"/>
  <!-- Red Fighter-Jet START Button [0,0,256,256] -->
  <g transform="translate(128,128)">
    <polygon points="-98,-56 0,-112 98,-56 98,56 0,112 -98,56" fill="#2c0507" stroke="#ff2b22" stroke-width="10"/>
    <polygon points="-78,-44 0,-88 78,-44 78,44 0,88 -78,44" fill="#c01018" stroke="#ff6248" stroke-width="4"/>
    <text y="-16" font-size="30" fill="#ffffff" text-anchor="middle" letter-spacing="2">ENGINE</text>
    <text y="22" font-size="38" fill="#ffffff" text-anchor="middle" letter-spacing="3">START</text>
    <text y="52" font-size="22" fill="#ffd2c8" text-anchor="middle">STOP</text>
  </g>
  <!-- Toggle switch backlit icons [256,0,512,256] -->
  <g transform="translate(256,0)">
    <rect width="512" height="256" fill="#08090c"/>
    ${[['WIN','#ffad28'],['DOOR','#ffd240'],['ESP','#ff4a2e'],['LIFT','#ffaa28'],['A/C','#66c8ff'],['HAZ','#ff2c24']].map(([t,c],i)=>`
      <rect x="${14+i*82}" y="26" width="72" height="204" rx="8" fill="#101216" stroke="#2d323a" stroke-width="2"/>
      <polygon points="${50+i*82},44 ${66+i*82},54 ${66+i*82},72 ${50+i*82},82 ${34+i*82},72 ${34+i*82},54" fill="${c}" opacity="0.9"/>
      <text x="${50+i*82}" y="198" font-size="16" fill="#eef2f6" text-anchor="middle">${t}</text>
    `).join('')}
  </g>
  <!-- Climate strip [512,256,512,256] -->
  <g transform="translate(512,256)">
    <rect width="512" height="256" fill="#07080b"/>
    <rect x="16" y="34" width="480" height="188" rx="14" fill="#0d0f14" stroke="#363b42" stroke-width="3"/>
    <text x="108" y="140" font-size="58" fill="#ff9e28" text-anchor="middle">21°</text>
    <text x="256" y="114" font-size="26" fill="#eef2f6" text-anchor="middle">AUTO</text>
    <text x="256" y="156" font-size="22" fill="#68c6ff" text-anchor="middle">A/C   MAX</text>
    <text x="404" y="140" font-size="58" fill="#ff9e28" text-anchor="middle">21°</text>
  </g>
  <!-- ANIMA [768,0,256,256] -->
  <g transform="translate(768,0)">
    <rect width="256" height="256" fill="#07080a"/>
    <polygon points="128,22 224,78 224,178 128,234 32,178 32,78" fill="#0f1216" stroke="#ff9c24" stroke-width="6"/>
    <text x="128" y="96" font-size="24" fill="#9da8b5" text-anchor="middle">STRADA</text>
    <text x="128" y="138" font-size="32" fill="#ffd21e" text-anchor="middle">SPORT</text>
    <text x="128" y="178" font-size="24" fill="#ff4828" text-anchor="middle">CORSA</text>
  </g>
</svg>`;

const carbPng = await twillPng({ a: 66, b: 22, tint: [1.0, 0.98, 0.96] });
const uiPng = await svgPng(lamboSvg);
// Dark stealth forged hex speaker grille (NO bright polka dots!)
const spkHexPng = await perfPng({ base: [48, 52, 58], hole: [8, 9, 11], n: 128, hex: true });

const newTextures = {
  tex_carb: { png: carbPng, rough: 0.2, metal: 0.2, key: 'lmb_carb' },
  emi_lmb: { png: uiPng, rough: 0.3, metal: 0.0, key: 'lmb_emi' },
  tex_hex: { png: spkHexPng, rough: 0.3, metal: 0.6, key: 'lmb_hex' },
};

const R = (x, y, w, h) => [x / 1024, y / 512, w / 1024, h / 512];
const gunmetal = hexLin('#6e747c');
const alum = hexLin('#8e959e');
const redAcc = hexLin('#d81e1a');
const darkGloss = hexLin('#0c0e11');

function buildLambo(X) {
  const { V, hit, add, addStrip, addStitch, lowPoly } = X;

  // 1) Crisp Angular Lamborghini Passenger Dash Ambient Blade — snapped directly to the REAL red crease (y=-0.382, z=0.808)!
  const dashPts = [];
  for (let x = -0.22; x >= -0.96; x -= 0.05) {
    const h = hit([x, -0.382, 0.40], [0, 0, 1], 0.7);
    if (h && h.p.z > 0.76 && h.p.z < 0.88) dashPts.push(V(h.p.x, h.p.y - 0.002, h.p.z - 0.008));
  }
  if (dashPts.length >= 2) addStrip(X.smooth(dashPts, 1, 0.35), 0.0028, 'amb', 4);

  // Subtle upper instrument brow accent left & right of binnacle
  for (const [x0, y0, x1, y1] of [[0.18, -0.23, 0.26, -0.32], [-0.19, -0.23, -0.26, -0.32]]) {
    const p0 = hit([x0, y0, 0.45], [0, 0, 1], 0.7);
    const p1 = hit([x1, y1, 0.45], [0, 0, 1], 0.7);
    if (p0 && p1) addStrip([p0.p.clone().addScaledVector(p0.n, 0.003), p1.p.clone().addScaledVector(p1.n, 0.003)], 0.0020, 'amb', 4);
  }

  // 2) Fighter-Jet Center Console Glowing Flanking Blades (amb2) — tighter & cleaner
  for (const side of [-1, 1]) {
    const rail = [];
    const xp = -0.35 + side * 0.112;
    for (let z = 0.42; z <= 0.70; z += 0.04) {
      const h = hit([xp, -0.25, z], [0, -1, 0], 0.55);
      if (h && h.p.y < -0.36 && h.p.y > -0.58) rail.push(V(h.p.x, h.p.y + 0.0030, h.p.z - 0.002));
    }
    if (rail.length >= 2) addStrip(X.smooth(rail, 1, 0.35), 0.0019, 'amb2', 4);
  }

  // 3) Door Upper Angular Light Blades (amb) + Carbon Inlays + Dark Hex Speaker Grilles
  for (const s of [1, -1]) {
    const ox = s > 0 ? 0.05 : -0.65;
    const dir = [s, 0, 0];
    const upPts = [];
    for (let z = 0.10; z <= 0.65; z += 0.055) {
      const h = hit([ox, -0.325, z], dir, 0.6);
      if (h && Math.abs(h.p.x) > 0.25) upPts.push(h.p.clone().addScaledVector(h.n, 0.0055));
    }
    if (upPts.length >= 2) addStrip(X.smooth(upPts, 1, 0.35), 0.0028, 'amb', 4);

    // Lower pocket/edge ambient line (amb2)
    const loPts = [];
    for (let z = 0.16; z <= 0.58; z += 0.06) {
      const h = hit([ox, -0.48, z], dir, 0.6);
      if (h && Math.abs(h.p.x) > 0.25) loPts.push(h.p.clone().addScaledVector(h.n, 0.0055));
    }
    if (loPts.length >= 2) addStrip(X.smooth(loPts, 1, 0.35), 0.0020, 'amb2', 4);

    // Sleek angled Carbon Fiber inlay strip pushed cleanly INSIDE the cabin on the grey door card
    const hd = hit([ox, -0.365, 0.35], dir, 0.6);
    if (hd) {
      const M = turn(frame(hd.p.clone().addScaledVector(hd.n, 0.0045), hd.n), [0, 0, 1], s * -0.05);
      add(geo.box(0.28, 0.036, 0.004, 0.001, 1), { M, k: 'tex_carb', uvFn: (x, y, z) => [z * 38, y * 38] });
      add(geo.box(0.284, 0.003, 0.005, 0.0005, 1), { M: shift(M, 0, 0.019, 0.001), k: 'metal', c: gunmetal });
      add(geo.box(0.284, 0.003, 0.005, 0.0005, 1), { M: shift(M, 0, -0.019, 0.001), k: 'metal', c: gunmetal });
    }

    // Stealth Hexagonal Metallic Speaker Grille on lower-forward door
    const hs = hit([ox, -0.468, 0.60], dir, 0.6);
    if (hs) {
      const M = frame(hs.p.clone().addScaledVector(hs.n, 0.0028), hs.n);
      add(geo.hexRing(0.044, 0.036, 0.004), { M, k: 'metal', c: gunmetal });
      add(geo.hexPlate(0.038, 0.002, 0), { M: shift(M, 0, 0, -0.0005), k: 'tex_hex', uvFn: (x, y, z) => [z * 58, y * 58] });
    }
  }

  // 4) Hexagonal Air Vent Bezels & Fins flanking upper console
  for (const [vx, vy, yaw] of [[-0.24, -0.365, 0.12], [-0.46, -0.365, -0.12]]) {
    const hv = hit([vx, vy, 0.45], [0, 0, 1], 0.65);
    if (hv) {
      const M = turn(frame(hv.p.clone().addScaledVector(hv.n, 0.004), [0, 0.15, -0.99]), [0, 1, 0], yaw);
      add(geo.hexRing(0.030, 0.023, 0.007), { M, k: 'metal', c: gunmetal });
      X.addLouvers(shift(M, 0, 0, 0.002), 0.038, 0.028, 0.005, 3, 'gloss', darkGloss);
    }
  }

  // 5) Center Console Carbon Tunnel Side Plates + Crisp Red Hex START Frame
  {
    const hs = hit([-0.35, -0.30, 0.515], [0, -1, 0], 0.45);
    if (hs) {
      const M = frame(V(-0.35, hs.p.y + 0.009, 0.515), [0, 0.89, -0.45]);
      add(geo.hexRing(0.026, 0.020, 0.005), { M: shift(M, 0, 0, -0.001), k: 'metal', c: alum });
      add(geo.hexPlate(0.0205, 0.003, 0.001), { M: shift(M, 0, 0, 0.002), k: 'emi_lmb', rect: R(0, 0, 256, 256) });
    }
    for (const side of [-1, 1]) {
      const M = turn(frame(V(-0.35 + side * 0.095, -0.482, 0.58), [side * 0.25, 0.86, -0.44]), [0, 1, 0], 0);
      add(geo.box(0.026, 0.22, 0.004, 0.001, 1), { M, k: 'tex_carb', uvFn: (x, y, z) => [x * 52, (y + z) * 52] });
    }
  }

  // 6) Forged Anodized Aluminum Column-Mounted Shift Paddles (slightly darker satin gunmetal!)
  for (const s of [1, -1]) {
    const M = turn(frame(V(-0.003 + s * 0.132, -0.315, 0.635), [0, 0.2, -0.98]), [0, 0, 1], s * -0.14);
    add(geo.box(0.028, 0.125, 0.005, 0.002, 1), { M, k: 'metal', c: alum });
    add(geo.box(0.020, 0.004, 0.006, 0.0005, 1), { M: shift(M, 0, 0.044, 0.001), k: 'gloss', c: redAcc });
  }

  // 7) Contrast Red Stitching along Passenger Dash Edge
  const st = [];
  for (let x = -0.22; x >= -0.94; x -= 0.055) {
    const h = hit([x, -0.30, 0.35], [0, 0, 1], 0.9);
    if (h) st.push(h.p.clone().addScaledVector(h.n, 0.002));
  }
  if (st.length >= 2) addStitch(X.smooth(st, 1, 0.35), redAcc, 0.007, 0.004, 0.0011);
  // Note: OEM Aventador pedals are already crisp aluminum, so NO duplicate pedals added!
}

for (const lowPoly of [false, true]) {
  await enhanceCabin({
    name: 'avent',
    inPath: `${S}/h-B2/orig/avent${lowPoly ? '_m' : ''}.glb`,
    outPath: `${S}/h-B2/out/avent${lowPoly ? '_m' : ''}.glb`,
    lowPoly,
    newTextures,
    texResize: lowPoly ? [384, 384] : [768, 768],
    texQuality: lowPoly ? 62 : 76,
    enhance: buildLambo,
  });
}
