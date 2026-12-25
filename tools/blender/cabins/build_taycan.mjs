import { enhanceCabin, twillPng, perfPng, svgPng, frame, shift, turn, geo, V, hexLin } from './cab_enh.mjs';

const S = '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';

// Porsche atlas (1024x1024) — aspect-ratio matched so ZERO stretching!
// [0,0,256,256]: Round-safe Porsche Crest on hub dark background
// [256,0,256,256]: Sport Chrono analog dial (crisp white/red ticks + hands)
// [0,256,256,256]: Drive-mode rotary dial ring
// [512,0,512,640]: Portrait-matched lower console OLED HVAC screen (ratio 0.80 -> matches 0.142x0.172!)
const porscheSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="640" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-weight="700">
  <rect width="1024" height="640" fill="#060709"/>
  <!-- Sport Chrono Analog Clock [256,0,256,256] -->
  <g transform="translate(384,128)">
    <circle r="118" fill="#0a0c10" stroke="#424954" stroke-width="6"/>
    <circle r="108" fill="none" stroke="#22262e" stroke-width="2"/>
    ${Array.from({length:60},(_,i)=>{const a=i*6*Math.PI/180,big=i%5===0,r1=big?84:94,r2=105;return `<line x1="${Math.sin(a)*r1}" y1="${-Math.cos(a)*r1}" x2="${Math.sin(a)*r2}" y2="${-Math.cos(a)*r2}" stroke="${i===0?'#ff3528':big?'#f4f7fa':'#808b99'}" stroke-width="${big?5:1.8}"/>`;}).join('')}
    <text y="-58" font-size="24" fill="#ff3e2e" text-anchor="middle">12</text>
    <text y="76" font-size="20" fill="#dce2e8" text-anchor="middle">06</text>
    <text x="-72" y="7" font-size="20" fill="#dce2e8" text-anchor="middle">09</text>
    <text x="72" y="7" font-size="20" fill="#dce2e8" text-anchor="middle">03</text>
    <text y="-24" font-size="14" fill="#ccd4de" text-anchor="middle" letter-spacing="2">CHRONO</text>
    <line x1="0" y1="0" x2="-38" y2="-28" stroke="#f5f8fc" stroke-width="8" stroke-linecap="round"/>
    <line x1="0" y1="0" x2="50" y2="-54" stroke="#f5f8fc" stroke-width="6" stroke-linecap="round"/>
    <line x1="0" y1="24" x2="12" y2="-94" stroke="#ff3022" stroke-width="4" stroke-linecap="round"/>
    <circle r="10" fill="#d4dade"/><circle r="4" fill="#141619"/>
  </g>
  <!-- Portrait-matched Lower Console OLED HVAC Screen [512,0,512,640] (0.80 aspect = 0.142x0.172!) -->
  <g transform="translate(512,0)">
    <rect width="512" height="640" fill="#06080c"/>
    <rect x="14" y="14" width="484" height="612" rx="28" fill="#0a0f18" stroke="#222d3e" stroke-width="4"/>
    <!-- Top shortcut bar -->
    <rect x="30" y="34" width="452" height="64" rx="14" fill="#111926"/>
    ${['CLIM','NAVI','MEDIA','CAR','CHASS'].map((t,i)=>`<text x="${75+i*90}" y="73" font-size="20" fill="${i===0?'#66c4ff':'#9ab0c6'}" text-anchor="middle">${t}</text>`).join('')}
    <!-- Dual-zone Temperatures -->
    <text x="128" y="218" font-size="76" fill="#f4f8fc" text-anchor="middle">20.5</text>
    <text x="206" y="182" font-size="28" fill="#88a2bc">°</text>
    <text x="128" y="268" font-size="26" fill="#ff7652" text-anchor="middle">▲     ▼</text>
    <text x="384" y="218" font-size="76" fill="#f4f8fc" text-anchor="middle">21.0</text>
    <text x="462" y="182" font-size="28" fill="#88a2bc">°</text>
    <text x="384" y="268" font-size="26" fill="#68beff" text-anchor="middle">▲     ▼</text>
    <!-- Center fan + AUTO / A/C -->
    <line x1="36" y1="306" x2="476" y2="306" stroke="#1e2a3a" stroke-width="2"/>
    <text x="256" y="362" font-size="30" fill="#ffaa38" text-anchor="middle" letter-spacing="3">AUTO</text>
    <g fill="#5ec4ff">${[0,1,2,3,4,5,6].map(i=>`<rect x="${174+i*24}" y="${418-i*7}" width="16" height="${20+i*7}" rx="3" opacity="${i<5?1:0.25}"/>`).join('')}</g>
    <text x="256" y="476" font-size="26" fill="#7ecaff" text-anchor="middle" letter-spacing="2">A/C   •   SYNC</text>
    <!-- Bottom seat heat & mode bar -->
    <line x1="36" y1="510" x2="476" y2="510" stroke="#1e2a3a" stroke-width="2"/>
    <text x="108" y="566" font-size="22" fill="#ff8444" text-anchor="middle">SEAT ●●○</text>
    <rect x="190" y="534" width="132" height="50" rx="12" fill="#182436" stroke="#3c6ca0" stroke-width="2"/>
    <text x="256" y="567" font-size="22" fill="#88d8ff" text-anchor="middle">SPORT +</text>
    <text x="404" y="566" font-size="22" fill="#ff8444" text-anchor="middle">SEAT ●●○</text>
  </g>
  <!-- Drive Mode Rotary Dial [0,256,256,256] -->
  <g transform="translate(128,384)">
    <circle r="110" fill="#101216" stroke="#7c8590" stroke-width="10"/>
    <path d="M-78 60A96 96 0 1 1 78 60" fill="none" stroke="#ff3828" stroke-width="8"/>
    <text x="-72" y="-34" font-size="26" fill="#dce4ec" text-anchor="middle">O</text>
    <text x="0" y="-68" font-size="26" fill="#dce4ec" text-anchor="middle">N</text>
    <text x="72" y="-34" font-size="26" fill="#ffb032" text-anchor="middle">S</text>
    <text x="66" y="42" font-size="26" fill="#ff4032" text-anchor="middle">S+</text>
    <circle r="54" fill="#a81016" stroke="#f0f4f8" stroke-width="4"/>
    <text y="10" font-size="22" fill="#ffffff" text-anchor="middle">SPORT</text>
  </g>
  <!-- Porsche Crest (round emblem on hub colour!) [0,0,256,256] -->
  <g transform="translate(128,128)">
    <circle r="126" fill="#16181c"/>
    <circle r="120" fill="#121418" stroke="#3c424c" stroke-width="4"/>
    <path d="M-66 -80H66C66 20 38 70 0 92C-38 70 -66 20 -66 -80Z" fill="#d8ab40" stroke="#221c10" stroke-width="5"/>
    <path d="M-56 -70H0V-10H-56Z" fill="#d8ab40"/>
    <path d="M0 -70H56V-10H0Z" fill="#18181a"/>
    <path d="M0 -55H56V-40H0Z" fill="#b81620"/><path d="M0 -26H56V-11H0Z" fill="#b81620"/>
    <path d="M-56 -10H0V72C-32 49 -52 17 -56 -10Z" fill="#18181a"/>
    <path d="M-56 10H0V25H-47Z" fill="#b81620"/><path d="M-36 40H0V55H-22Z" fill="#b81620"/>
    <path d="M0 -10H56C52 17 32 49 0 72Z" fill="#d8ab40"/>
    <rect x="-22" y="-26" width="44" height="50" rx="5" fill="#c89a34" stroke="#1a1610" stroke-width="3"/>
    <path d="M-5 -12C-3 -17 3 -19 7 -12C10 -5 3 5 5 14H-5C-7 3 -12 0 -5 -12Z" fill="#161618"/>
    <g stroke="#181818" stroke-width="4" stroke-linecap="round">
      <line x1="-45" y1="-55" x2="-10" y2="-55"/><line x1="-43" y1="-40" x2="-10" y2="-40"/><line x1="-40" y1="-25" x2="-12" y2="-25"/>
    </g>
  </g>
</svg>`;

const carbPng = await twillPng({ a: 62, b: 22, tint: [0.95, 0.97, 1.0] });
const uiPng = await svgPng(porscheSvg);
// Subtle dark gunmetal speaker grille (NO white polka dots!)
const spkPng = await perfPng({ base: [62, 66, 72], hole: [10, 11, 13], n: 128, hex: false });

const newTextures = {
  tex_carb: { png: carbPng, rough: 0.22, metal: 0.16, key: 'por_carb' },
  emi_por: { png: uiPng, rough: 0.32, metal: 0.0, key: 'por_emi' },
  tex_por: { png: uiPng, rough: 0.26, metal: 0.35, key: 'por_emi' },
  tex_spk: { png: spkPng, rough: 0.34, metal: 0.65, key: 'por_spk' },
};

const R = (x, y, w, h) => [x / 1024, y / 640, w / 1024, h / 640];
const chrome = hexLin('#b6bdc6');
const darkGloss = hexLin('#0c0e12');
const stitchChalk = hexLin('#c8ced6');

function buildPorsche(X) {
  const { V, hit, hitWheel, add, addStrip, addStitch, lowPoly } = X;

  // 1) Crisp Horizontal Porsche Dashboard Ambient Strip (amb)
  const dashPts = [];
  for (let x = -0.25; x >= -1.03; x -= 0.045) {
    const h = hit([x, -0.208, 0.30], [0, 0, 1], 0.8);
    if (h && h.p.z > 0.60 && h.p.z < 0.78) dashPts.push(h.p.clone().addScaledVector(h.n, 0.0045));
  }
  if (dashPts.length >= 2) addStrip(X.smooth(dashPts, 2, 0.45), 0.0025, 'amb', 6);

  // Driver left curved dash corner
  const drvPts = [];
  for (let x = 0.33; x >= 0.24; x -= 0.025) {
    const h = hit([x, -0.215, 0.30], [0, 0, 1], 0.7);
    if (h && h.p.z > 0.55 && h.p.z < 0.75) drvPts.push(h.p.clone().addScaledVector(h.n, 0.003));
  }
  if (drvPts.length >= 2) addStrip(X.smooth(drvPts, 1, 0.4), 0.0025, 'amb', 6);

  // 2) Left & Right Door Upper Ambient Light Blades (amb) + Lower Pocket Glow (amb2)
  for (const s of [1, -1]) {
    const ox = s > 0 ? 0.15 : -0.75;
    const dir = [s, 0, 0];
    const up = [];
    for (let z = 0.08; z <= 0.62; z += 0.05) {
      const h = hit([ox, -0.235, z], dir, 0.65);
      if (h && Math.abs(h.p.x) > 0.28) up.push(h.p.clone().addScaledVector(h.n, 0.0052));
    }
    if (up.length >= 2) addStrip(X.smooth(up, 2, 0.45), 0.0025, 'amb', 5);

    const lo = [];
    for (let z = 0.12; z <= 0.55; z += 0.055) {
      const h = hit([ox, -0.375, z], dir, 0.65);
      if (h && Math.abs(h.p.x) > 0.28) lo.push(h.p.clone().addScaledVector(h.n, 0.0034));
    }
    if (lo.length >= 2) addStrip(X.smooth(lo, 2, 0.4), 0.0020, 'amb2', 5);
  }

  // 3) Center Console Flanking Ambient Rails (amb2) + Glowing Cupholder Rings (amb2)
  for (const side of [-1, 1]) {
    const rail = [];
    const xP = -0.37 + side * 0.095;
    for (let z = 0.20; z <= 0.60; z += 0.036) {
      const h = hit([xP, -0.20, z], [0, -1, 0], 0.5);
      if (h && h.p.y < -0.32 && h.p.y > -0.52) rail.push(V(h.p.x, h.p.y + 0.0032, h.p.z - 0.002));
    }
    if (rail.length >= 2) addStrip(X.smooth(rail, 2, 0.45), 0.0022, 'amb2', 5);
  }
  for (const cz of [0.332, 0.222]) {
    const h = hit([-0.37, -0.30, cz], [0, -1, 0], 0.4);
    if (h && h.p.y < -0.42) {
      const M = frame(V(-0.37, -0.460, cz), [0, 1, 0], [0, 0, 1]);
      add(geo.torus(0.039, 0.0018, 5, lowPoly ? 16 : 24), { M, k: 'amb2' });
    }
  }

  // 4) Sport Chrono Analog Clock Face (emi_por) — fixed raycast distance to hit z=0.892!
  {
    const hc = hit([-0.37, -0.125, 0.45], [0, 0, 1], 0.65);
    if (hc) {
      const M = frame(V(-0.37, -0.122, hc.p.z - 0.005), [0, 0.30, -0.954]);
      add(geo.torus(0.029, 0.0026, 6, lowPoly ? 18 : 28), { M, k: 'metal', c: chrome });
      add(geo.disc(0.028, lowPoly ? 18 : 28), { M: shift(M, 0, 0, -0.0005), k: 'emi_por', rect: R(256, 0, 256, 256) });
    }
  }

  // 5) Lower Center Console Angled OLED HVAC Display — portrait-matched 512x640 -> zero stretch!
  {
    const h = hit([-0.37, -0.20, 0.51], [0, -1, 0], 0.5);
    if (h) {
      const M = frame(V(-0.37, h.p.y + 0.002, 0.51), [0, 0.812, -0.583]);
      add(geo.box(0.156, 0.188, 0.003, 0.001, 1), { M: shift(M, 0, 0, -0.0018), k: 'tex_carb', uvFn: (x, y, z) => [x * 52, (y + z) * 52] });
      add(geo.plane(0.142, 0.178), { M: shift(M, 0, 0, 0.0015), k: 'emi_por', rect: R(512, 0, 512, 640) });
      add(geo.box(0.162, 0.004, 0.005, 0.001, 1), { M: shift(M, 0, 0.095, 0.001), k: 'metal', c: chrome });
    }
  }

  // 6) Center Air Vent Louver Fins + Chrome Adjusters
  {
    const hv = hit([-0.37, -0.20, 0.615], [0, -1, 0], 0.4);
    if (hv) {
      const M = frame(V(-0.37, hv.p.y + 0.004, 0.615), [0, 0.45, -0.89]);
      X.addLouvers(M, 0.14, 0.022, 0.008, 3, 'gloss', darkGloss);
      add(geo.box(0.012, 0.0045, 0.009, 0.001, 1), { M: shift(M, -0.036, 0, 0.003), k: 'metal', c: chrome });
      add(geo.box(0.012, 0.0045, 0.009, 0.001, 1), { M: shift(M, 0.036, 0, 0.003), k: 'metal', c: chrome });
    }
  }

  // 7) Steering Wheel Enhancements (node: 'wheel') — Round-framed Porsche Crest + Sport Chrono Dial
  const wc = X.extras.wheel?.c || [0.0007, -0.2348, 0.4991];
  const wt = X.extras.wheel?.tilt || 0.3375;
  const wNorm = [0, Math.sin(wt), -Math.cos(wt)];
  {
    const hh = hitWheel([wc[0], wc[1], 0.25], [0, 0, 1], 0.5);
    const cp = hh ? hh.p.clone().addScaledVector(hh.n, 0.002) : V(wc[0], wc[1], wc[2] - 0.026);
    const M = frame(cp, hh ? hh.n : wNorm);
    // Round emblem disc with thin dark bezel — ZERO square corners!
    add(geo.torus(0.029, 0.0018, 5, lowPoly ? 16 : 24), { M, node: 'wheel', k: 'metal', c: chrome });
    add(geo.disc(0.0285, lowPoly ? 16 : 24), { M: shift(M, 0, 0, 0.0005), node: 'wheel', k: 'tex_por', rect: R(0, 0, 256, 256) });
  }
  {
    const hd = hitWheel([wc[0] - 0.068, wc[1] - 0.056, 0.25], [0, 0, 1], 0.5);
    const cp = hd ? hd.p.clone().addScaledVector(hd.n, 0.004) : V(wc[0] - 0.068, wc[1] - 0.056, wc[2] - 0.018);
    const M = frame(cp, wNorm);
    add(geo.cyl(0.021, 0.008, lowPoly ? 16 : 24), { M, node: 'wheel', k: 'metal', c: chrome });
    add(geo.disc(0.0195, lowPoly ? 16 : 24), { M: shift(M, 0, 0, 0.0045), node: 'wheel', k: 'emi_por', rect: R(0, 256, 256, 256) });
  }
  {
    const M = frame(V(wc[0], wc[1] - 0.11, wc[2] - 0.012), wNorm);
    add(geo.box(0.036, 0.068, 0.004, 0.001, 1), { M, node: 'wheel', k: 'tex_carb', uvFn: (x, y, z) => [x * 58, y * 58] });
  }

  // 8) Subtle Dark Gunmetal Bose Speaker Grilles on Doors
  for (const s of [1, -1]) {
    const hs = hit([s > 0 ? 0.15 : -0.75, -0.355, 0.44], [s, 0, 0], 0.65);
    if (!hs) continue;
    const M = frame(hs.p.clone().addScaledVector(hs.n, 0.0022), hs.n);
    add(geo.torus(0.034, 0.0024, 6, lowPoly ? 16 : 24), { M, k: 'metal', c: chrome });
    add(geo.disc(0.033, lowPoly ? 16 : 24), { M: shift(M, 0, 0, -0.0004), k: 'tex_spk', uvFn: (x, y, z) => [z * 58, y * 58] });
  }

  // 9) Contrast Chalk Stitching along Horizontal Dash Upper Lip
  const st = [];
  for (let x = -0.26; x >= -1.02; x -= 0.05) {
    const h = hit([x, -0.18, 0.30], [0, 0, 1], 0.8);
    if (h) st.push(h.p.clone().addScaledVector(h.n, 0.0018));
  }
  if (st.length >= 2) addStitch(X.smooth(st, 2, 0.4), stitchChalk, 0.007, 0.004, 0.001);
  // Note: OEM Taycan pedals are already crisp metallic + black rubber, so NO duplicate pedals added!
}

for (const lowPoly of [false, true]) {
  await enhanceCabin({
    name: 'taycan',
    inPath: `${S}/h-B2/orig/taycan${lowPoly ? '_m' : ''}.glb`,
    outPath: `${S}/h-B2/out/taycan${lowPoly ? '_m' : ''}.glb`,
    lowPoly,
    baseSimplify: lowPoly ? { cabin: { soft: 0.84, metal: 0.85 } } : {},
    newTextures,
    texResize: lowPoly ? [512, 512] : [1024, 1024],
    texQuality: lowPoly ? 72 : 82,
    enhance: buildPorsche,
  });
}
