// Authentic Indian street vehicles: Bajaj RE rickshaw, Activa scooter, Enfield milk bike, chakdo, Tata Ace tempo.
// Keeps full Vadodara character, folk art, GJ-06 plates, marigolds & nimbu-mirchi with realistic proportions and PBR wear.
import * as THREE from 'three';
import {
  PAINT, PAINT_SOLID, PAINT_AGED, TRIM, PLASTIC, CHROME, REFLECTOR, BRUSHED,
  RUBBER, CLOTH, CANVAS, LEATHER, STEEL, UNDERBODY, WOOD, GLOSS,
  BLACK, DARK, CHARCOAL, CHR, STEELC, ALUM, INTERIOR, SEAT_RED,
  HEAD, TAIL, INDL, INDR, MARK,
} from './vehicles-mats.js';
import {
  lerp, interp, rng, text, fill, flower, lotus, peacock, eye, border, scallop,
  weatherPanel, plate, plateBoth, lampsTail, NUMS, SLOGANS,
} from './vehicles-geom.js';

// Shared detailed stainless steel milk can (flanged base, shoulder, rolled neck, dome lid, bail handles)
function milkCan(b, x, y, z, scale = 1, strapTo = null) {
  const prof = [
    [0.001, 0], [0.095, 0], [0.105, 0.015], [0.10, 0.025],
    [0.118, 0.04], [0.118, 0.255], [0.112, 0.285],
    [0.072, 0.345], [0.068, 0.382], [0.088, 0.388],
    [0.09, 0.415], [0.072, 0.422], [0.001, 0.438],
  ];
  const g = new THREE.LatheGeometry(prof.map(([a, d]) => new THREE.Vector2(a * scale, d * scale)), 14);
  g.translate(x, y, z);
  b.add(g, 0xcad2d8, BRUSHED, { salt: 0.18, snow: 0.12, rust: 0 });
  for (const h of [0.055, 0.25]) {
    b.torus(0.119 * scale, 0.006 * scale, x, y + h * scale, z, STEELC, CHROME, { axis: 'y', seg: 12, rseg: 4, noWear: true });
  }
  // Rolled neck collar & hinged bail handle
  b.torus(0.072 * scale, 0.006 * scale, x, y + 0.382 * scale, z, STEELC, STEEL, { axis: 'y', seg: 10, rseg: 4, noWear: true });
  for (const s of [-1, 1]) {
    b.bar([x + s * 0.095 * scale, y + 0.33 * scale, z - 0.025 * scale], [x + s * 0.095 * scale, y + 0.33 * scale, z + 0.025 * scale], 0.006 * scale, STEELC, CHROME, { seg: 4, noWear: true });
  }
  b.torus(0.044 * scale, 0.006 * scale, x, y + 0.44 * scale, z, STEELC, CHROME, { seg: 8, rseg: 4, noWear: true });
  if (strapTo) {
    b.tube([[x, y + 0.42 * scale, z], [(x + strapTo[0]) * 0.5, Math.max(y + 0.46 * scale, strapTo[1]), (z + strapTo[2]) * 0.5], strapTo], 0.007, 0x5c3c24, LEATHER, { n: 6, seg: 4, noWear: true });
  }
}

// ---------------------------------------------------------------- Bajaj RE auto rickshaw (2.67m L x 1.32m W x 1.75m H, 8" wheels)
export function rickshaw(b, c, seed) {
  const green = c, yellow = 0xd9a826, canopyTop = 0x1a1c20, trim = 0x8a2420, seatMaroon = 0x5e1c22;
  const wr = 0.21, fz = 1.08, rz = -0.94, tw = 0.56;
  const slog = SLOGANS[seed % 4];
  b.setWear({
    saltBase: 0.14, saltHeight: 0.34, saltAmount: 0.72,
    rustLevel: 0.16, snowLevel: 0.32,
    arches: [[rz, 0.275, wr]], rearZ: -1.33,
  });

  // Solid steel underbody floorpan, chassis rails & rear engine cradle (no see-through gaps)
  b.box(1.16, 0.06, 1.98, 0, 0.27, -0.02, DARK, UNDERBODY, { r: 0.015, seg: 1, salt: 0.95, snow: 0 });
  b.box(1.12, 0.018, 1.48, 0, 0.305, 0.04, 0x1e2024, RUBBER, { seg: 1, noWear: true });
  for (const s of [-1, 1]) b.box(0.06, 0.08, 1.78, s * 0.34, 0.23, -0.14, BLACK, UNDERBODY, { seg: 1, ao: 0.55 });
  // Tucked exhaust muffler + tailpipe beneath rear right
  b.cyl(0.042, 0.042, 0.38, -0.28, 0.21, -1.04, CHARCOAL, STEEL, { axis: 'z', seg: 8, noWear: true });
  b.tube([[-0.28, 0.21, -1.22], [-0.30, 0.20, -1.34]], 0.016, STEELC, BRUSHED, { n: 4, seg: 5, noWear: true });

  // Stamped Bajaj RE rear sheet-metal tub with real recessed wheel arches & rounded waist
  b.loft({
    z0: -1.32, z1: -0.58, step: 0.14, smooth: true, crease: 40,
    top: [[-1.32, 0.89], [-1.18, 0.91], [-0.58, 0.90]],
    bot: [[-1.32, 0.29], [-0.58, 0.27]],
    half: [[-1.32, 0.61], [-1.16, 0.65], [-0.58, 0.65]],
    rt: 0.075, rb: 0.055, tumble: 0.018, arches: [[rz, 0.275, wr]],
    color: (x, y) => (y > 0.78 ? yellow : green), fin: PAINT_AGED, cuts: [0.78], ends: 0.08,
  });
  // Rear curved steel bumper + engine access hatch & cooling louvers
  b.tube([[-0.58, 0.30, -1.32], [-0.34, 0.30, -1.36], [0.34, 0.30, -1.36], [0.58, 0.30, -1.32]], 0.022, BLACK, STEEL, { n: 10, seg: 6, salt: 0.95 });
  b.box(0.56, 0.26, 0.022, 0, 0.44, -1.325, green, PAINT_AGED, { r: 0.01, seg: 1 });
  for (let i = -2; i <= 2; i++) b.box(0.08, 0.012, 0.014, i * 0.10, 0.46, -1.34, BLACK, TRIM, { seg: 1, noWear: true });
  b.box(0.05, 0.024, 0.016, 0, 0.55, -1.34, CHR, CHROME, { seg: 1, noWear: true });

  // Sculpted side entry sills & curved passenger step kick-plates
  for (const s of [-1, 1]) {
    b.slab(
      [[-0.60, 0.25], [0.70, 0.25], [0.80, 0.40], [0.56, 0.43], [0.18, 0.35], [-0.38, 0.36], [-0.50, 0.68], [-0.60, 0.70]],
      0.048, green, PAINT_AGED, { x: s * 0.625, bevel: 0.012, bevSeg: 1 }
    );
    b.box(0.055, 0.02, 0.88, s * 0.60, 0.31, -0.02, STEELC, BRUSHED, { seg: 1, noWear: true });
    b.wheelArch(s, rz, wr, 0.65, 0.022, 0.26, 0.024, BLACK, RUBBER, 0.275);
    b.mudflap(s * 0.54, 0.18, rz - 0.28, 0.19, 0.19);
    // Side body crease / belt molding strip
    b.bar([s * 0.658, 0.78, -1.26], [s * 0.658, 0.78, -0.60], 0.012, BLACK, TRIM, { seg: 4, noWear: true });
  }

  // Narrow tapered Bajaj RE front nose cowling (true proportions, crisp waist crease)
  b.loft({
    z0: 0.66, z1: 1.32, step: 0.11, smooth: true, crease: 42, ends: 0.10,
    top: [[0.66, 1.07], [0.92, 1.05], [1.14, 0.94], [1.32, 0.78]],
    bot: [[0.66, 0.30], [0.84, 0.46], [1.12, 0.50], [1.32, 0.52]],
    half: [[0.66, 0.61], [0.86, 0.51], [1.10, 0.36], [1.32, 0.20]],
    rt: 0.14, rb: 0.08, crown: 0.025,
    color: (x, y) => (y > 0.96 ? yellow : green), fin: PAINT_AGED, cuts: [0.96],
  });
  // Horizontal rubber front rub-strip / bumper + chrome nose hoop
  b.tube([[-0.38, 0.55, 1.13], [-0.22, 0.53, 1.30], [0, 0.52, 1.35], [0.22, 0.53, 1.30], [0.38, 0.55, 1.13]], 0.024, BLACK, RUBBER, { n: 12, seg: 6, salt: 0.9 });
  b.tube([[-0.22, 0.62, 1.29], [0, 0.61, 1.37], [0.22, 0.62, 1.29]], 0.014, CHR, CHROME, { n: 8, seg: 5, noWear: true });
  // Single iconic round headlamp with deep bezel + chrome ring
  b.headlamp(0, 0.79, 1.335, 0.092, { shell: BLACK });
  for (const s of [-1, 1]) {
    b.bar([s * 0.25, 0.72, 1.20], [s * 0.33, 0.72, 1.23], 0.014, BLACK, TRIM, { seg: 4, noWear: true });
    b.box(0.085, 0.055, 0.048, s * 0.34, 0.72, 1.23, BLACK, PLASTIC, { r: 0.015, seg: 1, noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.34, 0.72, 1.258, { box: [0.068, 0.042, 0.014], seg: 1 });
    b.mirror(s * 0.58, 1.15, 0.76, s, BLACK, { k: 0.88 });
  }

  // Raked curved windscreen with painted steel A-pillars, rubber gasket, center mullion & wiper
  const wz0 = 0.87, wz1 = 0.74, y0 = 1.07, y1 = 1.60;
  for (const s of [-1, 1]) {
    b.bar([s * 0.59, y0 - 0.08, wz0 - 0.06], [s * 0.58, y1, wz1], 0.028, BLACK, PAINT_SOLID, { seg: 6 });
    // Rolled-up side rain curtain tied beneath canopy edge
    b.cyl(0.032, 0.032, 1.22, s * 0.625, 1.56, -0.25, canopyTop, CANVAS, { axis: 'z', seg: 8, noWear: true });
    for (const zt of [-0.62, 0.08]) b.torus(0.034, 0.006, s * 0.625, 1.56, zt, 0x3b3d42, CLOTH, { seg: 8, rseg: 4, noWear: true });
  }
  b.tube([[-0.59, y0, wz0 - 0.04], [0, y0 + 0.01, wz0 + 0.03], [0.59, y0, wz0 - 0.04]], 0.022, BLACK, TRIM, { n: 8, seg: 5 });
  b.glass([[0.57, y0, wz0 - 0.02], [-0.57, y0, wz0 - 0.02], [-0.56, y1, wz1 + 0.005], [0.56, y1, wz1 + 0.005]], { alpha: 0.42, frost: 0.08, bow: 0.028, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.013, seg: 3 });
  // One-piece panoramic Bajaj RE windscreen (no center mullion blocking driver view!)
  b.wiper(-0.10, 1.11, 0.895, 0.32, 0.22);

  // Soft black/yellow ribbed Bajaj RE vinyl canopy with real internal steel bows & stitched seams
  b.ribbedCanopy({
    z0: -1.30, z1: 0.82, nz: 12, nx: 8,
    ribZs: [-1.22, -0.78, -0.28, 0.24, 0.72], sag: 0.018, sideDrop: 0.09,
    half: [[-1.30, 0.62], [-0.88, 0.65], [0.40, 0.64], [0.82, 0.59]],
    top: [[-1.30, 1.62], [-1.05, 1.68], [-0.30, 1.71], [0.45, 1.68], [0.82, 1.61]],
    color: canopyTop, trimColor: 0x262420, fin: CANVAS, edgeColor: yellow, seamFin: PAINT_AGED,
  });
  // Internal tubular steel canopy bows & vertical stanchions + yellow lower canvas skirt panels
  for (const bz of [-1.22, -0.78, -0.28, 0.24, 0.72]) {
    b.tube([[-0.60, 1.56, bz], [-0.34, 1.67, bz], [0, 1.70, bz], [0.34, 1.67, bz], [0.60, 1.56, bz]], 0.011, BLACK, STEEL, { n: 6, seg: 3, noWear: true });
  }
  for (const s of [-1, 1]) {
    b.bar([s * 0.62, 0.88, -0.58], [s * 0.62, 1.58, -0.56], 0.022, BLACK, STEEL, { seg: 5 });
    b.bar([s * 0.61, 0.88, -1.24], [s * 0.61, 1.58, -1.22], 0.024, BLACK, STEEL, { seg: 5 });
    // Tapered rear canvas quarter panel with stitched yellow trim border
    b.slab([[-1.29, 0.88], [-0.94, 0.88], [-1.08, 1.59], [-1.28, 1.59]], 0.032, yellow, CANVAS, { x: s * 0.615, bevel: 0.008, bevSeg: 1, rust: 0 });
    // Solidly anchored tubular side safety guard bar
    b.tube([[s * 0.62, 0.86, -0.56], [s * 0.63, 0.94, -0.44], [s * 0.63, 0.94, -0.14], [s * 0.61, 0.56, 0.04], [s * 0.60, 0.32, 0.06]], 0.015, CHR, CHROME, { n: 8, seg: 4, noWear: true });
    b.bar([s * 0.61, 0.72, -0.56], [s * 0.62, 0.72, -0.05], 0.012, CHR, CHROME, { seg: 4, noWear: true });
  }
  // Rear canvas wall with zippered clear plastic window
  b.box(1.19, 0.28, 0.036, 0, 1.03, -1.28, canopyTop, CANVAS, { seg: 0, rust: 0 });
  b.box(1.19, 0.14, 0.036, 0, 1.54, -1.265, canopyTop, CANVAS, { seg: 0, rust: 0 });
  for (const s of [-1, 1]) b.box(0.27, 0.32, 0.036, s * 0.46, 1.33, -1.27, canopyTop, CANVAS, { seg: 0, rust: 0 });
  b.glass([[-0.32, 1.18, -1.285], [0.32, 1.18, -1.285], [0.32, 1.47, -1.275], [-0.32, 1.47, -1.275]], { alpha: 0.35, frost: 0.1, gasket: true, gasketR: 0.012, seg: 1 });

  // Detailed interior: tufted maroon passenger bench, grounded driver seat, partition bar, dashboard & fare meter
  const nw = { noWear: true };
  b.box(1.14, 0.24, 0.44, 0, 0.46, -0.84, DARK, PLASTIC, { r: 0.02, seg: 0, ...nw });
  b.box(1.16, 0.14, 0.42, 0, 0.63, -0.82, seatMaroon, LEATHER, { r: 0.045, seg: 1, ...nw });
  b.box(1.14, 0.44, 0.11, 0, 0.90, -1.08, seatMaroon, LEATHER, { r: 0.04, rx: -0.1, seg: 1, ...nw });
  for (let i = -2; i <= 2; i++) b.box(0.018, 0.36, 0.016, i * 0.22, 0.91, -1.018, 0xb88f38, CLOTH, { rx: -0.1, seg: 0, ...nw });
  // Driver pedestal grounded right to floorpan + contoured seat + backrest
  b.box(0.36, 0.32, 0.32, 0, 0.46, 0.30, DARK, STEEL, { seg: 0, ...nw });
  b.box(0.46, 0.09, 0.34, 0, 0.66, 0.31, BLACK, LEATHER, { r: 0.035, seg: 1, ...nw });
  b.box(0.44, 0.26, 0.08, 0, 0.82, 0.16, BLACK, LEATHER, { r: 0.03, rx: -0.12, seg: 1, ...nw });
  // Partition bar behind driver + steering column + dash shelf + handlebars
  b.bar([-0.58, 0.94, 0.08], [0.58, 0.94, 0.08], 0.016, CHR, CHROME, { seg: 5, ...nw });
  b.bar([0, 0.50, 0.84], [0, 1.10, 0.80], 0.028, BLACK, STEEL, { seg: 5, ...nw });
  b.box(0.92, 0.06, 0.22, 0, 0.99, 0.80, BLACK, PLASTIC, { r: 0.018, seg: 0, ...nw });
  const turns = { ...nw, bucket: 'bar' }; // the handlebar goes round with the front wheel
  b.tube([[-0.32, 1.15, 0.70], [-0.18, 1.14, 0.79], [0, 1.10, 0.80], [0.18, 1.14, 0.79], [0.32, 1.15, 0.70]], 0.018, CHR, CHROME, { n: 8, seg: 4, ...turns });
  for (const s of [-1, 1]) {
    b.bar([s * 0.36, 1.155, 0.67], [s * 0.26, 1.145, 0.74], 0.024, BLACK, RUBBER, { seg: 5, ...turns });
    b.bar([s * 0.25, 1.15, 0.78], [s * 0.35, 1.155, 0.72], 0.008, CHR, CHROME, { seg: 3, ...turns });
  }
  // Authentic Bajaj fare meter with red flag & glowing green/red LCD digits
  b.box(0.14, 0.11, 0.08, 0.32, 1.06, 0.79, BLACK, PLASTIC, { seg: 0, ...nw });
  b.lamp(MARK, 0xee3830, 0.32, 1.07, 0.745, { box: [0.08, 0.036, 0.01], seg: 0 });
  b.bar([0.39, 1.06, 0.79], [0.43, 1.15, 0.79], 0.006, CHR, CHROME, { seg: 3, ...nw });
  b.box(0.05, 0.036, 0.008, 0.43, 1.15, 0.79, 0xc92822, PAINT_SOLID, { seg: 0, ...nw });

  // Marigold toran raised high on front outer brow (never blocks driver's eye!) & nimbu-mirchi
  b.garland([-0.48, 1.67, 0.85], [0, 1.67, 0.85], 0.035, 6, 0.018);
  b.garland([0, 1.67, 0.85], [0.48, 1.67, 0.85], 0.035, 6, 0.018);
  b.nimbu(0.24, 0.61, 1.32, 0.72);
  for (const s of [-1, 1]) b.tassel(s * 0.62, 1.58, -1.28, 0.16, 0x9e244b, 0xd9b326);

  // Roof snow (hidden in summer by shader)
  b.snow(0, -0.24, 1.18, 1.88, (x, z) => interp([[-1.30, 1.74], [-0.30, 1.84], [0.82, 1.73]], z) - 0.08 * Math.abs(x / 0.62) ** 2.4, 0.065);

  // Sharp Gujarati folk art positioned cleanly outside panels (zero clipping)
  const side = (flip) => (g, w, h) => {
    fill(g, '#185435', 0, 0, w, h); border(g, w, h, h * 0.1);
    peacock(g, w * (flip > 0 ? 0.3 : 0.7), h * 0.62, h * 0.54, flip);
    flower(g, w * (flip > 0 ? 0.77 : 0.23), h * 0.38, h * 0.16);
    text(g, 'રાધિકા', w * (flip > 0 ? 0.68 : 0.32), h * 0.71, h * 0.22, '#e8cf48', { stroke: '#5a1616', max: w * 0.42 });
    weatherPanel(g, w, h, 0.22);
  };
  b.art('sideL', 0.56, 0.32, side(1), 0.668, 0.58, -0.94, { ry: Math.PI / 2, ppm: 500 });
  b.art('sideR', 0.56, 0.32, side(-1), -0.668, 0.58, -0.94, { ry: -Math.PI / 2, ppm: 500 });
  b.art('back', 0.98, 0.36, (g, w, h) => {
    fill(g, '#185435', 0, 0, w, h); border(g, w, h, h * 0.1);
    lotus(g, w / 2, h * 0.34, h * 0.22);
    text(g, slog[0], w / 2, h * 0.58, h * 0.22, '#e8cf48', { stroke: '#5e1414', max: w * 0.8 });
    text(g, slog[1], w / 2, h * 0.82, h * 0.13, '#eceae2', { max: w * 0.8 });
    flower(g, w * 0.1, h * 0.6, h * 0.15); flower(g, w * 0.9, h * 0.6, h * 0.15);
    weatherPanel(g, w, h, 0.24);
  }, 0, 0.68, -1.335, { ry: Math.PI, ppm: 460 });
  b.art('flapTop', 1.12, 0.22, (g, w, h) => {
    fill(g, '#8c2420', 0, 0, w, h); border(g, w, h, h * 0.13, '#d9b33e', '#1a4c28');
    text(g, '★ હૉર્ન ધીમે વગાડો ★', w / 2, h * 0.52, h * 0.5, '#f0e8d0', { max: w * 0.9 });
    weatherPanel(g, w, h, 0.18);
  }, 0, 1.03, -1.305, { ry: Math.PI, ppm: 360 });
  // Solid opaque backing behind visor so text never shows reversed in driver's view!
  b.box(1.10, 0.105, 0.012, 0, 1.665, 0.822, 0x1a1c20, CANVAS, { seg: 0, noWear: true });
  b.art('visor', 1.08, 0.105, (g, w, h) => {
    fill(g, '#962824', 0, 0, w, h * 0.78); scallop(g, w, h * 0.78, h * 0.2, '#962824');
    text(g, '॥ જય અંબે ॥', w / 2, h * 0.42, h * 0.64, '#e8cf48', { max: w * 0.74 });
  }, 0, 1.665, 0.834, { ppm: 420 });

  // Framed GJ-06 yellow commercial plates cleanly separated from art panels
  const pd = plate(true, NUMS[seed % NUMS.length]);
  b.box(0.30, 0.135, 0.014, 0, 0.62, 1.33, BLACK, TRIM, { r: 0.004, seg: 1, noWear: true });
  b.art('plate', 0.28, 0.12, pd, 0, 0.62, 1.34, { ppm: 460 });
  b.box(0.30, 0.135, 0.014, 0, 0.37, -1.34, BLACK, TRIM, { r: 0.004, seg: 1, noWear: true });
  b.art('plate', 0.28, 0.12, pd, 0, 0.37, -1.35, { ry: Math.PI, ppm: 460 });
  lampsTail(b, 0.52, 0.39, -1.325, 0.095, 0.062);

  // Trailing-link front fork with coil shock & close-hugging stamped mudguard
  const f = { bucket: 'fork' };
  b.bar([-0.06, wr, fz], [-0.06, 0.56, fz - 0.06], 0.022, STEELC, BRUSHED, { ...f, seg: 6, noWear: true });
  b.bar([-0.06, wr, fz], [-0.06, wr + 0.02, fz - 0.12], 0.018, BLACK, STEEL, { ...f, seg: 5, noWear: true });
  b.coilSpring([0.07, wr + 0.02, fz - 0.04], [0.07, 0.52, fz - 0.07], 0.022, 0.006, 5, 0x8f2622, PAINT_SOLID, { ...f });
  const guard = [];
  for (let i = 0; i <= 10; i++) { const a = 0.28 + (2.45 * i) / 10; guard.push([fz + Math.cos(a) * (wr + 0.056), wr + Math.sin(a) * (wr + 0.056)]); }
  for (let i = 10; i >= 0; i--) { const a = 0.28 + (2.45 * i) / 10; guard.push([fz + Math.cos(a) * (wr + 0.032), wr + Math.sin(a) * (wr + 0.032)]); }
  b.slab(guard, 0.165, green, PAINT_AGED, { bucket: 'fork', bevel: 0.014, bevSeg: 1 });
  return { bar: { at: [0, 1.10, 0.80], axis: [0, 0.60, -0.10], grip: [0.31, 1.15, 0.705] }, wheels: [fz, rz, wr, 0.13, 'steelRed', tw], single: true, fork: [0, 0.56, fz - 0.06] };
}

// ---------------------------------------------------------------- Honda Activa type scooter (step-through)
export function scooter(b, c, seed) {
  const wr = 0.215, fz = 0.66, rz = -0.64;
  b.setWear({ saltBase: 0.12, saltHeight: 0.36, saltAmount: 0.62, rustLevel: 0.05, snowLevel: 0.32, arches: [[rz, 0.26, wr]] });

  // Underbody belly pan & connected inner utility tub (eliminates floating-seat void!)
  b.box(0.32, 0.065, 0.68, 0, 0.25, 0.10, c, PAINT, { r: 0.02, seg: 1 });
  b.box(0.28, 0.032, 0.56, 0, 0.285, 0.10, DARK, RUBBER, { r: 0.012, seg: 1, salt: 0.9, snow: 0 });
  for (let i = 0; i < 4; i++) b.box(0.21, 0.008, 0.022, 0, 0.304, -0.06 + i * 0.11, BLACK, TRIM, { seg: 1, noWear: true });
  // Inner rear frame tub directly connecting floorboard up to seat
  b.loft({
    z0: -0.84, z1: -0.10, step: 0.07, smooth: true, crease: 52,
    top: [[-0.84, 0.69], [-0.52, 0.74], [-0.10, 0.64]],
    bot: [[-0.84, 0.44], [-0.46, 0.29], [-0.10, 0.25]],
    half: [[-0.84, 0.13], [-0.56, 0.24], [-0.30, 0.235], [-0.10, 0.165]],
    rt: 0.11, rb: 0.08, tumble: 0.015, arches: [[rz, 0.255, wr]], color: c, fin: PAINT, ends: 0.09,
  });
  // Dark under-seat trim lip & side body crease molding
  for (const s of [-1, 1]) {
    b.tube([[s * 0.175, 0.62, -0.12], [s * 0.242, 0.65, -0.45], [s * 0.17, 0.68, -0.80]], 0.008, BLACK, TRIM, { n: 8, seg: 4, noWear: true });
    b.bar([s * 0.17, 0.29, -0.14], [s * 0.25, 0.31, -0.18], 0.011, ALUM, BRUSHED, { seg: 4, noWear: true });
  }

  // Sculpted hourglass front apron (rounded loft instead of flat pancake slab!) + inner dark glovebox
  b.loft({
    z0: 0.36, z1: 0.62, step: 0.06, smooth: true, crease: 56,
    top: [[0.36, 0.90], [0.50, 0.91], [0.62, 0.85]],
    bot: [[0.36, 0.26], [0.52, 0.29], [0.62, 0.48]],
    half: [[0.36, 0.205], [0.50, 0.22], [0.62, 0.165]],
    rt: 0.09, rb: 0.06, crown: 0.02, color: c, fin: PAINT, ends: 0.06,
  });
  // Inner matte black plastic leg shield + bag hook + keyhole
  b.box(0.32, 0.50, 0.055, 0, 0.59, 0.355, DARK, PLASTIC, { r: 0.022, rx: -0.14, seg: 1, noWear: true });
  b.box(0.032, 0.055, 0.038, 0, 0.72, 0.315, BLACK, TRIM, { r: 0.008, seg: 1, noWear: true });
  b.cyl(0.016, 0.016, 0.016, 0.09, 0.78, 0.318, CHR, CHROME, { axis: 'z', seg: 8, noWear: true });
  // Signature Activa V-shaped chrome front garnish + flush amber blinkers
  for (const s of [-1, 1]) {
    b.bar([0, 0.54, 0.625], [s * 0.135, 0.74, 0.605], 0.014, CHR, CHROME, { seg: 5, noWear: true });
    b.box(0.085, 0.044, 0.024, s * 0.135, 0.80, 0.585, BLACK, GLOSS, { r: 0.01, ry: s * 0.32, seg: 1, noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.138, 0.80, 0.598, { box: [0.068, 0.032, 0.012], ry: s * 0.32, seg: 1 });
  }
  b.box(0.048, 0.042, 0.014, 0, 0.79, 0.618, CHR, CHROME, { r: 0.008, seg: 1, noWear: true });

  // Contoured dual-level stitched leatherette saddle seated flush on tub + aluminum grab rail
  b.loft({
    z0: -0.74, z1: -0.09, step: 0.08, smooth: true, crease: 50,
    top: [[-0.74, 0.795], [-0.50, 0.825], [-0.28, 0.80], [-0.09, 0.76]],
    bot: [[-0.74, 0.70], [-0.10, 0.65]],
    half: [[-0.74, 0.13], [-0.46, 0.175], [-0.20, 0.165], [-0.09, 0.115]],
    rt: 0.048, rb: 0.02, crown: 0.012, color: BLACK, fin: LEATHER, ends: 0.05, noWear: true,
  });
  b.snow(0, -0.52, 0.24, 0.24, () => 0.835, 0.03);
  b.tube([[-0.155, 0.72, -0.66], [-0.145, 0.815, -0.86], [0.145, 0.815, -0.86], [0.155, 0.72, -0.66]], 0.016, ALUM, BRUSHED, { n: 10, seg: 6, noWear: true });

  // CVT transmission housing (left +X), coil shock, exhaust muffler w/ brushed heat shield (right -X), center stand
  b.box(0.11, 0.15, 0.42, 0.14, 0.28, -0.44, CHARCOAL, STEEL, { r: 0.045, seg: 1, ao: 0.65 });
  b.cyl(0.072, 0.072, 0.03, 0.195, 0.28, -0.34, STEELC, BRUSHED, { axis: 'x', seg: 10, noWear: true });
  b.coilSpring([0.14, 0.29, -0.62], [0.14, 0.50, -0.58], 0.022, 0.0055, 5, 0x1d1f24, STEEL, {});
  b.cyl(0.048, 0.04, 0.44, -0.175, 0.255, -0.62, BLACK, STEEL, { axis: 'z', seg: 10, noWear: true });
  b.cyl(0.054, 0.054, 0.28, -0.19, 0.26, -0.59, STEELC, BRUSHED, { axis: 'z', seg: 8, noWear: true });
  b.bar([0.12, 0.23, -0.18], [0.22, 0.05, -0.22], 0.012, BLACK, STEEL, { seg: 4, noWear: true });
  b.bar([-0.12, 0.23, -0.18], [-0.22, 0.05, -0.22], 0.012, BLACK, STEEL, { seg: 4, noWear: true });

  // Flush integrated tail lamp cluster + rear fender & mudflap
  b.box(0.24, 0.095, 0.055, 0, 0.66, -0.845, BLACK, GLOSS, { r: 0.02, seg: 1, noWear: true });
  b.lamp(TAIL, 0xc81818, 0, 0.665, -0.875, { box: [0.12, 0.068, 0.018], seg: 1 });
  for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.088, 0.665, -0.87, { box: [0.052, 0.06, 0.018], seg: 1 });
  b.mudflap(0, 0.30, -0.84, 0.17, 0.22);

  // Side Gujarati decal placed cleanly OUTSIDE the curved rear body flank (zero clipping!)
  b.sides('flower', 0.34, 0.13, (g, w, h) => {
    flower(g, w * 0.16, h * 0.5, h * 0.32);
    text(g, 'ફરફરિયું', w * 0.64, h * 0.52, h * 0.48, '#f4f0e4', { stroke: '#1a1a1a', max: w * 0.66 });
  }, 0.258, 0.56, -0.44, { ppm: 460 });
  b.box(0.21, 0.098, 0.012, 0, 0.49, -0.86, BLACK, TRIM, { seg: 1, noWear: true });
  b.art('plate', 0.19, 0.085, plate(false, NUMS[seed % NUMS.length]), 0, 0.49, -0.87, { ry: Math.PI, ppm: 460 });

  // Steering fork, sculpted front fender, trapezoidal Activa headlamp cowl & speedometer pod
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) b.bar([s * 0.072, wr, fz], [s * 0.055, 0.58, 0.56], 0.022, STEELC, BRUSHED, { ...f, seg: 6, noWear: true });
  b.bar([0, 0.58, 0.56], [0, 0.99, 0.44], 0.036, DARK, STEEL, { ...f, seg: 6, noWear: true });
  const guard = [];
  for (let i = 0; i <= 10; i++) { const a = 0.32 + (2.3 * i) / 10; guard.push([fz + Math.cos(a) * (wr + 0.056), wr + Math.sin(a) * (wr + 0.056)]); }
  for (let i = 10; i >= 0; i--) { const a = 0.32 + (2.3 * i) / 10; guard.push([fz + Math.cos(a) * (wr + 0.03), wr + Math.sin(a) * (wr + 0.03)]); }
  b.slab(guard, 0.145, c, PAINT, { bucket: 'fork', bevel: 0.022, bevSeg: 1 });
  // Sculpted handlebar cowl + recessed headlamp + rider-facing speedometer cluster
  b.loft({
    z0: 0.36, z1: 0.56, step: 0.06, smooth: true, crease: 50,
    top: [[0.36, 1.07], [0.46, 1.11], [0.56, 1.05]],
    bot: [[0.36, 0.93], [0.56, 0.94]],
    half: [[0.36, 0.145], [0.46, 0.175], [0.56, 0.12]],
    rt: 0.055, rb: 0.04, color: c, fin: PAINT, ends: 0.04, bucket: 'fork',
  });
  b.box(0.145, 0.092, 0.03, 0, 1.02, 0.548, BLACK, GLOSS, { r: 0.015, seg: 1, bucket: 'fork', noWear: true });
  b.lamp(HEAD, 0xfff0cc, 0, 1.02, 0.565, { box: [0.125, 0.072, 0.016], seg: 1, bucket: 'forkLamp' });
  b.box(0.14, 0.075, 0.025, 0, 1.045, 0.372, DARK, PLASTIC, { r: 0.01, rx: -0.45, seg: 1, bucket: 'fork', noWear: true });
  b.cyl(0.028, 0.028, 0.01, 0, 1.045, 0.36, 0xe8edf2, REFLECTOR, { axis: 'z', rx: -0.45, seg: 10, bucket: 'fork', noWear: true });
  for (const s of [-1, 1]) {
    b.bar([s * 0.14, 1.01, 0.44], [s * 0.31, 1.02, 0.38], 0.015, CHR, CHROME, { ...f, seg: 5, noWear: true });
    b.bar([s * 0.25, 1.017, 0.40], [s * 0.35, 1.022, 0.368], 0.024, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.22, 1.015, 0.44], [s * 0.31, 1.02, 0.41], 0.007, ALUM, BRUSHED, { ...f, seg: 4, noWear: true });
    b.bar([s * 0.18, 1.04, 0.42], [s * 0.27, 1.18, 0.40], 0.007, BLACK, STEEL, { ...f, seg: 4, noWear: true });
    b.sphere(0.044, s * 0.28, 1.19, 0.40, BLACK, GLOSS, { s: [1.15, 0.72, 0.26], seg: 7, h: 5, bucket: 'fork', noWear: true });
  }
  b.tassel(0.32, 0.99, 0.38, 0.11, 0x9e244b, 0xd9b326);
  return { wheels: [fz, rz, wr, 0.11, 'steel', 0], fork: [0, 0.58, 0.56] };
}

// ---------------------------------------------------------------- Royal Enfield Classic / Splendor milk motorcycle
export function bike(b, c, seed) {
  const wr = 0.31, fz = 0.69, rz = -0.66;
  b.setWear({ saltBase: 0.16, saltHeight: 0.42, saltAmount: 0.58, rustLevel: 0.10, snowLevel: 0.30, arches: [[rz, 0.34, wr]] });

  // Double-cradle tubular steel frame + swingarm
  const tube = (a, d, r = 0.022, col = BLACK, fin = STEEL) => b.bar(a, d, r, col, fin, { seg: 6, noWear: true });
  tube([0, 0.86, 0.38], [0, 0.36, 0.24], 0.026);
  tube([0, 0.86, 0.38], [0, 0.71, -0.18], 0.03);
  tube([0, 0.36, 0.24], [0, 0.32, -0.16]);
  tube([0, 0.71, -0.18], [0, 0.32, -0.16]);
  for (const s of [-1, 1]) {
    tube([s * 0.09, 0.32, -0.15], [s * 0.105, wr, rz], 0.02);
    tube([s * 0.115, wr, rz], [s * 0.115, 0.70, -0.54], 0.015, CHR, CHROME);
    // Helical coil-spring rear shock absorbers
    b.coilSpring([s * 0.115, 0.41, rz + 0.02], [s * 0.115, 0.66, -0.56], 0.026, 0.0065, 6, 0x8f2622, PAINT_SOLID);
    tube([s * 0.105, 0.71, -0.18], [s * 0.105, 0.73, -0.94], 0.016);
    tube([s * 0.06, 0.29, 0.04], [s * 0.24, 0.29, 0.04], 0.015, DARK);
  }

  // Detailed upright air-cooled single-cylinder engine (crankcase + ribbed barrel + OHV head + pushrod + carb)
  b.box(0.21, 0.19, 0.31, 0, 0.37, 0.02, 0x3b3f46, BRUSHED, { r: 0.06, seg: 2, noWear: true });
  for (const s of [-1, 1]) b.cyl(0.088, 0.088, 0.044, s * 0.12, 0.36, -0.02, ALUM, BRUSHED, { axis: 'x', seg: 12, noWear: true });
  b.cyl(0.072, 0.068, 0.24, 0, 0.56, 0.12, 0x5c626a, BRUSHED, { seg: 10, rx: 0.14, noWear: true });
  for (let i = 0; i < 6; i++) {
    b.cyl(0.095 + (i > 3 ? 0.01 : 0), 0.095 + (i > 3 ? 0.01 : 0), 0.011, 0, 0.48 + i * 0.03, 0.11 + i * 0.004, ALUM, BRUSHED, { seg: 10, rx: 0.14, noWear: true });
  }
  b.cyl(0.048, 0.048, 0.07, 0, 0.55, 0.01, STEELC, BRUSHED, { axis: 'z', seg: 8, noWear: true });
  b.bar([-0.06, 0.44, 0.16], [-0.06, 0.65, 0.19], 0.012, CHR, CHROME, { seg: 5, noWear: true });
  // Swept chrome exhaust header into classic peashooter silencer
  b.tube([[-0.06, 0.58, 0.20], [-0.14, 0.42, 0.24], [-0.15, 0.26, -0.08], [-0.16, 0.29, -0.44]], 0.022, CHR, CHROME, { n: 12, seg: 6, noWear: true });
  b.cyl(0.048, 0.036, 0.50, -0.165, 0.305, -0.68, CHR, CHROME, { axis: 'z', seg: 12, noWear: true });
  b.cyl(0.052, 0.052, 0.24, -0.18, 0.31, -0.58, STEELC, BRUSHED, { axis: 'z', seg: 8, noWear: true });

  // Sculpted Royal Enfield teardrop fuel tank with rubber knee pads, chrome badge & flip cap
  b.loft({
    z0: -0.04, z1: 0.44, step: 0.055, smooth: true, crease: 58,
    top: [[-0.04, 0.80], [0.16, 0.945], [0.34, 0.925], [0.44, 0.83]],
    bot: [[-0.04, 0.69], [0.22, 0.68], [0.44, 0.72]],
    half: [[-0.04, 0.095], [0.22, 0.165], [0.44, 0.09]],
    rt: 0.11, rb: 0.05, crown: 0.02, color: c, fin: PAINT, ends: 0.05,
  });
  b.cyl(0.036, 0.036, 0.018, 0, 0.955, 0.23, CHR, CHROME, { seg: 10, noWear: true });
  for (const s of [-1, 1]) {
    b.box(0.018, 0.085, 0.16, s * 0.16, 0.80, 0.12, BLACK, RUBBER, { r: 0.008, ry: -s * 0.12, seg: 1, noWear: true });
    b.box(0.012, 0.022, 0.11, s * 0.168, 0.84, 0.30, CHR, CHROME, { r: 0.004, ry: s * 0.15, seg: 1, noWear: true });
  }
  // Ribbed dark brown leather saddle + side toolboxes + rounded steel rear fender
  b.box(0.24, 0.095, 0.64, 0, 0.79, -0.36, 0x3b261b, LEATHER, { r: 0.042, seg: 2, noWear: true });
  for (let i = 0; i < 6; i++) b.box(0.22, 0.012, 0.016, 0, 0.836, -0.14 - i * 0.085, 0x24160f, LEATHER, { seg: 1, noWear: true });
  b.slab([[-0.34, 0.50], [0.04, 0.52], [0.10, 0.70], [-0.38, 0.72]], 0.23, c, PAINT, { bevel: 0.032, bevSeg: 1 });
  const rGuard = [];
  for (let i = 0; i <= 10; i++) { const a = 0.55 + (1.95 * i) / 10; rGuard.push([rz + Math.cos(a) * (wr + 0.068), wr + Math.sin(a) * (wr + 0.068)]); }
  for (let i = 10; i >= 0; i--) { const a = 0.55 + (1.95 * i) / 10; rGuard.push([rz + Math.cos(a) * (wr + 0.042), wr + Math.sin(a) * (wr + 0.042)]); }
  b.slab(rGuard, 0.17, c, PAINT, { bevel: 0.02, bevSeg: 1 });
  b.tube([[-0.135, 0.79, -0.60], [-0.135, 0.85, -0.96], [0.135, 0.85, -0.96], [0.135, 0.79, -0.60]], 0.013, CHR, CHROME, { n: 10, seg: 5, noWear: true });
  b.snow(0, -0.82, 0.22, 0.24, () => 0.86, 0.03);
  b.box(0.11, 0.065, 0.042, 0, 0.76, -0.975, BLACK, GLOSS, { r: 0.012, seg: 1, noWear: true });
  b.lamp(TAIL, 0xc81818, 0, 0.76, -1.00, { box: [0.09, 0.05, 0.016], seg: 1 });
  for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.135, 0.73, -0.96, { r: 0.028, seg: 6, h: 4 });
  b.mudflap(0, 0.42, -0.99, 0.15, 0.18);

  // Welded steel milk-can side carrier rack cradling 4 detailed stainless milk cans
  for (const s of [-1, 1]) {
    const rx = s * 0.30;
    // Bottom cradle frame & outer retainer rail bolted solidly to chassis
    b.tube([[s * 0.12, 0.35, -0.30], [rx + s * 0.09, 0.35, -0.32], [rx + s * 0.09, 0.35, -0.88], [s * 0.12, 0.35, -0.88]], 0.011, BLACK, STEEL, { n: 10, seg: 4, noWear: true });
    b.tube([[s * 0.11, 0.62, -0.30], [rx + s * 0.11, 0.62, -0.32], [rx + s * 0.11, 0.62, -0.88], [s * 0.11, 0.62, -0.88]], 0.011, BLACK, STEEL, { n: 10, seg: 4, noWear: true });
    for (const z of [-0.32, -0.60, -0.86]) b.bar([rx + s * 0.09, 0.35, z], [rx + s * 0.11, 0.62, z], 0.009, BLACK, STEEL, { seg: 4, noWear: true });
    milkCan(b, s * 0.305, 0.36, -0.45, 0.96, [s * 0.12, 0.80, -0.45]);
    milkCan(b, s * 0.305, 0.36, -0.74, 0.96, [s * 0.12, 0.80, -0.74]);
  }
  b.sides('name', 0.28, 0.10, (g, w, h) => {
    text(g, 'ડેરી ડાર્લિંગ', w / 2, h * 0.5, h * 0.64, '#e8cf48', { stroke: '#631a1a', max: w * 0.94 });
  }, 0.13, 0.62, -0.14, { ppm: 480 });
  b.box(0.21, 0.098, 0.012, 0, 0.65, -0.99, BLACK, TRIM, { seg: 1, noWear: true });
  b.art('plate', 0.19, 0.085, plate(false, NUMS[seed % NUMS.length]), 0, 0.65, -1.00, { ry: Math.PI, ppm: 460 });

  // Telescopic front fork w/ rubber gaiters, properly centered hugger fender, peaked chrome headlamp & twin dials
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) {
    b.bar([s * 0.082, wr, fz], [s * 0.082, 0.92, 0.42], 0.022, CHR, CHROME, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.082, 0.54, 0.58], [s * 0.082, 0.72, 0.505], 0.032, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.04, 0.98, 0.39], [s * 0.35, 1.05, 0.31], 0.014, CHR, CHROME, { ...f, seg: 5, noWear: true });
    b.bar([s * 0.28, 1.035, 0.328], [s * 0.39, 1.06, 0.30], 0.024, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.22, 1.03, 0.345], [s * 0.29, 1.18, 0.34], 0.007, CHR, CHROME, { ...f, seg: 4, noWear: true });
    b.sphere(0.045, s * 0.30, 1.19, 0.34, CHR, CHROME, { s: [1.1, 0.78, 0.28], seg: 7, h: 5, bucket: 'fork', noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.155, 0.88, 0.52, { r: 0.028, seg: 7, h: 4, bucket: 'forkLamp' });
  }
  // Properly centered close-hugging front fender (no floating banana peel!)
  const fGuard = [];
  for (let i = 0; i <= 12; i++) { const a = 0.58 + (2.0 * i) / 12; fGuard.push([fz + Math.cos(a) * (wr + 0.052), wr + Math.sin(a) * (wr + 0.052)]); }
  for (let i = 12; i >= 0; i--) { const a = 0.58 + (2.0 * i) / 12; fGuard.push([fz + Math.cos(a) * (wr + 0.028), wr + Math.sin(a) * (wr + 0.028)]); }
  b.slab(fGuard, 0.125, c, PAINT, { bucket: 'fork', bevel: 0.018, bevSeg: 1 });
  // Classic Enfield chrome nacelle + peaked brow + twin rider-facing gauges
  b.cyl(0.088, 0.075, 0.17, 0, 0.915, 0.49, c, PAINT, { axis: 'z', seg: 12, bucket: 'fork' });
  b.headlamp(0, 0.915, 0.578, 0.076, { fork: true });
  b.torus(0.082, 0.014, 0, 0.925, 0.59, CHR, CHROME, { arc: Math.PI, seg: 10, rseg: 4, bucket: 'fork', noWear: true });
  for (const s of [-1, 1]) {
    b.cyl(0.032, 0.032, 0.03, s * 0.045, 0.99, 0.43, BLACK, PLASTIC, { rx: -0.5, seg: 8, bucket: 'fork', noWear: true });
    b.cyl(0.027, 0.027, 0.008, s * 0.045, 1.00, 0.415, 0xe8edf2, REFLECTOR, { rx: -0.5, seg: 8, bucket: 'fork', noWear: true });
  }
  b.tassel(0.38, 1.04, 0.30, 0.13);
  return { wheels: [fz, rz, wr, 0.098, 'spoke', 0], fork: [0, 0.90, 0.42] };
}

// ---------------------------------------------------------------- Atul Shakti / Chakdo (Saurashtra 3-wheeler cargo)
export function chakdo(b, c, seed) {
  const wr = 0.30, fz = 1.40, rz = -1.0;
  const slog = SLOGANS[seed % 4];
  b.setWear({ saltBase: 0.22, saltHeight: 0.58, saltAmount: 0.85, rustLevel: 0.24, snowLevel: 0.42, arches: [[rz, 0.37, wr]], rearZ: -1.72 });

  // Enfield-style sculpted fuel tank, saddle & exposed single-cylinder diesel engine
  b.loft({
    z0: 0.68, z1: 1.18, step: 0.07, smooth: true, crease: 52,
    top: [[0.68, 0.99], [0.87, 1.115], [1.06, 1.095], [1.18, 0.98]],
    bot: 0.82, half: [[0.68, 0.115], [0.92, 0.205], [1.18, 0.115]],
    rt: 0.11, rb: 0.05, color: c, fin: PAINT_AGED, ends: 0.05,
  });
  b.cyl(0.036, 0.036, 0.018, 0, 1.128, 0.95, CHR, CHROME, { seg: 8, noWear: true });
  b.box(0.32, 0.11, 0.60, 0, 0.88, 0.56, 0x261a14, LEATHER, { r: 0.045, seg: 2, noWear: true });
  // Lombardini/Greaves diesel engine block + flywheel shroud + ribbed barrel + air filter
  b.box(0.34, 0.26, 0.42, 0, 0.54, 0.72, DARK, STEEL, { r: 0.06, seg: 1, ao: 0.65 });
  b.cyl(0.145, 0.145, 0.44, 0, 0.50, 0.74, STEELC, BRUSHED, { axis: 'x', seg: 12, noWear: true });
  for (let i = 0; i < 5; i++) b.cyl(0.11, 0.11, 0.014, 0, 0.68 + i * 0.034, 0.85, ALUM, BRUSHED, { seg: 10, rx: 0.2, noWear: true });
  b.cyl(0.075, 0.075, 0.14, 0.22, 0.66, 0.62, BLACK, PLASTIC, { axis: 'z', seg: 8, noWear: true });
  b.tube([[-0.16, 0.70, 0.95], [-0.28, 0.48, 0.90], [-0.34, 0.34, 0.38], [-0.38, 0.34, -0.35]], 0.032, STEELC, CHROME, { n: 10, seg: 6, noWear: true });
  // Heavy C-channel spine chassis + twin rear rails + leaf springs + banjo differential axle
  b.tube([[0, 1.02, 1.14], [0, 0.56, 0.95], [0, 0.45, 0.38], [0, 0.52, -0.10]], 0.046, BLACK, STEEL, { n: 8, seg: 6, noWear: true });
  for (const s of [-1, 1]) {
    b.bar([s * 0.05, 0.39, 0.56], [s * 0.42, 0.39, 0.62], 0.022, DARK, STEEL, { seg: 5, noWear: true });
    b.box(0.10, 0.026, 0.20, s * 0.42, 0.39, 0.62, BLACK, RUBBER, { seg: 1, noWear: true });
    b.box(0.08, 0.11, 1.92, s * 0.45, 0.56, -0.74, BLACK, UNDERBODY, { seg: 1, ao: 0.55 });
    // Semi-elliptic leaf spring packs
    b.tube([[s * 0.45, 0.52, rz + 0.45], [s * 0.45, 0.36, rz], [s * 0.45, 0.52, rz - 0.45]], 0.024, CHARCOAL, STEEL, { n: 6, seg: 4, noWear: true });
  }
  b.bar([-0.72, wr, rz], [0.72, wr, rz], 0.046, BLACK, STEEL, { seg: 6, ao: 0.55 });
  b.sphere(0.13, 0, wr, rz, DARK, STEEL, { s: [1.3, 1, 1], seg: 8, h: 6, ao: 0.55 });

  // Rugged steel & timber-plank cargo bed with pressed horizontal ribs & corner stakes
  const bed = 0.66;
  b.box(1.50, 0.08, 1.95, 0, bed, -0.74, 0x5c422c, WOOD, { r: 0.015, seg: 1 });
  for (let i = -4; i <= 4; i++) b.box(0.014, 0.012, 1.88, i * 0.16, bed + 0.045, -0.74, 0x362618, WOOD, { seg: 1, noWear: true });
  for (const s of [-1, 1]) {
    b.box(0.06, 0.34, 1.95, s * 0.76, bed + 0.20, -0.74, c, PAINT_AGED, { r: 0.018, seg: 1 });
    for (const ry of [0.06, 0.34]) b.box(0.08, 0.026, 1.96, s * 0.765, bed + ry, -0.74, DARK, STEEL, { seg: 1 });
    b.bar([s * 0.76, bed + 0.42, -1.72], [s * 0.76, bed + 0.42, 0.24], 0.026, CHR, CHROME, { seg: 6, noWear: true });
    for (const z of [-1.69, 0.20]) {
      b.box(0.10, 0.52, 0.08, s * 0.76, bed + 0.20, z, 0x8f2824, PAINT_AGED, { r: 0.018, seg: 1 });
      b.sphere(0.042, s * 0.76, bed + 0.49, z, 0xc99c28, CHROME, { seg: 7, h: 5, noWear: true });
    }
    // Contoured steel rear fenders + mudflaps
    b.slab([[rz - 0.42, 0.54], [rz - 0.30, 0.66], [rz + 0.30, 0.66], [rz + 0.42, 0.54], [rz + 0.34, 0.52], [rz, 0.62], [rz - 0.34, 0.52]], 0.20, DARK, STEEL, { x: s * 0.70, bevel: 0.014, bevSeg: 1 });
    b.mudflap(s * 0.66, 0.34, rz - 0.42, 0.24, 0.28);
    b.tassel(s * 0.79, bed + 0.42, -1.74, 0.17);
  }
  b.box(1.50, 0.34, 0.06, 0, bed + 0.20, -1.72, c, PAINT_AGED, { r: 0.018, seg: 1 });
  b.box(1.50, 0.50, 0.06, 0, bed + 0.27, 0.24, c, PAINT_AGED, { r: 0.018, seg: 1 });
  b.bar([-0.76, bed + 0.54, 0.24], [0.76, bed + 0.54, 0.24], 0.025, CHR, CHROME, { seg: 6, noWear: true });

  // Plump burlap sacks & detailed milk can load
  const sack = (x, y, z, rot, col) => b.box(0.54, 0.27, 0.43, x, y, z, col, CLOTH, { r: 0.11, seg: 2, ry: rot, rust: 0 });
  sack(-0.35, bed + 0.18, -1.34, 0.1, 0x99794c);
  sack(0.34, bed + 0.18, -1.28, -0.15, 0x8a6d42);
  sack(0.02, bed + 0.40, -1.32, 0.38, 0xa48556);
  milkCan(b, 0.44, bed + 0.04, -0.32, 1.08);
  b.snow(0, -1.34, 0.50, 0.36, () => bed + 0.54, 0.045);

  lampsTail(b, 0.56, 0.54, -1.75, 0.13, 0.065);
  const side = (flip) => (g, w, h) => {
    fill(g, '#1a497d', 0, 0, w, h); border(g, w, h, h * 0.12);
    peacock(g, w * (flip > 0 ? 0.14 : 0.86), h * 0.62, h * 0.54, flip);
    flower(g, w * (flip > 0 ? 0.9 : 0.1), h * 0.5, h * 0.26);
    text(g, '॥ જય માતાજી ॥', w * 0.52, h * 0.53, h * 0.44, '#e8cf48', { stroke: '#5e1414', max: w * 0.55 });
    weatherPanel(g, w, h, 0.25);
  };
  b.art('sideL', 1.80, 0.26, side(1), 0.796, bed + 0.20, -0.74, { ry: Math.PI / 2, ppm: 280 });
  b.art('sideR', 1.80, 0.26, side(-1), -0.796, bed + 0.20, -0.74, { ry: -Math.PI / 2, ppm: 280 });
  b.art('back', 1.36, 0.28, (g, w, h) => {
    fill(g, '#8c2420', 0, 0, w, h); border(g, w, h, h * 0.12, '#d9b33e', '#163f6e');
    flower(g, w * 0.09, h / 2, h * 0.27); flower(g, w * 0.91, h / 2, h * 0.27);
    text(g, slog[0], w / 2, h * 0.53, h * 0.44, '#eceae2', { stroke: '#2a0d0d', max: w * 0.66 });
    weatherPanel(g, w, h, 0.26);
  }, 0, bed + 0.20, -1.755, { ry: Math.PI, ppm: 280 });
  b.art('front', 1.36, 0.34, (g, w, h) => {
    fill(g, '#215c36', 0, 0, w, h); border(g, w, h, h * 0.11);
    lotus(g, w / 2, h * 0.62, h * 0.36);
    text(g, 'શ્રી ખોડિયાર', w * 0.23, h * 0.52, h * 0.24, '#e8cf48', { max: w * 0.3 });
    text(g, 'કૃપા', w * 0.77, h * 0.52, h * 0.24, '#e8cf48', { max: w * 0.25 });
    weatherPanel(g, w, h, 0.22);
  }, 0, bed + 0.28, 0.276, { ppm: 280 });
  b.box(0.34, 0.15, 0.018, 0, 0.49, -1.74, BLACK, TRIM, { seg: 1, noWear: true });
  b.art('plate', 0.32, 0.13, plate(true, NUMS[seed % NUMS.length]), 0, 0.49, -1.76, { ry: Math.PI, ppm: 450 });

  // Extended heavy Enfield front fork w/ rubber gaiters & properly centered fender
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) {
    b.bar([s * 0.105, wr, fz], [s * 0.105, 1.12, 1.17], 0.028, CHR, CHROME, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.105, 0.60, 1.30], [s * 0.105, 0.80, 1.24], 0.036, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.04, 1.19, 1.14], [s * 0.44, 1.28, 1.0], 0.018, CHR, CHROME, { ...f, seg: 5, noWear: true });
    b.bar([s * 0.33, 1.255, 1.04], [s * 0.49, 1.292, 0.985], 0.03, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.29, 1.25, 1.05], [s * 0.39, 1.40, 1.04], 0.009, CHR, CHROME, { ...f, seg: 4, noWear: true });
    b.sphere(0.052, s * 0.40, 1.41, 1.04, CHR, CHROME, { s: [1.1, 0.8, 0.28], seg: 7, h: 5, bucket: 'fork', noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.21, 1.01, 1.29, { r: 0.038, seg: 7, h: 4, bucket: 'forkLamp' });
  }
  const cfGuard = [];
  for (let i = 0; i <= 12; i++) { const a = 0.50 + (2.15 * i) / 12; cfGuard.push([fz + Math.cos(a) * (wr + 0.06), wr + Math.sin(a) * (wr + 0.06)]); }
  for (let i = 12; i >= 0; i--) { const a = 0.50 + (2.15 * i) / 12; cfGuard.push([fz + Math.cos(a) * (wr + 0.034), wr + Math.sin(a) * (wr + 0.034)]); }
  b.slab(cfGuard, 0.175, c, PAINT_AGED, { bucket: 'fork', bevel: 0.02, bevSeg: 1 });
  b.cyl(0.115, 0.095, 0.20, 0, 1.11, 1.25, c, PAINT_AGED, { axis: 'z', seg: 12, bucket: 'fork' });
  b.headlamp(0, 1.11, 1.358, 0.10, { fork: true });
  b.tassel(0.48, 1.26, 0.99, 0.16); b.tassel(-0.48, 1.26, 0.99, 0.16);
  b.nimbu(0.12, 0.98, 1.35, 0.7);
  return { bar: { grip: [0.41, 1.274, 1.012] }, wheels: [fz, rz, wr, 0.14, 'steelRed', 0.72], single: true, fork: [0, 1.12, 1.17] };
}

// ---------------------------------------------------------------- Tata Ace type tempo ("Chhota Hathi" cargo pickup)
export function tempo(b, c, seed) {
  const wr = 0.30, fz = 1.38, rz = -0.82, h = 0.76;
  const slog = SLOGANS[seed % 4];
  b.setWear({ saltBase: 0.22, saltHeight: 0.58, saltAmount: 0.80, rustLevel: 0.16, snowLevel: 0.38, arches: [[fz, wr + 0.072, wr], [rz, wr + 0.085, wr]], rearZ: -1.88 });

  // Full C-channel steel ladder chassis, rear solid axle, diff, leaf springs, spare tyre, fuel tank & exhaust
  for (const s of [-1, 1]) {
    b.box(0.09, 0.14, 3.68, s * 0.42, 0.47, -0.02, BLACK, UNDERBODY, { seg: 1, ao: 0.5 });
    b.tube([[s * 0.42, 0.46, rz + 0.44], [s * 0.42, 0.33, rz], [s * 0.42, 0.46, rz - 0.44]], 0.022, CHARCOAL, STEEL, { n: 6, seg: 4, noWear: true });
  }
  b.bar([-0.68, wr, rz], [0.68, wr, rz], 0.045, DARK, STEEL, { seg: 6, ao: 0.52 });
  b.sphere(0.12, 0, wr, rz, DARK, STEEL, { seg: 7, h: 5, ao: 0.5 });
  b.box(0.28, 0.26, 0.56, 0.56, 0.44, -0.05, CHARCOAL, STEEL, { r: 0.03, seg: 1, salt: 0.9 });
  b.cyl(0.28, 0.28, 0.17, 0, 0.38, -1.48, BLACK, RUBBER, { seg: 12, noWear: true });
  b.tube([[0.18, 0.40, 0.30], [0.30, 0.36, -0.45], [0.32, 0.34, -1.78]], 0.024, STEELC, BRUSHED, { n: 8, seg: 5, noWear: true });

  // Crisp forward-control Tata Ace cab (rounded corners, subtle brow, flush dark glass!)
  b.loft({
    z0: 0.60, z1: 1.94, step: 0.14, smooth: true, crease: 40,
    top: [[0.60, 1.11], [1.72, 1.11], [1.94, 0.98]], bot: 0.37,
    half: [[0.60, h], [1.70, h], [1.94, h * 0.93]], rt: 0.072, rb: 0.055, arches: [[fz, wr + 0.072, wr]],
    color: (x, y) => (y > 1.07 && Math.abs(x) < h - 0.1 ? INTERIOR : c), fin: PAINT_AGED, ends: 0.09,
  });
  b.loft({
    z0: 0.62, z1: 1.72, step: 0.16, smooth: true, crease: 42,
    top: [[0.62, 1.88], [1.14, 1.91], [1.72, 1.83]], bot: 1.76, half: [[0.62, h - 0.05], [1.72, h - 0.08]],
    rt: 0.095, rb: 0.02, crown: 0.025, color: c, fin: PAINT_AGED, salt: 0.08, snow: 0.85,
  });
  // Recessed dark mesh grille + horizontal chrome/silver slats
  b.box(0.68, 0.22, 0.05, 0, 0.72, 1.93, BLACK, TRIM, { r: 0.015, seg: 1, noWear: true });
  for (let i = -1; i <= 1; i++) b.box(0.62, 0.022, 0.018, 0, 0.72 + i * 0.058, 1.956, ALUM, BRUSHED, { seg: 1, noWear: true });
  // Sculpted integrated front bumper with recessed air dam & fog blanks
  b.box(1.56, 0.22, 0.16, 0, 0.48, 1.93, DARK, PLASTIC, { r: 0.045, seg: 2, salt: 0.95, snow: 0.15 });
  b.box(0.82, 0.085, 0.024, 0, 0.44, 2.005, BLACK, UNDERBODY, { seg: 1, noWear: true });
  for (const s of [-1, 1]) {
    // A/B pillars
    b.bar([s * (h - 0.05), 1.09, 1.86], [s * (h - 0.085), 1.80, 1.66], 0.042, c, PAINT_AGED, { seg: 6 });
    b.bar([s * (h - 0.05), 1.09, 0.68], [s * (h - 0.075), 1.80, 0.68], 0.058, c, PAINT_AGED, { seg: 6 });
    // Flush dark tinted side window with subtle vertical vent line & weatherstrip
    b.glass([[s * (h - 0.036), 1.10, 0.74], [s * (h - 0.036), 1.10, 1.80], [s * (h - 0.072), 1.78, 1.62], [s * (h - 0.072), 1.78, 0.74]], { alpha: 0.48, frost: 0.08, gasket: true, gasketR: 0.011, seg: 3 });
    // Door panel seam lines + pull handle + tall twin-arm commercial mirrors
    for (const z of [0.76, 1.74]) b.bar([s * (h + 0.01), 0.50, z], [s * (h + 0.004), 1.06, z], 0.005, BLACK, TRIM, { seg: 4, noWear: true });
    b.handle(s * (h + 0.01), 0.96, 0.92, s, false);
    b.bar([s * (h - 0.02), 1.50, 1.74], [s * (h + 0.14), 1.48, 1.82], 0.011, BLACK, STEEL, { seg: 4, noWear: true });
    b.bar([s * (h - 0.02), 1.24, 1.76], [s * (h + 0.14), 1.26, 1.82], 0.011, BLACK, STEEL, { seg: 4, noWear: true });
    b.box(0.11, 0.25, 0.048, s * (h + 0.155), 1.37, 1.82, BLACK, PLASTIC, { r: 0.015, seg: 1, noWear: true });
    b.box(0.085, 0.22, 0.01, s * (h + 0.155), 1.37, 1.792, CHR, REFLECTOR, { seg: 1, noWear: true });
    b.wheelArch(s, fz, wr, h, 0.028, 0.34, 0.032, BLACK, TRIM, wr + 0.072);
    // Multi-reflector trapezoidal headlamp + corner amber blinker
    b.modernHeadlamp(s, s * 0.50, 0.78, 1.94, 0.22, 0.14, s * 0.06);
    b.box(0.13, 0.06, 0.02, s * 0.54, 0.45, 2.005, BLACK, TRIM, { r: 0.01, seg: 1, noWear: true });
    b.seat(s * 0.36, 0.96, 1.02, 0.46, BLACK, 0.48);
  }
  // Dark flush windscreen with gasket, black frit & twin wipers
  b.glass([[h - 0.075, 1.11, 1.88], [-h + 0.075, 1.11, 1.88], [-h + 0.115, 1.78, 1.69], [h - 0.115, 1.78, 1.69]], { alpha: 0.46, frost: 0.08, bow: 0.036, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.014, seg: 5 });
  b.box(2 * h - 0.12, 0.68, 0.065, 0, 1.44, 0.62, c, PAINT_AGED, { r: 0.02, seg: 1 });
  b.box(2 * h - 0.18, 0.14, 0.28, 0, 1.13, 1.68, INTERIOR, PLASTIC, { r: 0.038, seg: 1, noWear: true });
  b.steering(-0.36, 1.25, 1.48, 0.165);
  b.wiper(0.06, 1.12, 1.89, 0.42, 0.32); b.wiper(-0.54, 1.12, 1.89, 0.42, 0.32);
  b.garland([-0.58, 1.77, 1.71], [0.58, 1.77, 1.71], 0.10, 10, 0.022);
  b.nimbu(0.38, 0.55, 2.02, 0.72);
  b.snow(0, 1.15, 1.24, 0.94, (x) => 1.94 - 0.04 * (x / h) ** 4, 0.065);

  // Pressed-rib steel drop-side cargo bed with tubular headache rack behind cab window
  const bed = 0.70;
  b.box(1.56, 0.075, 2.40, 0, bed, -0.68, 0x523f2c, WOOD, { seg: 0 });
  // Protective tubular headache rack behind cab
  for (const s of [-1, 1]) b.bar([s * 0.74, bed + 0.42, 0.50], [s * 0.74, 1.82, 0.50], 0.022, DARK, STEEL, { seg: 4, noWear: true });
  for (const y of [1.26, 1.54, 1.82]) b.bar([-0.74, y, 0.50], [0.74, y, 0.50], 0.018, DARK, STEEL, { seg: 4, noWear: true });
  for (const s of [-1, 1]) {
    b.box(0.055, 0.42, 2.40, s * 0.785, bed + 0.23, -0.68, c, PAINT_AGED, { seg: 0 });
    // Pressed horizontal steel stiffening ribs
    for (const ry of [0.06, 0.40]) b.box(0.072, 0.032, 2.41, s * 0.79, bed + ry, -0.68, c, PAINT_AGED, { seg: 0 });
    b.bar([s * 0.785, bed + 0.46, -1.87], [s * 0.785, bed + 0.46, 0.50], 0.022, CHR, CHROME, { seg: 4, noWear: true });
    // End corner stake posts only (keeps painted Gujarati side banner 100% unobstructed!)
    for (const z of [-1.82, 0.44]) b.box(0.08, 0.48, 0.056, s * 0.788, bed + 0.23, z, 0x8f2824, PAINT_AGED, { seg: 0 });
    b.slab([[rz - 0.43, 0.50], [rz - 0.30, 0.67], [rz + 0.30, 0.67], [rz + 0.43, 0.50], [rz + 0.34, 0.49], [rz, 0.63], [rz - 0.34, 0.49]], 0.22, BLACK, TRIM, { x: s * 0.68, bevel: 0.014, bevSeg: 1 });
    b.mudflap(s * 0.64, 0.33, rz - 0.44, 0.24, 0.27);
    b.tassel(s * 0.80, 0.62, -1.86, 0.17);
  }
  b.box(1.62, 0.42, 0.055, 0, bed + 0.23, -1.88, c, PAINT_AGED, { r: 0.015, seg: 1 });
  // Rear steel underrun bumper bar with recessed tail lamp clusters
  b.box(1.56, 0.12, 0.10, 0, 0.50, -1.89, DARK, STEEL, { r: 0.025, seg: 1, salt: 0.95 });
  lampsTail(b, 0.62, 0.50, -1.94, 0.14, 0.065);

  // Sacks & banded LPG gas cylinders with valve collars
  const r = rng(seed + 9);
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 0.34 : -0.34, z = -1.5 + Math.floor(i / 2) * 0.48;
    b.box(0.58, 0.32, 0.44, x, bed + 0.21 + (i > 4 ? 0.26 : 0), i > 4 ? -1.1 : z, [0x99794c, 0x875e42, 0xa88a5b][Math.floor(r() * 3)], CLOTH, { r: 0.13, seg: 2, ry: (r() - 0.5) * 0.32, rust: 0 });
  }
  for (const x of [-0.40, 0, 0.40]) {
    b.cyl(0.16, 0.16, 0.58, x, bed + 0.33, 0.28, x ? 0x8f2824 : 0x244e78, PAINT_AGED, { seg: 12 });
    b.torus(0.162, 0.009, x, bed + 0.36, 0.28, STEELC, STEEL, { axis: 'y', seg: 10, rseg: 4, noWear: true });
    b.torus(0.11, 0.015, x, bed + 0.64, 0.28, STEELC, STEEL, { axis: 'y', seg: 10, rseg: 4, noWear: true });
  }
  b.snow(0, -0.95, 1.15, 1.05, (x) => bed + 0.39 - 0.08 * Math.abs(x), 0.05);

  const side = (g, w, h2) => {
    fill(g, '#dfd1aa', 0, 0, w, h2); border(g, w, h2, h2 * 0.1);
    flower(g, w * 0.09, h2 / 2, h2 * 0.27); flower(g, w * 0.91, h2 / 2, h2 * 0.27);
    text(g, 'ભાવેશ ટ્રાન્સપોર્ટ', w / 2, h2 * 0.44, h2 * 0.38, '#8c2420', { max: w * 0.66 });
    text(g, 'ગમે ત્યાં, ગમે ત્યારે (ચા પછી)', w / 2, h2 * 0.74, h2 * 0.19, '#1a2d5a', { max: w * 0.66 });
    weatherPanel(g, w, h2, 0.24);
  };
  b.sides('side', 2.24, 0.32, side, 0.822, bed + 0.23, -0.68, { ppm: 240 });
  b.art('back', 1.48, 0.34, (g, w, h2) => {
    fill(g, '#18543d', 0, 0, w, h2); border(g, w, h2, h2 * 0.1);
    peacock(g, w * 0.11, h2 * 0.64, h2 * 0.47, 1); peacock(g, w * 0.89, h2 * 0.64, h2 * 0.47, -1);
    text(g, 'HORN OK PLEASE', w / 2, h2 * 0.34, h2 * 0.26, '#e8cf48', { stroke: '#5e1414', max: w * 0.56 });
    text(g, slog[1], w / 2, h2 * 0.70, h2 * 0.21, '#eceae2', { max: w * 0.56 });
    weatherPanel(g, w, h2, 0.26);
  }, 0, bed + 0.23, -1.912, { ry: Math.PI, ppm: 250 });
  b.sides('door', 0.54, 0.28, (g, w, h2) => {
    lotus(g, w / 2, h2 * 0.55, h2 * 0.45);
    text(g, 'મા ની કૃપા', w / 2, h2 * 0.82, h2 * 0.28, '#eceae2', { stroke: '#631a1a', max: w * 0.92 });
  }, h + 0.016, 0.78, 0.98, { ppm: 360 });
  b.art('brow', 1.18, 0.12, (g, w, h2) => {
    fill(g, '#8c2420', 0, 0, w, h2 * 0.8); scallop(g, w, h2 * 0.8, h2 * 0.18, '#8c2420');
    text(g, '॥ શ્રી ગણેશાય નમઃ ॥', w / 2, h2 * 0.42, h2 * 0.64, '#e8cf48', { max: w * 0.9 });
  }, 0, 1.82, 1.72, { rx: -0.1, ppm: 260 });
  plateBoth(b, seed, true, 2.018, 0.49, -1.946, 0.50, 0.34);
  return { wheels: [fz, rz, wr, 0.18, 'steel', 0.67] };
}
