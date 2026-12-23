// Realistic AAA-proportioned passenger cars & SUVs: hatch, sedan, suv, police.
// All dimensions match VEHICLES specs; steering wheel sits on exact spec.driver.x side.
import {
  PAINT, PAINT_SOLID, TRIM, PLASTIC, CHROME, REFLECTOR, BRUSHED, RUBBER,
  CLOTH, LEATHER, STEEL, UNDERBODY, GLOSS,
  BLACK, DARK, CHARCOAL, CHR, STEELC, ALUM, INTERIOR, INTERIOR_LT, SEAT,
  HEAD, INDL, INDR, BEACA, BEACB, MARK,
} from './vehicles-mats.js';
import {
  lerp, text, fill, lotus, plateBoth, lampsTail,
} from './vehicles-geom.js';

function carShell(b, o) {
  const { L, W, wr, fz, rz, belt, roof, hood, boot, zA, zR1, zR0, zC, color, driverX } = o;
  const h = W / 2, clear = o.clear ?? 0.2;
  const roofColor = o.roofColor ?? color;
  const tumble = o.tumble ?? 0.21;
  const archR = wr + (o.archPad ?? 0.072);
  const paintFin = o.paintFin ?? PAINT;

  b.setWear({
    saltBase: clear - 0.04,
    saltHeight: o.saltHeight ?? 0.44,
    saltAmount: o.saltAmount ?? 0.72,
    rustLevel: o.rustLevel ?? 0.05,
    snowLevel: o.snowLevel ?? 0.36,
    arches: [[fz, archR, wr], [rz, archR, wr]],
    rearZ: -L / 2,
  });

  // Main sculpted lower body shell with smooth curve interpolation & crisp creases
  const interiorTop = (x, y, z) => {
    if (y > belt - 0.03 && z < zA - 0.04 && z > zC + 0.04 && Math.abs(x) < h - 0.14) return INTERIOR;
    if (y < clear + 0.07) return DARK;
    return o.paint ? o.paint(x, y, z) : color;
  };
  b.loft({
    z0: -L / 2, z1: L / 2, step: o.step ?? 0.22, smooth: !o.boxy, crease: o.boxy ? 38 : 48,
    top: o.topProfile ?? [
      [-L / 2, boot - 0.10], [-L / 2 + 0.16, boot], [zC, belt], [zA, belt],
      [zA + 0.16, hood + 0.015], [L / 2 - 0.34, hood - 0.06], [L / 2, hood - 0.21],
    ],
    bot: [
      [-L / 2, clear + 0.12], [-L / 2 + 0.36, clear],
      [L / 2 - 0.36, clear], [L / 2, clear + 0.09],
    ],
    half: o.halfProfile ?? [
      [-L / 2, h * 0.85], [-L / 2 + 0.36, h * 0.97], [rz, h],
      [0, h * 0.99], [fz, h], [L / 2 - 0.46, h * 0.96], [L / 2, h * 0.79],
    ],
    rt: o.rt ?? 0.12, rb: 0.07, crown: o.crown ?? 0.038, ends: o.ends ?? 0.16,
    tumble: o.flankSwell ?? 0.032, shoulder: o.shoulder ?? 0.015,
    arches: [[fz, archR, wr], [rz, archR, wr]],
    cutsZ: o.cutsZ,
    color: interiorTop, fin: paintFin,
  });

  // Subtle hood center crease line (zero z-fighting overlap!)
  if (!o.noHoodCrease) {
    for (const s of [-1, 1]) {
      b.bar([s * h * 0.42, hood + 0.025, zA + 0.08], [s * h * 0.32, hood - 0.045, L / 2 - 0.30], 0.008, o.paint ? o.paint(0, hood, zA + 0.4) : color, paintFin, { seg: 4, salt: 0.12, snow: 0.65 });
    }
  }

  // Dark full underbody floorpan (closes bottom gap when viewed from low angles)
  b.box(W * 0.86, 0.06, L - 0.38, 0, clear + 0.02, 0, BLACK, UNDERBODY, { r: 0.01, seg: 1, noWear: true, ao: 0.45 });

  // Deep recessed wheel wells + contoured arch flare lips
  for (const s of [-1, 1]) {
    for (const z of [fz, rz]) {
      b.wheelArch(s, z, wr, h, o.flareOut ?? 0.03, o.wellDepth ?? 0.36, o.lipThick ?? 0.036, o.lipColor ?? BLACK, o.lipFin ?? TRIM, archR);
    }
    // Lower side rocker sill molding tucked cleanly between arches
    const sillLen = Math.max(0.4, fz - rz - 2 * (archR + 0.02));
    b.box(0.09, o.sillH ?? 0.11, sillLen, s * (h - 0.042), clear + 0.06, (fz + rz) / 2, o.sillColor ?? DARK, TRIM, { r: 0.03, seg: 1, salt: 1.0, snow: 0.05 });
    // Mudflaps behind each tyre
    for (const z of [fz, rz]) {
      b.mudflap(s * (h - 0.16), clear + 0.04, z - wr - 0.095, o.flapW ?? 0.23, o.flapH ?? 0.22);
    }
  }

  // Crowned greenhouse roof with drip rails
  const hr = h - tumble;
  const hb = h - (o.beltTuck ?? 0.075);
  const ry = roof - 0.072;
  const by = belt - 0.015;
  b.loft({
    z0: zR0 - 0.08, z1: zR1 + 0.07, step: 0.16, smooth: !o.boxy, crease: o.boxy ? 40 : 48,
    top: [[zR0 - 0.08, roof - 0.05], [zR0, roof - 0.025], [(zR0 + zR1) / 2, roof], [zR1, roof - 0.028], [zR1 + 0.07, roof - 0.055]],
    bot: roof - 0.105, half: hr + 0.045, rt: 0.08, rb: 0.02, crown: 0.026,
    color: roofColor, fin: paintFin, salt: 0.08, snow: 0.85,
  });

  // Tapered A / B / C pillars meeting roof and beltline cleanly (zero gaps!)
  const bz = o.bz ?? (zA + zC) / 2;
  const bzR = lerp(zR0, zR1, (bz - zC) / (zA - zC || 1));
  const cw = o.cPillar ?? 0.18;
  for (const s of [-1, 1]) {
    const pc = o.pillar ?? color;
    const pFin = o.pillarFin ?? paintFin;
    const xbOut = s * (hb + 0.022), xbIn = s * (hb - 0.045);
    const xrOut = s * (hr + 0.022), xrIn = s * (hr - 0.045);

    // A-pillar (connects windscreen corner solidly to front fender/cowl)
    b.strutQuad(
      [[xbIn, by, zA + 0.035], [xbOut, by, zA + 0.035], [xbOut, by, zA - 0.055], [xbIn, by, zA - 0.055]],
      [[xrIn, ry, zR1 + 0.04], [xrOut, ry, zR1 + 0.04], [xrOut, ry, zR1 - 0.04], [xrIn, ry, zR1 - 0.04]],
      pc, pFin, { salt: 0.15, snow: 0.6 }
    );
    // C/D-pillar
    b.strutQuad(
      [[xbIn, by, zC + cw], [xbOut, by, zC + cw], [xbOut, by, zC - 0.02], [xbIn, by, zC - 0.02]],
      [[xrIn, ry, zR0 + cw * 0.82], [xrOut, ry, zR0 + cw * 0.82], [xrOut, ry, zR0 - 0.03], [xrIn, ry, zR0 - 0.03]],
      pc, pFin, { salt: 0.25, snow: 0.55 }
    );
    // Blacked-out glossy B-pillar
    b.strutQuad(
      [[s * (hb - 0.035), by, bz + 0.042], [s * (hb + 0.015), by, bz + 0.042], [s * (hb + 0.015), by, bz - 0.042], [s * (hb - 0.035), by, bz - 0.042]],
      [[s * (hr - 0.035), ry, bzR + 0.036], [s * (hr + 0.015), ry, bzR + 0.036], [s * (hr + 0.015), ry, bzR - 0.036], [s * (hr - 0.035), ry, bzR - 0.036]],
      BLACK, GLOSS, { noWear: true }
    );
    // Optional rear quarter divider bar on SUVs/police
    if (o.dPillar) {
      const qz = lerp(zC + cw, bz, 0.42);
      const qzR = lerp(zR0 + cw * 0.82, bzR, 0.42);
      b.bar([s * hb, by, qz], [s * hr, ry, qzR], 0.026, BLACK, GLOSS, { seg: 5, noWear: true });
    }

    // Window rubber beltline weatherstrip + upper drip rail moulding
    b.bar([s * (hb + 0.018), by + 0.008, zC], [s * (hb + 0.018), by + 0.008, zA], 0.017, BLACK, RUBBER, { seg: 5, noWear: true });
    b.bar([s * (hr + 0.022), ry + 0.012, zR0 - 0.02], [s * (hr + 0.022), ry + 0.012, zR1 + 0.02], 0.016, o.chromeBelt ? CHR : BLACK, o.chromeBelt ? CHROME : RUBBER, { seg: 5, noWear: true });
    if (o.chromeBelt) {
      b.bar([s * (hb + 0.026), by + 0.008, zC + 0.04], [s * (hb + 0.026), by + 0.008, zA - 0.02], 0.009, CHR, CHROME, { seg: 4, noWear: true });
    }

    // Side glass (recessed slightly inside pillar outer face with sleek dark tint)
    const x0 = s * (hb - 0.008), x1 = s * (hr - 0.008);
    b.glass([[x0, by, bz + 0.035], [x0, by, zA - 0.045], [x1, ry, zR1 - 0.03], [x1, ry, bzR + 0.03]], { frost: 0.16, seg: 3, alpha: 0.34 });
    b.glass([[x0, by, zC + cw * 0.65], [x0, by, bz - 0.035], [x1, ry, bzR - 0.03], [x1, ry, zR0 + cw * 0.55]], { frost: 0.20, seg: 3, alpha: 0.36 });

    // Door shut lines, recessed pull handles, lower rub-strip
    const sx = s * (h + 0.022);
    for (const z of [zA - 0.04, bz, zC + 0.16]) {
      b.bar([sx - s * 0.009, clear + 0.16, z], [sx - s * 0.035, belt - 0.06, z], 0.006, BLACK, TRIM, { seg: 4, noWear: true });
    }
    b.handle(sx - s * 0.012, belt - 0.13, bz + 0.16, s, !!o.chromeHandles);
    b.handle(sx - s * 0.012, belt - 0.13, zC + cw + 0.22, s, !!o.chromeHandles);
    if (!o.noRubStrip) {
      b.box(0.026, 0.045, Math.max(0.4, fz - rz - 2 * archR - 0.18), sx - s * 0.008, clear + 0.30, (fz + rz) / 2, BLACK, TRIM, { r: 0.012, seg: 1, salt: 0.9, snow: 0 });
    }
    // Side wing mirrors (positioned at front A-pillar base)
    b.mirror(s * (hb + 0.015), belt + 0.04, zA - 0.11, s, o.mirrorColor ?? color, { modern: !o.boxy, k: o.boxy ? 1.15 : 0.96, tall: o.boxy ? 1.25 : 0.92 });
  }

  // Fuel filler cap seam on passenger rear quarter
  b.box(0.012, 0.11, 0.12, h + 0.01, belt - 0.18, rz + 0.18, DARK, TRIM, { r: 0.01, seg: 1, noWear: true });

  // Compound-curved raked windscreen & rear window with rubber gaskets
  b.glass(
    [[hb - 0.03, by, zA + 0.015], [-hb + 0.03, by, zA + 0.015], [-hr + 0.03, ry, zR1 + 0.015], [hr - 0.03, ry, zR1 + 0.015]],
    { frost: 0.35, bow: o.boxy ? 0.02 : 0.072, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.016, seg: 4, alpha: 0.38 }
  );
  b.glass(
    [[-hb + 0.06, by, zC - 0.01], [hb - 0.06, by, zC - 0.01], [hr - 0.04, ry, zR0 - 0.01], [-hr + 0.04, ry, zR0 - 0.01]],
    { frost: 0.48, bow: o.boxy ? -0.01 : -0.055, bowAxis: [0, 0, 1], gasket: true, gasketR: 0.015, seg: 4, alpha: 0.40 }
  );

  // Windscreen wipers + cowl vent strip
  const rake = (zA - zR1) / (ry - by || 1);
  b.box(hb * 1.88, 0.04, 0.11, 0, by + 0.008, zA + 0.045, BLACK, TRIM, { r: 0.012, seg: 1, noWear: true });
  b.wiper(0.06, by + 0.018, zA + 0.03, 0.44, rake);
  b.wiper(-0.52, by + 0.018, zA + 0.03, 0.44, rake);

  // Dark sculpted interior (visible cleanly through tinted glass!)
  b.box(2 * hb - 0.14, 0.16, 0.34, 0, belt - 0.02, zA - 0.22, INTERIOR, PLASTIC, { r: 0.045, seg: 1, noWear: true });
  // Instrument cluster binnacle behind the steering wheel on EXACT driverX side
  b.box(0.32, 0.11, 0.16, driverX, belt + 0.08, zA - 0.28, INTERIOR_LT, PLASTIC, { r: 0.03, seg: 1, noWear: true });
  b.steering(driverX, belt + 0.065, zA - 0.42, 0.165);
  // Center console between front bucket seats
  b.box(0.22, 0.22, 0.85, 0, belt - 0.24, bz + 0.26, INTERIOR, PLASTIC, { r: 0.03, seg: 1, noWear: true });
  const seatZ = bz + 0.28;
  for (const s of [-1, 1]) b.seat(s * Math.abs(driverX || h * 0.42), belt - 0.30, seatZ, h * 0.56, SEAT, 0.54);
  b.seat(0, belt - 0.30, Math.max(zC + 0.42, seatZ - 0.78), W * 0.68, SEAT, 0.48);
  // Rear-view mirror + small marigold/orange blessing tassel
  b.box(0.11, 0.045, 0.035, 0, ry - 0.085, zR1 - 0.03, BLACK, PLASTIC, { r: 0.01, seg: 1, noWear: true });
  b.tassel(0, ry - 0.11, zR1 - 0.03, 0.12, 0xd46a18, 0xd9b326);

  // Sculpted winter snow drifts on roof & rear deck
  b.snow(0, (zR0 + zR1) / 2, hr * 1.88, zR1 - zR0 - 0.02, (x) => roof + 0.02 - 0.045 * (x / hr) ** 4, 0.075);
  if (zC + L / 2 > 0.48) {
    const bw = o.bootSnowW ?? W * 0.58;
    b.snow(0, (-L / 2 + zC) / 2 - 0.02, bw, zC + L / 2 - 0.24, (x) => boot + 0.034 - 0.028 * (x / (bw * 0.5)) ** 2, 0.048);
  }
  // Roof antenna (shark fin on modern cars, whip on SUV/police)
  if (o.boxy || o.police) {
    b.bar([0.28, roof, zR0 + 0.25], [0.28, roof + 0.32, zR0 + 0.02], 0.006, BLACK, PLASTIC, { seg: 4, noWear: true });
  } else {
    b.slab([[zR0 + 0.16, roof + 0.01], [zR0 + 0.34, roof + 0.01], [zR0 + 0.19, roof + 0.085]], 0.055, roofColor, paintFin, { bevel: 0.012, salt: 0, snow: 0.7 });
  }
  // Exhaust tip tucked beneath rear bumper
  b.exhaust(-h * 0.56, clear + 0.055, -L / 2 + 0.06, 0.038, 0.22, !!o.dualExhaust);
}

function modernFrontRear(b, o) {
  const { L, W, hood, clear } = o, h = W / 2, z = L / 2;
  const paintFin = o.paintFin ?? PAINT;
  // Sculpted front bumper with dark lower air dam + chin splitter + fog lamp pods
  b.box(W * 0.88, 0.24, 0.18, 0, clear + 0.19, z - 0.075, o.bumper ?? o.color, paintFin, { r: 0.065, seg: 1, salt: 1.0, snow: 0.2 });
  b.box(W * 0.72, 0.09, 0.08, 0, clear + 0.10, z - 0.015, BLACK, TRIM, { r: 0, seg: 0, salt: 1.0, snow: 0 });
  for (let i = -1; i <= 1; i++) {
    b.box(W * 0.56, 0.014, 0.02, 0, clear + 0.10 + i * 0.025, z + 0.024, CHARCOAL, PLASTIC, { r: 0, seg: 0, noWear: true });
  }
  const gy = hood - 0.25, gw = o.gw ?? W * 0.44;
  b.box(gw + 0.04, 0.185, 0.08, 0, gy, z - 0.045, CHR, CHROME, { r: 0, seg: 0, noWear: true });
  b.box(gw, 0.155, 0.085, 0, gy, z - 0.036, BLACK, GLOSS, { r: 0, seg: 0, noWear: true });
  for (let i = -1; i <= 1; i++) {
    b.box(gw * 0.94, 0.016, 0.022, 0, gy + i * 0.042, z + 0.01, CHR, CHROME, { r: 0, seg: 0, noWear: true });
  }
  for (const s of [-1, 1]) {
    b.modernHeadlamp(s, s * (h * 0.58), hood - 0.225, z - 0.038, 0.30, 0.135, s * 0.22);
    b.box(0.15, 0.09, 0.06, s * (h * 0.62), clear + 0.135, z - 0.01, BLACK, TRIM, { r: 0, ry: s * 0.26, seg: 0, noWear: true });
    b.lamp(HEAD, 0xdce8ff, s * (h * 0.62), clear + 0.135, z + 0.02, { r: 0.034, seg: 7, h: 4 });
  }
  b.box(W * 0.90, 0.24, 0.18, 0, clear + 0.20, -z + 0.07, o.bumper ?? o.color, paintFin, { r: 0.065, seg: 1, salt: 1.0, snow: 0.18 });
  b.box(W * 0.68, 0.08, 0.06, 0, clear + 0.11, -z - 0.008, BLACK, TRIM, { r: 0, seg: 0, salt: 1.0, snow: 0 });
  for (const s of [-1, 1]) {
    b.box(0.12, 0.022, 0.018, s * (h * 0.64), clear + 0.17, -z - 0.025, 0x9e1a1a, GLOSS, { r: 0, seg: 0, noWear: true });
  }
}

export function hatch(b, c, seed) {
  const o = {
    L: 3.7, W: 1.66, wr: 0.31, fz: 1.2, rz: -1.2,
    belt: 0.98, roof: 1.56, hood: 0.90, boot: 0.98,
    zA: 0.78, zR1: 0.22, zR0: -1.44, zC: -1.72,
    color: c, bz: -0.34, clear: 0.20, bootSnowW: 0.92,
    driverX: -0.36, chromeBelt: false, cPillar: 0.19,
  };
  carShell(b, o);
  modernFrontRear(b, o);
  // Subtle rear roof spoiler lip
  b.box(1.12, 0.048, 0.16, 0, 1.515, -1.53, c, PAINT, { r: 0.018, seg: 1, snow: 0.8 });
  // Rear wiper on hatch glass
  b.bar([0.0, 1.03, -1.73], [-0.26, 1.15, -1.68], 0.008, BLACK, RUBBER, { seg: 4, noWear: true });
  for (const s of [-1, 1]) b.modernTaillamp(s, s * 0.63, 0.83, -1.845, 0.22, 0.18, -s * 0.14);
  plateBoth(b, seed, false, 1.872, 0.38, -1.872, 0.62, 0.38);
  b.art('slogan', 0.76, 0.13, (g, w, h) => {
    text(g, ['ઠંડી ભલે, ચા ગરમ', 'બરફમાં પણ બરોડા', 'ધીરે, બરફ છે', 'સેવ ઉસળ પાવર'][seed % 4], w / 2, h / 2, h * 0.7, '#eceae2', { stroke: '#7c1a1a', max: w * 0.95 });
  }, 0, 0.82, -1.862, { ry: Math.PI });
  return { wheels: [o.fz, o.rz, o.wr, 0.19, 'hubcap', 0.71] };
}

export function sedan(b, c, seed) {
  const o = {
    L: 4.45, W: 1.76, wr: 0.32, fz: 1.4, rz: -1.25,
    belt: 0.96, roof: 1.51, hood: 0.88, boot: 0.98,
    zA: 0.84, zR1: 0.16, zR0: -0.92, zC: -1.48,
    color: c, clear: 0.19, chromeHandles: true, chromeBelt: true,
    bootSnowW: 1.18, driverX: -0.38, dualExhaust: true, tumble: 0.22,
  };
  carShell(b, o);
  modernFrontRear(b, o);
  for (const s of [-1, 1]) b.modernTaillamp(s, s * 0.62, 0.80, -2.22, 0.30, 0.13, -s * 0.12);
  // Chrome boot lid trim bar
  b.box(0.86, 0.028, 0.025, 0, 0.92, -2.238, CHR, CHROME, { r: 0.01, seg: 1, noWear: true });
  plateBoth(b, seed, false, 2.255, 0.38, -2.248, 0.72, 0.42);
  return { wheels: [o.fz, o.rz, o.wr, 0.205, 'alloy', 0.76] };
}

export function suv(b, c, seed) {
  // Rugged classic boxy Indian rural 4x4 (upright cabin, flat proud bonnet, flared fenders, spare tyre, luggage rack)
  const h = 0.90, wr = 0.41, fz = 1.32, rz = -1.22;
  const o = {
    L: 4.18, W: 1.80, wr, fz, rz,
    belt: 1.28, roof: 1.98, hood: 1.20, boot: 1.28,
    zA: 0.62, zR1: 0.44, zR0: -1.86, zC: -1.94,
    color: c, roofColor: 0xded9cb, pillar: c,
    clear: 0.38, rt: 0.065, tumble: 0.12, bz: -0.58,
    cPillar: 0.10, dPillar: true, boxy: true, noHoodCrease: true,
    topProfile: [
      [-2.09, 1.24], [-1.96, 1.28], [-1.94, 1.28], [0.62, 1.28],
      [0.72, 1.24], [1.96, 1.20], [2.09, 1.13],
    ],
    paintFin: PAINT_SOLID, flankSwell: 0.012, shoulder: 0.01,
    flareOut: 0.055, wellDepth: 0.40, lipThick: 0.052, lipColor: BLACK, lipFin: TRIM,
    driverX: -0.40, bootSnowW: 0.9, saltHeight: 0.56, rustLevel: 0.12,
  };
  b.setWear({ saltBase: 0.34, saltHeight: 0.56, saltAmount: 0.80, rustLevel: 0.12, snowLevel: 0.40 });
  carShell(b, o);

  // Subtle hood louvers & latches sitting cleanly on top of the flush boxy bonnet
  for (let i = 0; i < 4; i++) b.box(0.42, 0.014, 0.036, 0, 1.265, 0.92 + i * 0.08, BLACK, TRIM, { r: 0, seg: 0, noWear: true });
  for (const s of [-1, 1]) {
    b.box(0.032, 0.055, 0.075, s * 0.67, 1.18, 1.92, BLACK, RUBBER, { r: 0, seg: 0, noWear: true });
    // Rugged side footstep running boards
    b.box(0.22, 0.045, 1.46, s * (h - 0.02), 0.42, 0.05, CHARCOAL, STEEL, { r: 0.018, seg: 1, salt: 1.0, snow: 0.25 });
    // Classic round sealed-beam headlamps in dark bezel + amber parkers
    b.headlamp(s * 0.56, 1.01, 2.09, 0.105, { shell: BLACK });
    b.lamp(s > 0 ? INDL : INDR, 0xff9210, s * 0.63, 0.83, 2.085, { box: [0.13, 0.06, 0.045], seg: 1 });
  }
  // Classic 7-slot vertical rugged grille
  b.box(0.68, 0.36, 0.06, 0, 0.96, 2.06, BLACK, TRIM, { r: 0.02, seg: 1, noWear: true });
  for (let i = -3; i <= 3; i++) {
    b.box(0.038, 0.30, 0.038, i * 0.088, 0.96, 2.09, c, PAINT_SOLID, { r: 0.01, seg: 1, salt: 0.55 });
  }
  // Heavy steel front & rear bumpers with tow hooks
  b.box(1.82, 0.16, 0.20, 0, 0.56, 2.10, DARK, STEEL, { r: 0.045, seg: 2, salt: 1.0, snow: 0.25 });
  b.box(1.78, 0.16, 0.17, 0, 0.56, -2.09, DARK, STEEL, { r: 0.045, seg: 2, salt: 1.0, snow: 0.25 });
  for (const s of [-1, 1]) b.torus(0.042, 0.012, s * 0.52, 0.49, 2.21, CHR, STEEL, { seg: 8, rseg: 4, noWear: true });
  // Tubular chrome bull bar
  b.tube([[-0.60, 0.54, 2.16], [-0.58, 0.99, 2.22], [0, 1.07, 2.24], [0.58, 0.99, 2.22], [0.60, 0.54, 2.16]], 0.026, CHR, CHROME, { n: 14, seg: 6, noWear: true });

  // Spare tyre mounted on rear tailgate with steel hub
  b.torus(0.28, 0.095, 0.34, 1.08, -2.18, BLACK, RUBBER, { seg: 20, rseg: 7, salt: 0.55, snow: 0.15 });
  b.cyl(0.20, 0.20, 0.10, 0.34, 1.08, -2.17, STEELC, BRUSHED, { axis: 'z', seg: 14, noWear: true });
  b.cyl(0.07, 0.07, 0.13, 0.34, 1.08, -2.17, CHARCOAL, STEEL, { axis: 'z', seg: 10, noWear: true });
  lampsTail(b, 0.72, 0.97, -2.095, 0.12, 0.135);

  // Heavy steel roof rack with canvas duffel bags & snow
  for (const s of [-1, 1]) {
    b.bar([s * 0.68, 2.09, -1.78], [s * 0.68, 2.09, 0.28], 0.02, BLACK, STEEL, { seg: 5, noWear: true });
    for (const z of [-1.72, -0.75, 0.22]) b.bar([s * 0.68, 1.96, z], [s * 0.68, 2.09, z], 0.017, BLACK, STEEL, { seg: 4, noWear: true });
  }
  for (const z of [-1.72, -0.75, 0.22]) b.bar([-0.68, 2.09, z], [0.68, 2.09, z], 0.016, BLACK, STEEL, { seg: 4, noWear: true });
  b.box(0.62, 0.24, 0.54, -0.22, 2.22, -1.25, 0x6b472c, CLOTH, { r: 0.07, seg: 2, snow: 0.9 });
  b.box(0.48, 0.19, 0.44, 0.32, 2.19, -0.75, 0x2d4e6b, CLOTH, { r: 0.06, seg: 2, snow: 0.9 });
  b.snow(-0.22, -1.25, 0.54, 0.46, () => 2.34, 0.055);
  b.snow(0.32, -0.75, 0.42, 0.36, () => 2.285, 0.045);

  // Matching side door folk-art lotus emblem on BOTH sides + rear Gujarati slogan
  const doorArt = (g, w, hh) => {
    lotus(g, w / 2, hh * 0.58, hh * 0.44);
    text(g, 'જય બરોડા', w / 2, hh * 0.84, hh * 0.24, '#f0ece0', { stroke: '#631a1a', max: w * 0.92 });
  };
  b.sides('door', 0.58, 0.34, doorArt, h + 0.025, 0.98, 0.08, { ppm: 360 });
  b.art('rear', 0.66, 0.30, (g, w, hh) => {
    text(g, 'ગામ મારું,', w / 2, hh * 0.3, hh * 0.4, '#e0c050', { stroke: '#3a1414', max: w * 0.94 });
    text(g, 'ગાડી મારી', w / 2, hh * 0.72, hh * 0.4, '#f0ece0', { stroke: '#3a1414', max: w * 0.94 });
  }, -0.32, 1.05, -2.10, { ry: Math.PI });
  plateBoth(b, seed, false, 2.21, 0.56, -2.18, 0.56, 0.38);
  return { wheels: [fz, rz, wr, 0.27, 'steel', 0.76] };
}

export function police(b, c, seed) {
  // Regina Police interceptor SUV (LHD: driver.x = +0.45!)
  const white = 0xdde0e4, navy = 0x162238;
  const o = {
    L: 4.9, W: 1.98, wr: 0.39, fz: 1.55, rz: -1.4,
    belt: 1.18, roof: 1.84, hood: 1.10, boot: 1.24,
    zA: 0.92, zR1: 0.32, zR0: -2.06, zC: -2.30,
    color: white, roofColor: white, pillar: navy, pillarFin: PAINT_SOLID,
    clear: 0.28, bz: -0.42, bootSnowW: 1.18, gw: 0.88,
    paintFin: PAINT_SOLID, bumper: navy, dPillar: true, cPillar: 0.16,
    driverX: 0.45, dualExhaust: true, tumble: 0.19, noRubStrip: true,
    cutsZ: [-1.14, 0.80],
    paint: (x, y, z) => (z > 0.80 || z < -1.14 ? navy : white),
  };
  carShell(b, o);
  modernFrontRear(b, o);
  // Subtle roof rails
  for (const s of [-1, 1]) b.bar([s * 0.72, 1.875, -1.96], [s * 0.72, 1.875, 0.22], 0.022, BLACK, TRIM, { seg: 5, noWear: true });

  // Heavy police push bumper
  for (const s of [-1, 1]) {
    b.bar([s * 0.42, 0.48, 2.52], [s * 0.42, 1.02, 2.55], 0.036, BLACK, STEEL, { seg: 6, noWear: true });
    b.box(0.06, 0.56, 0.12, s * 0.42, 0.75, 2.49, BLACK, RUBBER, { r: 0.015, seg: 1, noWear: true });
  }
  for (const y of [0.68, 0.96]) b.bar([-0.56, y, 2.55], [0.56, y, 2.55], 0.028, BLACK, STEEL, { seg: 6, noWear: true });

  // Sleek low-profile LED police light bar
  b.box(1.34, 0.055, 0.30, 0, 1.91, -0.18, BLACK, GLOSS, { r: 0, seg: 0, noWear: true });
  for (const s of [-1, 1]) b.box(0.05, 0.09, 0.24, s * 0.48, 1.86, -0.18, BLACK, STEEL, { r: 0, seg: 0, noWear: true });
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      b.lamp(s > 0 ? BEACA : BEACB, s > 0 ? 0xd91418 : 0x1044ff, s * (0.14 + i * 0.195), 1.975, -0.18, { box: [0.175, 0.088, 0.26], seg: 0 });
    }
  }
  b.box(0.08, 0.09, 0.27, 0, 1.97, -0.18, ALUM, REFLECTOR, { r: 0, seg: 0, noWear: true });
  // A-pillar mounted spotlight on driver side (+X = LHD)
  b.cyl(0.068, 0.062, 0.11, 0.94, 1.32, 0.84, BLACK, GLOSS, { axis: 'z', seg: 12, noWear: true });
  b.lamp(HEAD, 0xf2f6ff, 0.94, 1.32, 0.90, { r: 0.055, seg: 8, h: 4 });

  // Wrap-around rear taillights & subtle spoiler
  for (const s of [-1, 1]) b.modernTaillamp(s, s * 0.72, 1.0, -2.445, 0.28, 0.15, -s * 0.14);
  b.box(1.38, 0.055, 0.18, 0, 1.815, -2.18, navy, PAINT_SOLID, { r: 0.018, seg: 1, snow: 0.8 });

  // Crisp flush door decals (no thick floating box slabs!)
  const door = (g, w, h) => {
    fill(g, '#162238', 0, h * 0.78, w, h * 0.11);
    fill(g, '#b89428', 0, h * 0.89, w, h * 0.06);
    text(g, 'રેજાઈના પોલીસ', w / 2, h * 0.34, h * 0.36, '#162238', { max: w * 0.94 });
    text(g, 'CALM · WARM · HONEST', w / 2, h * 0.65, h * 0.14, '#7d2020', { w: 700, max: w * 0.9 });
  };
  b.sides('door', 1.62, 0.50, door, 1.018, 0.79, -0.08, { ppm: 260 });
  b.art('rear', 1.12, 0.20, (g, w, h) => {
    text(g, 'રેજાઈના પોલીસ', w / 2, h / 2, h * 0.74, '#f0f2f4', { max: w * 0.95 });
  }, 0, 1.13, -2.458, { ry: Math.PI });
  b.art('unit', 0.30, 0.09, (g, w, h) => {
    fill(g, '#162238', 0, 0, w, h);
    text(g, '૧૧૨', w / 2, h / 2, h * 0.8, '#e8e8e4');
  }, 0.55, 0.74, -2.458, { ry: Math.PI });
  plateBoth(b, seed, false, 2.58, 0.48, -2.47, 0.70, 0.42);
  return { wheels: [o.fz, o.rz, o.wr, 0.26, 'steel', 0.84] };
}
