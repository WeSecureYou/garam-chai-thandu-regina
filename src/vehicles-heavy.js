// Heavy commercial & municipal vehicles: decorated highway truck, ST bus, Regina city bus, snow plow.
// Rich real-world silhouettes, deep wheel arches, chassis rails, winter rust/salt patina, ≤25k tris & ≤8 draw calls each.
import * as THREE from 'three';
import {
  PAINT, PAINT_SOLID, PAINT_AGED, TRIM, PLASTIC, CHROME, REFLECTOR, BRUSHED,
  RUBBER, SNOW, CLOTH, CANVAS, LEATHER, STEEL, UNDERBODY, WOOD, GLOSS,
  BLACK, DARK, CHARCOAL, CHR, STEELC, ALUM, INTERIOR, SEAT_BLUE,
  HEAD, INDL, INDR, BEACA, BEACB, MARK,
} from './vehicles-mats.js';
import {
  lerp, interp, rng, noise, text, fill, dot, petal, flower, lotus, peacock, eye, border,
  weatherPanel, plateBoth, lampsTail, SLOGANS,
} from './vehicles-geom.js';

// ---------------------------------------------------------------- decorated highway truck
export function truck(b, c, seed) {
  const wr = 0.52, fz = 2.35, rz = -1.80, h = 1.22;
  const red = 0x8f2822, gold = 0xc9961f, green = 0x215937, blue = 0x1c4575;
  const slog = SLOGANS[seed % 4];
  b.setWear({
    saltBase: 0.42, saltHeight: 0.72, saltAmount: 0.78,
    rustLevel: 0.24, snowLevel: 0.40,
    arches: [[fz, wr + 0.11, wr], [rz, wr + 0.12, wr]], rearZ: -3.62,
  });

  // Heavy steel ladder chassis, crossmembers, axles, differential, fuel & air brake tanks
  for (const s of [-1, 1]) b.box(0.14, 0.24, 6.6, s * 0.55, 0.82, -0.25, BLACK, UNDERBODY, { seg: 1, ao: 0.52 });
  for (const z of [-3.2, -1.8, 0, 1.6, 3.0]) b.box(1.2, 0.12, 0.14, 0, 0.80, z, BLACK, UNDERBODY, { seg: 1, ao: 0.48 });
  b.bar([-1.0, wr, fz], [1.0, wr, fz], 0.08, DARK, STEEL, { seg: 7, ao: 0.55 });
  b.bar([-0.9, wr, rz], [0.9, wr, rz], 0.10, DARK, STEEL, { seg: 7, ao: 0.55 });
  b.sphere(0.26, 0, wr, rz, DARK, STEEL, { seg: 8, h: 6, ao: 0.5 });
  // Driveshaft
  b.bar([0, 0.72, 1.2], [0, wr + 0.04, rz], 0.045, STEELC, STEEL, { seg: 6, ao: 0.5 });
  // Cylindrical fuel tank with chrome straps + battery box
  b.cyl(0.32, 0.32, 0.90, 0.92, 0.82, 0.35, red, PAINT_AGED, { axis: 'z', seg: 16 });
  for (const z of [0.05, 0.65]) b.torus(0.324, 0.018, 0.92, 0.82, z, CHR, CHROME, { seg: 14, rseg: 4, noWear: true });
  b.box(0.40, 0.48, 0.72, -0.90, 0.82, 0.35, green, PAINT_AGED, { r: 0.04, seg: 1 });
  // Air brake cylinders
  for (const z of [-0.45, -0.78]) b.cyl(0.11, 0.11, 0.46, -0.82, 0.68, z, CHARCOAL, STEEL, { axis: 'x', seg: 10, noWear: true });

  // Sculpted cab lower + roof + deep front wheel wells
  b.loft({
    z0: 1.68, z1: 3.55, step: 0.18, smooth: true, crease: 42,
    top: 1.95, bot: 0.88, half: [[1.68, h], [3.35, h], [3.55, h * 0.95]],
    rt: 0.075, rb: 0.07, arches: [[fz, wr + 0.11, wr]],
    color: (x, y, z) => (y > 1.90 && z < 3.40 && Math.abs(x) < h - 0.12 ? INTERIOR : red),
    fin: PAINT_AGED, ends: 0.13,
  });
  b.loft({
    z0: 1.68, z1: 3.58, step: 0.24, smooth: true,
    top: [[1.68, 3.02], [2.80, 3.04], [3.58, 2.98]], bot: 2.82, half: h,
    rt: 0.13, rb: 0.03, crown: 0.035, color: gold, fin: PAINT_AGED, salt: 0.1, snow: 0.82,
  });
  b.box(2 * h - 0.04, 0.92, 0.09, 0, 2.38, 1.72, red, PAINT_AGED, { seg: 1 });
  for (const s of [-1, 1]) {
    b.box(0.09, 0.92, 0.60, s * (h - 0.045), 2.38, 2.0, red, PAINT_AGED, { seg: 1 });
    b.bar([s * (h - 0.06), 1.93, 3.47], [s * (h - 0.06), 2.86, 3.47], 0.062, gold, PAINT_AGED, { seg: 6 });
    b.bar([s * (h - 0.05), 1.93, 2.32], [s * (h - 0.05), 2.86, 2.32], 0.044, gold, PAINT_AGED, { seg: 6 });
    b.bar([s * (h - 0.02), 1.96, 2.32], [s * (h - 0.02), 1.96, 3.47], 0.032, gold, PAINT_AGED, { seg: 5 });
    b.glass([[s * (h - 0.05), 1.94, 2.35], [s * (h - 0.05), 1.94, 3.44], [s * (h - 0.05), 2.84, 3.44], [s * (h - 0.05), 2.84, 2.35]], { frost: 0.78, seg: 4, alpha: 0.44 });
    b.glass([[s * 0.05, 1.95, 3.50], [s * (h - 0.10), 1.95, 3.50], [s * (h - 0.10), 2.83, 3.50], [s * 0.05, 2.83, 3.50]], { alpha: 0.36, gasket: true, gasketR: 0.016, seg: 4 });
    b.wiper(s > 0 ? 0.18 : -0.95, 1.98, 3.52, 0.60, 0);
    // West-coast mirrors on tubular stays
    b.tube([[s * h, 2.72, 3.40], [s * (h + 0.22), 2.70, 3.62], [s * (h + 0.22), 2.10, 3.62], [s * h, 2.0, 3.45]], 0.02, CHR, CHROME, { n: 12, seg: 5, noWear: true });
    b.box(0.16, 0.42, 0.075, s * (h + 0.24), 2.42, 3.62, red, PAINT_AGED, { r: 0.03, seg: 1 });
    b.box(0.12, 0.36, 0.015, s * (h + 0.24), 2.42, 3.574, CHR, REFLECTOR, { seg: 1, noWear: true });
    b.tassel(s * (h + 0.24), 2.20, 3.66, 0.32);

    // Deep wheel arch liner & painted fender flare
    b.wheelArch(s, fz, wr, h, 0.04, 0.42, 0.055, gold, PAINT_AGED, wr + 0.11);
    b.box(0.20, 0.055, 0.46, s * (h - 0.06), 0.72, 1.82, STEELC, STEEL, { seg: 1, salt: 1.0 });
    b.bar([s * (h + 0.04), 1.20, 1.78], [s * (h + 0.04), 2.30, 1.78], 0.02, CHR, CHROME, { seg: 5, noWear: true });
    b.handle(s * (h + 0.018), 1.86, 2.47, s, true);
    b.bar([s * (h + 0.012), 1.05, 2.30], [s * (h + 0.012), 1.90, 2.30], 0.008, BLACK, TRIM, { seg: 4, noWear: true });
    // Quad headlamps with parabolic chrome reflectors
    b.headlamp(s * 0.86, 1.18, 3.585, 0.125);
    b.headlamp(s * 0.57, 1.18, 3.57, 0.082);
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 1.08, 1.18, 3.545, { box: [0.095, 0.19, 0.065], seg: 0 });
    b.seat(s * 0.62, 1.66, 2.30, 0.60, SEAT_BLUE, 0.62);
    b.mudflap(s * 0.95, 0.55, fz - wr - 0.16, 0.42, 0.44);
  }
  b.bar([0, 1.93, 3.50], [0, 2.86, 3.50], 0.038, gold, PAINT_AGED, { seg: 6 });
  b.bar([-h + 0.05, 1.93, 3.50], [h - 0.05, 1.93, 3.50], 0.038, gold, PAINT_AGED, { seg: 6 });

  // Interior dash, shrine, steering wheel on exact driver.x (-0.62)
  b.box(2.2, 0.20, 0.34, 0, 1.96, 3.24, 0x3b2419, PLASTIC, { r: 0.05, seg: 1, noWear: true });
  b.steering(-0.62, 2.14, 2.95, 0.235);
  b.box(0.22, 0.24, 0.08, 0.10, 2.18, 3.28, gold, CHROME, { r: 0, seg: 0, noWear: true });
  b.lamp(MARK, 0xffaa38, 0.24, 2.09, 3.30, { r: 0.032, seg: 6, h: 4 });

  // Chrome radiator grille & heavy painted bumper
  b.box(0.82, 0.55, 0.07, 0, 1.22, 3.56, BLACK, TRIM, { r: 0, seg: 0, noWear: true });
  for (let i = -4; i <= 4; i++) b.box(0.042, 0.48, 0.038, i * 0.088, 1.22, 3.60, CHR, CHROME, { r: 0, seg: 0, noWear: true });
  b.torus(0.42, 0.022, 0, 1.24, 3.615, gold, CHROME, { arc: Math.PI, seg: 14, rseg: 4, noWear: true });
  b.box(2.60, 0.32, 0.26, 0, 0.76, 3.60, red, PAINT_AGED, { r: 0.08, seg: 2, salt: 1.0, snow: 0.22 });
  for (let i = -4; i <= 4; i++) b.sphere(0.028, i * 0.28, 0.90, 3.72, CHR, CHROME, { seg: 5, h: 4, noWear: true });
  for (const s of [-1, 1]) {
    b.tassel(s * 1.18, 0.61, 3.71, 0.34);
    b.tassel(s * 0.92, 0.61, 3.71, 0.26);
    b.cyl(0.02, 0.02, 0.48, s * 1.22, 1.15, 3.66, CHR, CHROME, { seg: 6, noWear: true });
    b.sphere(0.052, s * 1.22, 1.42, 3.66, gold, CHROME, { seg: 6, h: 5, noWear: true });
  }
  b.nimbu(0, 0.67, 3.76, 1.45);

  // Marigold toran & roof crown board (lean tris!)
  for (let k = 0; k < 3; k++) b.garland([-h + 0.1 + k * 0.74, 2.82, 3.565], [-h + 0.1 + (k + 1) * 0.74, 2.82, 3.565], 0.14, 7, 0.042);
  for (let i = 0; i <= 8; i++) b.tassel(-h + 0.14 + i * 0.27, 2.92, 3.63, 0.14, [0x9e244b, 0x1e568a, 0x266334][i % 3], 0xd9b326);
  const crownShape = [[-1.26, 2.98], [1.26, 2.98], [1.26, 3.22], [0.90, 3.30], [0.45, 3.30], [0, 3.50], [-0.45, 3.30], [-0.90, 3.30], [-1.26, 3.22]];
  const cs = new THREE.ExtrudeGeometry(new THREE.Shape(crownShape.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.02, bevelSegments: 1 });
  cs.translate(0, 0, 3.47);
  b.add(cs, gold, PAINT_AGED, { snow: 0.55 });
  for (const x of [-1.20, -0.68, 0.68, 1.20]) {
    b.sphere(0.06, x, 3.33, 3.52, red, CHROME, { seg: 6, h: 5, noWear: true });
    b.cyl(0.004, 0.026, 0.12, x, 3.44, 3.52, CHR, CHROME, { seg: 6, noWear: true });
  }
  b.sphere(0.082, 0, 3.55, 3.52, CHR, CHROME, { seg: 7, h: 5, noWear: true });
  for (let i = -4; i <= 4; i++) b.lamp(MARK, i % 2 ? 0x22cc66 : 0xff3055, i * 0.27, 3.0, 3.60, { r: 0.03, seg: 6, h: 4 });

  // Hand-painted cab art
  b.art('crown', 2.40, 0.42, (g, w, hh) => {
    g.fillStyle = '#183e72'; g.beginPath();
    g.moveTo(0, hh); g.lineTo(0, hh * 0.45); g.lineTo(w * 0.14, hh * 0.32); g.lineTo(w * 0.33, hh * 0.32); g.lineTo(w / 2, 0); g.lineTo(w * 0.67, hh * 0.32); g.lineTo(w * 0.86, hh * 0.32); g.lineTo(w, hh * 0.45); g.lineTo(w, hh); g.fill();
    g.lineWidth = hh * 0.07; g.strokeStyle = '#d4a930'; g.stroke();
    lotus(g, w / 2, hh * 0.4, hh * 0.26);
    text(g, 'શ્રી ભૂપત રોડલાઇન્સ', w / 2, hh * 0.68, hh * 0.36, '#f0e8d0', { stroke: '#7a1c1c', max: w * 0.66 });
    peacock(g, w * 0.09, hh * 0.74, hh * 0.36, 1); peacock(g, w * 0.91, hh * 0.74, hh * 0.36, -1);
    weatherPanel(g, w, hh, 0.18);
  }, 0, 3.20, 3.583, { ppm: 360 });
  b.art('visor', 2.30, 0.17, (g, w, hh) => {
    fill(g, '#1b4f26', 0, 0, w, hh); border(g, w, hh, hh * 0.16);
    text(g, 'મેરા બરોડા મહાન', w / 2, hh * 0.53, hh * 0.68, '#e8cf48', { max: w * 0.6 });
    flower(g, w * 0.1, hh / 2, hh * 0.3); flower(g, w * 0.9, hh / 2, hh * 0.3);
  }, 0, 2.92, 3.605);
  b.art('face', 2.30, 0.42, (g, w, hh) => {
    fill(g, '#d6a828', 0, 0, w, hh); border(g, w, hh, hh * 0.1);
    eye(g, w * 0.27, hh * 0.62, w * 0.2); eye(g, w * 0.73, hh * 0.62, w * 0.2);
    lotus(g, w / 2, hh * 0.7, hh * 0.38);
    flower(g, w * 0.08, hh * 0.52, hh * 0.24); flower(g, w * 0.92, hh * 0.52, hh * 0.24);
    weatherPanel(g, w, hh, 0.25);
  }, 0, 1.69, 3.566);
  b.art('bump', 1.70, 0.20, (g, w, hh) => {
    for (let x = -hh; x < w; x += hh) { g.fillStyle = Math.round(x / hh) % 2 ? '#dedcd4' : '#181818'; g.beginPath(); g.moveTo(x, hh); g.lineTo(x + hh, 0); g.lineTo(x + hh * 2, 0); g.lineTo(x + hh, hh); g.fill(); }
    fill(g, '#ede6d0', w * 0.28, hh * 0.08, w * 0.44, hh * 0.84);
    text(g, 'ભગવાન ભરોસે', w / 2, hh * 0.54, hh * 0.68, '#8a221c', { max: w * 0.42 });
    weatherPanel(g, w, hh, 0.35);
  }, 0, 0.76, 3.734);
  const door = (flip) => (g, w, hh) => {
    fill(g, '#215937', 0, 0, w, hh); border(g, w, hh, hh * 0.1);
    peacock(g, w * 0.5, hh * 0.54, hh * 0.45, flip);
    text(g, 'વડોદરા', w / 2, hh * 0.83, hh * 0.19, '#e8cf48', { stroke: '#5e1414', max: w * 0.82 });
    weatherPanel(g, w, hh, 0.28);
  };
  b.art('doorL', 0.98, 0.66, door(1), h + 0.024, 1.52, 2.96, { ry: Math.PI / 2 });
  b.art('doorR', 0.98, 0.66, door(-1), -h - 0.024, 1.52, 2.96, { ry: -Math.PI / 2 });
  b.sides('cabflower', 0.46, 0.80, (g, w, hh) => {
    fill(g, '#d6a828', 0, 0, w, hh); border(g, w, hh, w * 0.11);
    flower(g, w / 2, hh * 0.3, w * 0.28); lotus(g, w / 2, hh * 0.72, w * 0.36);
    weatherPanel(g, w, hh, 0.25);
  }, h + 0.012, 2.38, 2.0);

  // Heavy framed cargo body with riveted posts & painted folk scenes
  const cz0 = -3.62, cz1 = 1.52, clen = cz1 - cz0, cmid = (cz0 + cz1) / 2, floor = 1.14, wall = 2.72;
  b.box(2.50, 0.14, clen, 0, floor, cmid, 0x453020, WOOD, { seg: 1 });
  for (const s of [-1, 1]) {
    b.box(0.10, wall - floor, clen, s * (h + 0.01), (wall + floor) / 2, cmid, green, PAINT_AGED, { r: 0.025, seg: 1 });
    b.bar([s * (h + 0.02), wall + 0.05, cz0], [s * (h + 0.02), wall + 0.05, cz1], 0.052, gold, PAINT_AGED, { seg: 6 });
    b.box(0.13, 0.16, clen, s * (h + 0.02), floor + 0.02, cmid, red, PAINT_AGED, { seg: 1 });
    for (let i = 0; i <= 3; i++) {
      const z = cz0 + 0.06 + (i * (clen - 0.12)) / 3;
      b.box(0.145, wall - floor + 0.10, 0.12, s * (h + 0.025), (wall + floor) / 2, z, red, PAINT_AGED, { r: 0.03, seg: 1 });
      for (let k = 0; k < 3; k++) b.sphere(0.024, s * (h + 0.10), floor + 0.30 + k * 0.50, z, CHR, CHROME, { seg: 5, h: 4, noWear: true });
      b.sphere(0.065, s * (h + 0.025), wall + 0.12, z, gold, CHROME, { seg: 6, h: 5, noWear: true });
    }
    for (let z = cz0 + 0.35; z < cz1 - 0.25; z += 0.52) {
      b.tassel(s * (h + 0.09), floor - 0.06, z, 0.17, Math.round(z * 2) % 2 ? BLACK : red, 0xd9b326);
    }
    for (let z = cz0 + 0.4; z < cz1; z += 0.85) {
      b.lamp(MARK, 0xff9a10, s * (h + 0.095), floor + 0.02, z, { box: [0.03, 0.06, 0.11], seg: 0 });
    }
    // Rear mudguard + painted mudflap
    b.box(0.50, 0.05, 1.35, s * 0.97, 1.09, rz, BLACK, STEEL, { seg: 1, salt: 1.0 });
    b.box(0.52, 0.55, 0.03, s * 0.94, 0.62, rz - wr - 0.20, BLACK, RUBBER, { seg: 1, salt: 1.0 });
    b.art('flap', 0.46, 0.44, (g, w, hh) => {
      fill(g, '#161616', 0, 0, w, hh); border(g, w, hh, w * 0.08);
      eye(g, w / 2, hh * 0.46, w * 0.62);
      text(g, 'આવજો, ફરી મળશું', w / 2, hh * 0.78, hh * 0.15, '#e8e6e0', { max: w * 0.76 });
    }, s * 0.94, 0.63, rz - wr - 0.218, { ry: Math.PI });
    b.box(0.50, 0.055, 0.038, s * 0.94, 0.38, rz - wr - 0.22, 0xc4c9ce, SNOW, { seg: 1, noWear: true });
    // Cycle guard
    for (const y of [0.62, 0.86]) b.bar([s * (h - 0.02), y, -1.0], [s * (h - 0.02), y, -0.10], 0.024, gold, PAINT_AGED, { seg: 5 });
  }
  b.box(2.52, 2.0, 0.10, 0, floor + 1.0, cz1, green, PAINT_AGED, { seg: 1 });
  b.box(2.50, 0.10, 0.55, 0, 3.12, cz1 + 0.24, red, PAINT_AGED, { seg: 1, snow: 0.8 });
  b.box(2.56, wall - floor, 0.10, 0, (wall + floor) / 2, cz0, blue, PAINT_AGED, { r: 0.025, seg: 1 });
  b.bar([-h, wall + 0.05, cz0], [h, wall + 0.05, cz0], 0.052, gold, PAINT_AGED, { seg: 6 });
  for (const x of [-0.9, -0.3, 0.3, 0.9]) b.box(0.11, 0.09, 0.065, x, floor + 0.02, cz0 - 0.058, CHR, CHROME, { seg: 1, noWear: true });
  lampsTail(b, 0.98, 0.93, cz0 - 0.03, 0.22, 0.11);
  b.box(2.45, 0.16, 0.10, 0, 0.82, cz0 + 0.02, red, PAINT_AGED, { seg: 1, salt: 1.0 });

  const panel = (kind, flip) => (g, w, hh) => {
    const bg = ['#d6a828', '#8c2420', '#184e82'][kind];
    fill(g, bg, 0, 0, w, hh); border(g, w, hh, hh * 0.075, '#d9b33e', kind === 1 ? '#1a5228' : '#8e2420');
    g.strokeStyle = '#efe8d0'; g.lineWidth = hh * 0.018;
    g.beginPath(); g.moveTo(w * 0.1, hh * 0.9); g.lineTo(w * 0.1, hh * 0.38); g.quadraticCurveTo(w / 2, -hh * 0.08, w * 0.9, hh * 0.38); g.lineTo(w * 0.9, hh * 0.9); g.stroke();
    for (const [x, y] of [[0.14, 0.2], [0.86, 0.2], [0.14, 0.82], [0.86, 0.82]]) flower(g, w * x, hh * y, hh * 0.095, kind === 1 ? '#d49824' : '#bd385c');
    if (kind === 0) { peacock(g, w * 0.38, hh * 0.55, hh * 0.4, 1); peacock(g, w * 0.62, hh * 0.55, hh * 0.4, -1); lotus(g, w / 2, hh * 0.85, hh * 0.17); }
    if (kind === 1) {
      for (let i = 0; i < 13; i++) petal(g, w / 2, hh * 0.6, -Math.PI + (i * Math.PI) / 12, hh * 0.45, hh * 0.035, '#d49824');
      dot(g, '#e8cf48', w / 2, hh * 0.56, hh * 0.19);
      fill(g, '#efe8d0', w / 2 - hh * 0.13, hh * 0.5, hh * 0.26, hh * 0.2);
      g.lineWidth = hh * 0.035; g.beginPath(); g.arc(w / 2 + hh * 0.15, hh * 0.59, hh * 0.07, -1.5, 1.5); g.stroke();
      fill(g, '#7a4a24', w / 2 - hh * 0.11, hh * 0.51, hh * 0.22, hh * 0.04);
      for (const d of [-0.06, 0.04]) { g.beginPath(); g.moveTo(w / 2 + hh * d, hh * 0.47); g.bezierCurveTo(w / 2 + hh * (d - 0.07), hh * 0.4, w / 2 + hh * (d + 0.07), hh * 0.36, w / 2 + hh * d, hh * 0.29); g.stroke(); }
      text(g, 'ગરમ ચા', w / 2, hh * 0.82, hh * 0.15, '#eceae2', { stroke: '#3a0d0d' });
    }
    if (kind === 2) {
      g.fillStyle = '#dce6ee'; g.beginPath(); g.moveTo(w * 0.14, hh * 0.7); g.lineTo(w * 0.36, hh * 0.36); g.lineTo(w * 0.5, hh * 0.56); g.lineTo(w * 0.68, hh * 0.3); g.lineTo(w * 0.86, hh * 0.7); g.fill();
      fill(g, '#266134', w * 0.14, hh * 0.68, w * 0.72, hh * 0.08);
      dot(g, '#ece2a4', w * 0.5, hh * 0.27, hh * 0.08);
      for (const [x, y] of [[0.24, 0.62], [0.76, 0.62]]) { g.fillStyle = '#184226'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(w * x, hh * (y - 0.24 + k * 0.08)); g.lineTo(w * x - hh * (0.07 + k * 0.025), hh * (y - 0.1 + k * 0.08)); g.lineTo(w * x + hh * (0.07 + k * 0.025), hh * (y - 0.1 + k * 0.08)); g.fill(); } }
      text(g, flip > 0 ? 'ઘર ક્યારે આવશો?' : 'માની મમતા', w / 2, hh * 0.84, hh * 0.14, '#e8cf48', { stroke: '#0c1f3a', max: w * 0.55 });
    }
    weatherPanel(g, w, hh, 0.3);
  };
  const pw = (clen - 0.12) / 3 - 0.14, ph = wall - floor - 0.22;
  for (let i = 0; i < 3; i++) {
    const z = cz0 + 0.06 + ((i + 0.5) * (clen - 0.12)) / 3;
    b.art('panel' + i + 'L', pw, ph, panel(i, 1), h + 0.064, (wall + floor) / 2 + 0.03, z, { ry: Math.PI / 2, ppm: 260 });
    b.art('panel' + i + 'R', pw, ph, panel((i + 1) % 3, -1), -h - 0.064, (wall + floor) / 2 + 0.03, z, { ry: -Math.PI / 2, ppm: 260 });
  }
  b.art('tail', 2.40, 1.46, (g, w, hh) => {
    fill(g, '#184e82', 0, 0, w, hh); border(g, w, hh, hh * 0.065);
    fill(g, '#d6a828', w * 0.05, hh * 0.09, w * 0.9, hh * 0.24);
    text(g, 'HORN OK PLEASE', w / 2, hh * 0.215, hh * 0.18, '#8c2420', { stroke: '#eceae2', lw: hh * 0.035, max: w * 0.84 });
    peacock(g, w * 0.17, hh * 0.57, hh * 0.24, 1); peacock(g, w * 0.83, hh * 0.57, hh * 0.24, -1);
    eye(g, w * 0.39, hh * 0.47, w * 0.14); eye(g, w * 0.61, hh * 0.47, w * 0.14);
    lotus(g, w / 2, hh * 0.57, hh * 0.1);
    fill(g, '#8c2420', w * 0.05, hh * 0.64, w * 0.9, hh * 0.27);
    text(g, slog[0], w / 2, hh * 0.72, hh * 0.12, '#e8cf48', { stroke: '#330d0d', max: w * 0.86 });
    text(g, slog[1], w / 2, hh * 0.85, hh * 0.08, '#eceae2', { max: w * 0.86 });
    flower(g, w * 0.085, hh * 0.45, hh * 0.07); flower(g, w * 0.915, hh * 0.45, hh * 0.07);
    weatherPanel(g, w, hh, 0.34);
  }, 0, (wall + floor) / 2 + 0.02, cz0 - 0.054, { ry: Math.PI, ppm: 300 });
  b.art('over', 2.40, 0.40, (g, w, hh) => {
    fill(g, '#8c2420', 0, 0, w, hh); border(g, w, hh, hh * 0.1);
    text(g, 'જય રણછોડ', w / 2, hh * 0.52, hh * 0.55, '#ede6d0', { max: w * 0.6 });
    lotus(g, w * 0.12, hh * 0.66, hh * 0.33); lotus(g, w * 0.88, hh * 0.66, hh * 0.33);
  }, 0, 2.95, cz1 + 0.054);

  // Tarpaulin-covered load with rope tie-downs & snow
  const tarpTop = [[cz0 + 0.1, 2.86], [-2.6, 3.08], [-1.4, 2.98], [-0.2, 3.10], [1.0, 3.06], [cz1 - 0.08, 2.92]];
  b.loft({
    z0: cz0 + 0.1, z1: cz1 - 0.08, step: 0.28, smooth: true,
    top: tarpTop, bot: 2.45, half: h - 0.06, rt: 0.40, rb: 0.02, crown: 0.04,
    color: 0x2c5675, fin: CANVAS, ends: 0.12, salt: 0.08, snow: 0.85, rust: 0,
  });
  for (let z = cz0 + 0.7; z < cz1 - 0.3; z += 1.05) {
    const y = interp(tarpTop, z);
    b.tube([[h + 0.04, wall - 0.05, z], [h - 0.12, y - 0.10, z], [0.6, y + 0.04, z], [0, y + 0.055, z], [-0.6, y + 0.04, z], [-h + 0.12, y - 0.10, z], [-h - 0.04, wall - 0.05, z]], 0.017, 0xb8a474, CLOTH, { n: 16, seg: 4, noWear: true });
  }
  b.snow(0, cmid + 0.02, 1.85, clen - 0.55, (x, z) => interp(tarpTop, z) + 0.035 - 0.07 * x * x, 0.09);
  b.snow(0, 2.42, 2.05, 1.32, (x) => 3.065 - 0.06 * (x / h) ** 4, 0.08);
  plateBoth(b, seed, true, 3.74, 0.56, cz0 - 0.068, 0.80, 0.44);
  return { wheels: [fz, rz, wr, 0.30, 'dual', 1.07], frontStyle: 'steelRed', frontX: 1.08 };
}

// ---------------------------------------------------------------- shared bus body shell
function busShell(b, o) {
  const { z0, z1, h, wr, fz, rz, sill, win, roof, lower, upper, roofC, skirt } = o;
  b.setWear({
    saltBase: skirt - 0.05, saltHeight: 0.56, saltAmount: 0.72,
    rustLevel: o.rustLevel ?? 0.12, snowLevel: 0.38,
    arches: [[fz, wr + 0.11, wr], [rz, wr + 0.11, wr]], rearZ: z0,
  });
  b.loft({
    z0, z1, step: 0.35, smooth: true, crease: 42, cuts: o.cuts,
    top: sill, bot: skirt, half: h, rt: 0.055, rb: 0.08, ends: 0.18,
    arches: [[fz, wr + 0.11, wr], [rz, wr + 0.11, wr]],
    color: (x, y, z) => (y > sill - 0.04 && Math.abs(x) < h - 0.12 && z > z0 + 0.2 && z < z1 - 0.2 ? INTERIOR : lower(x, y, z)),
    fin: PAINT_SOLID,
  });
  b.loft({
    z0, z1, step: 0.55, smooth: true, top: roof, bot: win, half: h,
    rt: o.roofRt ?? 0.28, rb: 0.02, crown: 0.05,
    color: (x, y) => (y < win + 0.18 ? upper : roofC), cuts: [win + 0.18],
    fin: PAINT_SOLID, ends: 0.18, salt: 0.08, snow: 0.82,
  });
  // Dark underbody skirt box
  b.box(h * 1.75, 0.12, z1 - z0 - 0.6, 0, skirt + 0.04, (z0 + z1) / 2, BLACK, UNDERBODY, { seg: 1, noWear: true, ao: 0.45 });

  for (const s of [-1, 1]) {
    for (const z of [fz, rz]) {
      b.wheelArch(s, z, wr, h, 0.025, 0.48, 0.045, BLACK, TRIM, wr + 0.11);
      b.mudflap(s * (h - 0.24), skirt + 0.02, z - wr - 0.16, 0.38, 0.40);
    }
  }
  const n = o.bays, a = z0 + 0.3, len = (o.winEnd - a) / n, x = h - 0.032;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= n; i++) {
      b.box(0.068, win - sill + 0.06, i === 0 || i === n ? 0.16 : 0.085, s * x, (sill + win) / 2, a + i * len, o.post, PAINT_SOLID, { r: 0.015, seg: 1 });
    }
    for (let i = 0; i < n; i++) {
      const za = a + i * len + 0.045, zb = a + (i + 1) * len - 0.045;
      b.glass([[s * (x + 0.005), sill, za], [s * (x + 0.005), sill, zb], [s * (x + 0.005), win, zb], [s * (x + 0.005), win, za]], { tint: o.tint ?? 0x243844, frost: 0.72, seg: 2, alpha: 0.46 });
      b.bar([s * (x + 0.02), lerp(sill, win, 0.68), za], [s * (x + 0.02), lerp(sill, win, 0.68), zb], 0.011, BLACK, TRIM, { seg: 4, noWear: true });
    }
  }
  const gz = z1 - 0.07;
  for (const s of [-1, 1]) {
    b.bar([s * (h - 0.09), sill - 0.05, gz], [s * (h - 0.09), win + 0.05, gz], 0.072, o.post, PAINT_SOLID, { seg: 6 });
    b.bar([s * (h - 0.09), sill - 0.05, z0 + 0.09], [s * (h - 0.09), win + 0.05, z0 + 0.09], 0.082, o.post, PAINT_SOLID, { seg: 6 });
    b.glass([[s * 0.04, sill, gz + 0.03], [s * (h - 0.14), sill, gz + 0.03], [s * (h - 0.14), win, gz + 0.02], [s * 0.04, win, gz + 0.02]], { tint: o.tint ?? 0x243844, alpha: 0.36, bow: 0.035, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.014, seg: 3 });
    b.wiper(s > 0 ? 0.18 : -h + 0.3, sill + 0.05, gz + 0.045, 0.68, 0);
    b.tube([[s * (h - 0.05), win, z1 - 0.15], [s * (h + 0.14), win - 0.05, z1 + 0.14], [s * (h + 0.16), win - 0.45, z1 + 0.14]], 0.024, BLACK, STEEL, { n: 10, seg: 5, noWear: true });
    b.box(0.18, 0.40, 0.095, s * (h + 0.16), win - 0.60, z1 + 0.13, BLACK, PLASTIC, { r: 0.04, seg: 1, noWear: true });
    b.box(0.14, 0.34, 0.014, s * (h + 0.16), win - 0.60, z1 + 0.075, CHR, REFLECTOR, { seg: 1, noWear: true });
  }
  b.bar([0, sill, gz + 0.02], [0, win, gz + 0.02], 0.028, BLACK, TRIM, { seg: 4, noWear: true });
  b.glass([[h - 0.16, sill + 0.15, z0 + 0.04], [-h + 0.16, sill + 0.15, z0 + 0.04], [-h + 0.16, win, z0 + 0.04], [h - 0.16, win, z0 + 0.04]], { tint: o.tint ?? 0x243844, frost: 1.15, gasket: true, gasketR: 0.014, seg: 4 });
  b.box(2 * h - 0.2, 0.18, 0.08, 0, sill + 0.07, z0 + 0.06, o.post, PAINT_SOLID, { seg: 1 });

  // Interior passenger seats, grab rails & driver station (exact o.driverX!)
  for (let z = a + 0.6; z < o.winEnd - 0.5; z += 1.05) {
    for (const s of [-1, 1]) {
      b.box(0.80, 0.60, 0.12, s * (h - 0.55), sill + 0.14, z, o.seat, CLOTH, { r: 0.04, rx: -0.1, seg: 1, noWear: true });
      b.bar([s * (h - 0.90), sill + 0.48, z - 0.04], [s * (h - 0.18), sill + 0.48, z - 0.04], 0.016, CHR, CHROME, { seg: 4, noWear: true });
    }
  }
  for (const s of [-1, 1]) b.bar([s * 0.45, win - 0.08, a], [s * 0.45, win - 0.08, o.winEnd], 0.017, o.rail ?? CHR, CHROME, { seg: 5, noWear: true });
  b.seat(o.driverX, sill - 0.04, z1 - 0.95, 0.54, BLACK, 0.58);
  b.steering(o.driverX, sill + 0.28, z1 - 0.48, 0.235);
  b.box(2 * h - 0.25, 0.14, 0.30, 0, sill + 0.03, z1 - 0.24, INTERIOR, PLASTIC, { r: 0.04, seg: 1, noWear: true });
  // Heavy front & rear bumpers
  b.box(2 * h - 0.02, 0.28, 0.20, 0, skirt + 0.14, z1 - 0.02, DARK, STEEL, { r: 0.07, seg: 2, salt: 1.0, snow: 0.2 });
  b.box(2 * h - 0.02, 0.28, 0.20, 0, skirt + 0.14, z0 + 0.02, DARK, STEEL, { r: 0.07, seg: 2, salt: 1.0, snow: 0.2 });
}

// ---------------------------------------------------------------- intercity ST bus
export function bus(b, c, seed) {
  const h = 1.25, wr = 0.52, fz = 3.3, rz = -2.1, z0 = -4.85, z1 = 4.85;
  const red = c, white = 0xdcd6c4, yellow = 0xc99c28;
  busShell(b, {
    z0, z1, h, wr, fz, rz, sill: 1.72, win: 2.62, roof: 3.04, skirt: 0.55,
    bays: 8, winEnd: 4.55, post: white, seat: SEAT_BLUE, driverX: -0.68,
    upper: white, roofC: white, cuts: [1.3, 1.5], rustLevel: 0.20,
    lower: (x, y) => (y > 1.5 ? white : y > 1.3 ? yellow : red),
  });
  for (const [za, zb] of [[3.95, 4.30], [4.32, 4.67]]) {
    b.box(0.03, 1.12, zb - za, h + 0.02, 1.22, (za + zb) / 2, red, PAINT_AGED, { r: 0.01, seg: 1 });
    b.glass([[h + 0.042, 1.20, zb - 0.05], [h + 0.042, 1.20, za + 0.05], [h + 0.042, 1.72, za + 0.05], [h + 0.042, 1.72, zb - 0.05]], { frost: 0.9, seg: 2 });
  }
  b.box(0.20, 0.06, 0.80, h - 0.02, 0.50, 4.30, STEELC, STEEL, { seg: 1, salt: 1.0 });
  b.box(1.0, 0.42, 0.06, 0, 1.06, z1 + 0.012, BLACK, TRIM, { r: 0.03, seg: 1, noWear: true });
  for (let i = 0; i < 4; i++) b.box(0.92, 0.034, 0.03, 0, 0.93 + i * 0.09, z1 + 0.044, CHR, CHROME, { r: 0.01, seg: 1, noWear: true });
  for (const s of [-1, 1]) {
    b.headlamp(s * 0.86, 1.04, z1 + 0.04, 0.125);
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 1.09, 1.04, z1 - 0.01, { box: [0.10, 0.18, 0.07], seg: 1 });
    for (const x of [0.50, 0.95]) b.lamp(MARK, 0xff9a10, s * x, 2.95, z1 - 0.01, { r: 0.038, seg: 6, h: 4 });
  }
  b.box(1.70, 0.34, 0.10, 0, 2.82, z1 - 0.01, BLACK, TRIM, { r: 0.03, seg: 1, noWear: true });
  b.art('dest', 1.58, 0.27, (g, w, hh) => {
    fill(g, '#121212', 0, 0, w, hh);
    text(g, 'વડોદરા – રેજાઈના', w / 2, hh * 0.53, hh * 0.74, '#e0b828', { max: w * 0.94 });
  }, 0, 2.82, z1 + 0.046);
  b.art('brow', 2.0, 0.24, (g, w, hh) => {
    fill(g, '#8c2420', 0, 0, w, hh); border(g, w, hh, hh * 0.13);
    text(g, 'ઝડપી સેવા (હવામાન મુજબ)', w / 2, hh * 0.53, hh * 0.56, '#eceae2', { max: w * 0.9 });
  }, 0, 1.52, z1 + 0.012);
  b.garland([-1.0, 2.60, z1 + 0.01], [1.0, 2.60, z1 + 0.01], 0.16, 18, 0.035);
  b.nimbu(0, 0.84, z1 + 0.13, 1.1);
  const side = (flip) => (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'ગરવી ગુજરાત યાત્રા', w * 0.5, hh * 0.45, hh * 0.56, '#efeae0', { stroke: '#4d1414', max: w * 0.55 });
    text(g, 'સલામત મુસાફરી • ગરમ ફાફડા • ઠંડો બરફ', w * 0.5, hh * 0.83, hh * 0.21, '#e8cf48', { max: w * 0.6 });
    peacock(g, w * (flip > 0 ? 0.11 : 0.89), hh * 0.66, hh * 0.48, flip);
    flower(g, w * (flip > 0 ? 0.89 : 0.11), hh * 0.5, hh * 0.3, '#d49824');
  };
  b.art('sideL', 4.6, 0.60, side(1), h + 0.028, 0.95, 0.65, { ry: Math.PI / 2, ppm: 200 });
  b.art('sideR', 4.6, 0.60, side(-1), -h - 0.028, 0.95, 0.65, { ry: -Math.PI / 2, ppm: 200 });
  lampsTail(b, 0.95, 1.05, z0 - 0.005, 0.20, 0.16);
  b.art('rear', 1.55, 0.60, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'મુસાફરી મોંઘી, યાદો મફત', w / 2, hh * 0.3, hh * 0.24, '#eceae2', { stroke: '#4d1414', max: w * 0.96 });
    text(g, 'હૉર્ન ઓકે પ્લીઝ', w / 2, hh * 0.72, hh * 0.3, '#e8cf48', { stroke: '#4d1414', max: w * 0.96 });
  }, 0, 1.05, z0 - 0.012, { ry: Math.PI });
  // Rear ladder + roof rack + luggage + snow
  for (const x of [0.84, 1.14]) b.bar([x, 0.90, z0 - 0.08], [x, 3.30, z0 - 0.06], 0.024, CHR, CHROME, { seg: 5, noWear: true });
  for (let y = 1.05; y < 3.25; y += 0.36) b.bar([0.84, y, z0 - 0.075], [1.14, y, z0 - 0.075], 0.016, CHR, CHROME, { seg: 4, noWear: true });
  for (const s of [-1, 1]) {
    b.bar([s * 0.95, 3.31, -4.2], [s * 0.95, 3.31, 2.4], 0.028, BLACK, STEEL, { seg: 5, noWear: true });
    for (let z = -4.2; z <= 2.5; z += 1.32) b.bar([s * 0.95, 3.0, z], [s * 0.95, 3.31, z], 0.024, BLACK, STEEL, { seg: 4, noWear: true });
  }
  for (let z = -4.2; z <= 2.5; z += 1.32) b.bar([-0.95, 3.10, z], [0.95, 3.10, z], 0.02, BLACK, STEEL, { seg: 4, noWear: true });
  const r = rng(seed + 3), cols = [0x6e472b, 0x2a4e6e, 0x5c2028, 0x3f5430, 0x8f7248];
  for (let z = -3.6; z < 2.0; z += 0.92) {
    const w = 0.72 + r() * 0.7, ht = 0.19 + r() * 0.18, x = (r() - 0.5) * 0.3;
    b.box(w, ht, 0.64, x, 3.12 + ht / 2, z, cols[Math.floor(r() * 5)], CLOTH, { r: 0.07, seg: 1, ry: (r() - 0.5) * 0.22, rust: 0 });
    b.snow(x, z, w * 0.86, 0.52, () => 3.12 + ht, 0.065);
  }
  b.snow(0, 3.6, 1.95, 1.85, (x) => 3.09 - 0.12 * (x / h) ** 4, 0.075);
  plateBoth(b, seed, true, z1 + 0.12, 0.72, z0 - 0.085, 0.72, 0.44);
  return { wheels: [fz, rz, wr, 0.29, 'dual', 0.98], frontStyle: 'steel', frontX: 1.08 };
}

// ---------------------------------------------------------------- Regina city bus (low-floor, LHD)
export function citybus(b, c, seed) {
  const h = 1.30, wr = 0.50, fz = 3.7, rz = -2.3, z0 = -5.5, z1 = 5.5;
  const white = 0xdce0e4, teal = c, gold = 0xc99c2a;
  busShell(b, {
    z0, z1, h, wr, fz, rz, sill: 1.35, win: 2.55, roof: 3.0, skirt: 0.38,
    bays: 7, winEnd: 4.45, post: BLACK, seat: 0x20445a, driverX: 0.72,
    roofRt: 0.20, tint: 0x263f4e, rail: gold, upper: BLACK, roofC: white,
    cuts: [0.62, 1.02, 1.12], rustLevel: 0.08,
    lower: (x, y) => (y < 0.62 ? DARK : y < 1.02 ? teal : y < 1.12 ? gold : white),
  });
  // Roof HVAC / CNG pod with louvered vents & snow drift
  b.box(1.90, 0.24, 6.6, 0, 3.12, -1.0, white, PAINT_SOLID, { r: 0.08, seg: 2, snow: 0.85 });
  for (let z = -3.6; z < 1.8; z += 0.65) b.box(1.18, 0.02, 0.26, 0, 3.245, z, DARK, TRIM, { seg: 1, noWear: true });
  b.snow(0, -1.0, 1.72, 6.2, () => 3.245, 0.075);
  b.snow(0, 3.75, 2.05, 2.5, (x) => 3.045 - 0.1 * (x / h) ** 4, 0.075);

  // Two glazed folding doors on the right (-X) curb side
  for (const zc of [4.85, -0.40]) {
    for (const d of [-0.27, 0.27]) {
      b.box(0.025, 2.05, 0.52, -h - 0.018, 1.48, zc + d, BLACK, GLOSS, { r: 0.01, seg: 1, noWear: true });
      b.glass([[-h - 0.036, 0.62, zc + d - 0.2], [-h - 0.036, 0.62, zc + d + 0.2], [-h - 0.036, 2.38, zc + d + 0.2], [-h - 0.036, 2.38, zc + d - 0.2]], { tint: 0x3b596b, frost: 0.5, seg: 2 });
    }
    b.bar([-h - 0.04, 0.90, zc], [-h - 0.04, 1.90, zc], 0.017, gold, CHROME, { seg: 5, noWear: true });
  }
  for (const s of [-1, 1]) {
    b.box(0.46, 0.20, 0.08, s * 0.94, 0.82, z1 - 0.005, BLACK, GLOSS, { r: 0.05, seg: 1, noWear: true });
    b.lamp(HEAD, 0xfff1cf, s * 0.84, 0.82, z1 + 0.035, { r: 0.072, seg: 8, h: 4 });
    b.lamp(HEAD, 0xfff1cf, s * 1.02, 0.82, z1 + 0.035, { r: 0.058, seg: 8, h: 4 });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 1.18, 0.82, z1 - 0.01, { box: [0.068, 0.16, 0.075], seg: 1 });
    for (const x of [0.3, 1.0]) b.lamp(MARK, 0xff9a10, s * x, 2.94, z1 - 0.02, { r: 0.034, seg: 6, h: 4 });
  }
  b.box(2.20, 0.36, 0.08, 0, 2.75, z1 - 0.015, BLACK, GLOSS, { r: 0.035, seg: 1, noWear: true });
  b.art('dest', 2.05, 0.28, (g, w, hh) => {
    fill(g, '#0d0d0d', 0, 0, w, hh);
    text(g, '૭  બ્રોડવે · BROADWAY', w / 2, hh * 0.54, hh * 0.68, '#eba628', { max: w * 0.94 });
  }, 0, 2.75, z1 + 0.03);
  b.art('front', 1.50, 0.30, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'QUEEN CITY LOOP', w / 2, hh * 0.5, hh * 0.52, '#144c50', { max: w * 0.96 });
  }, 0, 1.20, z1 + 0.012);
  const side = (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'રેજાઈના સિટી બસ', w * 0.5, hh * 0.38, hh * 0.6, '#eceae2', { max: w * 0.6 });
    text(g, 'QUEEN CITY LOOP', w * 0.5, hh * 0.82, hh * 0.3, '#e0bf58', { max: w * 0.5 });
    for (const x of [0.12, 0.88]) for (let i = -3; i <= 3; i++) {
      g.strokeStyle = '#b58420'; g.lineWidth = hh * 0.03;
      g.beginPath(); g.moveTo(w * x, hh * 0.95); g.quadraticCurveTo(w * x + i * hh * 0.05, hh * 0.5, w * x + i * hh * 0.16, hh * 0.22); g.stroke();
      for (let k = 0; k < 4; k++) petal(g, w * x + i * hh * (0.16 - k * 0.022), hh * (0.2 + k * 0.08), -1.57 + i * 0.3 + (k % 2 ? 0.5 : -0.5), hh * 0.14, hh * 0.035, '#cc9828');
    }
  };
  b.art('sideL', 3.8, 0.40, side, h + 0.028, 0.81, 0.70, { ry: Math.PI / 2, ppm: 240 });
  b.art('sideR', 3.8, 0.40, side, -h - 0.028, 0.81, 2.0, { ry: -Math.PI / 2, ppm: 240 });
  lampsTail(b, 1.05, 1.0, z0 - 0.005, 0.16, 0.20);
  for (let i = 0; i < 5; i++) b.box(1.40, 0.035, 0.03, 0, 0.72 + i * 0.09, z0 - 0.01, DARK, TRIM, { seg: 1, noWear: true });
  b.art('rear', 1.70, 0.32, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'ટૂંકમાં પહોંચીશું. કદાચ.', w / 2, hh * 0.5, hh * 0.56, '#144c50', { max: w * 0.96 });
  }, 0, 1.22, z0 - 0.012, { ry: Math.PI });
  plateBoth(b, seed, true, z1 + 0.12, 0.54, z0 - 0.085, 0.54, 0.42);
  return { wheels: [fz, rz, wr, 0.27, 'dual', 1.04], frontStyle: 'steel', frontX: 1.14 };
}

// ---------------------------------------------------------------- municipal snow plow (LHD)
export function plow(b, c, seed) {
  const wr = 0.55, fz = 1.9, rz = -2.2;
  b.setWear({
    saltBase: 0.42, saltHeight: 0.68, saltAmount: 0.78,
    rustLevel: 0.18, snowLevel: 0.42,
    arches: [[fz, wr + 0.12, wr], [rz, wr + 0.13, wr]], rearZ: -3.6,
  });

  // Heavy frame rails, axles & fuel tank
  for (const s of [-1, 1]) b.box(0.16, 0.26, 6.2, s * 0.55, 0.88, -0.40, BLACK, UNDERBODY, { seg: 1, ao: 0.5 });
  b.bar([-1.0, wr, fz], [1.0, wr, fz], 0.09, DARK, STEEL, { seg: 7, ao: 0.55 });
  b.bar([-0.9, wr, rz], [0.9, wr, rz], 0.11, DARK, STEEL, { seg: 7, ao: 0.55 });
  b.cyl(0.34, 0.34, 1.0, -0.95, 0.85, -0.45, STEELC, BRUSHED, { axis: 'z', seg: 14 });
  // Vertical chrome exhaust stack behind cab with heat shield
  b.cyl(0.068, 0.068, 2.15, -1.16, 2.18, -0.18, STEELC, CHROME, { seg: 10, noWear: true });
  b.cyl(0.088, 0.088, 1.05, -1.16, 1.85, -0.18, CHARCOAL, STEEL, { seg: 10, noWear: true });

  // Sloped aerodynamic truck hood + flared fenders with auxiliary plow headlamps
  b.loft({
    z0: 1.30, z1: 2.80, step: 0.22, smooth: true,
    top: [[1.30, 2.02], [2.50, 1.82], [2.80, 1.66]], bot: 0.95,
    half: [[1.30, 0.82], [2.80, 0.70]], rt: 0.26, color: c, fin: PAINT_SOLID, ends: 0.12,
  });
  for (const s of [-1, 1]) {
    const f = [[fz - 0.82, 0.92], [fz - 0.62, 1.22], [fz - 0.30, 1.38], [fz + 0.30, 1.38], [fz + 0.62, 1.22], [fz + 0.82, 0.92], [fz + 0.68, 0.92], [fz + 0.40, 1.20], [fz - 0.40, 1.20], [fz - 0.68, 0.92]];
    b.slab(f, 0.50, c, PAINT_SOLID, { x: s * 0.98, bevel: 0.04, bevSeg: 1 });
    b.headlamp(s * 0.98, 1.50, 2.30, 0.11, { shell: c });
    b.bar([s * 0.98, 1.34, 2.22], [s * 0.98, 1.50, 2.18], 0.048, c, PAINT_SOLID, { seg: 5 });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 1.15, 1.38, 2.34, { box: [0.12, 0.10, 0.075], seg: 1 });
  }
  b.box(1.0, 0.56, 0.06, 0, 1.32, 2.80, BLACK, TRIM, { r: 0.025, seg: 1, noWear: true });
  for (let i = -4; i <= 4; i++) b.box(0.032, 0.50, 0.038, i * 0.105, 1.32, 2.84, CHR, CHROME, { seg: 1, noWear: true });

  // Heavy upright cab (LHD: driver.x = +0.60!)
  b.loft({
    z0: -0.15, z1: 1.35, step: 0.24, smooth: true,
    top: 1.85, bot: 0.95, half: 1.15, rt: 0.08,
    color: (x, y) => (y > 1.8 && Math.abs(x) < 1.0 ? INTERIOR : c), fin: PAINT_SOLID, ends: 0.1,
  });
  b.loft({
    z0: -0.15, z1: 1.30, step: 0.28, smooth: true,
    top: 2.95, bot: 2.72, half: 1.10, rt: 0.17, rb: 0.02, color: c, fin: PAINT_SOLID, salt: 0.1, snow: 0.85,
  });
  for (const s of [-1, 1]) {
    for (const [z, zt] of [[1.27, 1.14], [-0.08, -0.08]]) b.bar([s * 1.09, 1.82, z], [s * 1.04, 2.76, zt], 0.052, c, PAINT_SOLID, { seg: 6 });
    b.glass([[s * 1.09, 1.84, -0.02], [s * 1.09, 1.84, 1.22], [s * 1.05, 2.74, 1.10], [s * 1.05, 2.74, -0.02]], { frost: 0.85, seg: 3, alpha: 0.44 });
    b.tube([[s * 1.10, 2.50, 1.20], [s * 1.36, 2.45, 1.40], [s * 1.36, 1.95, 1.40], [s * 1.12, 1.85, 1.28]], 0.022, BLACK, STEEL, { n: 12, seg: 5, noWear: true });
    b.box(0.17, 0.40, 0.09, s * 1.38, 2.20, 1.40, BLACK, PLASTIC, { r: 0.035, seg: 1, noWear: true });
    b.box(0.13, 0.34, 0.015, s * 1.38, 2.20, 1.35, CHR, REFLECTOR, { seg: 1, noWear: true });
    b.box(0.30, 0.06, 0.60, s * 1.02, 0.72, 0.55, STEELC, STEEL, { seg: 1, salt: 1.0 });
    b.bar([s * 1.0, 2.90, 0.10], [s * 1.0, 3.12, 0.10], 0.028, BLACK, STEEL, { seg: 5, noWear: true });
    b.mudflap(s * 1.0, 0.60, rz - wr - 0.20, 0.54, 0.58);
  }
  b.glass([[1.04, 1.86, 1.30], [-1.04, 1.86, 1.30], [-0.99, 2.74, 1.18], [0.99, 2.74, 1.18]], { frost: 0.95, bow: 0.04, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.016, seg: 4 });
  b.box(2.20, 0.95, 0.08, 0, 2.30, -0.12, c, PAINT_SOLID, { seg: 1 });
  b.seat(0.60, 1.72, 0.45, 0.56, BLACK, 0.58);
  b.steering(0.60, 2.05, 1.0, 0.22);
  b.box(2.0, 0.16, 0.30, 0, 1.88, 1.16, INTERIOR, PLASTIC, { r: 0.04, seg: 1, noWear: true });
  b.wiper(0.12, 1.88, 1.31, 0.58, 0.13); b.wiper(-0.85, 1.88, 1.31, 0.58, 0.13);

  // Twin rotating amber roof beacons
  b.box(2.10, 0.07, 0.20, 0, 3.14, 0.10, BLACK, STEEL, { seg: 1, noWear: true });
  for (const s of [-1, 1]) {
    b.lamp(s > 0 ? BEACA : BEACB, 0xff9d00, s * 0.82, 3.27, 0.10, { box: [0.22, 0.19, 0.22], seg: 1 });
    b.cyl(0.14, 0.14, 0.05, s * 0.82, 3.17, 0.10, CHR, CHROME, { seg: 10, noWear: true });
  }
  b.snow(0, 0.75, 1.88, 0.98, (x) => 2.99 - 0.08 * (x / 1.1) ** 4, 0.09);
  b.snow(0, 1.70, 1.18, 0.58, (x, z) => interp([[1.3, 2.05], [2.5, 1.85]], z), 0.055);

  // Salt/sand hopper + spinner spreader + scattered salt grains
  const hop = [[-3.55, 2.45], [-0.55, 2.45], [-0.85, 1.25], [-3.25, 1.25]];
  b.slab(hop, 2.30, c, PAINT_SOLID, { bevel: 0.06, bevSeg: 1 });
  for (const s of [-1, 1]) {
    for (let z = -3.1; z <= -0.9; z += 0.73) b.box(0.08, 1.10, 0.10, s * 1.16, 1.88, z, c, PAINT_SOLID, { seg: 1 });
    b.bar([s * 1.14, 2.50, -3.55], [s * 1.14, 2.50, -0.55], 0.048, BLACK, STEEL, { seg: 5, noWear: true });
  }
  b.loft({ z0: -3.45, z1: -0.65, step: 0.4, top: [[-3.45, 2.50], [-2.6, 2.82], [-1.9, 2.70], [-1.3, 2.84], [-0.65, 2.50]], bot: 2.38, half: 1.05, rt: 0.38, color: 0x997855, fin: CLOTH, salt: 0.2, snow: 0.85, rust: 0 });
  b.snow(0, -2.05, 1.48, 2.25, (x, z) => interp([[-3.45, 2.52], [-2.6, 2.86], [-1.9, 2.74], [-1.3, 2.88], [-0.65, 2.52]], z) - 0.1 * x * x, 0.055);
  b.box(1.90, 0.20, 2.60, 0, 1.12, -2.05, BLACK, UNDERBODY, { seg: 1, ao: 0.5 });
  b.cyl(0.30, 0.30, 0.07, 0.40, 0.72, -3.65, STEELC, STEEL, { seg: 12, noWear: true });
  b.bar([0.40, 1.20, -3.35], [0.40, 0.75, -3.65], 0.088, BLACK, STEEL, { seg: 6, ao: 0.55 });
  for (let i = 0; i < 14; i++) b.sphere(0.022, 0.4 + (noise(i, 1, 2) - 0.5) * 1.1, 0.15 + noise(i, 2, 3) * 0.5, -3.8 - noise(i, 3, 4) * 0.45, 0xa89270, CLOTH, { seg: 4, h: 3, noWear: true });
  lampsTail(b, 0.95, 1.12, -3.62, 0.18, 0.12);

  // Curved angled steel snow plow blade + hydraulic rams + orange marker whips + thrown snow
  const M = 18, K = 8, pos = [], idx = [];
  const bladeP = (u, v, off) => {
    const x = (u - 0.5) * 3.2, ht = lerp(1.25, 1.55, u);
    const y = 0.09 + v * ht;
    const curve = 0.34 * ((v - 0.45) ** 2) * 2.2;
    return [x, y, 3.62 + curve - (u - 0.5) * 0.55 + off];
  };
  for (const off of [0.035, -0.035]) {
    const base = pos.length / 3;
    for (let j = 0; j <= K; j++) for (let i = 0; i <= M; i++) pos.push(...bladeP(i / M, j / K, off));
    for (let j = 0; j < K; j++) for (let i = 0; i < M; i++) {
      const a = base + j * (M + 1) + i, d = a + M + 1;
      if (off > 0) idx.push(a, a + 1, d, a + 1, d + 1, d);
      else idx.push(a, d, a + 1, a + 1, d, d + 1);
    }
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  bg.setIndex(idx);
  bg.computeVertexNormals();
  b.add(bg, (x, y) => (y < 0.30 ? 0x454a50 : 0xc45e12), [0.45, 0.38, 0.3], { salt: 0.82, snow: 0.32, rust: 0.28 });
  for (const v of [0, 1]) b.tube([0, 0.25, 0.5, 0.75, 1].map((u) => bladeP(u, v, 0)), v ? 0.052 : 0.048, v ? BLACK : STEELC, STEEL, { n: 12, seg: 5, noWear: true });
  for (const u of [0, 1]) b.tube([0, 0.25, 0.5, 0.75, 1].map((v) => bladeP(u, v, 0)), 0.048, BLACK, STEEL, { n: 8, seg: 5, noWear: true });
  for (const s of [-1, 1]) {
    b.bar([s * 0.55, 0.85, 2.70], [s * 0.80, 0.55, 3.55], 0.075, BLACK, STEEL, { seg: 6, ao: 0.55 });
    b.bar([s * 0.45, 1.25, 2.85], [s * 0.80, 1.0, 3.55], 0.042, CHR, CHROME, { seg: 6, noWear: true });
    const u = s > 0 ? 0.99 : 0.01, p = bladeP(u, 1, 0);
    b.bar(p, [p[0], p[1] + 0.55, p[2]], 0.017, 0xd45214, PAINT_SOLID, { seg: 5, noWear: true });
    b.sphere(0.05, p[0], p[1] + 0.57, p[2], 0xd45214, GLOSS, { seg: 6, h: 4, noWear: true });
  }
  b.box(1.40, 0.30, 0.30, 0, 0.82, 2.75, BLACK, STEEL, { seg: 1, ao: 0.55 });
  b.snow(0.30, 3.82, 2.55, 0.40, () => 0.04, 0.22);

  const side = (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'બરફ હટાવ ટુકડી', w / 2, hh * 0.34, hh * 0.45, '#161616', { max: w * 0.95 });
    text(g, 'પાછળ રહો, ભાઈ — મીઠું ઊડે છે', w / 2, hh * 0.78, hh * 0.27, '#161616', { max: w * 0.95 });
  };
  b.sides('side', 1.90, 0.56, side, 1.208, 1.87, -2.0);
  b.sides('door', 0.90, 0.34, (g, w, hh) => { g.clearRect(0, 0, w, hh); text(g, 'રેજાઈના', w / 2, hh * 0.5, hh * 0.72, '#161616', { max: w * 0.95 }); }, 1.18, 1.43, 0.60);
  b.art('chev', 2.10, 0.34, (g, w, hh) => {
    fill(g, '#d9b526', 0, 0, w, hh);
    for (let x = 0; x < w / 2 + hh; x += hh) {
      for (const s of [-1, 1]) {
        g.fillStyle = '#181818'; g.save(); g.translate(w / 2, 0); g.scale(s, 1);
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + hh * 0.5, 0); g.lineTo(x + hh * 1.3, hh); g.lineTo(x + hh * 0.8, hh); g.fill();
        g.restore();
      }
    }
    weatherPanel(g, w, hh, 0.28);
  }, 0, 1.52, -3.56, { ry: Math.PI });
  plateBoth(b, seed, true, 2.91, 0.82, -3.66, 0.72, 0.40);
  return { wheels: [fz, rz, wr, 0.32, 'dual', 1.02], frontStyle: 'steel', frontX: 1.08 };
}
