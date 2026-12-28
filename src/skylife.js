// Dense, realistic Regina sky life in 6 instanced/shader draw calls:
// 1. aircraftMesh  - High-altitude airliners, YQR runway approach jet, small prop planes, downtown helicopter + night strobes
// 2. trailsMesh    - Dual-core spreading/fading contrails + helicopter night searchlight cone
// 3. birdsMesh     - Sculpted 3D geese in V-formations, dusk starling/crow murmuration, soaring prairie hawks
// 4. leisureMesh   - Ribbed hot-air balloons (summer morning/evening) + bowed park kites with waving tails
// 5. motesMesh     - Summer drifting cottonwood seeds / winter low-sun ice-crystal diamond dust glitter
// 6. pillarMesh    - Rare winter low-sun vertical sun pillar
//
// Zero per-frame JS allocations. All animation runs in vertex shaders from shared uniforms.
import * as THREE from 'three';
import { RUNWAY } from './plane.js';

// --- Geometry packing helpers (non-indexed BufferGeometry with custom attributes) ---
function pushTri(out, ax, ay, az, bx, by, bz, cx, cy, cz, kind, part, uv = [0, 0, 1, 0, 0.5, 1]) {
  out.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  out.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  out.kind.push(kind, kind, kind);
  out.part.push(part, part, part);
  out.uv.push(uv[0], uv[1], uv[2], uv[3], uv[4], uv[5]);
}

function pushQuad(out, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, kind, part) {
  pushTri(out, ax, ay, az, bx, by, bz, cx, cy, cz, kind, part, [0, 0, 1, 0, 1, 1]);
  pushTri(out, ax, ay, az, cx, cy, cz, dx, dy, dz, kind, part, [0, 0, 1, 1, 0, 1]);
}

function addBox(out, x, y, z, w, h, d, kind, part) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
  pushQuad(out, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, kind, part); // +Z
  pushQuad(out, x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, kind, part); // -Z
  pushQuad(out, x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, kind, part); // +Y
  pushQuad(out, x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, kind, part); // -Y
  pushQuad(out, x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, kind, part); // +X
  pushQuad(out, x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, kind, part); // -X
}

function addTubeZ(out, cx, cy, z0, z1, r0, r1, segs, kind, part, smoothNormals = true) {
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ax = cx + c0 * r0, ay = cy + s0 * r0;
    const bx = cx + c1 * r0, by = cy + s1 * r0;
    const ccx = cx + c1 * r1, ccy = cy + s1 * r1;
    const dx = cx + c0 * r1, dy = cy + s0 * r1;
    const base = out.norm.length;
    pushQuad(out, ax, ay, z0, bx, by, z0, ccx, ccy, z1, dx, dy, z1, kind, part);
    if (smoothNormals) {
      const n = [c0, s0, 0, c1, s1, 0, c1, s1, 0, c0, s0, 0, c1, s1, 0, c0, s0, 0];
      for (let k = 0; k < 18; k++) out.norm[base + k] = n[k];
    }
  }
}

function addConeZ(out, cx, cy, zBase, zTip, r, segs, kind, part, flip = false) {
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ax = cx + c0 * r, ay = cy + s0 * r;
    const bx = cx + c1 * r, by = cy + s1 * r;
    if (flip) pushTri(out, bx, by, zBase, ax, ay, zBase, cx, cy, zTip, kind, part);
    else pushTri(out, ax, ay, zBase, bx, by, zBase, cx, cy, zTip, kind, part);
  }
}

function addDiamondLight(out, x, y, z, r, kind, part) {
  // Small octahedron light bulb (reads clearly as a glowing point at altitude, never a card)
  const t = [x, y + r, z], b = [x, y - r, z];
  const n = [x, y, z + r], s = [x, y, z - r], e = [x + r, y, z], w = [x - r, y, z];
  pushTri(out, n[0], n[1], n[2], e[0], e[1], e[2], t[0], t[1], t[2], kind, part);
  pushTri(out, e[0], e[1], e[2], s[0], s[1], s[2], t[0], t[1], t[2], kind, part);
  pushTri(out, s[0], s[1], s[2], w[0], w[1], w[2], t[0], t[1], t[2], kind, part);
  pushTri(out, w[0], w[1], w[2], n[0], n[1], n[2], t[0], t[1], t[2], kind, part);
  pushTri(out, e[0], e[1], e[2], n[0], n[1], n[2], b[0], b[1], b[2], kind, part);
  pushTri(out, s[0], s[1], s[2], e[0], e[1], e[2], b[0], b[1], b[2], kind, part);
  pushTri(out, w[0], w[1], w[2], s[0], s[1], s[2], b[0], b[1], b[2], kind, part);
  pushTri(out, n[0], n[1], n[2], w[0], w[1], w[2], b[0], b[1], b[2], kind, part);
}

function toGeometry(out) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out.norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(out.kind, 1));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(out.part, 1));
  return g;
}

// --- 1. Sculpted Aircraft Geometry (3 templates packed into 1 InstancedMesh) ---
// Forward is +Z, Up is +Y, Right is -X (so +X is left wing / red nav, -X is right wing / green nav)
// part: 0=fuselage white, 1=livery color (tail/stripe), 2=wing/metal/dark, 3=spinning rotor/prop,
//       4=red nav/beacon, 5=green nav, 6=white strobe, 7=beacon top/belly (blinking red)
function buildAircraftGeometry() {
  const out = { pos: [], norm: [], uv: [], kind: [], part: [] };

  // == Kind 0: Airliner (real ~38m length, ~36m wingspan scaled to 1 unit = 1m) ==
  const K0 = 0;
  // Fuselage main barrel + nose + tailcone
  addTubeZ(out, 0, 0, -14, 12, 2.0, 2.0, 10, K0, 0);
  addTubeZ(out, 0, -0.08, 12, 16.5, 2.0, 1.15, 10, K0, 0);
  addConeZ(out, 0, -0.15, 16.5, 19.2, 1.15, 10, K0, 0);
  // Cockpit windshield band
  addTubeZ(out, 0, 0.35, 14.3, 15.6, 1.65, 1.42, 8, K0, 2);
  // Tail cone tapering up slightly
  addTubeZ(out, 0, 0.2, -14, -19.5, 2.0, 0.55, 10, K0, 0);
  addConeZ(out, 0, 0.55, -19.5, -20.8, 0.55, 8, K0, 0, true);
  // Livery belly stripe
  addBox(out, 0, -0.6, -1.0, 4.05, 0.65, 25.0, K0, 1);

  // Swept main wings (thick airfoil slabs + winglets)
  for (const s of [-1, 1]) {
    const x0 = s * 1.5, x1 = s * 18.2;
    const y0 = -0.5, y1 = 0.65;
    const zLead0 = 4.5, zTrail0 = -2.8;
    const zLead1 = -5.5, zTrail1 = -7.8;
    const th0 = 0.52, th1 = 0.16;
    if (s > 0) {
      pushQuad(out, x0, y0 + th0, zLead0, x1, y1 + th1, zLead1, x1, y1 + th1, zTrail1, x0, y0 + th0, zTrail0, K0, 2);
      pushQuad(out, x0, y0 - th0, zTrail0, x1, y1 - th1, zTrail1, x1, y1 - th1, zLead1, x0, y0 - th0, zLead0, K0, 2);
      pushQuad(out, x0, y0 - th0, zLead0, x1, y1 - th1, zLead1, x1, y1 + th1, zLead1, x0, y0 + th0, zLead0, K0, 2);
      pushQuad(out, x1, y1 - th1, zTrail1, x0, y0 - th0, zTrail0, x0, y0 + th0, zTrail0, x1, y1 + th1, zTrail1, K0, 2);
    } else {
      pushQuad(out, x1, y1 + th1, zLead1, x0, y0 + th0, zLead0, x0, y0 + th0, zTrail0, x1, y1 + th1, zTrail1, K0, 2);
      pushQuad(out, x1, y1 - th1, zTrail1, x0, y0 - th0, zTrail0, x0, y0 - th0, zLead0, x1, y1 - th1, zLead1, K0, 2);
      pushQuad(out, x1, y1 - th1, zLead1, x0, y0 - th0, zLead0, x0, y0 + th0, zLead0, x1, y1 + th1, zLead1, K0, 2);
      pushQuad(out, x0, y0 - th0, zTrail0, x1, y1 - th1, zTrail1, x1, y1 + th1, zTrail1, x0, y0 + th0, zTrail0, K0, 2);
    }
    // Winglet (airline livery colour!)
    addBox(out, s * 18.3, 1.85, -6.9, 0.25, 2.5, 2.0, K0, 1);
    // Underwing engine nacelle + pylon
    addBox(out, s * 6.4, -1.0, 1.0, 0.55, 1.3, 3.0, K0, 2);
    addTubeZ(out, s * 6.4, -1.9, -0.5, 3.3, 1.05, 1.1, 8, K0, 0);
    addTubeZ(out, s * 6.4, -1.9, 3.3, 3.6, 1.1, 0.9, 8, K0, 2);
  }

  // Horizontal stabilizers
  for (const s of [-1, 1]) {
    addBox(out, s * 4.5, 0.45, -16.8, 6.2, 0.28, 3.0, K0, 2);
  }
  // Tall swept vertical tail fin (livery colour)
  pushQuad(out, 0.22, 1.0, -11.5, 0.22, 7.6, -18.2, 0.22, 7.6, -20.5, 0.22, 0.8, -19.2, K0, 1);
  pushQuad(out, -0.22, 0.8, -19.2, -0.22, 7.6, -20.5, -0.22, 7.6, -18.2, -0.22, 1.0, -11.5, K0, 1);
  pushQuad(out, -0.22, 1.0, -11.5, 0.22, 1.0, -11.5, 0.22, 7.6, -18.2, -0.22, 7.6, -18.2, K0, 1);
  pushQuad(out, -0.22, 7.6, -20.5, 0.22, 7.6, -20.5, 0.22, 0.8, -19.2, -0.22, 0.8, -19.2, K0, 1);

  // Night aviation lights (scaled up slightly in vertex shader when dark)
  addDiamondLight(out, 18.6, 0.9, -6.6, 0.85, K0, 4);   // Left red nav
  addDiamondLight(out, -18.6, 0.9, -6.6, 0.85, K0, 5);  // Right green nav
  addDiamondLight(out, 0, 1.1, -21.0, 0.9, K0, 6);      // Tail white strobe
  addDiamondLight(out, 18.7, 0.7, -7.2, 0.95, K0, 6);   // Left wing strobe
  addDiamondLight(out, -18.7, 0.7, -7.2, 0.95, K0, 6);  // Right wing strobe
  addDiamondLight(out, 0, 2.3, 1.0, 0.9, K0, 7);        // Top red anti-collision beacon
  addDiamondLight(out, 0, -2.3, -2.0, 0.9, K0, 7);      // Belly red anti-collision beacon

  // == Kind 1: Small Propeller Plane (~9m length, ~12m wingspan) ==
  const K1 = 1;
  addTubeZ(out, 0, 0, -2.5, 2.8, 0.72, 0.78, 8, K1, 0);
  addTubeZ(out, 0, 0.12, -2.5, -5.2, 0.72, 0.22, 8, K1, 0);
  addConeZ(out, 0, 0.0, 2.8, 3.6, 0.65, 8, K1, 1); // nose cowling + spinner
  // Cabin windshield
  addBox(out, 0, 0.62, 1.2, 1.18, 0.55, 1.35, K1, 2);
  // High wing with slight dihedral
  addBox(out, 0, 0.92, 0.3, 12.2, 0.18, 1.65, K1, 0);
  addBox(out, -3.5, 0.93, 0.3, 0.9, 0.2, 1.68, K1, 1);
  addBox(out, 3.5, 0.93, 0.3, 0.9, 0.2, 1.68, K1, 1);
  // Struts
  addBox(out, 2.1, 0.25, 0.3, 0.08, 1.4, 0.1, K1, 2);
  addBox(out, -2.1, 0.25, 0.3, 0.08, 1.4, 0.1, K1, 2);
  // Empennage
  addBox(out, 0, 0.18, -4.9, 3.8, 0.12, 0.95, K1, 0);
  addBox(out, 0, 0.95, -4.95, 0.14, 1.75, 1.15, K1, 1);
  // Fixed landing gear
  addBox(out, 0.85, -0.95, 0.6, 0.1, 0.9, 0.12, K1, 2);
  addBox(out, -0.85, -0.95, 0.6, 0.1, 0.9, 0.12, K1, 2);
  // Spinning prop blades (part 3 rotates around Z in vertex shader!)
  addBox(out, 0, 0, 3.68, 2.4, 0.18, 0.06, K1, 3);
  addBox(out, 0, 0, 3.68, 0.18, 2.4, 0.06, K1, 3);
  // Nav lights
  addDiamondLight(out, 6.2, 0.95, 0.3, 0.35, K1, 4);
  addDiamondLight(out, -6.2, 0.95, 0.3, 0.35, K1, 5);
  addDiamondLight(out, 0, 1.88, -5.2, 0.38, K1, 7);

  // == Kind 2: Helicopter (~12m length, ~11m rotor) ==
  const K2 = 2;
  // Teardrop cabin
  addTubeZ(out, 0, 0.1, -1.8, 2.2, 1.18, 0.95, 10, K2, 0);
  addConeZ(out, 0, -0.05, 2.2, 3.55, 0.95, 10, K2, 2); // dark glass nose canopy
  addBox(out, 0, 0.85, -0.2, 1.35, 0.72, 2.4, K2, 1); // engine cowling
  // Tail boom + fin
  addTubeZ(out, 0, 0.35, -1.8, -7.2, 0.42, 0.18, 6, K2, 0);
  addBox(out, 0, 0.95, -6.9, 0.14, 1.55, 0.85, K2, 1);
  addBox(out, 0, 0.35, -6.8, 1.8, 0.1, 0.42, K2, 1);
  // Landing skids
  addBox(out, 1.05, -1.25, 0.3, 0.14, 0.14, 4.6, K2, 2);
  addBox(out, -1.05, -1.25, 0.3, 0.14, 0.14, 4.6, K2, 2);
  addBox(out, 0.75, -0.78, 1.1, 0.1, 0.95, 0.1, K2, 2);
  addBox(out, -0.75, -0.78, 1.1, 0.1, 0.95, 0.1, K2, 2);
  addBox(out, 0.75, -0.78, -0.8, 0.1, 0.95, 0.1, K2, 2);
  addBox(out, -0.75, -0.78, -0.8, 0.1, 0.95, 0.1, K2, 2);
  // Rotor mast
  addBox(out, 0, 1.45, -0.1, 0.22, 0.95, 0.22, K2, 2);
  // Main rotor blades (part 3 spins around Y at y=1.92)
  addBox(out, 0, 1.92, -0.1, 11.4, 0.06, 0.42, K2, 3);
  addBox(out, 0, 1.92, -0.1, 0.42, 0.06, 11.4, K2, 3);
  // Night lights
  addDiamondLight(out, 1.18, 0.0, 0.6, 0.38, K2, 4);
  addDiamondLight(out, -1.18, 0.0, 0.6, 0.38, K2, 5);
  addDiamondLight(out, 0, 1.85, -7.2, 0.42, K2, 7);
  addDiamondLight(out, 0, -1.1, 2.2, 0.45, K2, 6); // belly searchlight lens

  return toGeometry(out);
}

// --- 2. Contrail Ribbon + Helicopter Searchlight Cone Geometry ---
function buildTrailsGeometry() {
  const out = { pos: [], norm: [], uv: [], kind: [], part: [] };

  // Kind 0: Contrail ribbon extending behind the plane (-Z from -18 to -1650)
  // Using 24 segments so it spreads and tapers cleanly.
  const segs = 24;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const z0 = -10 - t0 * 1750;
    const z1 = -10 - t1 * 1750;
    const w0 = 0.5; // scaled in vertex shader
    pushTri(out, -w0, 0, z0, w0, 0, z0, w0, 0, z1, 0, 0, [0, t0, 1, t0, 1, t1]);
    pushTri(out, -w0, 0, z0, w0, 0, z1, -w0, 0, z1, 0, 0, [0, t0, 1, t1, 0, t1]);
  }

  // Kind 1: Helicopter searchlight cone pointing downward & slightly forward
  const rTop = 0.55, rBot = 26.0, h = 155.0, zFwd = 58.0, cs = 12;
  for (let i = 0; i < cs; i++) {
    const a0 = (i / cs) * Math.PI * 2;
    const a1 = ((i + 1) / cs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    pushTri(out, c0 * rTop, 0, s0 * rTop, c1 * rTop, 0, s1 * rTop, c1 * rBot, -h, zFwd + s1 * rBot, 1, 0, [0, 0, 1, 0, 1, 1]);
    pushTri(out, c0 * rTop, 0, s0 * rTop, c1 * rBot, -h, zFwd + s1 * rBot, c0 * rBot, -h, zFwd + s0 * rBot, 1, 0, [0, 0, 1, 1, 0, 1]);
  }

  return toGeometry(out);
}

// --- 3. Sculpted 3D Bird Geometry (not a flat card!) ---
// Forward is +Z, wings along +/-X, dihedral & cambered body + neck + fanned tail
function buildBirdGeometry() {
  const out = { pos: [], norm: [], uv: [], kind: [], part: [] };

  // Streamlined 3D body (triangular cross-section tapered front & back)
  const f = [0, 0.02, 0.42]; // chest/breast
  const bk = [0, 0.04, -0.34]; // rump
  const top = [0, 0.14, 0.06], bot = [0, -0.09, 0.04], rS = [-0.11, 0.01, 0.06], lS = [0.11, 0.01, 0.06];
  pushTri(out, f[0], f[1], f[2], lS[0], lS[1], lS[2], top[0], top[1], top[2], 0, 0);
  pushTri(out, f[0], f[1], f[2], top[0], top[1], top[2], rS[0], rS[1], rS[2], 0, 0);
  pushTri(out, f[0], f[1], f[2], bot[0], bot[1], bot[2], lS[0], lS[1], lS[2], 0, 0);
  pushTri(out, f[0], f[1], f[2], rS[0], rS[1], rS[2], bot[0], bot[1], bot[2], 0, 0);
  pushTri(out, bk[0], bk[1], bk[2], top[0], top[1], top[2], lS[0], lS[1], lS[2], 0, 0);
  pushTri(out, bk[0], bk[1], bk[2], rS[0], rS[1], rS[2], top[0], top[1], top[2], 0, 0);
  pushTri(out, bk[0], bk[1], bk[2], lS[0], lS[1], lS[2], bot[0], bot[1], bot[2], 0, 0);
  pushTri(out, bk[0], bk[1], bk[2], bot[0], bot[1], bot[2], rS[0], rS[1], rS[2], 0, 0);

  // Extended neck + head (reads unmistakably as goose/hawk in silhouette)
  pushTri(out, 0, 0.07, 0.34, 0.045, 0.01, 0.34, 0, 0.05, 0.72, 0, 1);
  pushTri(out, 0, 0.07, 0.34, 0, 0.05, 0.72, -0.045, 0.01, 0.34, 0, 1);

  // Inner & outer swept wings (with slight downward cambered trailing edge + 3D dihedral)
  for (const s of [-1, 1]) {
    // Inner wing
    const a = [s * 0.08, 0.06, 0.22];
    const b = [s * 0.08, 0.02, -0.18];
    const c = [s * 0.56, 0.14, 0.06];
    const d = [s * 0.56, 0.07, -0.22];
    // Outer tapered wingtip
    const e = [s * 1.18, 0.04, -0.16];
    const g = [s * 1.06, 0.01, -0.34];
    if (s > 0) {
      pushTri(out, a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2], 0, 2);
      pushTri(out, b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2], 0, 2);
      pushTri(out, c[0], c[1], c[2], e[0], e[1], e[2], d[0], d[1], d[2], 0, 3);
      pushTri(out, d[0], d[1], d[2], e[0], e[1], e[2], g[0], g[1], g[2], 0, 3);
    } else {
      pushTri(out, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], 0, 2);
      pushTri(out, b[0], b[1], b[2], d[0], d[1], d[2], c[0], c[1], c[2], 0, 2);
      pushTri(out, c[0], c[1], c[2], d[0], d[1], d[2], e[0], e[1], e[2], 0, 3);
      pushTri(out, d[0], d[1], d[2], g[0], g[1], g[2], e[0], e[1], e[2], 0, 3);
    }
  }

  // Fanned tail
  pushTri(out, 0, 0.04, -0.28, -0.18, 0.02, -0.62, 0.18, 0.02, -0.62, 0, 1);

  return toGeometry(out);
}

// --- 4. Hot-Air Balloon + Bowed Delta Kite Geometry (packed into 1 InstancedMesh) ---
function buildLeisureGeometry() {
  const out = { pos: [], norm: [], uv: [], kind: [], part: [] };

  // == Kind 0: Hot-air balloon (real ~21m tall envelope, ~16m wide) ==
  const K0 = 0;
  const rings = [
    [0.0, 21.5],
    [4.4, 20.4],
    [7.2, 17.5],
    [8.2, 13.6],
    [7.2, 9.4],
    [4.8, 5.8],
    [2.1, 3.0],
    [1.6, 2.2],
  ];
  const gores = 10;
  for (let r = 0; r < rings.length - 1; r++) {
    const [rad0, y0] = rings[r], [rad1, y1] = rings[r + 1];
    for (let g = 0; g < gores; g++) {
      const a0 = (g / gores) * Math.PI * 2;
      const a1 = ((g + 1) / gores) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Slight gore rib puffing at midpoint
      const part = (g % 2 === 0) ? 0 : 1;
      const ax = c0 * rad0, az = s0 * rad0;
      const bx = c1 * rad0, bz = s1 * rad0;
      const cx = c1 * rad1, cz = s1 * rad1;
      const dx = c0 * rad1, dz = s0 * rad1;
      const base = out.norm.length;
      if (rad0 < 0.01) {
        pushTri(out, 0, y0, 0, cx, y1, cz, dx, y1, dz, K0, part, [g / gores, r / rings.length, (g + 1) / gores, (r + 1) / rings.length, g / gores, (r + 1) / rings.length]);
        for (let k = 0; k < 3; k++) {
          const i = base + k * 3;
          out.norm[i] = (c0 + c1) * 0.35; out.norm[i + 1] = 0.72; out.norm[i + 2] = (s0 + s1) * 0.35;
        }
      } else {
        pushQuad(out, ax, y0, az, bx, y0, bz, cx, y1, cz, dx, y1, dz, K0, part);
        const ny = r < 2 ? 0.5 : r > 4 ? -0.52 : 0.05;
        const nr = Math.sqrt(1 - ny * ny);
        const ns = [
          c0 * nr, ny, s0 * nr, c1 * nr, ny, s1 * nr, c1 * nr, ny, s1 * nr,
          c0 * nr, ny, s0 * nr, c1 * nr, ny, s1 * nr, c0 * nr, ny, s0 * nr,
        ];
        for (let k = 0; k < 18; k++) out.norm[base + k] = ns[k];
      }
    }
  }
  // Burner glow throat ring (part 3 = emissive pulse at dusk/dawn)
  addBox(out, 0, 1.9, 0, 1.4, 0.9, 1.4, K0, 3);
  // Wicker basket (part 2 = warm dark brown)
  addBox(out, 0, 0.0, 0, 1.9, 1.5, 1.9, K0, 2);
  // 4 suspension cables
  for (const sx of [-0.85, 0.85]) for (const sz of [-0.85, 0.85]) {
    addBox(out, sx, 1.45, sz, 0.08, 1.6, 0.08, K0, 2);
  }

  // == Kind 1: Bowed Delta Kite with keel & streaming ribbon tail ==
  const K1 = 1;
  // Slightly dihedral wings so it reads as a real 3D kite catching the wind
  pushTri(out, 0, 0.95, 0.14, 1.35, -0.45, -0.18, 0, -0.35, 0.18, K1, 0);
  pushTri(out, 0, 0.95, 0.14, 0, -0.35, 0.18, -1.35, -0.45, -0.18, K1, 1);
  // Keel fin underneath spine
  pushTri(out, 0, 0.72, 0.14, 0, -0.25, -0.35, 0, -0.25, 0.16, K1, 2);
  // Flowing 5-segment ribbon tail (part 4 = animated wave in vertex shader!)
  for (let i = 0; i < 5; i++) {
    const y0 = -0.35 - i * 0.62, y1 = -0.35 - (i + 1) * 0.62;
    const w = 0.11 * (1 - i * 0.11);
    pushQuad(out, -w, y0, 0.12, w, y0, 0.12, w, y1, 0.08, -w, y1, 0.08, K1, 4);
  }

  return toGeometry(out);
}

// --- Seeded deterministic RNG ---
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Shared airline livery palettes ---
const LIVERIES = [
  new THREE.Color('#c81e28'), // Air Canada-like crimson tail
  new THREE.Color('#007a87'), // WestJet-like teal tail
  new THREE.Color('#1d428a'), // Classic royal blue tail
  new THREE.Color('#d97a16'), // Warm amber/cargo stripe
  new THREE.Color('#2c5282'), // Slate navy
  new THREE.Color('#1e6b45'), // Prairie emerald
];

const BALLOON_PALETTES = [
  [new THREE.Color('#e05226'), new THREE.Color('#f7e8c8')], // Sunset orange & cream
  [new THREE.Color('#1c5ca8'), new THREE.Color('#f2b705')], // Royal blue & gold
  [new THREE.Color('#b82532'), new THREE.Color('#f4f2ee')], // Crimson & ivory
  [new THREE.Color('#1f7d6e'), new THREE.Color('#e88a2c')], // Teal & amber
  [new THREE.Color('#6b3b8c'), new THREE.Color('#f4d150')], // Plum & saffron
];

const KITE_COLORS = [
  new THREE.Color('#e63a2e'),
  new THREE.Color('#f5be2c'),
  new THREE.Color('#1e88e5'),
  new THREE.Color('#2ea45c'),
  new THREE.Color('#f26e1d'),
  new THREE.Color('#b5369a'),
];

export class SkyLife {
  constructor(G) {
    this.G = G;
    this.scene = G.scene;
    this.tier = (G.q?.view || 700) > 800 ? 2 : (G.q?.view || 700) > 550 ? 1 : 0;
    this.isLow = this.tier === 0;
    this.group = new THREE.Group();
    this.group.name = 'skylife';
    this.group.frustumCulled = false;

    this._camPos = new THREE.Vector3();
    this._sunDir = new THREE.Vector3(0, 0.5, 0.8);
    this._sunCol = new THREE.Color('#fff5e8');
    this._horCol = new THREE.Color('#b3c3d4');

    // Shared uniforms (updated once per frame with zero allocations)
    this.u = {
      uTime: { value: 0 },
      uCamPos: { value: this._camPos },
      uSunDir: { value: this._sunDir },
      uSunCol: { value: this._sunCol },
      uHorCol: { value: this._horCol },
      uDay: { value: 1 },
      uNight: { value: 0 },
      uDusk: { value: 0 },
      uGold: { value: 0 },
      uOvercast: { value: 0 },
      uRain: { value: 0 },
      uSummer: { value: 0 },
      uFall: { value: 0 },
      uWinter: { value: 1 },
      uSpring: { value: 0 },
      uPx: { value: 500 },
      uLowSun: { value: 0 },
    };

    const rng = mulberry32(20261227);
    const rwX = RUNWAY.x || -4030;
    const rwZ = RUNWAY.z || 2101;
    const rwYaw = RUNWAY.yaw ?? Math.PI / 2;
    this.u.uRunway = { value: new THREE.Vector3(rwX, rwZ, rwYaw) };

    const dtX = G.places?.victoriapark?.x ?? 0;
    const dtZ = G.places?.victoriapark?.z ?? 0;
    this.u.uDowntown = { value: new THREE.Vector2(dtX, dtZ) };

    this._buildAircraftAndTrails(rng);
    this._buildBirds(rng);
    this._buildLeisure(rng);
    this._buildMotes(rng);
    this._buildSunPillar();

    this.scene.add(this.group);
    this.update(0);
  }

  _buildAircraftAndTrails(rng) {
    // High: 6 cruising airliners + 1 approach airliner + 3 prop planes + 1 downtown heli = 11 aircraft
    // Low:  3 cruising airliners + 1 approach airliner + 1 prop plane  + 1 downtown heli = 6 aircraft
    const nCruise = this.isLow ? 3 : 6;
    const nApproach = 1;
    const nProp = this.isLow ? 1 : 3;
    const nHeli = 1;
    const total = nCruise + nApproach + nProp + nHeli;

    const specs = [];
    // Cruising high-altitude airliners (varied altitudes 420-880m, headings, offsets so 1-2 usually visible)
    const cruisePresets = [
      { alt: 520, yaw: 0.72,  speed: 86, off: -160, phase: 0.42 },
      { alt: 690, yaw: 2.38,  speed: 98, off:  240, phase: 0.16 },
      { alt: 460, yaw: -0.95, speed: 78, off:  380, phase: 0.68 },
      { alt: 780, yaw: 1.52,  speed: 105, off: -420, phase: 0.55 },
      { alt: 610, yaw: -2.25, speed: 92, off: -90,  phase: 0.88 },
      { alt: 860, yaw: 0.12,  speed: 112, off: 580,  phase: 0.29 },
    ];
    for (let i = 0; i < nCruise; i++) {
      const p = cruisePresets[i];
      specs.push({ kind: 0, mode: 0, alt: p.alt, yaw: p.yaw, speed: p.speed, off: p.off, phase: p.phase, scale: 1.05 + rng() * 0.2, col: LIVERIES[i % LIVERIES.length] });
    }
    // Approach airliner flying glide slope into YQR runway 08/26 (mode 1)
    for (let i = 0; i < nApproach; i++) {
      specs.push({ kind: 0, mode: 1, alt: 0, yaw: 0, speed: 56, off: 0, phase: 0.35, scale: 1.0, col: LIVERIES[1] });
    }
    // Small propeller planes circling / cruising lower over Regina & Wascana (mode 2)
    const propPresets = [
      { alt: 165, rad: 480, speed: 0.075, phase: 0.5,  offX: 40,   offZ: 900 },
      { alt: 210, rad: 690, speed: -0.058, phase: 2.1, offX: -220, offZ: 280 },
      { alt: 185, rad: 560, speed: 0.068, phase: 4.3,  offX: 310,  offZ: 620 },
    ];
    for (let i = 0; i < nProp; i++) {
      const p = propPresets[i];
      specs.push({ kind: 1, mode: 2, alt: p.alt, yaw: p.rad, speed: p.speed, off: p.offX, offZ: p.offZ, phase: p.phase, scale: 1.45, col: LIVERIES[(i + 2) % LIVERIES.length] });
    }
    // Helicopter circling downtown (mode 3)
    for (let i = 0; i < nHeli; i++) {
      specs.push({ kind: 2, mode: 3, alt: 125, yaw: 245, speed: 0.14, off: 0, offZ: 0, phase: 0.9, scale: 1.4, col: new THREE.Color('#1a3048') });
    }

    // Per-instance attributes
    const aIKind = new Float32Array(total);
    const aMode = new Float32Array(total);
    const aParam = new Float32Array(total * 4);  // alt, yaw/radius, speed, phase
    const aOffset = new Float32Array(total * 4); // offX/lateral, offZ, scale, seed
    const aCol = new Float32Array(total * 3);

    specs.forEach((s, i) => {
      aIKind[i] = s.kind;
      aMode[i] = s.mode;
      aParam[i * 4 + 0] = s.alt;
      aParam[i * 4 + 1] = s.yaw;
      aParam[i * 4 + 2] = s.speed;
      aParam[i * 4 + 3] = s.phase;
      aOffset[i * 4 + 0] = s.off;
      aOffset[i * 4 + 1] = s.offZ || 0;
      aOffset[i * 4 + 2] = s.scale;
      aOffset[i * 4 + 3] = i * 3.71 + 0.5;
      aCol[i * 3 + 0] = s.col.r;
      aCol[i * 3 + 1] = s.col.g;
      aCol[i * 3 + 2] = s.col.b;
    });

    const geo = buildAircraftGeometry();
    geo.setAttribute('aIKind', new THREE.InstancedBufferAttribute(aIKind, 1));
    geo.setAttribute('aMode', new THREE.InstancedBufferAttribute(aMode, 1));
    geo.setAttribute('aParam', new THREE.InstancedBufferAttribute(aParam, 4));
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(aOffset, 4));
    geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));

    // Shared GLSL placement function used by BOTH aircraftMesh and trailsMesh so contrails never detach!
    const flightFn = /* glsl */`
      uniform float uTime;
      uniform vec3 uCamPos;
      uniform vec3 uRunway;
      uniform vec2 uDowntown;

      void getFlight(float mode, vec4 param, vec4 off, out vec3 pos, out float yaw, out float pitch, out float roll, out float vis) {
        vis = 1.0;
        pitch = 0.0;
        roll = 0.0;
        if (mode < 0.5) {
          // Mode 0: High-altitude cruising airliner wrapping around camera XZ
          float alt = param.x;
          yaw = param.y;
          float speed = param.z;
          float span = 8600.0;
          float u = fract(param.w + (uTime * speed) / span) * span - span * 0.5;
          vec2 fwd = vec2(sin(yaw), cos(yaw));
          vec2 rgt = vec2(cos(yaw), -sin(yaw));
          pos = vec3(uCamPos.x + fwd.x * u + rgt.x * off.x, alt, uCamPos.z + fwd.y * u + rgt.y * off.x);
          // Fade out smoothly well beyond visual horizon so contrails never hard-clip
          vis = smoothstep(span * 0.5, span * 0.36, abs(u));
        } else if (mode < 1.5) {
          // Mode 1: Approach to YQR Runway 08/26 (gentle glide slope from 3.8km out to threshold)
          float span = 5200.0;
          float prog = fract(param.w + (uTime * param.z) / span);
          // Stay visible during the approach phase (0..0.72), pause between flights
          vis = step(prog, 0.72);
          float t = clamp(prog / 0.72, 0.0, 1.0);
          yaw = uRunway.z;
          vec2 fwd = vec2(sin(yaw), cos(yaw));
          float dist = mix(-3200.0, 140.0, t);
          float alt = mix(295.0, 12.0, t * t * 0.35 + t * 0.65);
          pos = vec3(uRunway.x + fwd.x * dist, alt, uRunway.y + fwd.y * dist);
          pitch = 0.065; // nose slightly up on flare/approach
        } else if (mode < 2.5) {
          // Mode 2: Propeller plane flying gentle wide oval/circle
          float alt = param.x + sin(uTime * 0.17 + param.w) * 14.0;
          float rad = param.y;
          float ang = param.w + uTime * param.z;
          float dir = sign(param.z);
          pos = vec3(off.x + cos(ang) * rad, alt, off.y + sin(ang) * rad);
          // Tangent direction
          yaw = atan(-sin(ang) * dir, cos(ang) * dir);
          roll = -dir * 0.18;
          pitch = sin(uTime * 0.17 + param.w) * 0.04;
        } else {
          // Mode 3: Helicopter circling downtown
          float alt = param.x + sin(uTime * 0.28 + param.w) * 10.0;
          float rad = param.y;
          float ang = param.w + uTime * param.z;
          pos = vec3(uDowntown.x + cos(ang) * rad, alt, uDowntown.y + sin(ang) * rad);
          yaw = atan(-sin(ang), cos(ang));
          roll = -0.22;
          pitch = 0.10; // forward nose-down cruise attitude
        }
      }
    `;

    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */`
        attribute float aKind;
        attribute float aPart;
        attribute float aIKind;
        attribute float aMode;
        attribute vec4 aParam;
        attribute vec4 aOffset;
        attribute vec3 aCol;
        uniform float uNight;
        ${flightFn}
        varying vec3 vN;
        varying vec3 vWorld;
        varying vec3 vCol;
        varying float vPart;
        varying float vSeed;
        varying float vVis;

        mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
        mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
        mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }

        void main() {
          // Keep only the vertices belonging to this instance's aircraft template
          if (abs(aKind - aIKind) > 0.25) {
            gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
            vVis = 0.0;
            return;
          }
          vec3 p = position;
          vec3 n = normal;
          float sc = aOffset.z;

          // Animate spinning propeller / helicopter rotor
          if (aPart > 2.5 && aPart < 3.5) {
            if (aIKind > 0.5 && aIKind < 1.5) {
              // Prop blades spin around Z
              float a = uTime * 38.0 + aOffset.w;
              mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
              p.xy = r * p.xy;
            } else if (aIKind > 1.5) {
              // Heli main rotor spins around Y around mast (0, 1.92, -0.1)
              float a = uTime * 22.0 + aOffset.w;
              mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
              vec2 d = p.xz - vec2(0.0, -0.1);
              p.xz = r * d + vec2(0.0, -0.1);
            }
          }

          // Boost night light bulb size when dark so nav/strobes glint cleanly against the night sky
          if (aPart > 3.5) {
            p *= mix(0.6, 2.2, uNight);
          }

          vec3 basePos;
          float yaw, pitch, roll, vis;
          getFlight(aMode, aParam, aOffset, basePos, yaw, pitch, roll, vis);

          mat3 m = rotY(yaw) * rotX(pitch) * rotZ(roll);
          vec3 wp = basePos + m * (p * sc);
          vN = normalize(m * n);
          vWorld = wp;
          vCol = aCol;
          vPart = aPart;
          vSeed = aOffset.w;
          vVis = vis;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform vec3 uSunDir, uSunCol, uHorCol;
        uniform float uTime, uDay, uNight, uOvercast;
        varying vec3 vN, vWorld, vCol;
        varying float vPart, vSeed, vVis;

        void main() {
          if (vVis < 0.05) discard;
          vec3 N = normalize(vN);
          vec3 V = normalize(cameraPosition - vWorld);

          // Emissive aviation lights (red/green nav, blinking white strobe, blinking red beacon)
          if (vPart > 3.5) {
            float nightK = max(uNight, 0.35);
            if (vPart < 4.5) {
              // Red left nav
              gl_FragColor = vec4(vec3(2.8, 0.18, 0.12) * nightK, 1.0);
            } else if (vPart < 5.5) {
              // Green right nav
              gl_FragColor = vec4(vec3(0.16, 2.6, 0.45) * nightK, 1.0);
            } else if (vPart < 6.5) {
              // Blinking white wingtip / tail strobe (sharp double flash)
              float cyc = fract(uTime * 0.72 + vSeed);
              float flash = smoothstep(0.0, 0.015, cyc) * (1.0 - smoothstep(0.04, 0.075, cyc));
              flash += smoothstep(0.11, 0.125, cyc) * (1.0 - smoothstep(0.145, 0.18, cyc));
              if (flash < 0.05 && uNight < 0.15) discard;
              gl_FragColor = vec4(vec3(4.2, 4.4, 4.8) * (0.12 + flash * 1.35) * nightK, 1.0);
            } else {
              // Blinking red anti-collision beacon
              float cyc = fract(uTime * 0.9 + vSeed * 1.7);
              float pulse = smoothstep(0.0, 0.03, cyc) * (1.0 - smoothstep(0.08, 0.18, cyc));
              if (pulse < 0.05 && uNight < 0.15) discard;
              gl_FragColor = vec4(vec3(3.6, 0.14, 0.10) * (0.10 + pulse * 1.4) * nightK, 1.0);
            }
            return;
          }

          // Base albedo per part
          vec3 albedo = vec3(0.90, 0.92, 0.95); // white fuselage
          if (vPart > 0.5 && vPart < 1.5) albedo = vCol; // airline livery
          else if (vPart > 1.5 && vPart < 2.5) albedo = vec3(0.55, 0.59, 0.65); // wings / metal
          else if (vPart > 2.5) albedo = vec3(0.16, 0.18, 0.21); // spinning blades

          float ndl = max(dot(N, normalize(uSunDir)), 0.0);
          float hemi = N.y * 0.5 + 0.5;
          vec3 amb = mix(uHorCol * 0.55, vec3(0.52, 0.64, 0.85), hemi) * mix(0.28, 0.68, uDay);
          vec3 sunL = uSunCol * ndl * mix(0.15, 1.15, uDay) * (1.0 - uOvercast * 0.55);
          // Subtle sunlit rim glint on metallic wings & fuselage
          float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.28 * uDay;
          vec3 col = albedo * (amb + sunL) + uSunCol * rim;

          // At night aircraft read as faint cool dark silhouettes with bright nav/strobe lights
          col = mix(col, albedo * vec3(0.08, 0.10, 0.15), uNight * 0.72);
          float dist = length(vWorld - cameraPosition);
          float haze = 1.0 - exp(-dist * 0.00018);
          col = mix(col, uHorCol * mix(0.18, 0.95, uDay), haze * 0.55);

          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
      fog: false,
      depthWrite: true,
    });

    this.aircraftMesh = new THREE.InstancedMesh(geo, mat, total);
    this.aircraftMesh.frustumCulled = false;
    this.aircraftMesh.renderOrder = 4.9;
    this.group.add(this.aircraftMesh);

    // --- 2. Contrails (behind every cruising airliner) + Heli searchlight cone ---
    const trailTotal = nCruise + nHeli;
    const tIKind = new Float32Array(trailTotal);
    const tMode = new Float32Array(trailTotal);
    const tParam = new Float32Array(trailTotal * 4);
    const tOffset = new Float32Array(trailTotal * 4);

    for (let i = 0; i < nCruise; i++) {
      const s = specs[i];
      tIKind[i] = 0;
      tMode[i] = s.mode;
      tParam.set([s.alt, s.yaw, s.speed, s.phase], i * 4);
      tOffset.set([s.off, s.offZ || 0, s.scale, i * 2.13], i * 4);
    }
    // Last slot: helicopter searchlight cone
    const hs = specs[specs.length - 1];
    const hi = nCruise;
    tIKind[hi] = 1;
    tMode[hi] = hs.mode;
    tParam.set([hs.alt, hs.yaw, hs.speed, hs.phase], hi * 4);
    tOffset.set([hs.off, hs.offZ || 0, hs.scale, 1.0], hi * 4);

    const tGeo = buildTrailsGeometry();
    tGeo.setAttribute('aIKind', new THREE.InstancedBufferAttribute(tIKind, 1));
    tGeo.setAttribute('aMode', new THREE.InstancedBufferAttribute(tMode, 1));
    tGeo.setAttribute('aParam', new THREE.InstancedBufferAttribute(tParam, 4));
    tGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(tOffset, 4));

    const tMat = new THREE.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute float aKind;
        attribute float aIKind;
        attribute float aMode;
        attribute vec4 aParam;
        attribute vec4 aOffset;
        ${flightFn}
        varying vec2 vUv;
        varying float vKind;
        varying float vVis;
        varying float vSeed;

        mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }

        void main() {
          if (abs(aKind - aIKind) > 0.25) {
            gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
            vVis = 0.0;
            return;
          }
          vec3 basePos;
          float yaw, pitch, roll, vis;
          getFlight(aMode, aParam, aOffset, basePos, yaw, pitch, roll, vis);

          vec3 p = position;
          if (aKind < 0.5) {
            // Contrail spreads softly from tight behind wings (~11m) to wide wispy plume (~68m)
            float width = mix(11.0, 72.0, pow(uv.y, 0.72));
            p.x *= width * 2.0;
            // Subtle wind shear curl on the older tail
            p.x += sin(uv.y * 9.0 + uTime * 0.22 + aOffset.w) * uv.y * 16.0;
            p.y += sin(uv.y * 6.0 + aOffset.w * 2.0) * uv.y * 8.0;
          } else {
            p *= 1.0;
          }

          vec3 wp = basePos + rotY(yaw) * p;
          vUv = uv;
          vKind = aKind;
          vVis = vis;
          vSeed = aOffset.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uTime, uDay, uNight, uDusk, uGold, uOvercast;
        uniform vec3 uSunCol;
        varying vec2 vUv;
        varying float vKind, vVis, vSeed;

        void main() {
          if (vVis < 0.05) discard;

          if (vKind > 0.5) {
            // Helicopter night searchlight cone
            float beamOn = smoothstep(0.22, 0.65, uNight);
            if (beamOn < 0.01) discard;
            float fadeY = pow(1.0 - vUv.y, 1.65) * smoothstep(0.0, 0.05, vUv.y);
            float a = fadeY * beamOn * 0.20;
            gl_FragColor = vec4(vec3(0.95, 0.92, 0.80), a);
            #include <colorspace_fragment>
            return;
          }

          // Dual-engine contrail cores merging into one soft fading plume!
          float x = vUv.x * 2.0 - 1.0;
          float t = vUv.y;
          float sep = mix(0.26, 0.04, smoothstep(0.0, 0.35, t));
          float sig = mix(0.11, 0.42, pow(t, 0.7));
          float cL = exp(-pow((x + sep) / sig, 2.0));
          float cR = exp(-pow((x - sep) / sig, 2.0));
          float core = clamp(cL + cR, 0.0, 1.0);
          float wisp = 0.78 + 0.22 * sin(t * 78.0 + vSeed * 4.0 + sin(t * 23.0 + x * 4.0) * 1.8);
          float fadeIn = smoothstep(0.0, 0.012, t);
          float fadeOut = pow(1.0 - t, 1.85);
          float skyClear = max(0.10, 1.0 - uOvercast * 0.88);
          float a = core * wisp * fadeIn * fadeOut * skyClear * vVis * mix(0.14, 0.68, uDay);
          if (a < 0.008) discard;

          vec3 dayCol = vec3(0.95, 0.97, 1.0);
          vec3 goldCol = mix(dayCol, vec3(1.12, 0.78, 0.56), clamp(uGold * 0.8 + uDusk * 0.7, 0.0, 1.0));
          vec3 nightCol = vec3(0.45, 0.52, 0.68);
          vec3 col = mix(nightCol, goldCol, clamp(uDay + uDusk * 0.6, 0.0, 1.0));

          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }
      `,
      fog: false,
    });

    this.trailsMesh = new THREE.InstancedMesh(tGeo, tMat, trailTotal);
    this.trailsMesh.frustumCulled = false;
    this.trailsMesh.renderOrder = 4.95;
    this.group.add(this.trailsMesh);
  }

  _buildBirds(rng) {
    // 3 bird groups packed into 1 InstancedMesh:
    // Group 0: Geese in V-formations (High: 3 flocks x 9 birds = 27; Low: 2 flocks x 7 = 14)
    // Group 1: Loose starling/crow murmuration flock (High: 46; Low: 22)
    // Group 2: Soaring prairie hawks (High: 9; Low: 4)
    const nFlocks = this.isLow ? 2 : 3;
    const perV = this.isLow ? 7 : 9;
    const nGeese = nFlocks * perV;
    const nStarlings = this.isLow ? 22 : 46;
    const nHawks = this.isLow ? 4 : 9;
    const total = nGeese + nStarlings + nHawks;

    const aBKind = new Float32Array(total);
    const aBData = new Float32Array(total * 4); // x/arm, y/alt, z/offset, phase/seed
    const aBGroup = new Float32Array(total * 4); // groupCenter/yaw, speed, scale, extra

    let idx = 0;
    // Geese V-formations
    const vPresets = [
      { alt: 58, yaw: 0.45,  speed: 14.5, off: -35, phase: 0.42 },
      { alt: 78, yaw: 2.15,  speed: 16.0, off:  55, phase: 0.14 },
      { alt: 96, yaw: -1.15, speed: 15.2, off: -80, phase: 0.72 },
    ];
    for (let f = 0; f < nFlocks; f++) {
      const vp = vPresets[f];
      for (let k = 0; k < perV; k++) {
        // k=0 is leader, odd=right arm, even=left arm
        const rank = Math.ceil(k / 2);
        const side = k === 0 ? 0 : (k % 2 === 1 ? 1 : -1);
        const vx = side * rank * 3.1 + (rng() - 0.5) * 0.4;
        const vz = -rank * 2.6 + (rng() - 0.5) * 0.35;
        const vy = (rng() - 0.5) * 0.65;
        aBKind[idx] = 0;
        aBData.set([vx, vy, vz, k * 0.85 + f * 3.1], idx * 4);
        aBGroup.set([vp.alt, vp.yaw, vp.speed, vp.phase + vp.off * 0.001], idx * 4);
        idx++;
      }
    }

    // Loose starling / crow flock at dusk/morning (swirling organic cluster)
    for (let k = 0; k < nStarlings; k++) {
      const a = rng() * Math.PI * 2;
      const r = 6 + Math.pow(rng(), 0.7) * 32;
      const h = (rng() - 0.5) * 14;
      aBKind[idx] = 1;
      aBData.set([Math.cos(a) * r, h, Math.sin(a) * r, rng() * 6.283], idx * 4);
      aBGroup.set([44 + (k % 2) * 12, 0.22 + rng() * 0.08, 0.62 + rng() * 0.28, (k % 2) * 3.14], idx * 4);
      idx++;
    }

    // Soaring prairie hawks (wide lazy thermal circles)
    for (let k = 0; k < nHawks; k++) {
      const rad = 55 + rng() * 140;
      const alt = 52 + rng() * 78;
      const phase = rng() * 6.283;
      const dir = k % 2 === 0 ? 1 : -1;
      aBKind[idx] = 2;
      aBData.set([rad, alt, dir, phase], idx * 4);
      aBGroup.set([(rng() - 0.5) * 260, (rng() - 0.5) * 260, 0.10 + rng() * 0.05, 1.55 + rng() * 0.35], idx * 4);
      idx++;
    }

    const geo = buildBirdGeometry();
    geo.setAttribute('aBKind', new THREE.InstancedBufferAttribute(aBKind, 1));
    geo.setAttribute('aBData', new THREE.InstancedBufferAttribute(aBData, 4));
    geo.setAttribute('aBGroup', new THREE.InstancedBufferAttribute(aBGroup, 4));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute float aPart;
        attribute float aBKind;
        attribute vec4 aBData;
        attribute vec4 aBGroup;
        uniform float uTime, uDay, uDusk, uSummer, uFall, uWinter, uSpring, uRain;
        uniform vec3 uCamPos;
        varying vec3 vN;
        varying vec3 vWorld;
        varying float vKind;
        varying float vVis;

        mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
        mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }

        void main() {
          vec3 p = position;
          float flap = 0.0;
          vec3 basePos = vec3(0.0);
          float yaw = 0.0, roll = 0.0, sc = 1.0, vis = 1.0;

          if (aBKind < 0.5) {
            // Geese in V-formation: strong in summer & fall/transition, lighter in spring/winter
            float seasonVis = max(max(uSummer * .8, uFall), uSpring); // on their way in spring and fall, gone in winter
            vis = seasonVis * (1.0 - uRain * 0.85) * smoothstep(0.04, 0.32, uDay + uDusk * 0.6);
            float alt = aBGroup.x;
            yaw = aBGroup.y;
            float speed = aBGroup.z;
            // the flock has its own line across the city; the lines repeat far beyond what the eye can make out
            const vec2 span = vec2(2400.0, 1500.0);
            vec2 fwd = vec2(sin(yaw), cos(yaw));
            vec2 rgt = vec2(cos(yaw), -sin(yaw));
            vec2 at = fract((vec2(aBGroup.w * 2400.0 + uTime * speed, aBGroup.w * 5200.0) - vec2(dot(uCamPos.xz, fwd), dot(uCamPos.xz, rgt))) / span + .5) * span - span * .5;
            float u = at.x;
            float sway = sin(uTime * 0.5 + aBData.w) * 0.8;
            basePos = vec3(
              uCamPos.x + fwd.x * (u + aBData.z) + rgt.x * (at.y + aBData.x),
              alt + aBData.y + sway,
              uCamPos.z + fwd.y * (u + aBData.z) + rgt.y * (at.y + aBData.x)
            );
            sc = 1.0;
            // Rhythmic goose wingbeat with outer wing lag
            float beat = uTime * 5.2 + aBData.w;
            flap = sin(beat) * 0.52;
            if (aPart > 2.5) flap = sin(beat - 0.55) * 0.72;
            p.y += abs(p.x) * flap;
            sc *= smoothstep(750.0, 620.0, length(at));
          } else if (aBKind < 1.5) {
            // Loose flock of starlings / crows at dusk (and faint in morning/day)
            float duskBoost = clamp(uDusk * 1.4, 0.0, 1.0);
            vis = duskBoost * (1.0 - uRain * 0.8) * max(uFall, uSummer * .6); // the big flocks gather in the evening, late in the year
            float gAng = uTime * 0.14 + aBGroup.w;
            vec2 home = floor(uCamPos.xz / 1500.0 + .5) * 1500.0 + vec2(180.0, -240.0);
            vec3 center = vec3(
              home.x + cos(gAng) * 115.0 + sin(gAng * 2.1) * 28.0,
              aBGroup.x + sin(uTime * 0.35 + aBGroup.w) * 8.0,
              home.y + sin(gAng) * 115.0
            );
            float swirl = uTime * aBGroup.y * 2.2 + aBData.w;
            vec3 off = vec3(
              aBData.x * cos(swirl) - aBData.z * sin(swirl),
              aBData.y + sin(uTime * 1.6 + aBData.w * 2.0) * 3.5,
              aBData.x * sin(swirl) + aBData.z * cos(swirl)
            );
            basePos = center + off;
            yaw = swirl + 1.57;
            roll = sin(swirl) * 0.35;
            sc = aBGroup.z;
            float beat = uTime * 11.5 + aBData.w * 3.0;
            flap = sin(beat) * 0.65;
            p.y += abs(p.x) * flap;
          } else {
            // Soaring prairie hawks (wide glide circles, mostly daytime)
            vis = smoothstep(0.12, 0.45, uDay) * (1.0 - uRain * 0.9) * (1.0 - uWinter); // Swainson's hawks winter in Argentina
            float rad = aBData.x;
            float alt = aBData.y + sin(uTime * 0.22 + aBData.w) * 6.0;
            float dir = aBData.z;
            float ang = aBData.w + uTime * aBGroup.z * dir;
            vec2 own = aBGroup.xy * 5.0, rel = fract((own - uCamPos.xz) / 1300.0 + .5) * 1300.0 - 650.0; // each keeps its own piece of prairie
            basePos = vec3(
              uCamPos.x + rel.x + cos(ang) * rad,
              alt,
              uCamPos.z + rel.y + sin(ang) * rad
            );
            yaw = atan(-sin(ang) * dir, cos(ang) * dir);
            roll = -dir * 0.26;
            sc = aBGroup.w * .72 * smoothstep(640.0, 540.0, max(abs(rel.x), abs(rel.y)));
            // Mostly soaring glides with occasional slow flaps
            float soar = smoothstep(0.75, 0.98, sin(uTime * 0.35 + aBData.w * 2.0));
            flap = 0.08 + soar * sin(uTime * 4.5 + aBData.w) * 0.38;
            p.y += abs(p.x) * flap;
          }

          if (vis < 0.02) {
            gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
            vVis = 0.0;
            return;
          }

          sc *= smoothstep(0.02, 0.3, vis);
          mat3 m = rotY(yaw) * rotZ(roll);
          vec3 wp = basePos + m * (p * sc);
          vN = normalize(m * normal);
          vWorld = wp;
          vKind = aBKind;
          vVis = vis;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform vec3 uSunDir, uSunCol, uHorCol;
        uniform float uDay, uNight, uOvercast;
        varying vec3 vN, vWorld;
        varying float vKind, vVis;

        void main() {
          if (vVis < 0.02) discard;
          vec3 N = normalize(vN);
          // Distinct natural plumage: geese dark grey/brown, starlings/crows slate black, hawks warm russet-brown
          vec3 albedo = vKind < 0.5 ? vec3(0.24, 0.22, 0.20)
                      : vKind < 1.5 ? vec3(0.08, 0.09, 0.11)
                      : vec3(0.30, 0.22, 0.15);
          float ndl = abs(dot(N, normalize(uSunDir)));
          vec3 col = albedo * (mix(uHorCol * 0.45, vec3(0.45, 0.55, 0.72), N.y * 0.5 + 0.5) * mix(0.25, 0.8, uDay) + uSunCol * ndl * 0.65 * uDay * (1.0 - uOvercast * 0.5));
          float dist = length(vWorld - cameraPosition);
          float haze = 1.0 - exp(-dist * 0.0005);
          col = mix(col, uHorCol * mix(0.2, 0.9, uDay), haze * 0.5);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
      fog: false,
    });

    this.birdsMesh = new THREE.InstancedMesh(geo, mat, total);
    this.birdsMesh.frustumCulled = false;
    this.birdsMesh.renderOrder = 4.92;
    this.group.add(this.birdsMesh);
  }

  _buildLeisure(rng) {
    // Hot-air balloons far out (High: 5, Low: 2) + Kites over parks (High: 12, Low: 5)
    const nBalloons = this.isLow ? 2 : 5;
    const parkNames = ['victoriapark', 'legislature', 'wascanalake', 'university'];
    const parks = parkNames.map(k => this.G.places?.[k]).filter(Boolean);
    const kitePerPark = this.isLow ? 2 : 3;
    const nKites = parks.length * kitePerPark;
    const total = nBalloons + nKites;
    if (total === 0) return;

    const aIKind = new Float32Array(total);
    const aPos = new Float32Array(total * 4);  // x, y, z, scale
    const aAnim = new Float32Array(total * 4); // phase, driftSpeed, yaw, seed
    const aColA = new Float32Array(total * 3);
    const aColB = new Float32Array(total * 3);

    let idx = 0;
    // Hot-air balloons floating gracefully around the outer horizon / lake vista
    const bAngles = [0.58, 1.52, 2.48, 3.85, 5.12];
    for (let i = 0; i < nBalloons; i++) {
      const ang = bAngles[i % bAngles.length] + (rng() - 0.5) * 0.18;
      const dist = 420 + i * 115 + rng() * 65;
      const y = 74 + (i % 3) * 34 + rng() * 14;
      const pal = BALLOON_PALETTES[i % BALLOON_PALETTES.length];
      aIKind[idx] = 0;
      aPos.set([Math.cos(ang) * dist, y, Math.sin(ang) * dist, 1.15 + rng() * 0.25], idx * 4);
      aAnim.set([rng() * 6.28, 0.04 + rng() * 0.03, rng() * 6.28, i * 1.9], idx * 4);
      aColA.set([pal[0].r, pal[0].g, pal[0].b], idx * 3);
      aColB.set([pal[1].r, pal[1].g, pal[1].b], idx * 3);
      idx++;
    }

    // Bowed delta kites above the real parks
    for (const p of parks) {
      for (let k = 0; k < kitePerPark; k++) {
        const a = (k / kitePerPark) * 6.28 + rng() * 0.8;
        const r = 16 + rng() * 34;
        const y = 22 + rng() * 26;
        const cA = KITE_COLORS[(idx) % KITE_COLORS.length];
        const cB = KITE_COLORS[(idx + 2) % KITE_COLORS.length];
        aIKind[idx] = 1;
        aPos.set([p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r, 2.3 + rng() * 0.6], idx * 4);
        aAnim.set([rng() * 6.28, 0.65 + rng() * 0.35, rng() * 6.28, idx * 1.3], idx * 4);
        aColA.set([cA.r, cA.g, cA.b], idx * 3);
        aColB.set([cB.r, cB.g, cB.b], idx * 3);
        idx++;
      }
    }

    const geo = buildLeisureGeometry();
    geo.setAttribute('aIKind', new THREE.InstancedBufferAttribute(aIKind, 1));
    geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(aPos, 4));
    geo.setAttribute('aAnim', new THREE.InstancedBufferAttribute(aAnim, 4));
    geo.setAttribute('aColA', new THREE.InstancedBufferAttribute(aColA, 3));
    geo.setAttribute('aColB', new THREE.InstancedBufferAttribute(aColB, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute float aKind;
        attribute float aPart;
        attribute float aIKind;
        attribute vec4 aPos;
        attribute vec4 aAnim;
        attribute vec3 aColA;
        attribute vec3 aColB;
        uniform float uTime, uDay, uDusk, uGold, uSummer, uSpring, uFall, uRain, uOvercast;
        uniform vec3 uCamPos;
        varying vec3 vN, vWorld, vColA, vColB;
        varying float vPart, vKind, vSeed, vVis;

        mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c,0,-s, 0,1,0, s,0,c); }
        mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1,0,0, 0,c,s, 0,-s,c); }
        mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c,s,0, -s,c,0, 0,0,1); }

        void main() {
          if (abs(aKind - aIKind) > 0.25) {
            gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
            vVis = 0.0;
            return;
          }
          vec3 p = position;
          vec3 basePos = aPos.xyz;
          float sc = aPos.w;
          float yaw = aAnim.z, pitch = 0.0, roll = 0.0, vis = 1.0;

          if (aIKind < 0.5) {
            // Hot-air balloons: clear/partly cloudy summer mornings & evenings (grounded in overcast/rain)
            float morningEve = clamp(uDusk * 1.6 + uGold * 1.4, 0.0, 1.0);
            vis = uSummer * (1.0 - uRain) * smoothstep(0.55, 0.22, uOvercast) * max(morningEve, uDay * 0.72);
            // Anchor gently around camera region so they frame the horizon from lake & downtown
            float ph = aAnim.x + uTime * aAnim.y * 0.12;
            basePos.x = uCamPos.x + aPos.x * cos(ph * 0.25) - aPos.z * sin(ph * 0.25);
            basePos.z = uCamPos.z + aPos.x * sin(ph * 0.25) + aPos.z * cos(ph * 0.25);
            basePos.y += sin(uTime * 0.24 + aAnim.x) * 9.0;
            yaw += uTime * 0.04;
            roll = sin(uTime * 0.35 + aAnim.x) * 0.03;
          } else {
            // Kites over parks: summer, spring, crisp fall
            vis = max(uSummer, max(uSpring * 0.85, uFall * 0.55)) * (1.0 - uRain) * smoothstep(0.18, 0.5, uDay);
            float q = uTime * aAnim.y + aAnim.x;
            basePos.x += sin(q * 0.8) * 3.8;
            basePos.y += sin(q * 1.35) * 2.1;
            basePos.z += cos(q * 0.65) * 3.2;
            pitch = 0.48 + sin(q * 1.1) * 0.16;
            roll = sin(q * 1.6) * 0.32;
            yaw = aAnim.z + sin(q * 0.35) * 0.45;
            // Animate sinuous waving kite tail
            if (aPart > 3.5) {
              float d = max(0.0, -0.35 - p.y);
              p.x += sin(uTime * 4.8 - d * 2.2 + aAnim.x) * d * 0.28;
              p.z -= d * 0.38;
            }
          }

          if (vis < 0.04) {
            gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
            vVis = 0.0;
            return;
          }

          mat3 m = rotY(yaw) * rotX(pitch) * rotZ(roll);
          vec3 wp = basePos + m * (p * sc);
          vN = normalize(m * normal);
          vWorld = wp;
          vColA = aColA;
          vColB = aColB;
          vPart = aPart;
          vKind = aIKind;
          vSeed = aAnim.w;
          vVis = vis;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform vec3 uSunDir, uSunCol, uHorCol;
        uniform float uTime, uDay, uDusk, uNight, uOvercast;
        varying vec3 vN, vWorld, vColA, vColB;
        varying float vPart, vKind, vSeed, vVis;

        void main() {
          if (vVis < 0.04) discard;
          vec3 N = normalize(vN);
          vec3 albedo = vColA;
          if (vPart > 0.5 && vPart < 1.5) albedo = vColB;
          else if (vPart > 1.5 && vPart < 2.5) albedo = vec3(0.28, 0.19, 0.12); // wicker basket / keel
          else if (vPart > 2.5 && vPart < 3.5) {
            // Balloon burner glow pulses warmly at dawn/dusk
            float pulse = pow(0.5 + 0.5 * sin(uTime * 1.1 + vSeed * 3.0), 4.0);
            float glow = mix(0.25, 1.8, clamp(uDusk + uNight, 0.0, 1.0)) * (0.35 + pulse * 1.2);
            gl_FragColor = vec4(vec3(1.8, 0.85, 0.25) * glow, 1.0);
            #include <colorspace_fragment>
            return;
          }

          float ndl = max(dot(N, normalize(uSunDir)), 0.0);
          float hemi = N.y * 0.5 + 0.5;
          vec3 amb = mix(uHorCol * 0.5, vec3(0.55, 0.65, 0.82), hemi) * mix(0.25, 0.7, uDay);
          vec3 lit = albedo * (amb + uSunCol * ndl * mix(0.15, 1.1, uDay) * (1.0 - uOvercast * 0.5));
          // Slight warm translucent glow on balloon fabric near dusk when burner fires
          if (vKind < 0.5 && vPart < 1.5) {
            float bPulse = pow(0.5 + 0.5 * sin(uTime * 1.1 + vSeed * 3.0), 4.0);
            float bGlow = bPulse * clamp(uDusk * 1.2 + uNight * 0.8, 0.0, 1.0);
            lit += vec3(0.95, 0.45, 0.12) * bGlow * 0.34;
          }
          float dist = length(vWorld - cameraPosition);
          float haze = 1.0 - exp(-dist * 0.00028);
          lit = mix(lit, uHorCol * mix(0.18, 0.92, uDay), haze * 0.48);

          gl_FragColor = vec4(lit, 1.0);
          #include <colorspace_fragment>
        }
      `,
      fog: false,
    });

    this.leisureMesh = new THREE.InstancedMesh(geo, mat, total);
    this.leisureMesh.frustumCulled = false;
    this.leisureMesh.renderOrder = 4.91;
    this.group.add(this.leisureMesh);
  }

  _buildMotes(rng) {
    // Summer cottonwood drifting seeds / Winter low-sun diamond dust ice glitter (wrapped around camera in vertex shader)
    const count = this.isLow ? 90 : 220;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = rng() * 48.0;
      pos[i * 3 + 1] = rng() * 20.0;
      pos[i * 3 + 2] = rng() * 48.0;
      seed[i * 3 + 0] = rng() * 6.283;
      seed[i * 3 + 1] = 0.5 + rng() * 1.0;
      seed[i * 3 + 2] = rng();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute vec3 aSeed;
        uniform float uTime, uPx, uDay, uSummer, uSpring, uWinter, uLowSun, uRain, uOvercast;
        uniform vec3 uCamPos;
        varying float vTwinkle;
        varying float vMode;
        varying float vVis;

        void main() {
          float boxXZ = 48.0;
          float boxY = 20.0;
          float summerOn = max(uSummer, uSpring * 0.6) * (1.0 - uRain) * smoothstep(0.15, 0.5, uDay);
          float winterOn = uWinter * uLowSun * (1.0 - uOvercast * 0.75) * smoothstep(0.05, 0.35, uDay);
          vMode = winterOn > summerOn ? 1.0 : 0.0;
          vVis = max(summerOn, winterOn);
          if (vVis < 0.03) {
            gl_Position = vec4(0.0, 0.0, 0.0, 0.0);
            gl_PointSize = 0.0;
            return;
          }

          vec3 p = position;
          if (vMode < 0.5) {
            // Drifting cottonwood seeds on a lazy prairie breeze
            p.x += uTime * (1.1 + aSeed.y * 0.6) + sin(uTime * 0.9 + aSeed.x) * 1.4;
            p.y += sin(uTime * 0.55 + aSeed.x * 2.0) * 1.1 - uTime * 0.12;
            p.z += uTime * 0.35 + cos(uTime * 0.7 + aSeed.x) * 1.1;
          } else {
            // Slowly settling winter diamond dust ice crystals
            p.x += uTime * 0.45 + sin(uTime * 0.7 + aSeed.x) * 0.4;
            p.y -= uTime * (0.28 + aSeed.y * 0.18);
            p.z += cos(uTime * 0.6 + aSeed.x) * 0.35;
          }

          // Wrap smoothly around camera position
          p.x = uCamPos.x + mod(p.x - uCamPos.x, boxXZ) - boxXZ * 0.5;
          p.y = max(0.3, uCamPos.y - 3.0 + mod(p.y - (uCamPos.y - 3.0), boxY));
          p.z = uCamPos.z + mod(p.z - uCamPos.z, boxXZ) - boxXZ * 0.5;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.5, -mv.z);
          float fadeEdge = smoothstep(26.0, 14.0, dist);
          float tw = vMode > 0.5
            ? pow(0.5 + 0.5 * sin(uTime * 6.5 + aSeed.x * 11.0), 4.0)
            : 0.55 + 0.45 * sin(uTime * 1.8 + aSeed.x * 3.0);
          vTwinkle = tw * fadeEdge;
          float sz = vMode > 0.5 ? (1.4 + aSeed.z * 2.2) : (2.2 + aSeed.z * 2.8);
          gl_PointSize = clamp(sz * uPx / (dist * 120.0), 0.0, 8.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */`
        uniform vec3 uSunCol;
        varying float vTwinkle, vMode, vVis;

        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          if (d > 1.0) discard;
          float soft = pow(1.0 - d, 2.0);
          vec3 col = vMode > 0.5
            ? mix(vec3(0.95, 0.98, 1.0), uSunCol, 0.45) * 1.35
            : vec3(0.96, 0.94, 0.88) * 0.85;
          float a = soft * vTwinkle * vVis * (vMode > 0.5 ? 0.82 : 0.42);
          if (a < 0.01) discard;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }
      `,
      fog: false,
    });

    this.motesMesh = new THREE.Points(geo, mat);
    this.motesMesh.frustumCulled = false;
    this.motesMesh.renderOrder = 19.0;
    this.group.add(this.motesMesh);
  }

  _buildSunPillar() {
    // Rare vertical winter sun pillar aligned to low sun azimuth in vertex shader
    const geo = new THREE.PlaneGeometry(1, 1, 1, 1);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        uniform vec3 uSunDir, uCamPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec2 sunXZ = normalize(vec2(uSunDir.x, uSunDir.z) + vec2(1e-5, 0.0));
          vec2 right = vec2(-sunXZ.y, sunXZ.x);
          float dist = 2400.0;
          float w = 310.0;
          float h = 980.0;
          vec3 center = uCamPos + vec3(sunXZ.x * dist, max(-20.0, uSunDir.y * dist) + h * 0.34, sunXZ.y * dist);
          vec3 wp = center + vec3(right.x * position.x * w, position.y * h, right.y * position.x * w);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uWinter, uLowSun, uOvercast, uDay, uTime;
        uniform vec3 uSunCol;
        varying vec2 vUv;
        void main() {
          float vis = uWinter * uLowSun * (1.0 - uOvercast * 0.85) * smoothstep(0.02, 0.25, uDay);
          if (vis < 0.01) discard;
          float x = abs(vUv.x * 2.0 - 1.0);
          float core = exp(-x * x * 14.0);
          float vFade = smoothstep(0.0, 0.22, vUv.y) * pow(1.0 - vUv.y, 1.75);
          float shimmer = 0.88 + 0.12 * sin(vUv.y * 42.0 + uTime * 0.7) * sin(vUv.x * 19.0 - uTime * 0.4);
          vec3 col = mix(vec3(1.0, 0.68, 0.36), mix(uSunCol, vec3(1.0, 0.90, 0.76), 0.5), vUv.y);
          float a = core * vFade * shimmer * vis * 0.26;
          if (a < 0.004) discard;
          gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }
      `,
      fog: false,
    });

    this.pillarMesh = new THREE.Mesh(geo, mat);
    this.pillarMesh.frustumCulled = false;
    this.pillarMesh.renderOrder = 4.85;
    this.group.add(this.pillarMesh);
  }

  update(dt) {
    const G = this.G;
    const S = G.sky;
    if (!S) return;
    const u = this.u;
    u.uTime.value += dt || 0;

    if (G.cam) this._camPos.copy(G.cam.position);
    this._sunDir.copy(S.sunDir);
    if (S.sun) this._sunCol.copy(S.sun.color);
    if (S.horizon) this._horCol.copy(S.horizon);

    const su = S.u;
    const day = S.day ?? 1;
    u.uDay.value = day;
    u.uNight.value = su?.uDark?.value ?? (1 - day);
    u.uDusk.value = su?.uDusk?.value ?? 0;
    u.uGold.value = su?.uGold?.value ?? 0;
    u.uOvercast.value = su?.uOvercast?.value ?? (S.w?.cloud || 0);
    u.uRain.value = S.w?.rain || 0;

    const sea = S.season || 'winter';
    u.uSummer.value = sea === 'summer' ? 1 : 0;
    u.uFall.value = sea === 'fall' ? 1 : 0;
    u.uWinter.value = sea === 'winter' ? 1 : 0;
    u.uSpring.value = sea === 'spring' ? 1 : 0;

    // Low sun factor for winter diamond dust & sun pillar (peaks when sun is 0..16 deg up)
    const sy = S.sunDir.y;
    const lowUp = Math.max(0, Math.min(1, (sy + 0.04) / 0.08));
    const lowDn = Math.max(0, Math.min(1, (0.30 - sy) / 0.16));
    u.uLowSun.value = lowUp * lowDn;

    // Screen height for point sizing
    if (G.r && G.r.domElement) {
      u.uPx.value = G.r.domElement.height || 720;
    }

    // Hide entire group while indoors
    this.group.visible = !G.inside;
    // Skip pillar draw call completely when not in low-sun winter
    this.pillarMesh.visible = !G.inside && sea === 'winter' && u.uLowSun.value > 0.02 && u.uOvercast.value < 0.85;
  }
}
