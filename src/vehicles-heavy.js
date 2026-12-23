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

// ---------------------------------------------------------------- shared bus body shell (realistic flush/framed glazing + rain gutters)
function busShell(b, o) {
  const { z0, z1, h, wr, fz, rz, sill, win, roof, lower, upper, roofC, skirt } = o;
  b.setWear({
    saltBase: skirt - 0.05, saltHeight: 0.54, saltAmount: 0.72,
    rustLevel: o.rustLevel ?? 0.12, snowLevel: 0.36,
    arches: [[fz, wr + 0.11, wr], [rz, wr + 0.11, wr]], rearZ: z0,
  });
  // Lower body shell with deep wheel arches
  b.loft({
    z0, z1, step: 0.72, smooth: true, crease: 42, cuts: o.cuts,
    top: sill, bot: skirt, half: h, rt: o.lowerRt ?? 0.045, rb: 0.075, ends: 0.16,
    arches: [[fz, wr + 0.11, wr], [rz, wr + 0.11, wr]],
    color: (x, y, z) => (y > sill - 0.04 && Math.abs(x) < h - 0.14 && z > z0 + 0.25 && z < z1 - 0.25 ? INTERIOR : lower(x, y, z)),
    fin: PAINT_SOLID,
  });
  // Crowned upper roof cap
  b.loft({
    z0, z1, step: 1.15, smooth: true, crease: 46, top: roof, bot: win, half: h,
    rt: o.roofRt ?? 0.26, rb: 0.02, crown: 0.055,
    color: (x, y) => (y < win + 0.16 ? upper : roofC), cuts: [win + 0.16],
    fin: PAINT_SOLID, ends: 0.16, salt: 0.06, snow: 0.82,
  });
  // Full dark underbody skirt & recessed frame pan (no see-through undercarriage)
  b.box(h * 1.80, 0.14, z1 - z0 - 0.4, 0, skirt + 0.05, (z0 + z1) / 2, BLACK, UNDERBODY, { seg: 0, noWear: true, ao: 0.45 });

  // Deep wheel-well arch liners, flare lips & mudflaps
  for (const s of [-1, 1]) {
    for (const z of [fz, rz]) {
      b.wheelArch(s, z, wr, h, 0.022, 0.50, 0.042, BLACK, TRIM, wr + 0.11);
      b.mudflap(s * (h - 0.24), skirt + 0.02, z - wr - 0.16, 0.38, 0.38);
    }
    // Full-length rain gutter / drip rail right above window band
    b.bar([s * (h + 0.008), win + 0.03, z0 + 0.18], [s * (h + 0.008), win + 0.03, z1 - 0.18], 0.018, o.gutter ?? DARK, TRIM, { seg: 4, noWear: true });
    // Subtle lower luggage-bay panel seam strips between wheels
    if (o.seams) {
      for (let z = rz + 1.0; z < fz - 0.9; z += 1.25) {
        b.bar([s * (h + 0.006), skirt + 0.10, z], [s * (h + 0.006), sill - 0.18, z], 0.006, BLACK, TRIM, { seg: 3, noWear: true });
      }
      b.bar([s * (h + 0.006), skirt + 0.10, rz + 1.0], [s * (h + 0.006), skirt + 0.10, fz - 0.9], 0.006, BLACK, TRIM, { seg: 3, noWear: true });
    }
  }

  // Continuous dark-framed window band (flush panoramic glass for citybus, anodized sliding frames for ST bus)
  const n = o.bays, a = z0 + 0.28, len = (o.winEnd - a) / n, x = h - 0.018;
  for (const s of [-1, 1]) {
    const px = s * x;
    if (o.flushGlass) {
      // Modern frameless dark ribbon mask top & bottom
      b.box(0.032, 0.06, o.winEnd - a + 0.16, px, sill + 0.01, (a + o.winEnd) / 2, BLACK, GLOSS, { seg: 0, noWear: true });
      b.box(0.032, 0.07, o.winEnd - a + 0.16, px, win - 0.01, (a + o.winEnd) / 2, BLACK, GLOSS, { seg: 0, noWear: true });
    } else {
      // Continuous anodized aluminum bottom sill & top header rails for Indian ST sliding windows
      b.box(0.044, 0.042, o.winEnd - a + 0.14, px, sill + 0.01, (a + o.winEnd) / 2, DARK, ALUM, { seg: 0, noWear: true });
      b.box(0.044, 0.042, o.winEnd - a + 0.14, px, win - 0.01, (a + o.winEnd) / 2, DARK, ALUM, { seg: 0, noWear: true });
    }
    for (let i = 0; i <= n; i++) {
      const pw = i === 0 || i === n ? 0.18 : (o.flushGlass ? 0.055 : 0.072);
      b.box(o.flushGlass ? 0.036 : 0.054, win - sill + 0.06, pw, px, (sill + win) / 2, a + i * len, o.post, o.flushGlass ? GLOSS : TRIM, { seg: 0, noWear: true });
    }
    for (let i = 0; i < n; i++) {
      const za = a + i * len + (o.flushGlass ? 0.02 : 0.038), zb = a + (i + 1) * len - (o.flushGlass ? 0.02 : 0.038);
      b.glass([[px + s * 0.012, sill + 0.02, za], [px + s * 0.012, sill + 0.02, zb], [px + s * 0.012, win - 0.02, zb], [px + s * 0.012, win - 0.02, za]], { tint: o.tint ?? 0x0f1d28, frost: 0.08, seg: 1, alpha: o.glassAlpha ?? 0.56 });
      if (!o.flushGlass) {
        // Indian ST bus horizontal sliding-pane aluminum transom bar & vertical center divider
        const ym = lerp(sill, win, 0.64);
        b.bar([px + s * 0.022, ym, za], [px + s * 0.022, ym, zb], 0.009, DARK, ALUM, { seg: 3, noWear: true });
        b.bar([px + s * 0.022, sill + 0.02, (za + zb) / 2], [px + s * 0.022, ym, (za + zb) / 2], 0.009, DARK, ALUM, { seg: 3, noWear: true });
      } else {
        // Modern bus subtle upper hopper vent seam
        b.bar([px + s * 0.018, lerp(sill, win, 0.78), za], [px + s * 0.018, lerp(sill, win, 0.78), zb], 0.008, BLACK, GLOSS, { seg: 3, noWear: true });
      }
    }
  }

  // Front & rear windscreens, A/D pillars, wipers & heavy-duty side mirrors
  const gz = z1 - 0.06, rake = o.frontRake ?? 0.06;
  for (const s of [-1, 1]) {
    b.bar([s * (h - 0.08), sill - 0.04, gz], [s * (h - 0.09), win + 0.04, gz - rake], 0.068, o.post, PAINT_SOLID, { seg: 5 });
    b.bar([s * (h - 0.08), sill - 0.04, z0 + 0.07], [s * (h - 0.09), win + 0.04, z0 + 0.07], 0.078, o.post, PAINT_SOLID, { seg: 5 });
    b.glass([[s * 0.035, sill, gz + 0.02], [s * (h - 0.13), sill, gz + 0.015], [s * (h - 0.14), win, gz - rake + 0.015], [s * 0.035, win, gz - rake + 0.02]], { tint: o.tint ?? 0x0f1d28, alpha: 0.44, frost: 0.08, bow: 0.028, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.014, seg: 2 });
    b.wiper(s > 0 ? 0.18 : -h + 0.28, sill + 0.04, gz + 0.04, 0.66, rake * 1.4);
    b.tube([[s * (h - 0.05), win - 0.04, z1 - 0.16], [s * (h + 0.15), win - 0.08, z1 + 0.15], [s * (h + 0.16), win - 0.46, z1 + 0.15]], 0.022, BLACK, STEEL, { n: 8, seg: 5, noWear: true });
    b.box(0.17, 0.38, 0.085, s * (h + 0.16), win - 0.60, z1 + 0.14, BLACK, PLASTIC, { r: 0.03, seg: 1, noWear: true });
    b.box(0.13, 0.32, 0.012, s * (h + 0.16), win - 0.60, z1 + 0.092, CHR, REFLECTOR, { seg: 0, noWear: true });
  }
  b.bar([0, sill, gz + 0.02], [0, win, gz - rake + 0.02], 0.028, BLACK, TRIM, { seg: 4, noWear: true });
  b.glass([[h - 0.15, sill + 0.14, z0 + 0.03], [-h + 0.15, sill + 0.14, z0 + 0.03], [-h + 0.15, win, z0 + 0.03], [h - 0.15, win, z0 + 0.03]], { tint: o.tint ?? 0x0f1d28, alpha: 0.56, frost: 0.1, gasket: true, gasketR: 0.014, seg: 2 });
  b.box(2 * h - 0.18, 0.16, 0.07, 0, sill + 0.06, z0 + 0.05, o.post, PAINT_SOLID, { seg: 0 });

  // Interior passenger seats (compact seg:0 tris), grab rails & driver station (exact o.driverX!)
  for (let z = a + 0.6; z < o.winEnd - 0.4; z += 1.15) {
    for (const s of [-1, 1]) {
      b.box(0.78, 0.56, 0.11, s * (h - 0.55), sill + 0.14, z, o.seat, CLOTH, { rx: -0.1, seg: 0, noWear: true });
      b.bar([s * (h - 0.88), sill + 0.46, z - 0.04], [s * (h - 0.18), sill + 0.46, z - 0.04], 0.014, CHR, CHROME, { seg: 4, noWear: true });
    }
  }
  for (const s of [-1, 1]) b.bar([s * 0.46, win - 0.08, a], [s * 0.46, win - 0.08, o.winEnd], 0.016, o.rail ?? CHR, CHROME, { seg: 4, noWear: true });
  b.seat(o.driverX, sill - 0.06, z1 - 0.94, 0.52, BLACK, 0.56);
  b.steering(o.driverX, sill + 0.28, z1 - 0.48, 0.23);
  b.box(2 * h - 0.24, 0.14, 0.30, 0, sill + 0.02, z1 - 0.24, INTERIOR, PLASTIC, { r: 0.03, seg: 1, noWear: true });
  // Heavy front & rear bumpers
  b.box(2 * h + 0.02, 0.28, 0.22, 0, skirt + 0.14, z1, DARK, STEEL, { r: 0.06, seg: 1, salt: 1.0, snow: 0.18 });
  b.box(2 * h + 0.02, 0.28, 0.22, 0, skirt + 0.14, z0, DARK, STEEL, { r: 0.06, seg: 1, salt: 1.0, snow: 0.18 });
}

// ---------------------------------------------------------------- Ashok Leyland / Tata intercity ST bus
export function bus(b, c, seed) {
  const h = 1.25, wr = 0.52, fz = 3.3, rz = -2.1, z0 = -4.85, z1 = 4.85;
  const red = c, white = 0xddd7c6, yellow = 0xc99c28;
  busShell(b, {
    z0, z1, h, wr, fz, rz, sill: 1.66, win: 2.60, roof: 3.04, skirt: 0.54,
    bays: 8, winEnd: 4.50, post: DARK, gutter: white, seams: true, seat: SEAT_BLUE, driverX: -0.68,
    upper: white, roofC: white, cuts: [1.28, 1.48], rustLevel: 0.18, frontRake: 0.06,
    tint: 0x0d1a24, glassAlpha: 0.54,
    lower: (x, y) => (y > 1.48 ? white : y > 1.28 ? yellow : red),
  });
  // Recessed folding curb-side (+X) entrance door with glass panes, rubber seal & step well
  b.box(0.06, 1.18, 0.78, h - 0.015, 1.12, 4.30, BLACK, UNDERBODY, { seg: 0, noWear: true });
  for (const [za, zb] of [[3.95, 4.29], [4.31, 4.65]]) {
    b.box(0.025, 1.10, zb - za, h + 0.018, 1.18, (za + zb) / 2, red, PAINT_AGED, { seg: 0 });
    b.glass([[h + 0.034, 1.16, zb - 0.04], [h + 0.034, 1.16, za + 0.04], [h + 0.034, 1.66, za + 0.04], [h + 0.034, 1.66, zb - 0.04]], { frost: 0.08, seg: 1, alpha: 0.5 });
  }
  b.box(0.20, 0.055, 0.78, h - 0.02, 0.50, 4.30, STEELC, STEEL, { seg: 0, salt: 1.0 });
  // Exhaust pipe exiting rear left side
  b.cyl(0.038, 0.038, 0.55, -h + 0.18, 0.44, z0 + 0.02, STEELC, BRUSHED, { axis: 'z', seg: 8, noWear: true });

  // Chrome-surround slatted radiator grille, rubber bumper overriders & quad headlamps
  b.box(1.12, 0.46, 0.06, 0, 1.02, z1 + 0.012, CHR, CHROME, { seg: 0, noWear: true });
  b.box(1.02, 0.38, 0.062, 0, 1.02, z1 + 0.02, BLACK, TRIM, { seg: 0, noWear: true });
  for (let i = 0; i < 4; i++) b.box(0.94, 0.026, 0.026, 0, 0.89 + i * 0.085, z1 + 0.05, CHR, CHROME, { seg: 0, noWear: true });
  for (const s of [-1, 1]) {
    b.box(0.11, 0.30, 0.06, s * 0.62, 0.68, z1 + 0.12, BLACK, RUBBER, { r: 0.02, seg: 1, noWear: true });
    b.headlamp(s * 0.86, 1.02, z1 + 0.035, 0.115);
    b.lamp(HEAD, 0xfff1cf, s * 0.86, 0.68, z1 + 0.112, { box: [0.13, 0.072, 0.022], seg: 0 });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 1.09, 1.02, z1 - 0.005, { box: [0.095, 0.17, 0.055], seg: 0 });
    for (const x of [0.50, 0.96]) b.lamp(MARK, 0xff9a10, s * x, 2.94, z1 - 0.02, { r: 0.034, seg: 5, h: 3 });
  }
  b.box(1.74, 0.32, 0.10, 0, 2.80, z1 - 0.02, BLACK, TRIM, { r: 0.025, seg: 1, noWear: true });
  b.art('dest', 1.62, 0.26, (g, w, hh) => {
    fill(g, '#101214', 0, 0, w, hh);
    text(g, 'વડોદરા – રેજાઈના', w / 2, hh * 0.53, hh * 0.74, '#eba828', { max: w * 0.94 });
  }, 0, 2.80, z1 + 0.035, { ppm: 240 });
  b.art('brow', 2.0, 0.22, (g, w, hh) => {
    fill(g, '#8c2420', 0, 0, w, hh); border(g, w, hh, hh * 0.12);
    text(g, 'ઝડપી સેવા (હવામાન મુજબ)', w / 2, hh * 0.53, hh * 0.56, '#eceae2', { max: w * 0.9 });
  }, 0, 1.48, z1 + 0.015, { ppm: 220 });
  b.garland([-0.98, 2.56, z1 + 0.01], [0.98, 2.56, z1 + 0.01], 0.14, 12, 0.03);
  b.nimbu(0, 0.80, z1 + 0.13, 1.0);
  const side = (flip) => (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'ગરવી ગુજરાત યાત્રા', w * 0.5, hh * 0.45, hh * 0.58, '#f0ece2', { stroke: '#4d1414', max: w * 0.56 });
    text(g, 'સલામત મુસાફરી • ગરમ ફાફડા • ઠંડો બરફ', w * 0.5, hh * 0.83, hh * 0.22, '#e8cf48', { max: w * 0.62 });
    peacock(g, w * (flip > 0 ? 0.11 : 0.89), hh * 0.66, hh * 0.48, flip);
    flower(g, w * (flip > 0 ? 0.89 : 0.11), hh * 0.5, hh * 0.3, '#d49824');
  };
  b.art('sideL', 4.6, 0.58, side(1), h + 0.022, 0.94, 0.60, { ry: Math.PI / 2, ppm: 190 });
  b.art('sideR', 4.6, 0.58, side(-1), -h - 0.022, 0.94, 0.60, { ry: -Math.PI / 2, ppm: 190 });
  lampsTail(b, 0.95, 1.04, z0 - 0.01, 0.20, 0.14);
  for (let i = 0; i < 4; i++) b.box(0.86, 0.025, 0.024, 0, 0.86 + i * 0.08, z0 - 0.01, BLACK, TRIM, { seg: 0, noWear: true });
  b.art('rear', 1.55, 0.56, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'મુસાફરી મોંઘી, યાદો મફત', w / 2, hh * 0.3, hh * 0.25, '#eceae2', { stroke: '#4d1414', max: w * 0.96 });
    text(g, 'હૉર્ન ઓકે પ્લીઝ', w / 2, hh * 0.72, hh * 0.32, '#e8cf48', { stroke: '#4d1414', max: w * 0.96 });
  }, 0, 1.24, z0 - 0.015, { ry: Math.PI, ppm: 200 });

  // Rear tubular steel access ladder with wall standoffs + full-length roof luggage carrier rack & tied-down bundles
  for (const x of [0.84, 1.14]) {
    b.bar([x, 0.68, z0 - 0.13], [x, 3.28, z0 - 0.10], 0.022, CHR, CHROME, { seg: 4, noWear: true });
    for (const sy of [0.85, 1.65, 2.75]) b.bar([x, sy, z0], [x, sy, z0 - 0.12], 0.014, BLACK, STEEL, { seg: 3, noWear: true });
  }
  for (let y = 1.00; y < 3.24; y += 0.38) b.bar([0.84, y, z0 - 0.115], [1.14, y, z0 - 0.115], 0.014, CHR, CHROME, { seg: 3, noWear: true });
  for (const s of [-1, 1]) {
    b.bar([s * 0.96, 3.30, -4.3], [s * 0.96, 3.30, 2.5], 0.026, BLACK, STEEL, { seg: 4, noWear: true });
    b.bar([s * 0.96, 3.16, -4.3], [s * 0.96, 3.16, 2.5], 0.016, BLACK, STEEL, { seg: 4, noWear: true });
    for (let z = -4.3; z <= 2.6; z += 1.36) b.bar([s * 0.96, 3.0, z], [s * 0.96, 3.30, z], 0.02, BLACK, STEEL, { seg: 4, noWear: true });
  }
  for (let z = -4.3; z <= 2.6; z += 1.36) b.bar([-0.96, 3.10, z], [0.96, 3.10, z], 0.018, BLACK, STEEL, { seg: 4, noWear: true });
  const r = rng(seed + 3), cols = [0x6e472b, 0x2a4e6e, 0x5c2028, 0x3f5430, 0x8f7248];
  for (let z = -3.6; z < 2.0; z += 1.02) {
    const w = 0.72 + r() * 0.65, ht = 0.20 + r() * 0.16, x = (r() - 0.5) * 0.28;
    b.box(w, ht, 0.62, x, 3.12 + ht / 2, z, cols[Math.floor(r() * 5)], CLOTH, { r: 0.06, seg: 1, ry: (r() - 0.5) * 0.18, rust: 0 });
    b.box(w + 0.02, 0.018, 0.05, x, 3.12 + ht + 0.01, z, 0x241d16, LEATHER, { seg: 0, noWear: true });
    b.snow(x, z, w * 0.84, 0.50, () => 3.12 + ht, 0.06);
  }
  b.snow(0, 3.6, 1.95, 1.85, (x) => 3.09 - 0.12 * (x / h) ** 4, 0.07);
  plateBoth(b, seed, true, z1 + 0.12, 0.68, z0 - 0.12, 0.68, 0.42);
  return { wheels: [fz, rz, wr, 0.29, 'dual', 0.98], frontStyle: 'steel', frontX: 1.08 };
}

// ---------------------------------------------------------------- New Flyer low-floor Regina city bus (LHD)
export function citybus(b, c, seed) {
  const h = 1.30, wr = 0.50, fz = 3.7, rz = -2.3, z0 = -5.5, z1 = 5.5;
  const white = 0xe0e4e8, teal = c, gold = 0xc99c2a;
  busShell(b, {
    z0, z1, h, wr, fz, rz, sill: 1.18, win: 2.52, roof: 3.0, skirt: 0.36,
    bays: 7, winEnd: 4.48, post: BLACK, gutter: BLACK, flushGlass: true, seat: 0x20445a, driverX: 0.72,
    roofRt: 0.18, tint: 0x0b1620, glassAlpha: 0.62, rail: gold, upper: BLACK, roofC: white,
    cuts: [0.58, 0.96, 1.06], rustLevel: 0.06, frontRake: 0.10,
    lower: (x, y) => (y < 0.58 ? DARK : y < 0.96 ? teal : y < 1.06 ? gold : white),
  });
  // Sleek aerodynamic tapered roof HVAC / CNG shroud + recessed cooling louvers
  b.loft({
    z0: -4.2, z1: 2.2, step: 0.8, smooth: true, crease: 45,
    top: [[-4.2, 3.05], [-3.4, 3.24], [1.4, 3.24], [2.2, 3.05]], bot: 2.98,
    half: [[-4.2, 0.82], [-3.4, 0.94], [1.4, 0.94], [2.2, 0.82]],
    rt: 0.10, rb: 0.02, crown: 0.02, color: white, fin: PAINT_SOLID, salt: 0.04, snow: 0.82,
  });
  for (let z = -3.2; z < 1.4; z += 0.85) b.box(1.16, 0.022, 0.32, 0, 3.26, z, DARK, TRIM, { seg: 0, noWear: true });
  b.snow(0, -1.0, 1.68, 5.4, () => 3.26, 0.07);
  b.snow(0, 3.75, 2.0, 2.4, (x) => 3.04 - 0.1 * (x / h) ** 4, 0.07);

  // Two wide deeply-recessed low-floor curb-side (-X) twin-leaf glass doors with gold grab poles
  for (const zc of [4.85, -0.40]) {
    b.box(0.06, 2.12, 1.10, -h + 0.015, 1.44, zc, BLACK, UNDERBODY, { seg: 0, noWear: true });
    for (const d of [-0.26, 0.26]) {
      b.box(0.024, 2.06, 0.50, -h - 0.018, 1.46, zc + d, BLACK, GLOSS, { seg: 0, noWear: true });
      b.glass([[-h - 0.032, 0.56, zc + d - 0.21], [-h - 0.032, 0.56, zc + d + 0.21], [-h - 0.032, 2.38, zc + d + 0.21], [-h - 0.032, 2.38, zc + d - 0.21]], { tint: 0x0e1d28, frost: 0.06, seg: 1, alpha: 0.58 });
    }
    b.bar([-h - 0.036, 0.85, zc], [-h - 0.036, 1.92, zc], 0.016, gold, CHROME, { seg: 4, noWear: true });
  }

  // Modern New Flyer front mask: recessed dual LED projector pods, corner markers & folded bike rack!
  for (const s of [-1, 1]) {
    b.box(0.48, 0.20, 0.08, s * 0.92, 0.78, z1 - 0.005, BLACK, GLOSS, { r: 0.035, seg: 1, noWear: true });
    b.lamp(HEAD, 0xf2f7ff, s * 0.82, 0.78, z1 + 0.036, { r: 0.066, seg: 7, h: 4 });
    b.lamp(HEAD, 0xf2f7ff, s * 1.00, 0.78, z1 + 0.036, { r: 0.052, seg: 7, h: 4 });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 1.16, 0.78, z1 - 0.005, { box: [0.062, 0.14, 0.055], seg: 0 });
    for (const x of [0.32, 0.98]) b.lamp(MARK, 0xff9a10, s * x, 2.94, z1 + 0.006, { r: 0.03, seg: 5, h: 3 });
  }
  // Folded front transit bicycle rack bolted solidly to bumper
  b.box(1.16, 0.06, 0.16, 0, 0.50, z1 + 0.14, BLACK, STEEL, { seg: 0, noWear: true });
  for (const s of [-1, 1]) {
    b.bar([s * 0.44, 0.50, z1 + 0.02], [s * 0.44, 0.50, z1 + 0.16], 0.024, BLACK, STEEL, { seg: 4, noWear: true });
    b.bar([s * 0.54, 0.50, z1 + 0.18], [s * 0.54, 1.02, z1 + 0.16], 0.018, BLACK, STEEL, { seg: 4, noWear: true });
  }
  b.bar([-0.54, 1.02, z1 + 0.16], [0.54, 1.02, z1 + 0.16], 0.018, BLACK, STEEL, { seg: 4, noWear: true });
  b.bar([-0.28, 0.50, z1 + 0.18], [-0.28, 0.96, z1 + 0.18], 0.014, BLACK, STEEL, { seg: 4, noWear: true });

  // Integrated wide LED destination header box (flush OUTSIDE roof brow so it's crisp and visible!)
  b.box(2.18, 0.34, 0.10, 0, 2.74, z1 - 0.005, BLACK, GLOSS, { r: 0.025, seg: 1, noWear: true });
  b.art('dest', 2.04, 0.26, (g, w, hh) => {
    fill(g, '#090a0c', 0, 0, w, hh);
    text(g, '૭  બ્રોડવે · BROADWAY', w / 2, hh * 0.54, hh * 0.68, '#f0aa26', { max: w * 0.94 });
  }, 0, 2.74, z1 + 0.052, { ppm: 220 });
  b.art('front', 1.50, 0.26, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'QUEEN CITY LOOP', w / 2, hh * 0.5, hh * 0.54, '#144c50', { max: w * 0.96 });
  }, 0, 1.08, z1 + 0.012, { ppm: 220 });
  const side = (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'રેજાઈના સિટી બસ', w * 0.5, hh * 0.38, hh * 0.6, '#eceae2', { max: w * 0.6 });
    text(g, 'QUEEN CITY LOOP', w * 0.5, hh * 0.82, hh * 0.3, '#e0bf58', { max: w * 0.5 });
    for (const x of [0.12, 0.88]) for (let i = -2; i <= 2; i++) {
      g.strokeStyle = '#b58420'; g.lineWidth = hh * 0.03;
      g.beginPath(); g.moveTo(w * x, hh * 0.95); g.quadraticCurveTo(w * x + i * hh * 0.05, hh * 0.5, w * x + i * hh * 0.16, hh * 0.22); g.stroke();
      for (let k = 0; k < 3; k++) petal(g, w * x + i * hh * (0.16 - k * 0.024), hh * (0.2 + k * 0.1), -1.57 + i * 0.3 + (k % 2 ? 0.5 : -0.5), hh * 0.14, hh * 0.035, '#cc9828');
    }
  };
  b.art('sideL', 3.8, 0.36, side, h + 0.022, 0.77, 0.70, { ry: Math.PI / 2, ppm: 220 });
  b.art('sideR', 3.8, 0.36, side, -h - 0.022, 0.77, 2.0, { ry: -Math.PI / 2, ppm: 220 });
  lampsTail(b, 1.05, 0.98, z0 - 0.01, 0.14, 0.22);
  for (let i = 0; i < 4; i++) b.box(1.42, 0.026, 0.024, 0, 0.64 + i * 0.068, z0 - 0.01, DARK, TRIM, { seg: 0, noWear: true });
  b.art('rear', 1.66, 0.22, (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'ટૂંકમાં પહોંચીશું. કદાચ.', w / 2, hh * 0.5, hh * 0.60, '#f4f6f8', { stroke: '#0c282b', max: w * 0.96 });
  }, 0, 1.07, z0 - 0.016, { ry: Math.PI, ppm: 220 });
  // Roof exhaust vent stack
  b.cyl(0.055, 0.055, 0.36, 0.88, 3.16, -4.9, STEELC, BRUSHED, { seg: 8, noWear: true });
  plateBoth(b, seed, true, z1 + 0.12, 0.52, z0 - 0.12, 0.52, 0.40);
  return { wheels: [fz, rz, wr, 0.27, 'dual', 1.04], frontStyle: 'steel', frontX: 1.14 };
}

// ---------------------------------------------------------------- Freightliner / International municipal snow plow (LHD)
export function plow(b, c, seed) {
  const wr = 0.55, fz = 1.9, rz = -2.2;
  b.setWear({
    saltBase: 0.38, saltHeight: 0.66, saltAmount: 0.82,
    rustLevel: 0.18, snowLevel: 0.42,
    arches: [[fz, wr + 0.12, wr], [rz, wr + 0.13, wr]], rearZ: -3.6,
  });

  // Heavy C-channel frame rails, crossmembers, axles, differential, fuel tank & vertical exhaust stack
  for (const s of [-1, 1]) b.box(0.16, 0.26, 6.2, s * 0.55, 0.88, -0.40, BLACK, UNDERBODY, { seg: 0, ao: 0.5 });
  b.bar([-1.0, wr, fz], [1.0, wr, fz], 0.09, DARK, STEEL, { seg: 6, ao: 0.55 });
  b.bar([-0.9, wr, rz], [0.9, wr, rz], 0.11, DARK, STEEL, { seg: 6, ao: 0.55 });
  b.sphere(0.24, 0, wr, rz, DARK, STEEL, { seg: 7, h: 5, ao: 0.5 });
  b.cyl(0.32, 0.32, 1.0, -0.95, 0.85, -0.45, STEELC, BRUSHED, { axis: 'z', seg: 12 });
  for (const z of [-0.80, -0.10]) b.torus(0.324, 0.015, -0.95, 0.85, z, CHR, CHROME, { seg: 12, rseg: 4, noWear: true });
  b.cyl(0.064, 0.064, 2.25, -1.16, 2.22, -0.18, STEELC, CHROME, { seg: 10, noWear: true });
  b.cyl(0.082, 0.082, 1.05, -1.16, 1.85, -0.18, CHARCOAL, STEEL, { seg: 10, noWear: true });

  // Sculpted aerodynamic truck hood + raised center ridge + closed inner wheel liners (eliminates gap behind wheels!)
  b.loft({
    z0: 1.30, z1: 2.80, step: 0.22, smooth: true, crease: 42,
    top: [[1.30, 2.02], [2.46, 1.84], [2.80, 1.66]], bot: 0.94,
    half: [[1.30, 0.84], [2.80, 0.72]], rt: 0.18, rb: 0.05, crown: 0.04, color: c, fin: PAINT_SOLID, ends: 0.10,
  });
  b.box(0.42, 0.08, 1.24, 0, 1.88, 2.02, c, PAINT_SOLID, { r: 0.03, rx: 0.14, seg: 1 });
  for (const s of [-1, 1]) {
    const f = [[fz - 0.82, 0.92], [fz - 0.62, 1.24], [fz - 0.28, 1.39], [fz + 0.28, 1.39], [fz + 0.62, 1.24], [fz + 0.82, 0.92], [fz + 0.68, 0.92], [fz + 0.40, 1.22], [fz - 0.40, 1.22], [fz - 0.68, 0.92]];
    b.slab(f, 0.48, c, PAINT_SOLID, { x: s * 0.98, bevel: 0.035, bevSeg: 1 });
    b.wheelArch(s, fz, wr, 1.18, 0.01, 0.48, 0.028, BLACK, UNDERBODY, wr + 0.12);
    // Heavy-duty gusseted aux plow headlamps above blade shadow
    b.box(0.24, 0.16, 0.14, s * 0.98, 1.54, 2.26, BLACK, PLASTIC, { r: 0.025, seg: 1, noWear: true });
    b.lamp(HEAD, 0xfff1cf, s * 0.98, 1.54, 2.335, { box: [0.19, 0.12, 0.022], seg: 0 });
    b.bar([s * 0.98, 1.34, 2.22], [s * 0.98, 1.48, 2.22], 0.04, DARK, STEEL, { seg: 4, noWear: true });
    b.lamp(s > 0 ? INDL : INDR, 0xff9610, s * 1.15, 1.38, 2.34, { box: [0.11, 0.09, 0.06], seg: 0 });
  }
  b.box(1.06, 0.58, 0.07, 0, 1.32, 2.79, CHR, CHROME, { r: 0.02, seg: 1, noWear: true });
  b.box(0.96, 0.50, 0.072, 0, 1.32, 2.805, BLACK, TRIM, { seg: 0, noWear: true });
  for (let i = -4; i <= 4; i++) b.box(0.03, 0.46, 0.028, i * 0.10, 1.32, 2.845, CHR, CHROME, { seg: 0, noWear: true });

  // Heavy upright day-cab (LHD: driver.x = +0.60!) with sun visor, air horns, drip rails & spotter mirrors
  b.loft({
    z0: -0.15, z1: 1.35, step: 0.25, smooth: true, crease: 42,
    top: 1.85, bot: 0.94, half: 1.15, rt: 0.07,
    color: (x, y) => (y > 1.8 && Math.abs(x) < 1.0 ? INTERIOR : c), fin: PAINT_SOLID, ends: 0.08,
  });
  b.loft({
    z0: -0.15, z1: 1.30, step: 0.28, smooth: true, crease: 44,
    top: 2.95, bot: 2.72, half: 1.10, rt: 0.14, rb: 0.02, color: c, fin: PAINT_SOLID, salt: 0.08, snow: 0.85,
  });
  b.box(2.08, 0.08, 0.26, 0, 2.78, 1.30, c, PAINT_SOLID, { r: 0.02, rx: 0.22, seg: 1 });
  for (const s of [-1, 1]) {
    for (const [z, zt] of [[1.27, 1.14], [-0.08, -0.08]]) b.bar([s * 1.09, 1.82, z], [s * 1.04, 2.76, zt], 0.05, c, PAINT_SOLID, { seg: 5 });
    b.glass([[s * 1.09, 1.84, -0.02], [s * 1.09, 1.84, 1.22], [s * 1.05, 2.74, 1.10], [s * 1.05, 2.74, -0.02]], { tint: 0x0f1c26, alpha: 0.48, frost: 0.08, gasket: true, gasketR: 0.012, seg: 2 });
    // Door seams, grab handle, heated West-Coast mirrors + round convex spotter mirror
    b.handle(s * 1.155, 1.76, 0.14, s, true);
    b.bar([s * 1.16, 1.30, -0.04], [s * 1.16, 1.98, -0.04], 0.018, CHR, CHROME, { seg: 4, noWear: true });
    b.tube([[s * 1.10, 2.52, 1.20], [s * 1.36, 2.47, 1.40], [s * 1.36, 1.95, 1.40], [s * 1.12, 1.85, 1.28]], 0.02, BLACK, STEEL, { n: 10, seg: 5, noWear: true });
    b.box(0.16, 0.40, 0.08, s * 1.38, 2.22, 1.40, BLACK, PLASTIC, { r: 0.03, seg: 1, noWear: true });
    b.box(0.125, 0.34, 0.012, s * 1.38, 2.22, 1.356, CHR, REFLECTOR, { seg: 0, noWear: true });
    b.cyl(0.085, 0.085, 0.025, s * 1.38, 1.92, 1.40, BLACK, PLASTIC, { axis: 'z', seg: 8, noWear: true });
    // Perforated entry step tread + roof rain gutter + air horn
    b.box(0.32, 0.055, 0.62, s * 1.02, 0.72, 0.55, ALUM, BRUSHED, { seg: 0, salt: 1.0 });
    b.bar([s * 1.08, 2.74, -0.10], [s * 1.08, 2.74, 1.18], 0.014, BLACK, TRIM, { seg: 4, noWear: true });
    b.cyl(0.042, 0.018, 0.44, s * 0.62, 3.00, 0.85, CHR, CHROME, { axis: 'z', seg: 8, noWear: true });
    b.mudflap(s * 1.0, 0.58, rz - wr - 0.20, 0.54, 0.56);
  }
  b.glass([[1.04, 1.86, 1.30], [-1.04, 1.86, 1.30], [-0.99, 2.74, 1.18], [0.99, 2.74, 1.18]], { tint: 0x0f1c26, alpha: 0.44, frost: 0.08, bow: 0.035, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.016, seg: 3 });
  b.box(2.20, 0.95, 0.08, 0, 2.30, -0.12, c, PAINT_SOLID, { seg: 0 });
  b.seat(0.60, 1.72, 0.45, 0.56, BLACK, 0.58);
  b.steering(0.60, 2.05, 1.0, 0.22);
  b.box(2.0, 0.16, 0.30, 0, 1.88, 1.16, INTERIOR, PLASTIC, { r: 0.035, seg: 1, noWear: true });
  b.wiper(0.12, 1.88, 1.31, 0.58, 0.13); b.wiper(-0.85, 1.88, 1.31, 0.58, 0.13);

  // Roof lightbar gantry with gusset brackets + 360-degree twin rotating amber beacons
  b.box(2.14, 0.075, 0.22, 0, 3.06, 0.10, BLACK, STEEL, { seg: 0, noWear: true });
  for (const s of [-1, 1]) {
    b.box(0.14, 0.16, 0.20, s * 0.94, 2.98, 0.10, DARK, STEEL, { seg: 0, noWear: true });
    b.lamp(s > 0 ? BEACA : BEACB, 0xff9d00, s * 0.82, 3.21, 0.10, { box: [0.20, 0.18, 0.20], seg: 1 });
    b.cyl(0.125, 0.125, 0.05, s * 0.82, 3.11, 0.10, CHR, CHROME, { seg: 10, noWear: true });
  }
  b.snow(0, 0.75, 1.88, 0.98, (x) => 2.99 - 0.08 * (x / 1.1) ** 4, 0.085);
  b.snow(0, 1.70, 1.18, 0.58, (x, z) => interp([[1.3, 2.05], [2.5, 1.85]], z), 0.05);

  // Salt/sand hopper dump body with vertical stiffening ribs, spill rails & spinner spreader
  const hop = [[-3.55, 2.45], [-0.55, 2.45], [-0.85, 1.25], [-3.25, 1.25]];
  b.slab(hop, 2.30, c, PAINT_SOLID, { bevel: 0.05, bevSeg: 1 });
  for (const s of [-1, 1]) {
    for (let z = -3.15; z <= -0.85; z += 0.76) b.box(0.08, 1.12, 0.095, s * 1.16, 1.88, z, c, PAINT_SOLID, { seg: 0 });
    b.bar([s * 1.14, 2.50, -3.55], [s * 1.14, 2.50, -0.55], 0.045, BLACK, STEEL, { seg: 4, noWear: true });
    b.box(0.06, 0.16, 0.06, s * 1.05, 1.32, -3.58, STEELC, BRUSHED, { seg: 0, noWear: true });
  }
  b.loft({ z0: -3.45, z1: -0.65, step: 0.45, top: [[-3.45, 2.50], [-2.6, 2.80], [-1.9, 2.68], [-1.3, 2.82], [-0.65, 2.50]], bot: 2.38, half: 1.04, rt: 0.36, color: 0x997855, fin: CLOTH, salt: 0.2, snow: 0.85, rust: 0 });
  b.snow(0, -2.05, 1.48, 2.25, (x, z) => interp([[-3.45, 2.52], [-2.6, 2.84], [-1.9, 2.72], [-1.3, 2.86], [-0.65, 2.52]], z) - 0.1 * x * x, 0.05);
  b.box(1.90, 0.20, 2.60, 0, 1.12, -2.05, BLACK, UNDERBODY, { seg: 0, ao: 0.5 });
  // Flared stainless hopper discharge chute connecting rear hopper cleanly down to rotary spinner disc
  b.box(0.42, 0.56, 0.24, 0.40, 1.02, -3.56, STEELC, BRUSHED, { seg: 0, ao: 0.58 });
  b.cyl(0.30, 0.30, 0.065, 0.40, 0.72, -3.65, STEELC, BRUSHED, { seg: 12, noWear: true });
  for (let i = 0; i < 12; i++) b.sphere(0.022, 0.4 + (noise(i, 1, 2) - 0.5) * 1.1, 0.15 + noise(i, 2, 3) * 0.5, -3.8 - noise(i, 3, 4) * 0.45, 0xa89270, CLOTH, { seg: 4, h: 3, noWear: true });
  lampsTail(b, 0.95, 1.12, -3.62, 0.18, 0.12);

  // Curved concave steel snow plow blade with rear gusset ribs, A-frame push arms cleanly BEHIND blade (fixes clipping hole!)
  const M = 16, K = 8, pos = [], idx = [];
  const bladeP = (u, v, off) => {
    const x = (u - 0.5) * 3.2, ht = lerp(1.26, 1.54, u);
    const y = 0.09 + v * ht;
    const curve = 0.36 * ((v - 0.45) ** 2) * 2.2;
    return [x, y, 3.68 + curve - (u - 0.5) * 0.55 + off];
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
  b.add(bg, (x, y) => (y < 0.28 ? 0x3b4046 : 0xc45e12), [0.42, 0.36, 0.34], { salt: 0.82, snow: 0.32, rust: 0.26 });
  for (const v of [0, 1]) b.tube([0, 0.25, 0.5, 0.75, 1].map((u) => bladeP(u, v, 0)), v ? 0.05 : 0.046, v ? BLACK : STEELC, STEEL, { n: 10, seg: 5, noWear: true });
  for (const u of [0, 1]) b.tube([0, 0.25, 0.5, 0.75, 1].map((v) => bladeP(u, v, 0)), 0.046, BLACK, STEEL, { n: 6, seg: 5, noWear: true });
  // Vertical reinforcing gusset ribs behind the moldboard
  for (const u of [0.18, 0.38, 0.62, 0.82]) {
    b.tube([0.1, 0.5, 0.9].map((v) => bladeP(u, v, -0.09)), 0.032, DARK, STEEL, { n: 5, seg: 4, noWear: true });
  }
  for (const s of [-1, 1]) {
    const bu = s > 0 ? 0.72 : 0.28;
    const anchorLow = bladeP(bu, 0.28, -0.10);
    const anchorHi = bladeP(bu, 0.64, -0.10);
    b.bar([s * 0.55, 0.84, 2.72], anchorLow, 0.068, BLACK, STEEL, { seg: 5, ao: 0.55 });
    b.bar([s * 0.45, 1.24, 2.86], anchorHi, 0.038, CHR, CHROME, { seg: 5, noWear: true });
    const u = s > 0 ? 0.99 : 0.01, p = bladeP(u, 1, 0);
    b.bar(p, [p[0], p[1] + 0.55, p[2]], 0.015, 0xd45214, PAINT_SOLID, { seg: 4, noWear: true });
    b.sphere(0.045, p[0], p[1] + 0.57, p[2], 0xd45214, GLOSS, { seg: 6, h: 4, noWear: true });
  }
  b.box(1.40, 0.30, 0.30, 0, 0.82, 2.75, BLACK, STEEL, { seg: 0, ao: 0.55 });
  b.snow(0.30, 3.84, 2.55, 0.40, () => 0.04, 0.20);

  const side = (g, w, hh) => {
    g.clearRect(0, 0, w, hh);
    text(g, 'બરફ હટાવ ટુકડી', w / 2, hh * 0.34, hh * 0.46, '#141414', { max: w * 0.95 });
    text(g, 'પાછળ રહો, ભાઈ — મીઠું ઊડે છે', w / 2, hh * 0.78, hh * 0.28, '#141414', { max: w * 0.95 });
  };
  b.sides('side', 1.90, 0.54, side, 1.206, 1.87, -2.0, { ppm: 220 });
  b.sides('door', 0.90, 0.32, (g, w, hh) => { g.clearRect(0, 0, w, hh); text(g, 'રેજાઈના', w / 2, hh * 0.5, hh * 0.74, '#141414', { max: w * 0.95 }); }, 1.17, 1.43, 0.60, { ppm: 220 });
  b.art('chev', 2.10, 0.34, (g, w, hh) => {
    fill(g, '#d9b526', 0, 0, w, hh);
    for (let x = 0; x < w / 2 + hh; x += hh) {
      for (const s of [-1, 1]) {
        g.fillStyle = '#181818'; g.save(); g.translate(w / 2, 0); g.scale(s, 1);
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + hh * 0.5, 0); g.lineTo(x + hh * 1.3, hh); g.lineTo(x + hh * 0.8, hh); g.fill();
        g.restore();
      }
    }
    weatherPanel(g, w, hh, 0.24);
  }, 0, 1.52, -3.56, { ry: Math.PI, ppm: 220 });
  plateBoth(b, seed, true, 2.91, 0.82, -3.66, 0.72, 0.40);
  return { wheels: [fz, rz, wr, 0.32, 'dual', 1.02], frontStyle: 'steel', frontX: 1.08 };
}
