// Winter street dressing for shop and downtown streets: our own bevelled models (painted metal, wood,
// plastic, snow), one shared material and one batched draw for every kind, only what is near the player.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bareCaps } from './season.js';
import { hash } from './world.js';

const SNOW = '#eef3fa'; // the value bareCaps knows: it goes bare when no snow is lying
// surfaces: roughness, metalness, glow
const PAINT = [.42, .35, 0], STEEL = [.38, .8, 0], IRON = [.55, .65, 0], WOOD = [.7, 0, 0], PLASTIC = [.5, .02, 0], STONE = [.88, 0, 0], SNOWY = [.72, 0, 0], GLASS = [.1, .6, 0], LEAF = [.75, 0, 0], LAMP = [.4, 0, 1];
const V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3();

// one finished part: position, normal, colour, surface
function paint(g, col, surf) {
  const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  const c = new THREE.Color(col), N = n.attributes.position.count, a = new Float32Array(N * 3), b = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { a.set([c.r, c.g, c.b], i * 3); b.set(surf, i * 3); }
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.setAttribute('surf', new THREE.BufferAttribute(b, 3));
  return n;
}
const place = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
// a box with softened edges
const bx = (w, h, d, x, y, z, col, surf = PAINT, rx, ry, rz) => {
  const r = Math.min(w, h, d) * .5, small = Math.max(w, h, d) < .09;
  return paint(place(small ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(.018, r * .8)), x, y, z, rx, ry, rz), col, surf);
};
const cy = (rt, rb, h, x, y, z, col, surf = PAINT, seg = 12, rx, ry, rz) => paint(place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, rx, ry, rz), col, surf);
// a turned shape from [radius, height] pairs
const lathe = (pts, x, z, col, surf = PAINT, seg = 14) => paint(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg).translate(x, 0, z), col, surf);
const tube = (pts, r, col, surf = STEEL, seg = 16, sides = 6) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .2), seg, r, sides), col, surf);
const ring = (R, r, x, y, z, col, surf, ry = 0, rx = 0) => paint(place(new THREE.TorusGeometry(R, r, 6, 20), x, y, z, rx, ry), col, surf);
// settled snow: a lumpy half-ellipsoid, w by d, h tall, sitting on y
function snow(w, h, d, x, y, z, ry = 0, seed = 1) {
  const g = new THREE.SphereGeometry(.5, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), up = p.getY(i) * 2, k = 1 + .09 * Math.sin(a * 3 + seed) + .06 * Math.sin(a * 7 + seed * 3);
    // squarer than an ellipse, so it follows a lid
    const sq = v => Math.sign(v) * Math.pow(Math.abs(v * 2), .72) / 2;
    p.setXYZ(i, sq(p.getX(i)) * w * k, Math.pow(Math.max(0, up), .6) * h * (1 + .18 * Math.sin(a * 2 + seed * 2) * (1 - up)), sq(p.getZ(i)) * d * k);
  }
  g.computeVertexNormals();
  return paint(place(g, x, y, z, 0, ry), SNOW, SNOWY);
}
// flat needles and leaves fanned from a point
function sprigs(n, x, y, z, len, col, seed, up = .5) {
  const P = [];
  for (let i = 0; i < n; i++) {
    const a = hash(seed, i, 3) * Math.PI * 2, e = up * hash(i, seed, 4) * 1.6 - .25, l = len * (.55 + hash(seed * 7, i) * .6);
    const d = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), side = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(l * .16);
    const m = d.clone().multiplyScalar(l * .55), t = d.clone().multiplyScalar(l);
    const v = [[0, 0, 0], [m.x + side.x, m.y, m.z + side.z], [t.x, t.y - l * .12, t.z], [m.x - side.x, m.y, m.z - side.z]].map(q => [q[0] + x, q[1] + y, q[2] + z]);
    for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) P.push(...v[k]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return paint(g, col, LEAF);
}
const bulb = (x, y, z, col = '#ffc877') => paint(new THREE.OctahedronGeometry(.022).translate(x, y, z), col, LAMP);
const join = list => { const g = mergeGeometries(list, false); list.forEach(a => a.dispose()); g.computeBoundingSphere(); return g; };

// ---- the pieces. Front is +z, standing on y = 0.
function hydrant() {
  const red = '#a3271d', cap = '#c8a02c';
  return [
    lathe([[.2, 0], [.2, .05], [.15, .07], [.13, .1], [.13, .46], [.165, .49], [.165, .54], [.14, .56]], 0, 0, red),
    lathe([[.14, .56], [.135, .61], [.1, .68], [.045, .71], [0, .715]], 0, 0, cap), cy(.035, .035, .05, 0, .735, 0, cap, PAINT, 5),
    ...[-1, 1].flatMap(s => [cy(.06, .06, .09, s * .15, .36, 0, red, PAINT, 10, 0, 0, Math.PI / 2), cy(.07, .07, .035, s * .2, .36, 0, cap, PAINT, 6, 0, 0, Math.PI / 2)]),
    cy(.085, .085, .09, 0, .33, .15, red, PAINT, 12, Math.PI / 2), cy(.095, .095, .04, 0, .33, .2, cap, PAINT, 8, Math.PI / 2),
    ...[0, 1, 2, 3, 4, 5].map(i => cy(.014, .014, .025, Math.cos(i) * .175, .06, Math.sin(i) * .175, '#3a3a3a', IRON, 5)),
    snow(.3, .12, .3, 0, .68, 0, 0, 3), snow(.62, .1, .62, 0, 0, 0, 1, 5),
    // the tall marker ploughs steer by
    cy(.008, .008, 1.5, -.11, 1.2, -.08, '#c9c3b6', STEEL, 5), cy(.016, .016, .2, -.11, 1.98, -.08, '#d9531e', PLASTIC, 6),
  ];
}
function meter() {
  const body = '#4a5157';
  return [
    cy(.038, .044, 1.08, 0, .54, 0, '#8d949a', STEEL, 10), cy(.08, .09, .05, 0, .025, 0, '#55595c', IRON, 10),
    bx(.2, .27, .14, 0, 1.22, 0, body), cy(.1, .1, .14, 0, 1.355, 0, body, PAINT, 16, Math.PI / 2),
    bx(.14, .09, .01, 0, 1.34, .072, '#10161c', GLASS), bx(.09, .06, .012, 0, 1.2, .072, '#c9ccc8', PLASTIC), bx(.025, .04, .02, .05, 1.13, .072, '#1b1b1b', IRON), bx(.1, .014, .012, -.02, 1.12, .072, '#2f7d4a', PLASTIC),
    snow(.21, .08, .17, 0, 1.44, 0, 0, 2),
  ];
}
function newsboxes() {
  return ['#1f4f86', '#b8862a', '#2d5b42'].flatMap((col, i) => {
    const x = (i - 1) * .56, ry = (hash(i, 9) - .5) * .12, h = .98 + (i % 2) * .1;
    const at = (w, hh, d, dx, y, dz, c, s) => bx(w, hh, d, x + dx, y, dz, c, s, 0, ry);
    return [
      at(.46, .62, .4, 0, h - .31, 0, col, PAINT), ...[-.17, .17].map(dx => at(.05, h - .62, .34, dx, (h - .62) / 2, 0, '#2a2d30', IRON)), at(.44, .04, .36, 0, .02, 0, '#2a2d30', IRON),
      at(.34, .3, .012, 0, h - .2, .2, '#cfcabc', PLASTIC), at(.28, .045, .006, 0, h - .09, .207, '#22252a', PLASTIC), ...[0, 1, 2].map(k => at(.12, .014, .006, -.075, h - .17 - k * .05, .207, '#6d6b66', PLASTIC)), at(.12, .13, .006, .075, h - .22, .207, '#7b8893', PLASTIC),
      at(.36, .025, .03, 0, h - .39, .215, '#c3c7ca', STEEL), at(.07, .07, .014, .14, h - .5, .2, '#b9bdc0', STEEL),
      snow(.5, .09 + i * .015, .44, x, h, 0, ry, i * 2),
    ];
  });
}
function bin() {
  const iron = '#2c3a33', L = [];
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; L.push(bx(.045, .76, .016, Math.sin(a) * .29, .48, Math.cos(a) * .29, iron, PAINT, 0, a)); }
  return [
    ...L, cy(.25, .24, .72, 0, .47, 0, '#14171a', PLASTIC, 16), ring(.29, .022, 0, .12, 0, iron, PAINT, 0, Math.PI / 2), ring(.295, .03, 0, .87, 0, iron, PAINT, 0, Math.PI / 2),
    lathe([[.32, .9], [.3, .94], [.24, 1.0], [.13, 1.04], [.12, 1.01], [.1, .98]], 0, 0, iron), cy(.33, .34, .06, 0, .05, 0, iron, IRON, 16),
    bx(.16, .2, .012, 0, .5, .305, '#d8d5cb', PLASTIC), snow(.34, .09, .34, -.1, .97, -.08, 0, 4), snow(.8, .1, .8, 0, 0, 0, 2, 7),
  ];
}
function bench() {
  const wood = '#7b4f2c', iron = '#23272a', L = [];
  for (let i = 0; i < 4; i++) L.push(bx(1.8, .035, .09, 0, .45 + i * .002, -.15 + i * .112, i % 2 ? wood : '#6e4526', WOOD));
  for (let i = 0; i < 3; i++) L.push(bx(1.8, .09, .032, 0, .6 + i * .13, -.23 - i * .035, i % 2 ? '#6e4526' : wood, WOOD, -.22));
  for (const x of [-.82, 0, .82]) L.push(
    tube([[x, 0, .22], [x, .22, .17], [x, .42, .22]], .026, iron, IRON, 6), tube([[x, 0, -.3], [x, .42, -.19], [x, .95, -.33]], .028, iron, IRON, 10), bx(.05, .04, .5, x, .415, 0, iron, IRON),
    ...(x ? [tube([[x, .42, .2], [x, .66, .2], [x, .67, -.02], [x, .66, -.24]], .024, iron, IRON, 10)] : []));
  L.push(snow(1.72, .09, .36, 0, .47, .02, 0, 6), snow(1.8, .06, .08, 0, .92, -.31, 0, 2));
  return L;
}
function bollard() {
  return [
    lathe([[.11, 0], [.11, .04], [.075, .08], [.068, .8], [.085, .83], [.085, .88], [.06, .93], [0, .945]], 0, 0, '#22272b', IRON, 12),
    cy(.07, .07, .07, 0, .72, 0, '#c9cdd1', [.25, .7, 0], 12), snow(.17, .09, .17, 0, .91, 0, 0, 1),
  ];
}
function bikeRack() {
  const L = [bx(1.9, .03, .06, 0, .02, 0, '#777d82', STEEL)];
  for (const x of [-.65, 0, .65]) L.push(tube([[x - .2, 0, 0], [x - .2, .66, 0], [x - .13, .8, 0], [x + .13, .8, 0], [x + .2, .66, 0], [x + .2, 0, 0]], .026, '#9aa1a7', STEEL, 20), snow(.34, .07, .09, x, .815, 0, 0, x * 3 + 3));
  // one bicycle left out all winter
  const z = .2, f = '#8c2f24', t = (a, b, c = f, r = .019) => tube([a, b], r, c, PAINT, 2, 6);
  const rear = [-.52, .33, z], front = [.55, .33, z], bb = [-.06, .3, z], seat = [-.2, .8, z], head = [.36, .78, z];
  for (const w of [rear, front]) { L.push(ring(.31, .022, w[0], w[1], w[2], '#17181a', PLASTIC), ring(.285, .008, w[0], w[1], w[2], '#aeb4b9', STEEL)); for (let i = 0; i < 6; i++) L.push(bx(.56, .006, .006, w[0], w[1], w[2], '#aeb4b9', STEEL, 0, 0, i * Math.PI / 6)); }
  L.push(t(bb, seat), t(bb, head), t([-.17, .72, z], head), t(bb, rear, f, .013), t([-.17, .72, z], rear, f, .013), t(head, front, '#5d6064', .014), t(head, [.33, .93, z], '#5d6064', .014),
    bx(.05, .03, .42, .33, .94, z, '#1c1c1c', PLASTIC), bx(.24, .05, .09, -.22, .84, z, '#1a1a1a', PLASTIC), snow(.25, .07, .11, -.22, .86, z, 0, 8), ring(.085, .012, bb[0], bb[1], bb[2] + .02, '#777d82', STEEL));
  return L;
}
function mailbox() {
  const col = '#8e2620';
  const L = [
    ...[-.2, .2].flatMap(x => [-.15, .15].map(z => bx(.05, .2, .05, x, .1, z, '#27292b', IRON))),
    bx(.56, .8, .46, 0, .58, 0, col), paint(place(new THREE.CylinderGeometry(.23, .23, .56, 18, 1, false, 0, Math.PI), 0, .97, 0, 0, 0, Math.PI / 2), col, PAINT),
    bx(.4, .035, .04, 0, 1.03, .235, '#1b1b1d', IRON), bx(.44, .05, .06, 0, 1.075, .225, col), bx(.36, .22, .012, 0, .72, .232, '#e8e4d8', PLASTIC),
    bx(.26, .025, .006, 0, .77, .24, '#2a2d31', PLASTIC), bx(.2, .014, .006, -.03, .72, .24, '#6d6b66', PLASTIC), bx(.23, .014, .006, -.015, .68, .24, '#6d6b66', PLASTIC), bx(.5, .06, .012, 0, .3, .232, '#d9d5c9', PLASTIC),
    snow(.62, .12, .5, 0, 1.17, 0, 0, 5),
  ];
  for (const g of L) g.scale(.85, .85, .85);
  return L;
}
function sandwich(cup) {
  const wood = '#8a5a30', L = [];
  for (const s of [-1, 1]) {
    const tilt = -s * .2, at = (w, h, d, x, y, c, sf, out = 0) => { const dy = y - .5, zz = s * .17 + (-s * Math.sin(.2) * dy) + s * out; return bx(w, h, d, x, .5 + dy * Math.cos(.2), zz, c, sf, tilt); };
    L.push(...[-.3, .3].map(x => at(.045, 1, .035, x, .5, wood, WOOD)), at(.64, .05, .04, 0, .98, wood, WOOD), at(.64, .05, .04, 0, .27, wood, WOOD), at(.57, .68, .015, 0, .62, '#1d2523', [.82, 0, 0]));
    const ch = (w, h, x, y) => at(w, h, .006, x, y, '#e8e6dc', [.9, 0, 0], .012);
    L.push(ch(.36, .035, 0, .88), ch(.28, .018, 0, .42), ch(.22, .018, -.02, .37));
    if (cup) L.push(ch(.2, .022, -.02, .71), ch(.18, .14, -.02, .62), ch(.06, .016, .1, .67), ch(.016, .09, .12, .63), ch(.06, .016, .1, .58), ch(.26, .016, -.02, .53), ch(.014, .06, -.07, .77), ch(.014, .08, -.02, .78), ch(.014, .06, .03, .77));
    else L.push(...[0, 1, 2, 3, 4].map(k => ch(.34 - (k % 2) * .09, .022, -(k % 2) * .04, .78 - k * .065)));
  }
  return [...L, snow(.66, .06, .14, 0, .985, 0, 0, 2)];
}
function utility() {
  const g = '#66705f';
  return [
    bx(1.02, .12, .5, 0, .06, 0, '#8f8d86', STONE), bx(.92, 1.16, .4, 0, .7, 0, g), bx(.98, .07, .46, 0, 1.31, 0, '#59624f'),
    bx(.008, 1.06, .006, 0, .69, .203, '#2b2f29', IRON), ...[-1, 1].flatMap(s => [0, 1, 2, 3, 4].map(k => bx(.26, .018, .01, s * .24, 1.1 - k * .045, .203, '#3a4035', IRON))),
    bx(.03, .12, .035, -.07, .72, .215, '#c3c7ca', STEEL), bx(.03, .12, .035, .07, .72, .215, '#c3c7ca', STEEL), bx(.14, .1, .006, .25, .55, .203, '#d7b51f', PLASTIC), bx(.18, .07, .006, -.24, .4, .203, '#d9d6cc', PLASTIC),
    snow(1.06, .14, .54, 0, 1.34, 0, 0, 7), snow(1.4, .12, .8, 0, 0, 0, 0, 1),
  ];
}
// the winter planter every shop sets out: spruce tips, red dogwood, birch poles, berries, warm lights
function planter(seed) {
  const L = [
    lathe([[.25, 0], [.29, .05], [.36, .52], [.4, .54], [.4, .6], [.34, .61], [.32, .55]], 0, 0, seed % 2 ? '#2d3033' : '#7a7468', seed % 2 ? [.5, .45, 0] : STONE, 16),
    cy(.33, .33, .06, 0, .54, 0, '#241d17', STONE, 16),
  ];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 6 ? .24 : .09; L.push(sprigs(26, Math.cos(a) * r, .6 + (i < 6 ? 0 : .13), Math.sin(a) * r, .36, ['#27462f', '#1f3a27', '#35543a'][i % 3], seed * 31 + i, i < 6 ? .45 : .9)); }
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + seed, x = Math.cos(a) * .1, z = Math.sin(a) * .1, h = 1.25 + hash(seed, i) * .35; L.push(tube([[x, .55, z], [x * 1.6, .9, z * 1.6], [x * 2.4, h, z * 2.4]], .009, '#9b261d', WOOD, 6, 5)); }
  for (const [x, z, h] of [[-.06, -.04, 1.55], [.07, -.08, 1.3]]) { L.push(cy(.028, .032, h - .5, x, .5 + (h - .5) / 2, z, '#d8d3c6', WOOD, 8)); for (let k = 0; k < 4; k++) L.push(cy(.031, .031, .016, x, .66 + k * .21, z, '#4a453f', WOOD, 8)); }
  for (let i = 0; i < 14; i++) { const a = hash(seed, i, 1) * 6.28; L.push(paint(new THREE.IcosahedronGeometry(.022).translate(Math.cos(a) * .3, .68 + hash(i, seed, 2) * .16, Math.sin(a) * .3), '#b01b22', [.35, 0, 0])); }
  for (let i = 0; i < 22; i++) { const a = i * 2.399, r = .36 - i * .011; L.push(bulb(Math.cos(a) * r, .66 + i * .018, Math.sin(a) * r)); }
  L.push(snow(.22, .06, .2, .2, .75, .12, 1, seed), snow(.18, .05, .18, -.2, .74, -.13, 2, seed + 3), snow(.95, .09, .95, 0, 0, 0, 0, seed));
  return L;
}
// a steel post with a parking sign, an arrow plate and a speed limit
function signPost(kind) {
  const L = [cy(.032, .032, 3, 0, 1.5, 0, '#8d949a', STEEL, 8), snow(.34, .08, .34, 0, 0, 0, 0, 3)];
  const plate = (w, h, y, col) => L.push(bx(w, h, .014, 0, y, .04, col, [.4, .3, 0]));
  const ink = (w, h, x, y, col, rz = 0) => L.push(bx(w, h, .004, x, y, .05, col, [.45, .2, 0], 0, 0, rz));
  const P = (y, c) => { ink(.035, .2, -.045, y, c); ink(.1, .032, .005, y + .085, c); ink(.1, .032, .005, y, c); ink(.032, .11, .058, y + .043, c); };
  if (kind === 0) { // no parking
    plate(.34, .42, 2.72, '#e9e8e2'); P(2.72, '#1c1e21'); L.push(ring(.145, .019, 0, 2.72, .052, '#b4241d', [.4, .2, 0])); ink(.3, .03, 0, 2.72, '#b4241d', -.75);
    plate(.34, .14, 2.4, '#e9e8e2'); ink(.2, .022, 0, 2.4, '#1c1e21'); ink(.06, .022, -.09, 2.42, '#1c1e21', .6); ink(.06, .022, -.09, 2.38, '#1c1e21', -.6);
  } else if (kind === 1) { // parking
    plate(.36, .46, 2.74, '#1d6b43'); ink(.31, .41, 0, 2.74, '#e9e8e2'); ink(.28, .38, 0, 2.74, '#1d6b43'); P(2.75, '#e9e8e2'); ink(.18, .025, 0, 2.6, '#e9e8e2');
    plate(.34, .14, 2.38, '#e9e8e2'); ink(.2, .022, 0, 2.38, '#1d6b43'); ink(.06, .022, .09, 2.4, '#1d6b43', -.6); ink(.06, .022, .09, 2.36, '#1d6b43', .6);
  } else { // maximum 50
    plate(.46, .6, 2.66, '#e9e8e2'); ink(.24, .028, 0, 2.88, '#1c1e21');
    const d = (x, segs) => { const seg = { a: [.11, .032, 0, .11], g: [.11, .032, 0, 0], d: [.11, .032, 0, -.11], f: [.032, .11, -.05, .055], b: [.032, .11, .05, .055], e: [.032, .11, -.05, -.055], c: [.032, .11, .05, -.055] }; for (const k of segs) { const [w, h, dx, dy] = seg[k]; ink(w, h, x + dx, 2.62 + dy, '#141518'); } };
    d(-.09, 'afgcd'); d(.09, 'abcdef');
  }
  return L;
}
// a shovel leaning on the wall and the salt bucket beside it. The wall is at z = 0.
function shovel() {
  const L = [
    tube([[-.25, .06, .42], [-.25, .5, .3], [-.25, 1.22, .07]], .017, '#a98255', WOOD, 8), tube([[-.32, 1.3, .05], [-.25, 1.22, .07], [-.18, 1.3, .05]], .013, '#22252a', PLASTIC, 8), bx(.15, .02, .02, -.25, 1.31, .05, '#22252a', PLASTIC),
    bx(.46, .3, .018, -.25, .17, .42, '#26547c', PLASTIC, -.35), bx(.46, .025, .03, -.25, .03, .47, '#b9bdc0', STEEL),
    lathe([[.13, 0], [.155, .32], [.165, .33]], .22, .22, '#e3e1da', PLASTIC, 16), ring(.162, .008, .22, .325, .22, '#c9c7c0', PLASTIC, 0, Math.PI / 2), cy(.128, .128, .02, .22, .01, .22, '#b9b7b0', PLASTIC, 16),
    snow(.29, .08, .29, .22, .29, .22, 0, 2), bx(.12, .11, .006, .22, .18, .378, '#2f6fa8', PLASTIC), snow(.9, .09, .5, 0, 0, .25, 0, 4),
  ];
  return L;
}
// a hanging board on a wrought bracket. The wall is at z = 0; the picture says what is sold inside.
function blade(kind) {
  const iron = '#1a1c1f', col = ['#7a2b24', '#1f4a43', '#26365c'][kind], gold = '#e3c270', L = [
    bx(.1, .4, .04, 0, 3.42, .02, iron, IRON), tube([[0, 3.56, .02], [0, 3.56, .9]], .018, iron, IRON, 2), tube([[0, 3.3, .03], [0, 3.38, .28], [0, 3.55, .42]], .012, iron, IRON, 10), ring(.05, .01, 0, 3.6, .9, iron, IRON, Math.PI / 2),
    ...[.3, .78].map(z => cy(.006, .006, .14, 0, 3.49, z, iron, IRON, 5)),
    bx(.06, .56, .64, 0, 3.14, .54, col, [.55, .1, 0]), snow(.09, .08, .9, 0, 3.575, .46, 0, 4), snow(.08, .05, .62, 0, 3.42, .54, 0, 6),
  ];
  for (const s of [-1, 1]) {
    const x = s * .034, p = (h, w, y, z, c = gold, rx = 0) => L.push(bx(.008, h, w, x, y, .54 + z, c, [.35, .6, 0], rx));
    p(.015, .58, 3.385, 0); p(.015, .58, 2.895, 0); p(.49, .015, 3.14, -.283); p(.49, .015, 3.14, .283);
    if (kind === 0) { p(.17, .24, 3.08, -.02); p(.026, .34, 2.98, -.02); p(.022, .09, 3.12, .14); p(.022, .09, 3.04, .14); p(.09, .022, 3.08, .18); for (const k of [-.08, -.02, .04]) p(.1, .018, 3.24, k, gold, .3); }
    else if (kind === 1) { p(.34, .02, 3.14, 0, gold, .5); p(.34, .02, 3.14, 0, gold, -.5); for (const k of [-.1, .1]) L.push(ring(.055, .012, x, 2.99, .54 + k, gold, [.35, .6, 0], Math.PI / 2)); }
    else { for (const k of [-.11, .11]) { p(.3, .19, 3.14, k, '#e6e0cf'); for (let r = 0; r < 4; r++) L.push(bx(.006, .012, .13, x * 1.2, 3.22 - r * .06, .54 + k, col, PLASTIC)); } p(.32, .02, 3.13, 0); }
  }
  L.push(bulb(0, 2.84, .54));
  // bigger, about the point it hangs from, so it reads from down the street
  for (const g of L) g.translate(0, -3.4, 0).scale(1.3, 1.3, 1.3).translate(0, 3.4, 0);
  return L;
}
function wreath() {
  const L = [ring(.27, .028, 0, 2.3, .07, '#1f3626', LEAF)];
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; L.push(sprigs(16, Math.cos(a) * .27, 2.3 + Math.sin(a) * .27, .09, .17, i % 2 ? '#27462f' : '#35543a', i + 5, 1)); if (i % 2) L.push(bulb(Math.cos(a) * .29, 2.3 + Math.sin(a) * .29, .17)); }
  L.push(bx(.14, .09, .05, 0, 2.02, .16, '#a31e22', [.45, 0, 0]), bx(.06, .24, .012, -.05, 1.89, .16, '#a31e22', [.45, 0, 0], 0, 0, -.25), bx(.06, .24, .012, .05, 1.89, .16, '#a31e22', [.45, 0, 0], 0, 0, .25));
  return L;
}
// a cafe shut for the season: chairs stacked on the table's lee side, the parasol furled and tied
function cafe() {
  const iron = '#24282c', L = [];
  const chair = (x, y, z, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry), w = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    const t = (a, b, r = .013) => { const [ax, az] = w(a[0], a[2]), [bx_, bz] = w(b[0], b[2]); L.push(tube([[ax, y + a[1], az], [bx_, y + b[1], bz]], r, iron, IRON, 1, 6)); };
    for (const sx of [-.19, .19]) { t([sx, 0, .19], [sx, .45, .17]); t([sx, 0, -.2], [sx, .45, -.17]); t([sx, .45, -.17], [sx, .86, -.22]); }
    t([-.19, .85, -.22], [.19, .85, -.22]); t([-.19, .7, -.2], [.19, .7, -.2], .02);
    for (let i = 0; i < 4; i++) { const [px, pz] = w(0, -.14 + i * .095); L.push(bx(.42, .02, .07, px, y + .46, pz, '#7b4f2c', WOOD, 0, ry)); }
  };
  for (const X of [-1.15, 1.15]) {
    L.push(cy(.36, .36, .03, X, .74, 0, iron, IRON, 20), cy(.03, .03, .72, X, .37, 0, iron, IRON, 8), lathe([[.24, 0], [.2, .03], [.05, .06]], X, 0, iron, IRON), snow(.66, .07, .66, X + .02, .755, -.01, X, 3));
    for (let i = 0; i < 3; i++) chair(X + .66, i * .13, -.05 + i * .02, -1.57);
    L.push(snow(.36, .09, .4, X + .66, .735, .0, 0, 4));
  }
  L.push(cy(.022, .022, 2.3, 0, 1.15, -.3, '#cfcabd', STEEL, 8), cy(.22, .26, .08, 0, .04, -.3, '#55595d', IRON, 12),
    lathe([[.05, 1.05], [.13, 1.2], [.15, 1.55], [.11, 1.95], [.04, 2.3], [0, 2.36]], 0, -.3, '#5d2a2a', [.85, 0, 0], 9), ring(.14, .012, 0, 1.4, -.3, '#cfcabd', PLASTIC, 0, Math.PI / 2), snow(.14, .09, .14, 0, 2.32, -.3, 0, 1), snow(2.6, .07, .8, .1, 0, 0, 0, 9));
  return L;
}
// spruce garland and warm bulbs slung across the street between two poles. One unit of x is 14 m.
function garland() {
  const W = 7, sag = x => 5.75 - .75 * (1 - (x / W) ** 2), L = [], pts = [];
  for (let i = 0; i <= 14; i++) { const x = -W + i; pts.push([x, sag(x), 0]); }
  L.push(tube(pts, .012, '#1c1e1c', IRON, 40, 4));
  for (let i = 0; i < 96; i++) { const x = -W + .1 + i * (2 * W - .2) / 95, fat = .8 + .35 * hash(i, 5); L.push(sprigs(9, x, sag(x) - .03, 0, .34 * fat, i % 3 ? '#1d3826' : '#2d4a35', i + 90, .9), sprigs(5, x + .06, sag(x) - .1, .02, .24 * fat, '#27432f', i + 300, .5)); if (i % 2) L.push(paint(new THREE.OctahedronGeometry(.035).translate(x, sag(x) - .06 - (i % 4 === 1 ? .11 : 0), i % 4 === 1 ? .17 : -.17), '#ffd08a', LAMP)); }
  // one full wreath in the middle of the span
  for (const g of wreath()) L.push(g.translate(0, sag(0) - .42 - 2.3, -.16));
  for (const x of [-W, W]) L.push(cy(.06, .09, 5.9, x, 2.95, 0, '#2a2e31', IRON, 10), cy(.13, .17, .3, x, .15, 0, '#2a2e31', IRON, 10), snow(.12, .06, .12, x, 5.9, 0, 0, 2));
  return L;
}

// dark street-tree pit with a cast-iron grate and a light dusting of snow (auto-bare in summer)
function treeGrate() {
  const iron = '#22262a', rim = '#2f343a', soil = '#1a1511', L = [
    // dark soil recessed inside the tree pit
    bx(1.36, .024, 1.36, 0, .014, 0, soil, STONE),
    // outer bevelled iron frame (4 sides)
    bx(1.50, .042, .075, 0, .026, .715, rim, IRON),
    bx(1.50, .042, .075, 0, .026, -.715, rim, IRON),
    bx(.075, .042, 1.36, .715, .026, 0, rim, IRON),
    bx(.075, .042, 1.36, -.715, .026, 0, rim, IRON),
    // inner collar around the trunk opening
    ring(.30, .024, 0, .036, 0, iron, IRON, 0, Math.PI / 2),
  ];
  // slotted cast-iron grate bars spanning from the collar to the outer frame
  for (const o of [-.54, -.35, -.17, .17, .35, .54]) {
    L.push(bx(.038, .026, 1.36, o, .032, 0, iron, IRON));
    L.push(bx(1.36, .024, .034, 0, .031, o, iron, IRON));
  }
  // small drifted snow patches tucked around the frame corners
  L.push(snow(.46, .06, .38, .47, .028, .45, .2, 11), snow(.40, .055, .36, -.49, .028, -.43, -.3, 17));
  return L;
}
// warm string lights wrapped in a loose spiral up a downtown street tree trunk
function treeLights() {
  const L = [], pts = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, a = t * Math.PI * 10, y = .52 + t * 2.55;
    const r = (.21 - t * .045) + (t > .8 ? (t - .8) * .32 : 0);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    pts.push([x, y, z]);
    if (i > 0) L.push(paint(new THREE.OctahedronGeometry(.024).translate(x, y, z), i % 3 ? '#ffc978' : '#ffe0a6', LAMP));
  }
  L.push(tube(pts, .006, '#1a1c1a', IRON, 28, 3));
  return L;
}

// kind: [parts, how far it is drawn, how many at most]
const KINDS = {
  meter: [meter, 80, 60], newsbox: [newsboxes, 90, 16], dbin: [bin, 90, 24], bench: [bench, 90, 20], bollard: [bollard, 70, 80],
  bikeRack: [bikeRack, 80, 14], mailbox: [mailbox, 90, 12], aBoard: [() => sandwich(true), 75, 20], aBoard2: [() => sandwich(false), 75, 20],
  elecBox: [utility, 100, 16], planter: [() => planter(1), 80, 60], planter2: [() => planter(2), 80, 48],
  noPark: [() => signPost(0), 110, 30], parkSign: [() => signPost(1), 110, 30], speed: [() => signPost(2), 110, 16],
  shovel: [shovel, 60, 24], blade0: [() => blade(0), 110, 20], blade1: [() => blade(1), 110, 20], blade2: [() => blade(2), 110, 20],
  wreath: [wreath, 70, 24], cafeShut: [cafe, 85, 12], garland: [garland, 170, 12], hydrant2: [hydrant, 90, 20],
  treeGrate: [treeGrate, 95, 96], treeLights: [treeLights, 85, 42],
};

export function dressMaterial(night) {
  const m = bareCaps(new THREE.MeshStandardMaterial({ vertexColors: true })), caps = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    caps.call(m, sh, r); sh.uniforms.uNight = night;
    sh.vertexShader = 'attribute vec3 surf;\nvarying vec3 vSurf;\nvarying vec3 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', `vSurf = surf;
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_BATCHING
        wp = batchingMatrix * wp;
      #endif
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vW = (modelMatrix * wp).xyz;
      #include <project_vertex>`);
    sh.fragmentShader = `uniform float uNight;\nuniform float uSno;\nvarying vec3 vSurf;\nvarying vec3 vW;
      float dh(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
      float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n` +
      sh.fragmentShader
        // wear: uneven paint, scuffs, road salt up to shin height; fades out where it would only sparkle
        .replace('#include <color_fragment>', `#include <color_fragment>
          float near = 1. - smoothstep(14., 45., length(vW - cameraPosition));
          float blot = dn(vW * 5.3), grain = mix(.5, dn(vW * 41.), near);
          float isSnow = step(.8, diffuseColor.b);
          diffuseColor.rgb *= mix(.8 + .28 * blot + .16 * (grain - .5), .93 + .07 * blot + .06 * grain, isSnow);
          float salt = uSno * (1. - isSnow) * (1. - smoothstep(.05, .55, vW.y)) * smoothstep(.25, .8, dn(vW * 13.));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .41, .39), salt * .65);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.x + (blot - .5) * .28 + salt * .4, .06, 1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y * (1. - salt);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vSurf.z * diffuseColor.rgb * (.35 + 3. * uNight);');
  };
  m.customProgramCacheKey = () => 'dress1';
  return m;
}

// geometry that other lists draw with the same material (the older hydrant, bench and bin spots)
export const dressParts = id => join({ hydrant, bench, garbagebin: bin }[id]());

export class Dressing {
  constructor(G, group, lite) {
    this.G = G; this.lists = new Set(); this.lx = 1e9; this.lz = 1e9; this.dirty = false; this.meshes = {};
    this.material = dressMaterial(G.sky.U.night);
    this.scale = lite ? 0 : 1;
    if (!this.scale) return;
    const made = Object.entries(KINDS).map(([id, [make, far, max]]) => [id, join(make()), far, max]);
    const total = k => made.reduce((n, a) => n + k(a), 0);
    const batch = this.batch = new THREE.BatchedMesh(total(a => a[3]), total(a => a[1].attributes.position.count), 0, this.material);
    batch.sortObjects = false; batch.frustumCulled = false; batch.matrixAutoUpdate = false; batch.castShadow = batch.receiveShadow = true;
    for (const [id, g, far, max] of made) {
      const gid = batch.addGeometry(g); g.dispose();
      const slots = Array.from({ length: max }, () => { const n = batch.addInstance(gid); batch.setVisibleAt(n, false); return n; });
      this.meshes[id] = { slots, far, list: [] };
    }
    group.add(batch);
  }
  add(items) { if (items?.length) { this.lists.add(items); this.dirty = true; } }
  remove(items) {
    if (this.lists.delete(items)) this.dirty = true;
    for (const q of items?.posts || []) { const n = q.home.indexOf(q); if (n >= 0) q.home.splice(n, 1); }
  }
  // refilled when the player has moved on, nearest first so that a full kind drops its farthest
  update(x, z) {
    if (!this.scale || (!this.dirty && Math.hypot(x - this.lx, z - this.lz) < 14)) return;
    this.lx = x; this.lz = z; this.dirty = false;
    for (const k of Object.values(this.meshes)) k.list.length = 0;
    for (const L of this.lists) for (const it of L) { const k = this.meshes[it.id]; if (!k) continue; const d = Math.hypot(it.x - x, it.z - z); if (d < k.far) { it.d = d; k.list.push(it); } }
    for (const k of Object.values(this.meshes)) {
      const max = k.slots.length; if (k.list.length > max) k.list.sort((a, b) => a.d - b.d);
      for (let i = 0; i < max; i++) {
        const it = k.list[i], n = k.slots[i];
        this.batch.setVisibleAt(n, !!it);
        if (it) this.batch.setMatrixAt(n, M.compose(V.set(it.x, 0, it.z), Q.setFromAxisAngle(Y, it.ry), S.set(it.sx || 1, 1, 1)));
      }
    }
  }
}

// ---- what stands where. Called once for every 4 m of street on each side.
// c: class of the street (0..2 arterial and downtown, 3 shop street), o: metres out from the kerb.
export function dressSpot({ e, i, sd, q, nx, nz, wall, r0, r1, s }, put) {
  const hw = e.w / 2, h = hash(e.id * 5.7 + sd, i), h2 = hash(i, e.id * 2.9 + sd);
  const at = (o, a = 0) => [q.x + nx * (hw + o) + q.dx * a, q.z + nz * (hw + o) + q.dz * a];
  const faceRoad = Math.atan2(-nx, -nz), along = Math.atan2(q.dx, q.dz);
  const kerb = (id, o, ry, rad, a = 0) => put(id, ...at(o, a), ry, rad);
  // corners: a short row of bollards
  if (s < r0 + 4 || s > e.len - r1 - 4) { if (e.c <= 2 || sd > 0) for (const a of [-1.2, .2, 1.6]) kerb('bollard', .42, faceRoad, .1, a); return; }
  // the kerb strip. Cars park at every other 4 m mark (even i), so things stand in the gaps between them.
  if (i % 4 === 1) kerb('meter', .46, faceRoad, .12);
  else if (i % 4 === 3) {
    if (h < .14) kerb('dbin', .55, faceRoad, .35);
    else if (h < .25) kerb('newsbox', .62, faceRoad, .6);
    else if (h < .36) kerb('bikeRack', .6, faceRoad, .5);
    else if (h < .42) kerb('mailbox', .6, faceRoad, .34);
    else if (h < .50) kerb('hydrant2', .5, faceRoad, .24);
    else if (h < .57) kerb('elecBox', .62, faceRoad, .5);
    else if (h < .76) kerb(h < .66 ? 'planter' : 'planter2', .62, along, .4);
    else if (h < .86) kerb('bench', .7, faceRoad, .7);
    else {
      // the face looks at the drivers on its own side of the road
      const toDriver = along + (sd > 0 ? Math.PI : 0);
      kerb(h < .91 ? 'noPark' : h < .96 ? 'parkSign' : 'speed', .4, toDriver, .07);
    }
  } else if (h < .12) kerb('bollard', .42, faceRoad, .1);
  // against the shop fronts
  if (wall < hw + 2 || wall > hw + 10) return;
  const o = wall - hw, on = (id, out, ry, rad, a = 0) => put(id, ...at(o - out, a), ry, rad);
  // hung and fixed to the wall: nothing to walk into
  if (i % 3 === 1 && h2 < .7) on('blade' + Math.floor(h2 * 97) % 3, .03, faceRoad, 0);
  else if (i % 4 === 2 && h2 < .4) on('wreath', .03, faceRoad, 0);
  // on the ground, only where the walking line stays clear
  if (o < 3) return;
  // something at every 4 m mark, in a turn that starts somewhere else on every street
  const g = hash(sd * 3 + e.id, i, 17), k = (i + Math.floor(hash(e.id, sd, 17) * 6)) % 6;
  const set = (id, rad, a = 0, ry = faceRoad) => on(id, Math.abs(rad) + .45, ry, rad, a), turn = along + (g - .5) * .5;
  if (k === 0 || k === 2) { set(k ? 'planter2' : 'planter', .36); if (g < .4) set('planter', .36, 1.7); }
  else if (k === 1) set(g < .5 ? 'aBoard' : 'aBoard2', .32, 0, turn);
  else if (k === 3) { on('shovel', .04, faceRoad, 0); if (g < .7) set('planter2', .36, 1.6); }
  else if (k === 4) set('bench', .6);
  else if (g < .6 && o > 3.6) set('cafeShut', -1);
  else set('aBoard2', .32, 0, turn);
}
