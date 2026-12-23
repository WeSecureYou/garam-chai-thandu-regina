// Authentic Indian street vehicles: rickshaw, scooter, bike (milk cans), chakdo, tempo.
// Keeps full Vadodara character, folk art, GJ-06 plates, marigolds & nimbu-mirchi with aged realistic PBR wear.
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

// ---------------------------------------------------------------- auto rickshaw (aged green & yellow CNG)
export function rickshaw(b, c, seed) {
  const green = c, yellow = 0xd4a124, trim = 0x8f2622, seatMaroon = 0x611e24;
  const wr = 0.23, fz = 1.08, rz = -0.94;
  const slog = SLOGANS[seed % 4];
  b.setWear({
    saltBase: 0.18, saltHeight: 0.36, saltAmount: 0.68,
    rustLevel: 0.18, snowLevel: 0.35,
    arches: [[rz, 0.30, wr]], rearZ: -1.38,
  });

  // Rear stamped sheet-metal tub with real recessed wheel wells
  b.loft({
    z0: -1.38, z1: -0.56, step: 0.10, smooth: true, crease: 44,
    top: 0.93, bot: 0.29,
    half: [[-1.38, 0.62], [-1.1, 0.68], [-0.56, 0.68]],
    rt: 0.085, rb: 0.075, arches: [[rz, 0.30, wr]],
    color: (x, y) => (y > 0.82 ? yellow : green), fin: PAINT_AGED, cuts: [0.82], ends: 0.09,
  });
  // Dark underbody floorpan + lower steel chassis crossmember
  b.box(1.22, 0.08, 1.56, 0, 0.31, 0.14, DARK, UNDERBODY, { r: 0.02, seg: 1, salt: 0.95, snow: 0 });
  for (const s of [-1, 1]) {
    b.slab(
      [[-0.58, 0.27], [0.72, 0.27], [0.84, 0.44], [0.55, 0.47], [0.2, 0.40], [-0.3, 0.41], [-0.45, 0.72], [-0.58, 0.74]],
      0.06, green, PAINT_AGED, { x: s * 0.64, bevel: 0.015 }
    );
    b.wheelArch(s, rz, wr, 0.68, 0.025, 0.32, 0.028, BLACK, RUBBER, 0.30);
    b.mudflap(s * 0.56, 0.20, rz - 0.33, 0.22, 0.22);
  }
  // Rear engine vent louvers under rear bumper
  for (let i = -2; i <= 2; i++) b.box(0.11, 0.015, 0.02, i * 0.18, 0.36, -1.39, BLACK, TRIM, { r: 0.004, seg: 1, noWear: true });

  // Smooth sculpted Bajaj-style front cowl narrowing to the single wheel
  b.loft({
    z0: 0.60, z1: 1.33, step: 0.07, smooth: true, crease: 50, ends: 0.13,
    top: [[0.60, 1.12], [0.95, 1.10], [1.14, 0.98], [1.33, 0.79]],
    bot: [[0.60, 0.35], [0.82, 0.49], [1.33, 0.56]],
    half: [[0.60, 0.65], [0.86, 0.56], [1.12, 0.39], [1.33, 0.22]],
    rt: 0.18, rb: 0.09, crown: 0.035,
    color: (x, y) => (y > 1.02 ? yellow : green), fin: PAINT_AGED, cuts: [1.02],
  });
  // Recessed center headlamp with chrome reflector bowl (on body -> keeps total draw calls = 8!)
  b.headlamp(0, 0.82, 1.35, 0.10, { shell: green });
  for (const s of [-1, 1]) {
    b.bar([s * 0.30, 0.74, 1.19], [s * 0.34, 0.74, 1.23], 0.04, CHR, CHROME, { seg: 6, noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.355, 0.74, 1.24, { r: 0.048, seg: 8, h: 4 });
    b.mirror(s * 0.61, 1.18, 0.74, s, BLACK, { k: 0.92 });
  }
  // Chrome nose bumper guard
  b.tube([[-0.25, 0.60, 1.28], [0, 0.56, 1.37], [0.25, 0.60, 1.28]], 0.02, CHR, CHROME, { n: 10, seg: 6, noWear: true });

  // Raked curved windscreen frame with rubber gasket
  const wz0 = 0.86, wz1 = 0.76, y0 = 1.11, y1 = 1.66;
  for (const s of [-1, 1]) b.bar([s * 0.61, y0 - 0.10, wz0 - 0.08], [s * 0.60, y1, wz1], 0.034, BLACK, PAINT_AGED, { seg: 6 });
  b.bar([0, y0, wz0 + 0.01], [0, y1, wz1 + 0.01], 0.014, BLACK, TRIM, { seg: 4, noWear: true });
  b.tube([[-0.61, y0, wz0 - 0.05], [0, y0 + 0.01, wz0 + 0.03], [0.61, y0, wz0 - 0.05]], 0.024, BLACK, TRIM, { n: 8, seg: 5 });
  b.glass([[0.59, y0, wz0 - 0.025], [-0.59, y0, wz0 - 0.025], [-0.58, y1, wz1 + 0.005], [0.58, y1, wz1 + 0.005]], { alpha: 0.34, bow: 0.03, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.012, seg: 4 });
  b.wiper(-0.12, 1.14, 0.88, 0.35, 0.18);

  // Ribbed yellow canvas canopy hood with rolled side trim & internal steel bows
  b.loft({
    z0: -1.34, z1: 0.90, step: 0.18, smooth: true, crease: 55,
    top: [[-1.34, 1.70], [-1.15, 1.83], [-0.30, 1.87], [0.55, 1.82], [0.90, 1.72]],
    bot: 1.64, half: [[-1.34, 0.64], [-0.90, 0.69], [0.50, 0.67], [0.90, 0.62]],
    rt: 0.19, rb: 0.02, crown: 0.035, color: yellow, fin: CANVAS, ends: 0.09, salt: 0.12, snow: 0.82, rust: 0,
  });
  for (const s of [-1, 1]) {
    b.tube([[s * 0.695, 1.66, -1.28], [s * 0.705, 1.66, -0.20], [s * 0.675, 1.66, 0.84]], 0.017, trim, CLOTH, { n: 8, seg: 5, noWear: true });
    b.bar([s * 0.64, 0.90, -0.60], [s * 0.66, 1.66, -0.55], 0.028, BLACK, STEEL, { seg: 6 });
    b.bar([s * 0.64, 0.90, -1.27], [s * 0.64, 1.66, -1.22], 0.048, yellow, CANVAS, { seg: 6, rust: 0 });
    b.slab([[-1.28, 0.90], [-0.98, 0.90], [-1.10, 1.66], [-1.28, 1.66]], 0.05, yellow, CANVAS, { x: s * 0.645, bevel: 0.012, rust: 0 });
    b.tube([[s * 0.66, 0.72, -0.56], [s * 0.67, 0.98, -0.50], [s * 0.66, 0.98, -0.20], [s * 0.64, 0.60, 0.02], [s * 0.63, 0.42, 0.04]], 0.017, CHR, CHROME, { n: 10, seg: 5, noWear: true });
  }
  // Rear canvas wall with clear plastic rear window
  b.box(1.24, 0.30, 0.05, 0, 1.06, -1.27, yellow, CANVAS, { r: 0.018, seg: 1, rust: 0 });
  b.box(1.24, 0.14, 0.05, 0, 1.60, -1.25, yellow, CANVAS, { r: 0.018, seg: 1, rust: 0 });
  for (const s of [-1, 1]) b.box(0.30, 0.34, 0.05, s * 0.47, 1.37, -1.26, yellow, CANVAS, { r: 0.018, seg: 1, rust: 0 });
  b.glass([[-0.32, 1.21, -1.275], [0.32, 1.21, -1.275], [0.32, 1.53, -1.262], [-0.32, 1.53, -1.262]], { frost: 1.2, gasket: true, gasketR: 0.012, seg: 3 });

  // Tufted maroon passenger bench, driver seat, partition bar, fare meter & handlebars
  const nw = { noWear: true };
  b.box(1.16, 0.15, 0.42, 0, 0.68, -0.84, seatMaroon, LEATHER, { r: 0.06, seg: 1, ...nw });
  b.box(1.16, 0.48, 0.12, 0, 0.98, -1.12, seatMaroon, LEATHER, { r: 0.05, rx: -0.1, seg: 1, ...nw });
  for (let i = -2; i <= 2; i++) b.box(0.022, 0.38, 0.02, i * 0.22, 0.99, -1.048, 0xb88f38, CLOTH, { rx: -0.1, seg: 1, ...nw });
  b.box(0.64, 0.10, 0.36, 0, 0.70, 0.30, BLACK, LEATHER, { r: 0.04, seg: 1, ...nw });
  b.box(0.48, 0.35, 0.28, 0, 0.50, 0.26, DARK, PLASTIC, { r: 0.04, seg: 1, ...nw });
  b.bar([-0.60, 1.02, -0.04], [0.60, 1.02, -0.04], 0.019, CHR, CHROME, { seg: 6, ...nw });
  b.bar([0, 0.60, 0.82], [0, 1.02, 0.70], 0.032, BLACK, STEEL, { seg: 6, ...nw });
  b.tube([[-0.34, 1.06, 0.56], [-0.20, 1.05, 0.68], [0, 1.03, 0.70], [0.20, 1.05, 0.68], [0.34, 1.06, 0.56]], 0.02, CHR, CHROME, { n: 10, seg: 5, ...nw });
  for (const s of [-1, 1]) b.bar([s * 0.36, 1.06, 0.54], [s * 0.30, 1.055, 0.60], 0.032, BLACK, RUBBER, { seg: 6, ...nw });
  b.box(0.15, 0.11, 0.085, 0.36, 1.08, 0.80, BLACK, PLASTIC, { seg: 1, ...nw });
  b.lamp(MARK, 0xe8322e, 0.36, 1.09, 0.752, { box: [0.085, 0.038, 0.012], seg: 1 });

  // Marigold toran, nimbu-mirchi & tassels (compact tris!)
  b.garland([-0.55, 1.625, 0.82], [0, 1.625, 0.82], 0.11, 9, 0.028);
  b.garland([0, 1.625, 0.82], [0.55, 1.625, 0.82], 0.11, 9, 0.028);
  b.nimbu(0.30, 0.66, 1.35, 0.8);
  for (let i = 0; i < 7; i++) b.tassel(-0.48 + i * 0.16, 1.65, 0.90, 0.085, i % 2 ? 0x9e244b : 0x24558a, 0xd9b326);
  for (const s of [-1, 1]) { b.tassel(s * 0.76, 1.14, 0.72, 0.22); b.tassel(s * 0.66, 1.66, -1.30, 0.18, 0x9e244b, 0xd9b326); }

  // Roof snow
  b.snow(0, -0.25, 1.24, 1.88, (x, z) => interp([[-1.34, 1.74], [-1.15, 1.855], [-0.30, 1.90], [0.55, 1.852], [0.90, 1.75]], z) - 0.06 * Math.abs(x / 0.66) ** 3, 0.075);

  // Authentic weathered Gujarati folk-art panels
  const side = (flip) => (g, w, h) => {
    fill(g, '#185435', 0, 0, w, h); border(g, w, h, h * 0.11);
    peacock(g, w * (flip > 0 ? 0.3 : 0.7), h * 0.62, h * 0.55, flip);
    flower(g, w * (flip > 0 ? 0.77 : 0.23), h * 0.38, h * 0.17);
    flower(g, w * (flip > 0 ? 0.9 : 0.1), h * 0.66, h * 0.11, '#c95c38');
    text(g, 'રાધિકા', w * (flip > 0 ? 0.68 : 0.32), h * 0.71, h * 0.2, '#e8cf48', { stroke: '#5a1616', max: w * 0.42 });
    weatherPanel(g, w, h, 0.28);
  };
  b.art('sideL', 0.6, 0.34, side(1), 0.706, 0.695, -0.92, { ry: Math.PI / 2, ppm: 500 });
  b.art('sideR', 0.6, 0.34, side(-1), -0.706, 0.695, -0.92, { ry: -Math.PI / 2, ppm: 500 });
  b.art('back', 1.02, 0.46, (g, w, h) => {
    fill(g, '#185435', 0, 0, w, h); border(g, w, h, h * 0.09);
    eye(g, w * 0.3, h * 0.34, w * 0.19); eye(g, w * 0.7, h * 0.34, w * 0.19);
    lotus(g, w / 2, h * 0.44, h * 0.2);
    text(g, slog[0], w / 2, h * 0.63, h * 0.19, '#e8cf48', { stroke: '#5e1414', max: w * 0.76 });
    text(g, slog[1], w / 2, h * 0.82, h * 0.11, '#eceae2', { max: w * 0.76 });
    flower(g, w * 0.1, h * 0.72, h * 0.13); flower(g, w * 0.9, h * 0.72, h * 0.13);
    weatherPanel(g, w, h, 0.32);
  }, 0, 0.66, -1.39, { ry: Math.PI, ppm: 500 });
  b.art('flapTop', 1.16, 0.24, (g, w, h) => {
    fill(g, '#8c2420', 0, 0, w, h); border(g, w, h, h * 0.14, '#d9b33e', '#1a4c28');
    text(g, '★ હૉર્ન ધીમે વગાડો ★', w / 2, h * 0.52, h * 0.5, '#f0e8d0', { max: w * 0.9 });
    weatherPanel(g, w, h, 0.22);
  }, 0, 1.07, -1.30, { ry: Math.PI });
  b.art('visor', 1.12, 0.13, (g, w, h) => {
    fill(g, '#962824', 0, 0, w, h * 0.78); scallop(g, w, h * 0.78, h * 0.2, '#962824');
    for (let i = 0; i < 2; i++) flower(g, i ? w * 0.93 : w * 0.07, h * 0.4, h * 0.27, '#d99824');
    text(g, '॥ જય અંબે ॥', w / 2, h * 0.42, h * 0.62, '#e8cf48', { max: w * 0.7 });
  }, 0, 1.69, 0.915, { ppm: 450 });
  b.art('noseEyes', 0.50, 0.15, (g, w, h) => { eye(g, w * 0.24, h * 0.62, w * 0.36); eye(g, w * 0.76, h * 0.62, w * 0.36); }, 0, 1.005, 1.265, { rx: -0.78, ppm: 420 });
  for (const s of [-1, 1]) b.art('noseSide', 0.34, 0.22, (g, w, h) => flower(g, w / 2, h / 2, h * 0.36, '#c44272'), s * 0.578, 0.76, 0.82, { ry: s * (Math.PI / 2 + 0.24), ppm: 400 });

  const pd = plate(true, NUMS[seed % NUMS.length]);
  b.art('plate', 0.30, 0.13, pd, 0, 0.645, 1.36, { ppm: 460 });
  b.art('plate', 0.30, 0.13, pd, 0, 0.39, -1.394, { ry: Math.PI, ppm: 460 });
  lampsTail(b, 0.56, 0.40, -1.38, 0.10, 0.068);

  // Steering front fork & sculpted steel mudguard
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) b.bar([s * 0.085, wr, fz], [s * 0.085, 0.62, fz - 0.07], 0.026, STEELC, BRUSHED, { ...f, seg: 6, noWear: true });
  const guard = [];
  for (let i = 0; i <= 8; i++) { const a = 0.35 + (2.3 * i) / 8; guard.push([fz + Math.cos(a) * (wr + 0.075), wr + Math.sin(a) * (wr + 0.075)]); }
  for (let i = 8; i >= 0; i--) { const a = 0.35 + (2.3 * i) / 8; guard.push([fz + Math.cos(a) * (wr + 0.042), wr + Math.sin(a) * (wr + 0.042)]); }
  b.slab(guard, 0.19, green, PAINT_AGED, { bucket: 'fork', bevel: 0.015 });
  b.box(0.20, 0.06, 0.10, 0, 0.56, fz - 0.06, BLACK, TRIM, { bucket: 'fork', seg: 1, noWear: true });
  return { wheels: [fz, rz, wr, 0.14, 'steelRed', 0.6], single: true, fork: [0, 0.62, fz - 0.07] };
}

// ---------------------------------------------------------------- scooter (classic commuter step-through)
export function scooter(b, c, seed) {
  const wr = 0.23, fz = 0.66, rz = -0.64;
  b.setWear({ saltBase: 0.14, saltHeight: 0.42, saltAmount: 0.62, rustLevel: 0.06, snowLevel: 0.36, arches: [[rz, 0.27, wr]] });

  b.loft({
    z0: -0.90, z1: -0.10, step: 0.06, smooth: true, crease: 70,
    top: [[-0.90, 0.60], [-0.66, 0.76], [-0.25, 0.73], [-0.10, 0.62]],
    bot: [[-0.90, 0.42], [-0.50, 0.30], [-0.10, 0.26]],
    half: [[-0.90, 0.10], [-0.66, 0.24], [-0.35, 0.25], [-0.10, 0.19]],
    rt: 0.16, rb: 0.09, arches: [[rz, 0.27, wr]], color: c, fin: PAINT, ends: 0.11,
  });
  b.box(0.30, 0.075, 0.60, 0, 0.27, 0.14, BLACK, RUBBER, { r: 0.028, seg: 1, salt: 0.9, snow: 0 });
  b.box(0.34, 0.05, 0.62, 0, 0.23, 0.14, c, PAINT, { r: 0.02, seg: 1 });
  for (let i = 0; i < 4; i++) b.box(0.22, 0.012, 0.024, 0, 0.312, -0.05 + i * 0.12, STEELC, BRUSHED, { r: 0, seg: 1, noWear: true });

  // Sculpted front apron / leg shield
  b.slab([[0.36, 0.22], [0.50, 0.26], [0.60, 0.62], [0.52, 0.93], [0.42, 0.93], [0.46, 0.62], [0.36, 0.34]], 0.44, c, PAINT, { bevel: 0.05, bevSeg: 2 });
  b.box(0.10, 0.28, 0.036, 0, 0.62, 0.61, CHR, CHROME, { r: 0.015, rx: -0.22, seg: 1, noWear: true });
  b.box(0.35, 0.07, 0.62, 0, 0.80, -0.34, BLACK, LEATHER, { r: 0.03, seg: 2, noWear: true });
  b.snow(0, -0.56, 0.28, 0.18, () => 0.84, 0.032);
  b.tube([[-0.17, 0.72, -0.72], [-0.15, 0.83, -0.88], [0.15, 0.83, -0.88], [0.17, 0.72, -0.72]], 0.015, CHR, CHROME, { n: 10, seg: 5, noWear: true });
  // Exhaust muffler with chrome heat shield
  b.cyl(0.052, 0.044, 0.48, -0.20, 0.27, -0.66, BLACK, STEEL, { axis: 'z', seg: 10, noWear: true });
  b.cyl(0.058, 0.058, 0.30, -0.215, 0.28, -0.62, CHR, CHROME, { axis: 'z', seg: 8, noWear: true });
  b.box(0.20, 0.22, 0.34, 0, 0.30, -0.40, DARK, STEEL, { r: 0.06, seg: 1, ao: 0.6 });
  b.bar([0.14, 0.24, -0.10], [0.28, 0.03, -0.16], 0.015, BLACK, STEEL, { seg: 5, noWear: true });
  b.lamp(TAIL, 0xc81818, 0, 0.62, -0.905, { box: [0.14, 0.08, 0.048], seg: 1 });
  for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.13, 0.62, -0.87, { box: [0.065, 0.048, 0.046], ry: -s * 0.5, seg: 1 });
  b.mudflap(0, 0.28, -0.90, 0.19, 0.17);

  b.sides('flower', 0.38, 0.16, (g, w, h) => {
    flower(g, w * 0.17, h * 0.5, h * 0.3);
    text(g, 'ફરફરિયું', w * 0.66, h * 0.52, h * 0.44, '#eceae2', { stroke: '#222', max: w * 0.6 });
  }, 0.258, 0.54, -0.38, { ppm: 500 });
  b.art('plate', 0.22, 0.10, plate(false, NUMS[seed % NUMS.length]), 0, 0.50, -0.916, { ry: Math.PI, ppm: 500 });

  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) b.bar([s * 0.08, wr, fz], [s * 0.05, 0.62, 0.57], 0.024, STEELC, BRUSHED, { ...f, seg: 6, noWear: true });
  b.bar([0, 0.60, 0.57], [0, 1.02, 0.46], 0.038, DARK, STEEL, { ...f, seg: 6, noWear: true });
  b.loft({
    z0: 0.42, z1: 0.90, step: 0.08, smooth: true,
    top: [[0.42, 0.50], [0.58, 0.565], [0.74, 0.54], [0.90, 0.42]],
    bot: [[0.42, 0.42], [0.90, 0.36]], half: [[0.42, 0.08], [0.66, 0.115], [0.90, 0.06]],
    rt: 0.08, arches: [[fz, 0.27, wr]], color: c, fin: PAINT, bucket: 'fork',
  });
  b.box(0.28, 0.19, 0.17, 0, 1.03, 0.47, c, PAINT, { r: 0.075, seg: 2, bucket: 'fork' });
  b.headlamp(0, 1.03, 0.575, 0.07, { fork: true, shell: c });
  for (const s of [-1, 1]) {
    b.bar([s * 0.10, 1.04, 0.45], [s * 0.30, 1.04, 0.40], 0.017, CHR, CHROME, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.25, 1.04, 0.413], [s * 0.34, 1.04, 0.39], 0.026, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.18, 1.06, 0.43], [s * 0.27, 1.20, 0.42], 0.008, CHR, CHROME, { ...f, seg: 4, noWear: true });
    b.sphere(0.048, s * 0.28, 1.21, 0.42, CHR, CHROME, { s: [1, 0.75, 0.3], seg: 7, h: 5, bucket: 'fork', noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.11, 0.92, 0.585, { r: 0.03, seg: 7, h: 4, bucket: 'forkLamp' });
  }
  b.tassel(0.31, 1.02, 0.40, 0.12, 0x9e244b, 0xd9b326);
  b.tassel(-0.31, 1.02, 0.40, 0.12);
  return { wheels: [fz, rz, wr, 0.11, 'steel', 0], fork: [0, 0.60, 0.57] };
}

// ---------------------------------------------------------------- commuter motorcycle with milk cans
export function bike(b, c, seed) {
  const wr = 0.31, fz = 0.69, rz = -0.66;
  b.setWear({ saltBase: 0.18, saltHeight: 0.45, saltAmount: 0.58, rustLevel: 0.12, snowLevel: 0.35, arches: [[rz, 0.34, wr]] });

  const tube = (a, d, r = 0.026, col = BLACK, fin = STEEL) => b.bar(a, d, r, col, fin, { seg: 6, noWear: true });
  tube([0, 0.82, 0.38], [0, 0.34, 0.20], 0.034);
  tube([0, 0.82, 0.38], [0, 0.72, -0.20], 0.038);
  tube([0, 0.34, 0.20], [0, 0.34, -0.18]);
  tube([0, 0.72, -0.20], [0, 0.34, -0.18]);
  for (const s of [-1, 1]) {
    tube([s * 0.09, 0.34, -0.15], [s * 0.10, wr, rz], 0.024);
    tube([s * 0.12, wr, rz], [s * 0.12, 0.72, -0.55], 0.024, CHR, CHROME);
    // Coil spring rear shock absorbers
    for (let i = 0; i < 6; i++) b.torus(0.032, 0.008, s * 0.12, 0.46 + i * 0.036, lerp(rz, -0.57, i / 7), 0x8f2622, PAINT_SOLID, { axis: 'y', seg: 8, rseg: 4, noWear: true });
    tube([s * 0.11, 0.72, -0.20], [s * 0.11, 0.74, -0.95], 0.017);
    tube([s * 0.04, 0.30, 0.02], [s * 0.26, 0.30, 0.02], 0.017, DARK);
  }
  // Air-cooled engine block & cooling fins
  b.box(0.22, 0.20, 0.32, 0, 0.36, 0.04, STEELC, BRUSHED, { r: 0.06, seg: 1, noWear: true });
  for (let i = 0; i < 5; i++) b.box(0.24, 0.014, 0.17, 0, 0.47 + i * 0.032, 0.12, ALUM, BRUSHED, { rx: 0.35, seg: 1, noWear: true });
  for (const s of [-1, 1]) b.cyl(0.082, 0.082, 0.04, s * 0.13, 0.36, -0.03, ALUM, BRUSHED, { axis: 'x', seg: 12, noWear: true });
  // Swept chrome exhaust header & muffler
  b.tube([[-0.08, 0.50, 0.20], [-0.15, 0.34, 0.24], [-0.16, 0.26, -0.10], [-0.18, 0.30, -0.45]], 0.024, CHR, CHROME, { n: 10, seg: 5, noWear: true });
  b.cyl(0.054, 0.048, 0.48, -0.18, 0.31, -0.66, CHR, CHROME, { axis: 'z', seg: 12, noWear: true });

  // Sculpted fuel tank, saddle, side covers & rear fender
  b.loft({
    z0: -0.04, z1: 0.46, step: 0.06, smooth: true, crease: 52,
    top: [[-0.04, 0.82], [0.15, 0.95], [0.34, 0.94], [0.46, 0.84]],
    bot: 0.69, half: [[-0.04, 0.09], [0.22, 0.165], [0.46, 0.09]],
    rt: 0.12, rb: 0.05, color: c, fin: PAINT,
  });
  b.cyl(0.038, 0.038, 0.02, 0, 0.958, 0.24, CHR, CHROME, { seg: 10, noWear: true });
  b.box(0.25, 0.11, 0.68, 0, 0.80, -0.36, BLACK, LEATHER, { r: 0.045, seg: 2, noWear: true });
  b.slab([[-0.35, 0.50], [0.06, 0.55], [0.14, 0.72], [-0.40, 0.73]], 0.24, c, PAINT, { bevel: 0.03, bevSeg: 1 });
  b.slab([[-0.98, 0.79], [-0.68, 0.70], [-0.55, 0.77], [-0.70, 0.82]], 0.20, c, PAINT, { bevel: 0.03, bevSeg: 1 });
  b.tube([[0, 0.66, -0.34], [0, 0.69, -0.58], [0, 0.66, -0.80], [0, 0.55, -0.97]], 0.044, c, PAINT, { n: 10, seg: 6 });
  b.tube([[-0.14, 0.80, -0.62], [-0.14, 0.86, -0.98], [0.14, 0.86, -0.98], [0.14, 0.80, -0.62]], 0.015, CHR, CHROME, { n: 10, seg: 5, noWear: true });
  b.snow(0, -0.82, 0.24, 0.26, () => 0.87, 0.035);
  b.lamp(TAIL, 0xc81818, 0, 0.77, -0.995, { box: [0.13, 0.075, 0.048], seg: 1 });
  for (const s of [-1, 1]) b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.14, 0.74, -0.96, { box: [0.065, 0.048, 0.055], seg: 1 });
  b.mudflap(0, 0.44, -1.0, 0.16, 0.20);

  // Iconic stainless steel milk cans slung on both sides with leather straps
  const can = (x, y, z) => {
    const prof = [[0.001, 0], [0.105, 0], [0.12, 0.03], [0.12, 0.26], [0.07, 0.34], [0.068, 0.37], [0.09, 0.375], [0.09, 0.405], [0.001, 0.43]];
    const g = new THREE.LatheGeometry(prof.map(([a, d]) => new THREE.Vector2(a, d)), 14);
    g.translate(x, y, z);
    b.add(g, 0xc4ccd2, BRUSHED, { salt: 0.2, snow: 0.15, rust: 0 });
    for (const h of [0.07, 0.23]) b.torus(0.121, 0.007, x, y + h, z, STEELC, STEEL, { axis: 'y', seg: 12, rseg: 4, noWear: true });
    b.torus(0.048, 0.008, x, y + 0.43, z, STEELC, STEEL, { seg: 8, rseg: 4, noWear: true });
    b.tube([[x, y + 0.42, z], [x * 0.7, y + 0.50, z], [x * 0.4, 0.82, z]], 0.008, 0x6b4c35, CLOTH, { n: 6, seg: 4, noWear: true });
  };
  for (const s of [-1, 1]) { can(s * 0.32, 0.36, -0.44); can(s * 0.30, 0.38, -0.74); }
  b.sides('name', 0.34, 0.15, (g, w, h) => {
    text(g, 'ડેરી ડાર્લિંગ', w / 2, h * 0.5, h * 0.55, '#e8cf48', { stroke: '#631a1a', max: w * 0.95 });
  }, 0.125, 0.63, -0.16, { ppm: 500 });
  b.art('plate', 0.22, 0.10, plate(false, NUMS[seed % NUMS.length]), 0, 0.66, -1.005, { ry: Math.PI, ppm: 500 });

  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) {
    b.bar([s * 0.085, wr, fz], [s * 0.085, 0.95, 0.42], 0.026, CHR, CHROME, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.085, 0.64, 0.55], [s * 0.085, 0.95, 0.42], 0.038, BLACK, PAINT_SOLID, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.04, 1.00, 0.40], [s * 0.36, 1.07, 0.32], 0.015, CHR, CHROME, { ...f, seg: 5, noWear: true });
    b.bar([s * 0.29, 1.055, 0.337], [s * 0.40, 1.078, 0.31], 0.026, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.22, 1.05, 0.355], [s * 0.30, 1.20, 0.35], 0.008, CHR, CHROME, { ...f, seg: 4, noWear: true });
    b.sphere(0.048, s * 0.31, 1.21, 0.35, BLACK, GLOSS, { s: [1.1, 0.75, 0.3], seg: 7, h: 5, bucket: 'fork', noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.16, 0.90, 0.53, { r: 0.032, seg: 7, h: 4, bucket: 'forkLamp' });
  }
  b.loft({
    z0: 0.40, z1: 0.99, step: 0.09, smooth: true,
    top: [[0.40, 0.66], [0.62, 0.69], [0.85, 0.66], [0.99, 0.56]],
    bot: [[0.40, 0.55], [0.99, 0.48]], half: [[0.40, 0.06], [0.70, 0.085], [0.99, 0.05]],
    rt: 0.06, arches: [[fz, wr + 0.035, wr]], color: c, fin: PAINT, bucket: 'fork',
  });
  b.box(0.20, 0.19, 0.16, 0, 0.93, 0.50, c, PAINT, { r: 0.07, seg: 2, bucket: 'fork' });
  b.headlamp(0, 0.935, 0.595, 0.072, { fork: true });
  b.tassel(0.39, 1.06, 0.31, 0.15);
  b.tassel(-0.39, 1.06, 0.31, 0.15, 0x9e244b, 0xd9b326);
  return { wheels: [fz, rz, wr, 0.095, 'spoke', 0], fork: [0, 0.90, 0.42] };
}

// ---------------------------------------------------------------- chakdo (Saurashtra 3-wheeler cargo)
export function chakdo(b, c, seed) {
  const wr = 0.30, fz = 1.40, rz = -1.0;
  const slog = SLOGANS[seed % 4];
  b.setWear({ saltBase: 0.25, saltHeight: 0.65, saltAmount: 0.85, rustLevel: 0.28, snowLevel: 0.45, arches: [[rz, 0.38, wr]], rearZ: -1.72 });

  // Motorcycle front half + exposed single-cylinder diesel engine
  b.loft({
    z0: 0.66, z1: 1.18, step: 0.08, smooth: true,
    top: [[0.66, 1.0], [0.85, 1.12], [1.05, 1.10], [1.18, 0.98]],
    bot: 0.82, half: [[0.66, 0.12], [0.90, 0.22], [1.18, 0.13]],
    rt: 0.13, color: c, fin: PAINT_AGED,
  });
  b.cyl(0.038, 0.038, 0.02, 0, 1.135, 0.95, CHR, CHROME, { seg: 8, noWear: true });
  b.box(0.34, 0.13, 0.62, 0, 0.90, 0.56, BLACK, LEATHER, { r: 0.05, seg: 2, noWear: true });
  b.box(0.36, 0.30, 0.46, 0, 0.55, 0.72, DARK, STEEL, { r: 0.07, seg: 1, ao: 0.65 });
  for (let i = 0; i < 5; i++) b.box(0.40, 0.018, 0.24, 0, 0.72 + i * 0.034, 0.90, ALUM, BRUSHED, { rx: 0.3, seg: 1, noWear: true });
  b.cyl(0.14, 0.14, 0.44, 0, 0.50, 0.74, STEELC, STEEL, { axis: 'x', seg: 12, noWear: true });
  b.tube([[-0.16, 0.70, 0.95], [-0.30, 0.50, 0.90], [-0.34, 0.34, 0.40], [-0.38, 0.34, -0.20]], 0.035, STEELC, CHROME, { n: 10, seg: 6, noWear: true });
  b.tube([[0, 1.02, 1.14], [0, 0.55, 0.95], [0, 0.45, 0.40], [0, 0.55, -0.10]], 0.048, BLACK, STEEL, { n: 8, seg: 6, noWear: true });
  for (const s of [-1, 1]) {
    b.bar([s * 0.05, 0.40, 0.55], [s * 0.42, 0.40, 0.60], 0.024, DARK, STEEL, { seg: 5, noWear: true });
    b.box(0.10, 0.03, 0.20, s * 0.42, 0.40, 0.60, BLACK, RUBBER, { seg: 1, noWear: true });
  }

  // Painted wooden cargo bed with stake sides, arched fenders, differential axle & cargo
  const bed = 0.66;
  b.box(1.50, 0.09, 1.95, 0, bed, -0.74, 0x5c422c, WOOD, { r: 0.018, seg: 1 });
  for (let i = -4; i <= 4; i++) b.box(0.014, 0.012, 1.85, i * 0.16, bed + 0.05, -0.74, 0x362618, WOOD, { r: 0, seg: 1, noWear: true });
  for (const s of [-1, 1]) {
    b.box(0.07, 0.34, 1.95, s * 0.76, bed + 0.20, -0.74, c, PAINT_AGED, { r: 0.02, seg: 1 });
    b.bar([s * 0.76, bed + 0.42, -1.72], [s * 0.76, bed + 0.42, 0.24], 0.03, CHR, CHROME, { seg: 6, noWear: true });
    for (const z of [-1.69, 0.20]) {
      b.box(0.11, 0.52, 0.09, s * 0.76, bed + 0.20, z, 0x8f2824, PAINT_AGED, { r: 0.02, seg: 1 });
      b.sphere(0.048, s * 0.76, bed + 0.50, z, 0xc99c28, CHROME, { seg: 7, h: 5, noWear: true });
    }
    b.slab([[rz - 0.42, 0.56], [rz - 0.30, 0.68], [rz + 0.30, 0.68], [rz + 0.42, 0.56], [rz + 0.34, 0.54], [rz, 0.64], [rz - 0.34, 0.54]], 0.20, c, PAINT_AGED, { x: s * 0.70, bevel: 0.015 });
    b.mudflap(s * 0.66, 0.34, rz - 0.42, 0.24, 0.30);
    b.bar([s * 0.45, 0.60, -1.65], [s * 0.45, 0.60, 0.20], 0.038, BLACK, STEEL, { seg: 6, ao: 0.6 });
    b.tassel(s * 0.80, bed + 0.42, -1.74, 0.19);
  }
  b.bar([-0.70, wr, rz], [0.70, wr, rz], 0.048, BLACK, STEEL, { seg: 6, ao: 0.55 });
  b.sphere(0.135, 0, wr, rz, DARK, STEEL, { s: [1.3, 1, 1], seg: 8, h: 6, ao: 0.55 });
  b.box(1.50, 0.34, 0.07, 0, bed + 0.20, -1.72, c, PAINT_AGED, { r: 0.02, seg: 1 });
  b.box(1.50, 0.50, 0.07, 0, bed + 0.27, 0.24, c, PAINT_AGED, { r: 0.02, seg: 1 });
  b.bar([-0.76, bed + 0.54, 0.24], [0.76, bed + 0.54, 0.24], 0.028, CHR, CHROME, { seg: 6, noWear: true });

  // Jute sacks & milk can load + snow
  const sack = (x, y, z, rot, col) => b.box(0.54, 0.28, 0.44, x, y, z, col, CLOTH, { r: 0.12, seg: 2, ry: rot, rust: 0 });
  sack(-0.35, bed + 0.20, -1.35, 0.1, 0x99794c);
  sack(0.34, bed + 0.20, -1.30, -0.15, 0x8a6d42);
  sack(0.02, bed + 0.43, -1.34, 0.4, 0xa48556);
  b.cyl(0.14, 0.15, 0.40, 0.45, bed + 0.25, -0.30, 0xbec5cc, BRUSHED, { seg: 12, noWear: true });
  b.cyl(0.09, 0.13, 0.10, 0.45, bed + 0.50, -0.30, 0xbec5cc, BRUSHED, { seg: 10, noWear: true });
  b.snow(0, -1.34, 0.52, 0.38, () => bed + 0.57, 0.045);
  b.snow(0, -0.60, 1.24, 0.85, () => bed + 0.05, 0.04);

  for (const s of [-1, 1]) {
    b.lamp(TAIL, 0xc81818, s * 0.60, 0.55, -1.75, { box: [0.14, 0.09, 0.048], seg: 1 });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.45, 0.55, -1.75, { box: [0.095, 0.068, 0.048], seg: 1 });
  }
  const side = (flip) => (g, w, h) => {
    fill(g, '#1a497d', 0, 0, w, h); border(g, w, h, h * 0.13);
    peacock(g, w * (flip > 0 ? 0.14 : 0.86), h * 0.62, h * 0.54, flip);
    flower(g, w * (flip > 0 ? 0.9 : 0.1), h * 0.5, h * 0.26);
    text(g, '॥ જય માતાજી ॥', w * 0.52, h * 0.53, h * 0.42, '#e8cf48', { stroke: '#5e1414', max: w * 0.55 });
    weatherPanel(g, w, h, 0.3);
  };
  b.art('sideL', 1.82, 0.30, side(1), 0.798, bed + 0.19, -0.74, { ry: Math.PI / 2 });
  b.art('sideR', 1.82, 0.30, side(-1), -0.798, bed + 0.19, -0.74, { ry: -Math.PI / 2 });
  b.art('back', 1.36, 0.30, (g, w, h) => {
    fill(g, '#8c2420', 0, 0, w, h); border(g, w, h, h * 0.12, '#d9b33e', '#163f6e');
    flower(g, w * 0.09, h / 2, h * 0.27); flower(g, w * 0.91, h / 2, h * 0.27);
    text(g, slog[0], w / 2, h * 0.53, h * 0.42, '#eceae2', { stroke: '#2a0d0d', max: w * 0.66 });
    weatherPanel(g, w, h, 0.32);
  }, 0, bed + 0.20, -1.758, { ry: Math.PI });
  b.art('front', 1.36, 0.36, (g, w, h) => {
    fill(g, '#215c36', 0, 0, w, h); border(g, w, h, h * 0.11);
    eye(g, w * 0.22, h * 0.62, w * 0.2); eye(g, w * 0.78, h * 0.62, w * 0.2); lotus(g, w / 2, h * 0.7, h * 0.34);
    weatherPanel(g, w, h, 0.24);
  }, 0, bed + 0.28, 0.278);
  b.box(0.36, 0.16, 0.02, 0, 0.50, -1.74, BLACK, TRIM, { seg: 1, noWear: true });
  b.art('plate', 0.32, 0.13, plate(true, NUMS[seed % NUMS.length]), 0, 0.50, -1.762, { ry: Math.PI, ppm: 450 });

  // Extended front fork
  const f = { bucket: 'fork' };
  for (const s of [-1, 1]) {
    b.bar([s * 0.11, wr, fz], [s * 0.11, 1.12, 1.17], 0.032, CHR, CHROME, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.04, 1.20, 1.14], [s * 0.45, 1.30, 1.0], 0.019, CHR, CHROME, { ...f, seg: 5, noWear: true });
    b.bar([s * 0.34, 1.273, 1.04], [s * 0.50, 1.312, 0.985], 0.032, BLACK, RUBBER, { ...f, seg: 6, noWear: true });
    b.bar([s * 0.30, 1.26, 1.05], [s * 0.40, 1.42, 1.04], 0.01, CHR, CHROME, { ...f, seg: 4, noWear: true });
    b.sphere(0.056, s * 0.41, 1.43, 1.04, CHR, CHROME, { s: [1.1, 0.8, 0.3], seg: 7, h: 5, bucket: 'fork', noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.22, 1.02, 1.29, { r: 0.042, seg: 7, h: 4, bucket: 'forkLamp' });
  }
  b.loft({
    z0: 1.03, z1: 1.77, step: 0.09, smooth: true,
    top: [[1.03, 0.66], [1.30, 0.72], [1.55, 0.69], [1.77, 0.54]],
    bot: [[1.03, 0.55], [1.77, 0.46]], half: [[1.03, 0.10], [1.40, 0.135], [1.77, 0.08]],
    rt: 0.085, arches: [[fz, wr + 0.04, wr]], color: c, fin: PAINT_AGED, bucket: 'fork',
  });
  b.box(0.30, 0.24, 0.18, 0, 1.11, 1.25, c, PAINT_AGED, { r: 0.09, seg: 2, bucket: 'fork' });
  b.headlamp(0, 1.115, 1.37, 0.108, { fork: true });
  b.tassel(0.49, 1.28, 0.99, 0.19); b.tassel(-0.49, 1.28, 0.99, 0.19);
  b.nimbu(0.13, 0.99, 1.35, 0.7);
  return { wheels: [fz, rz, wr, 0.14, 'steelRed', 0.72], single: true, fork: [0, 1.12, 1.17] };
}

// ---------------------------------------------------------------- tempo (small cargo pickup)
export function tempo(b, c, seed) {
  const wr = 0.30, fz = 1.38, rz = -0.82, h = 0.77;
  const slog = SLOGANS[seed % 4];
  b.setWear({ saltBase: 0.28, saltHeight: 0.66, saltAmount: 0.84, rustLevel: 0.20, snowLevel: 0.44, arches: [[fz, wr + 0.075, wr], [rz, wr + 0.09, wr]], rearZ: -1.88 });

  // Steel ladder chassis
  b.box(0.88, 0.14, 3.6, 0, 0.44, 0, BLACK, UNDERBODY, { seg: 1, ao: 0.5 });

  // Cab lower & upper roof with tapered A/B pillars + curved windscreen
  b.loft({
    z0: 0.60, z1: 1.95, step: 0.14, smooth: true, crease: 44,
    top: [[0.60, 1.12], [1.70, 1.12], [1.95, 1.03]], bot: 0.38,
    half: [[0.60, h], [1.70, h], [1.95, h * 0.9]], rt: 0.095, arches: [[fz, wr + 0.075, wr]],
    color: (x, y) => (y > 1.07 && Math.abs(x) < h - 0.1 ? INTERIOR : c), fin: PAINT_AGED, ends: 0.13,
  });
  b.loft({
    z0: 0.62, z1: 1.68, step: 0.18, smooth: true,
    top: [[0.62, 1.92], [1.10, 1.96], [1.68, 1.88]], bot: 1.78, half: h - 0.06,
    rt: 0.12, rb: 0.02, crown: 0.03, color: c, fin: PAINT_AGED, salt: 0.12, snow: 0.85,
  });
  for (const s of [-1, 1]) {
    b.bar([s * (h - 0.05), 1.10, 1.86], [s * (h - 0.10), 1.83, 1.63], 0.044, c, PAINT_AGED, { seg: 6 });
    b.bar([s * (h - 0.05), 1.10, 0.68], [s * (h - 0.09), 1.83, 0.68], 0.062, c, PAINT_AGED, { seg: 6 });
    b.glass([[s * (h - 0.04), 1.11, 0.74], [s * (h - 0.04), 1.11, 1.80], [s * (h - 0.09), 1.81, 1.59], [s * (h - 0.09), 1.81, 0.74]], { frost: 0.78, seg: 4, alpha: 0.45 });
    for (const z of [0.78, 1.72]) b.bar([s * (h + 0.012), 0.54, z], [s * (h + 0.004), 1.04, z], 0.006, BLACK, TRIM, { seg: 4, noWear: true });
    b.handle(s * (h + 0.012), 0.98, 0.93, s, false);
    b.mirror(s * (h - 0.02), 1.28, 1.80, s, BLACK, { tall: 1.45 });
    b.wheelArch(s, fz, wr, h, 0.028, 0.34, 0.032, BLACK, TRIM, wr + 0.075);
    b.headlamp(s * 0.50, 0.82, 1.965, 0.085, { shell: BLACK });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 0.66, 0.82, 1.93, { box: [0.08, 0.14, 0.05], seg: 1 });
    b.seat(s * 0.36, 0.98, 1.02, 0.48, BLACK, 0.50);
  }
  b.glass([[h - 0.08, 1.12, 1.88], [-h + 0.08, 1.12, 1.88], [-h + 0.13, 1.81, 1.66], [h - 0.13, 1.81, 1.66]], { bow: 0.04, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.015, seg: 5 });
  b.box(2 * h - 0.14, 0.70, 0.07, 0, 1.46, 0.62, c, PAINT_AGED, { r: 0.02, seg: 1 });
  b.box(2 * h - 0.20, 0.14, 0.28, 0, 1.15, 1.68, INTERIOR, PLASTIC, { r: 0.04, seg: 1, noWear: true });
  b.steering(-0.36, 1.27, 1.48, 0.17);
  b.wiper(0.05, 1.13, 1.89, 0.44, 0.32); b.wiper(-0.55, 1.13, 1.89, 0.44, 0.32);
  b.box(1.62, 0.17, 0.14, 0, 0.50, 1.95, DARK, STEEL, { r: 0.05, seg: 2, salt: 1.0, snow: 0.2 });
  // Small grille slots
  b.box(0.56, 0.16, 0.04, 0, 0.72, 1.955, BLACK, TRIM, { r: 0.015, seg: 1, noWear: true });
  for (let i = -1; i <= 1; i++) b.box(0.50, 0.016, 0.018, 0, 0.72 + i * 0.042, 1.976, STEELC, BRUSHED, { seg: 1, noWear: true });
  b.garland([-0.60, 1.80, 1.69], [0.60, 1.80, 1.69], 0.13, 16, 0.028);
  b.nimbu(0, 0.56, 2.03, 0.8);
  b.snow(0, 1.15, 1.28, 0.98, (x) => 1.99 - 0.04 * (x / h) ** 4, 0.075);

  // Drop-side cargo bed with vertical stake ribs
  const bed = 0.72;
  b.box(1.56, 0.08, 2.40, 0, bed, -0.68, 0x523f2c, WOOD, { seg: 1 });
  for (const s of [-1, 1]) {
    b.box(0.06, 0.42, 2.40, s * 0.79, bed + 0.23, -0.68, c, PAINT_AGED, { r: 0.018, seg: 1 });
    b.bar([s * 0.79, bed + 0.46, -1.87], [s * 0.79, bed + 0.46, 0.50], 0.026, CHR, CHROME, { seg: 6, noWear: true });
    for (let z = -1.82; z <= 0.50; z += 0.575) b.box(0.082, 0.49, 0.06, s * 0.79, bed + 0.23, z, 0x8f2824, PAINT_AGED, { r: 0.015, seg: 1 });
    b.slab([[rz - 0.43, 0.50], [rz - 0.30, 0.68], [rz + 0.30, 0.68], [rz + 0.43, 0.50], [rz + 0.34, 0.50], [rz, 0.64], [rz - 0.34, 0.50]], 0.22, BLACK, TRIM, { x: s * 0.68, bevel: 0.015 });
    b.mudflap(s * 0.64, 0.34, rz - 0.44, 0.24, 0.28);
    b.tassel(s * 0.81, 0.66, -1.86, 0.19);
  }
  b.box(1.64, 0.42, 0.06, 0, bed + 0.23, -1.88, c, PAINT_AGED, { r: 0.018, seg: 1 });

  // Sacks & gas cylinders + snow
  const r = rng(seed + 9);
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 0.34 : -0.34, z = -1.5 + Math.floor(i / 2) * 0.48;
    b.box(0.58, 0.34, 0.44, x, bed + 0.22 + (i > 4 ? 0.28 : 0), i > 4 ? -1.1 : z, [0x99794c, 0x875e42, 0xa88a5b][Math.floor(r() * 3)], CLOTH, { r: 0.14, seg: 2, ry: (r() - 0.5) * 0.35, rust: 0 });
  }
  for (const x of [-0.40, 0, 0.40]) {
    b.cyl(0.165, 0.165, 0.60, x, bed + 0.34, 0.28, x ? 0x8f2824 : 0x244e78, PAINT_AGED, { seg: 12 });
    b.torus(0.115, 0.016, x, bed + 0.66, 0.28, STEELC, STEEL, { axis: 'y', seg: 10, rseg: 4, noWear: true });
  }
  b.snow(0, -0.95, 1.15, 1.05, (x) => bed + 0.39 - 0.08 * Math.abs(x), 0.055);
  lampsTail(b, 0.66, 0.58, -1.90, 0.14, 0.09);

  const side = (g, w, h2) => {
    fill(g, '#dfd1aa', 0, 0, w, h2); border(g, w, h2, h2 * 0.1);
    flower(g, w * 0.09, h2 / 2, h2 * 0.27); flower(g, w * 0.91, h2 / 2, h2 * 0.27);
    text(g, 'ભાવેશ ટ્રાન્સપોર્ટ', w / 2, h2 * 0.44, h2 * 0.36, '#8c2420', { max: w * 0.66 });
    text(g, 'ગમે ત્યાં, ગમે ત્યારે (ચા પછી)', w / 2, h2 * 0.73, h2 * 0.18, '#1a2d5a', { max: w * 0.66 });
    weatherPanel(g, w, h2, 0.28);
  };
  b.sides('side', 2.25, 0.38, side, 0.836, bed + 0.23, -0.68);
  b.art('back', 1.50, 0.38, (g, w, h2) => {
    fill(g, '#18543d', 0, 0, w, h2); border(g, w, h2, h2 * 0.1);
    peacock(g, w * 0.11, h2 * 0.64, h2 * 0.47, 1); peacock(g, w * 0.89, h2 * 0.64, h2 * 0.47, -1);
    text(g, 'HORN OK PLEASE', w / 2, h2 * 0.34, h2 * 0.25, '#e8cf48', { stroke: '#5e1414', max: w * 0.54 });
    text(g, slog[1], w / 2, h2 * 0.69, h2 * 0.2, '#eceae2', { max: w * 0.56 });
    weatherPanel(g, w, h2, 0.32);
  }, 0, bed + 0.23, -1.915, { ry: Math.PI });
  b.sides('door', 0.58, 0.30, (g, w, h2) => {
    lotus(g, w / 2, h2 * 0.6, h2 * 0.45);
    text(g, 'મા ની કૃપા', w / 2, h2 * 0.82, h2 * 0.26, '#eceae2', { stroke: '#631a1a', max: w * 0.9 });
  }, h + 0.024, 0.82, 0.96, { ppm: 360 });
  b.art('brow', 1.20, 0.13, (g, w, h2) => {
    fill(g, '#8c2420', 0, 0, w, h2 * 0.8); scallop(g, w, h2 * 0.8, h2 * 0.18, '#8c2420');
    text(g, '॥ શ્રી ગણેશાય નમઃ ॥', w / 2, h2 * 0.42, h2 * 0.62, '#e8cf48', { max: w * 0.9 });
  }, 0, 1.86, 1.695, { rx: -0.1 });
  b.art('eyes', 0.54, 0.14, (g, w, h2) => { eye(g, w * 0.24, h2 * 0.65, w * 0.34); eye(g, w * 0.76, h2 * 0.65, w * 0.34); }, 0, 0.88, 1.965, { ppm: 380 });
  plateBoth(b, seed, true, 2.025, 0.50, -1.916, 0.54, 0.34);
  return { wheels: [fz, rz, wr, 0.18, 'steel', 0.67] };
}
