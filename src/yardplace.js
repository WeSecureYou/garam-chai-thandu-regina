// Front yards and side yards. Each house gets its own mix; a lot keeps its driveway and front walk open.
import { hash, TILE } from './world.js';

const P = (L, h) => L[Math.floor(h * L.length) % L.length];

export function* yards(G, { x0, z0, d, place, carAt }) {
  const { put } = place; let step = 0;
  if (!d) return;
  for (const b of d.b) {
    if (b.k !== 0) continue;
    if (++step % 2 === 0) yield;
    const p = b.p, n = p.length / 2, f = b.f, j = (f + 1) % n;
    const ax = p[f * 2], az = p[f * 2 + 1], ex = p[j * 2] - ax, ez = p[j * 2 + 1] - az, le = Math.hypot(ex, ez);
    if (le < 3) continue;
    const ux = ex / le, uz = ez / le;
    let nx = uz, nz = -ux;
    if (G.walls.inside(G.M, ax + ex / 2 + nx * .5, az + ez / 2 + nz * .5)) { nx = -nx; nz = -nz; }
    const out = Math.atan2(nx, nz), along = out + Math.PI / 2, at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
    const r = hash(b.x, b.z), r2 = hash(b.z, b.x, 3), h = k => hash(b.x, b.z, 60 + k);
    // the same driveway the house pass lays down
    const drive = r2 < .72 && le > 6 ? (r < .5 ? .2 : .8) * le : -99;
    const door = le / 2, busy = (t, half) => Math.abs(t - drive) < 1.75 + half || Math.abs(t - door) < .75 + half;

    // how far the sidewalk is
    const [mx, mz] = at(door, 7), rn = G.roads.near(mx, mz, e => e.c <= 3);
    const D = rn ? (rn.x - (ax + ex / 2)) * nx + (rn.z - (az + ez / 2)) * nz - rn.e.w / 2 : 0;
    const front = D > 5 && D < 24 ? D - 3.15 : 0;

    // ---- along the walls
    // the two carts, out by the drive or the corner
    if (h(24) < .6) { const t = drive > -99 ? drive + (drive < door ? 2.15 : -2.15) : le - .9; if (put('trash', ...at(t, .5), out + (h(25) - .5) * .3, .32, { hit: .3 })) put('recycle', ...at(t + .78, .52 + h(26) * .2), out + (h(27) - .5) * .4, .32, { hit: .3 }); }
    if (h(1) < .42) put('shovel', ...at(door + 1.15, .03), out, .3, { free: true });
    if (h(2) < .14) put('bikeLean', ...at(door - 1.9, .32), along + (h(3) - .5) * .2, .7, { road: .5 });
    for (let w = 0; w < n; w++) {
      if (w === f) continue;
      const v = (w + 1) % n, sx = p[w * 2], sz = p[w * 2 + 1], fx = p[v * 2] - sx, fz = p[v * 2 + 1] - sz, l = Math.hypot(fx, fz);
      if (l < 3.2) continue;
      let qx = fz / l, qz = -fx / l;
      if (G.walls.inside(G.M, sx + fx / 2 + qx * .5, sz + fz / 2 + qz * .5)) { qx = -qx; qz = -qz; }
      const g = hash(b.x + w * 13, b.z, 71), yaw = Math.atan2(qx, qz), t = .3 + hash(w, b.x, 72) * .4;
      const X = sx + fx * t, Z = sz + fz * t;
      if (g < .1) put('woodPile', X + qx * .02, Z + qz * .02, yaw, .8, { free: true });
      else if (g < .26) put('dish', X, Z, yaw, .2, { free: true });
      else if (g < .33) put('acUnit', X, Z, yaw, .5, { free: true });
      else if (g < .4) put('crates', X + qx * .4, Z + qz * .4, yaw, .45);
    }
    // ---- the block heater lead out to a car in the drive
    if (drive > -99) {
      const [cx, cz] = at(drive, 3.1);
      if (carAt(cx, cz, 2.5) && h(4) < .7) put('heater', ...at(drive + 1.55, .1), out - .03, .2, { free: true });
      else if (h(5) < .14) put('blower', ...at(drive - 1.1, 1.0), out + (h(6) - .5), .5);
    }
    if (!front) continue;

    // ---- the front line: one kind of fence per house, broken for the walk and the drive
    const block = hash(Math.floor(b.x / 90), Math.floor(b.z / 90), 73), style = (r * 7 + block * 3) % 1;
    const kind = style < .2 ? P(['picket', 'picket', 'picketB'], h(7)) : style < .34 ? 'chain' : style < .52 ? 'hedge' : null;
    if (kind) for (let t = door - 1.95; t > -3.4; t -= kind === 'hedge' ? 1.7 : 2.4) bay(t);
    if (kind) for (let t = door + 1.95; t < le + 3.4; t += kind === 'hedge' ? 1.7 : 2.4) bay(t);
    function bay(t) {
      const half = kind === 'hedge' ? .85 : 1.2;
      if (busy(t, half - .25)) return;
      const ids = kind === 'hedge' ? ['hedgeW', 'hedgeG'] : [kind];
      const [x, z] = at(t, front);
      if (!put(ids[0], x, z, out, half - .15, { road: .4 })) return;
      if (ids[1]) put(ids[1], x, z, out, half, { free: true });
      for (const u of [-.7, 0, .7]) place.post(G.props?.post?.(x + ux * u * half, z + uz * u * half, .22));
    }
    // board fences down the side of some lots
    if (h(8) < .4) {
      const t = h(9) < .5 ? -2.7 : le + 2.7;
      if (!busy(t, 0)) for (let o = -1.2; o > -b.r * 1.7; o -= 2.45) { const [x, z] = at(t, o); if (put('boards', x, z, along, .9, { road: 1 })) for (const u of [-.7, 0, .7]) place.post(G.props?.post?.(x + nx * u, z + nz * u, .22)); }
    }
    if (!kind && h(10) < .5) put('stakes', ...at(h(11) < .5 ? .5 : le - .5, front + .1), out + (h(12) - .5) * .2, .1, { road: .2 });
    // garden lights up the walk
    if (h(13) < .28) for (let o = 1.2; o < front - .6; o += 1.6) { put('gardenLight', ...at(door - .85, o), o, .08); put('gardenLight', ...at(door + .85, o + .5), o, .08); }
    // what is out on the lawn: in groups, away from the walk
    const side = h(14) < .5 ? -1 : 1, lawn = (k, o) => at(door + side * (1.9 + hash(b.x, k, 74) * Math.max(.5, le / 2 - 1.2)), Math.max(1.3, Math.min(front - 1, o)));
    if (h(15) < .16) put('snowman', ...lawn(1, 2 + h(16) * 2), out + (h(17) - .5), .45);
    if (h(18) < .2) put('sled', ...lawn(2, 1.5 + h(19) * 2), h(20) * 6.28, .65);
    if (h(21) < .14) put('trike', ...lawn(3, 2.2), h(22) * 6.28, .35);
    if (h(23) < .1) put('pool', ...lawn(4, 2.6), 0, .75);
    if (h(24) < .22) { const [x, z] = lawn(5, 1.6); if (put('lawnChair', x, z, out + side * .4, .45)) put('lawnChair', x + ux * side * .95, z + uz * side * .95, out - side * .2, .45); }
    // the block's mailbox
    if (h(25) < .045) { const [x, z] = at(-1.4, front - .2); if (put('mailbank', x, z, out, .85, { road: .4 })) place.post(G.props?.post?.(x, z, .6)); }
  }
}
