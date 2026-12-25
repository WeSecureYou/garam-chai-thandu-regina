// Cabins for gtr, c7 and ghost. Eye at 0,0,0, nose +z, driver's left +x. `node build_trio.mjs gtr c7 ghost`
// The GT-R keeps its raw model's own interior (CC BY, see CREDITS); C7 and Ghost are built here from scratch.
import path from 'path';
import { fileURLToPath } from 'url';
import { THREE, RoundedBoxGeometry, MeshBVH, Document, makeIO, makeTwillPNG, svgToWebp, meshopt, prune, dedup } from './cab_kit.mjs';

const S = process.env.CAB_SCRATCH || '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../public/models/cabins');
const V = (x, y, z) => Array.isArray(x) ? new THREE.Vector3(...x) : x.isVector3 ? x.clone() : new THREE.Vector3(x, y, z);
const PI = Math.PI;

const STYLE = {
  gtr: { leather: [.017, .016, .017], lower: [.011, .011, .012], stitch: [.35, .36, .38], accent: [.45, .46, .49], roof: [.012, .012, .013], trim: 'tex_carb', trimCol: [1, 1, 1], wheel: { r: .185, tube: .019, flat: 0, spokes: [0, PI, -PI / 2], hub: .062 } },
  c7: { leather: [.014, .014, .015], lower: [.022, .021, .022], stitch: [.55, .03, .02], accent: [.5, .51, .54], roof: [.01, .01, .011], trim: 'tex_carb', trimCol: [1, 1, 1], wheel: { r: .18, tube: .018, flat: .68, spokes: [.12, PI - .12, -PI / 2], hub: .06 } },
  ghost: { leather: [.36, .285, .19], lower: [.30, .235, .155], stitch: [.55, .48, .36], accent: [.78, .76, .72], roof: [.055, .05, .044], trim: 'tex_wood', trimCol: [1, 1, 1], upper: [.016, .012, .010], wheel: { r: .205, tube: .0115, flat: 0, spokes: [0, PI, -PI / 2], hub: .07 } },
};
const WHEEL = { c: [0, -.265, .46], tilt: .37 };

async function textures(lite) {
  const carb = await makeTwillPNG({ a: 60, b: 20, tint: [.95, .97, 1], size: lite ? 128 : 256, tile: lite ? 16 : 32 });
  const n = lite ? 256 : 512, px = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { // open-pore dark walnut
    const u = x / n * PI * 2, v = y / n * PI * 2;
    const g = Math.sin(v * 9 + 2.2 * Math.sin(u + 1.7 * Math.sin(v * 2)) + Math.sin(u * 3 + v * 4) * .6), h = Math.sin(v * 37 + 3 * Math.sin(u * 2 + v)) * .5;
    const L = .5 + .34 * g + .16 * h + ((x * 7919 + y * 104729) % 17) / 200;
    px.set([34 + 72 * L, 17 + 38 * L, 9 + 19 * L].map(c => Math.max(0, Math.min(255, c))), (y * n + x) * 3);
  }
  const wood = await (await import('./cab_kit.mjs')).sharp(px, { raw: { width: n, height: n, channels: 3 } }).webp({ quality: 82 }).toBuffer();
  const t = (x, y, s, txt, col = '#e8ecf0', ls = 1) => `<text x="${x}" y="${y}" font-size="${s}" fill="${col}" text-anchor="middle" letter-spacing="${ls}">${txt}</text>`;
  const ticks = Array.from({ length: 60 }, (_, i) => `<line x1="128" y1="14" x2="128" y2="${i % 5 ? 22 : 40}" stroke="${i % 5 ? '#6b6254' : '#2a2620'}" stroke-width="${i % 5 ? 2 : 6}" transform="rotate(${i * 6} 128 128)"/>`).join('');
  // atlas 1024x512: clock | start | badge | modes ; row 2 buttons
  const ui = await svgToWebp(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512" font-family="Helvetica,Arial,sans-serif" font-weight="700"><rect width="1024" height="512" fill="#07080a"/>
  <circle cx="128" cy="128" r="124" fill="#e9e2d2"/>${ticks}<path d="M128 128L80 92" stroke="#171512" stroke-width="10" stroke-linecap="round"/><path d="M128 128L178 66" stroke="#171512" stroke-width="7" stroke-linecap="round"/><circle cx="128" cy="128" r="9" fill="#171512"/>
  <circle cx="384" cy="128" r="124" fill="#b3121a"/>${t(384, 108, 40, 'ENGINE')}${t(384, 160, 48, 'START')}${t(384, 204, 26, 'STOP', '#ffd9d9')}
  <circle cx="640" cy="128" r="124" fill="#0c0d10"/><circle cx="640" cy="128" r="108" fill="none" stroke="#b9bec6" stroke-width="7"/><rect x="540" y="100" width="200" height="56" fill="#b81e28"/>${t(640, 144, 48, 'GT-R', '#fff', 2)}
  <g transform="translate(768,0)">${t(128, 54, 40, 'TOUR', '#aeb6c0')}${t(128, 110, 40, 'SPORT', '#ffb032')}${t(128, 166, 40, 'TRACK', '#ff4434')}${t(128, 222, 30, 'ECO', '#4fd07a')}</g>
  ${['TRANS', 'SUSP', 'VDC-R', 'AUTO'].map((s, i) => t(80 + i * 130, 320, 34, s)).join('')}${t(660, 320, 42, '▲ 21.0° ▼', '#8fd0ff')}${t(900, 320, 42, 'A/C', '#ffaa40')}
  ${['R', 'N', 'D', 'M'].map((s, i) => t(60 + i * 60, 430, 46, s, i === 2 ? '#ff4434' : '#e8ecf0')).join('')}${t(420, 430, 46, '◀ ▮▮ ▶')}${t(640, 430, 46, 'VOL  +  −')}${t(880, 430, 46, 'P', '#e8ecf0')}</svg>`, 86);
  return { tex_carb: { img: carb, rough: .22, metal: .2 }, tex_wood: { img: wood, rough: .12, metal: .05 }, emi_ui: { img: ui, rough: .35, metal: 0 }, tex_ui: { img: ui, rough: .2, metal: .2 } };
}
const UV = (x, y, w, h) => [x / 1024, y / 512, w / 1024, h / 512];

function builder(lite) {
  const nodes = {};
  const q = n => Math.max(4, Math.round(n * (lite ? .42 : .7)));
  function add(node, mat, geo, { M, col = [1, 1, 1], uv, rect } = {}) {
    let g = geo.clone();
    if (M) g.applyMatrix4(M);
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, U = geo.attributes.uv;
    const b = ((nodes[node] ||= {})[mat] ||= { pos: [], nor: [], uv: [], col: [], ix: [] }), base = b.pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      b.pos.push(P.getX(i), P.getY(i), P.getZ(i)); b.nor.push(N.getX(i), N.getY(i), N.getZ(i)); b.col.push(...col);
      if (rect) b.uv.push(rect[0] + U.getX(i) * rect[2], rect[1] + (1 - U.getY(i)) * rect[3]);
      else if (uv) b.uv.push(...uv(P.getX(i), P.getY(i), P.getZ(i)));
      else b.uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    const I = g.index;
    for (let i = 0; i < (I ? I.count : P.count); i++) b.ix.push(base + (I ? I.getX(i) : i));
  }
  const at = (p, rot = [0, 0, 0]) => new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(1, 1, 1));
  // local frame on a surface facing n: x = the viewer's right, y = up, z = out
  const face = (p, n = [0, 0, -1], up = [0, 1, 0]) => { const z = V(n).normalize(), x = V(up).cross(z).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(V(p)); };
  const sh = (M, x, y, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
  const box = (w, h, d, r = .004) => new RoundedBoxGeometry(w, h, d, lite ? 1 : 3, Math.min(r, w / 2.05, h / 2.05, d / 2.05));
  const cyl = (r, h, s = 28, r2 = r) => new THREE.CylinderGeometry(r2, r, h, q(s)).rotateX(PI / 2);
  const ring = (r, t, s = 36) => new THREE.TorusGeometry(r, t, q(8), q(s));
  const disc = (r, s = 32) => new THREE.CircleGeometry(r, q(s));
  const tube = (pts, r, rs = 8, ts = 0) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(p)), false, 'centripetal'), q(ts || pts.length * 8), r, lite ? Math.max(4, rs - 3) : rs, false);
  // smooth surface through rows of points (each row the same length)
  function loft(rows, sub = 4) {
    const fine = rows[0].map((_, j) => new THREE.CatmullRomCurve3(rows.map(r => V(r[j])), false, 'centripetal').getPoints(q((rows.length - 1) * sub)));
    const nu = fine[0].length, nv = fine.length, pos = [], uv = [], ix = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = fine[j][i]; pos.push(p.x, p.y, p.z); uv.push(i / (nu - 1), j / (nv - 1)); }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i; ix.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  // stitched seam: short thread dashes along a curve
  function stitch(pts, col, step = .011) {
    const c = new THREE.CatmullRomCurve3(pts.map(p => V(p)), false, 'centripetal'), n = Math.floor(c.getLength() / (lite ? step * 2 : step));
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = c.getPointAt(t), d = c.getTangentAt(t); const M = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d), V(1, 1, 1)); add('cabin', 'soft', new THREE.BoxGeometry(step * .55, .0017, .0017), { M, col }); }
  }
  return { nodes, add, at, face, sh, box, cyl, ring, disc, tube, loft, stitch, q, lite };
}

const triUV = s => (x, y, z) => [(x + z * .35) * s, (y + z * .65) * s];

// ---- shared parts
function wheel(B, id, St) {
  const { add, sh, box, cyl, ring, disc, tube, q } = B, W = St.wheel, c = WHEEL.c, t = WHEEL.tilt;
  const F = B.face(c, [0, Math.sin(t), -Math.cos(t)]); // x = driver's right, y = up the wheel, z = towards the driver
  const P = (x, y, z = 0) => V(x, y, z).applyMatrix4(F);
  const rimPt = a => { let x = Math.cos(a) * W.r, y = Math.sin(a) * W.r; if (W.flat && y < -W.r * W.flat) y = -W.r * W.flat - (-y - W.r * W.flat) * .12; return [x, y]; };
  const N = q(96), pts = Array.from({ length: N }, (_, i) => P(...rimPt(i / N * PI * 2)));
  const curve = new THREE.CatmullRomCurve3(pts, true);
  add('wheel', 'soft', new THREE.TubeGeometry(curve, N, W.tube, q(16), true), { col: id === 'ghost' ? St.upper : [.012, .012, .013] });
  if (id !== 'ghost') { // fat thumb grips, stitched inner face
    for (const [a0, a1] of [[.05, .62], [PI - .62, PI - .05]]) add('wheel', 'soft', tube(Array.from({ length: 6 }, (_, i) => P(...rimPt(a0 + (a1 - a0) * i / 5).map(v => v * .985), .001)), W.tube * 1.16, 12), { col: [.02, .019, .02] });
    add('wheel', 'soft', new THREE.TorusGeometry(W.r - W.tube * .98, .0012, 4, q(90), W.flat ? PI * 1.5 : PI * 2), { M: W.flat ? sh(F, 0, 0, .005).multiply(new THREE.Matrix4().makeRotationZ(-PI / 4)) : sh(F, 0, 0, .006), col: St.stitch });
    add('wheel', 'soft', tube([P(...rimPt(PI / 2 - .05)), P(...rimPt(PI / 2)), P(...rimPt(PI / 2 + .05))], W.tube * 1.04, 16), { col: id === 'c7' ? [.5, .02, .015] : [.4, .4, .42] });
  }
  const spokeCol = id === 'ghost' ? St.leather : [.014, .014, .016];
  for (const a of W.spokes) {
    const [ex, ey] = rimPt(a), down = a === -PI / 2, w = down ? .024 : (id === 'ghost' ? .016 : .026);
    const tx = -Math.sin(a), ty = Math.cos(a);
    const row = k => [[-1, -.012], [-.8, .004], [0, .009], [.8, .004], [1, -.012]].map(([s, z]) => P(ex * k + tx * s * w * (1.5 - .5 * k), ey * k + ty * s * w * (1.5 - .5 * k), z + .004 * (1 - k)));
    add('wheel', 'soft', B.loft([row(.2), row(.55), row(.97)]), { col: spokeCol });
    add('wheel', 'metal', tube([P(ex * .3, ey * .3 - (down ? 0 : w * .9), .012), P(ex * .9, ey * .9 - (down ? 0 : w * .8), .006)], .0028, 8), { col: St.accent });
    if (!down) { // buttons and scroll roller
      const s = Math.sign(ex);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) add('wheel', 'gloss', box(.015, .01, .006, .003), { M: sh(F, s * (.082 + i * .02), .006 - j * .015, .012), col: [.03, .03, .035] });
      add('wheel', 'metal', cyl(.0055, .012, 14), { M: sh(F, s * .072, -.004, .013).multiply(new THREE.Matrix4().makeRotationX(PI / 2)), col: St.accent });
    }
  }
  // hub pad: a soft dome with a ringed badge
  const hub = k => Array.from({ length: q(28) + 1 }, (_, i) => { const a = i / q(28) * PI * 2, r = W.hub * k; return P(Math.cos(a) * r * (id === 'ghost' ? 1 : 1.12), Math.sin(a) * r * (id === 'ghost' ? 1 : .8) - .006, .03 - k * k * .024); });
  add('wheel', 'soft', B.loft([hub(.02), hub(.55), hub(.85), hub(1), hub(1.08)].reverse(), 3), { col: spokeCol });
  add('wheel', 'metal', ring(.024, .0022), { M: sh(F, 0, -.004, .031), col: St.accent });
  add('wheel', 'tex_ui', disc(.023), { M: sh(F, 0, -.004, .0315), rect: id === 'gtr' ? UV(512, 0, 256, 256) : UV(520, 8, 16, 16) });
  if (id === 'c7') { // crossed flags, plain shapes
    for (const [s, col] of [[-1, [.7, .7, .72]], [1, [.5, .02, .02]]]) add('wheel', 'metal', box(.017, .009, .002, .001), { M: sh(F, s * .007, -.002, .033).multiply(new THREE.Matrix4().makeRotationZ(-s * .5)), col });
  }
  if (id === 'ghost') { // a plain chrome diamond
    add('wheel', 'metal', box(.014, .014, .003, .002), { M: sh(F, 0, -.004, .033).multiply(new THREE.Matrix4().makeRotationZ(PI / 4)), col: St.accent });
  }
  if (id !== 'ghost') for (const s of [-1, 1]) add('wheel', 'metal', box(.022, .075, .006, .004), { M: sh(F, s * .128, .028, -.03).multiply(new THREE.Matrix4().makeRotationZ(-s * .16)), col: id === 'gtr' ? [.3, .3, .32] : St.accent }); // paddles
  // column and stalks stay with the car
  add('cabin', 'soft', tube([P(0, -.008, -.02), P(0, -.015, -.11), P(0, -.02, -.22)], .042, 14), { col: [.01, .01, .011] });
  for (const s of [-1, 1]) add('cabin', 'gloss', tube([P(s * .03, -.01, -.06), P(s * .1, -.012, -.055), P(s * .165, -.004, -.045)], .0085, 8), { col: [.012, .012, .013] });
}

function roundVent(B, St, p, r, n, organ) {
  const { add, face, sh, box, cyl, ring, disc } = B, M = face(p, n);
  add('cabin', 'gloss', disc(r * .98), { M: sh(M, 0, 0, .002), col: [.004, .004, .005] });
  add('cabin', 'metal', ring(r, r * .14), { M: sh(M, 0, 0, .006), col: St.accent });
  add('cabin', 'metal', ring(r * .66, r * .035), { M: sh(M, 0, 0, .007), col: St.accent });
  for (let i = 0; i < 4; i++) add('cabin', 'gloss', box(r * 1.8, r * .09, .006, .001), { M: sh(M, 0, 0, .006).multiply(new THREE.Matrix4().makeRotationZ(i * PI / 4)), col: [.03, .03, .033] });
  add('cabin', 'metal', cyl(r * .24, .012, 20, r * .18), { M: sh(M, 0, 0, .011).multiply(new THREE.Matrix4().makeRotationX(PI)), col: St.accent });
  if (organ) { add('cabin', 'metal', cyl(.0035, .03, 12), { M: sh(M, 0, -r - .018, .016), col: St.accent }); add('cabin', 'metal', cyl(.0085, .007, 18), { M: sh(M, 0, -r - .018, .034), col: St.accent }); add('cabin', 'metal', ring(.006, .0014, 18), { M: sh(M, 0, -r - .018, .038), col: St.accent }); }
}
function slotVent(B, St, p, w, h, n = [0, 0, -1]) {
  const { add, face, sh, box } = B, M = face(p, n);
  add('cabin', 'gloss', box(w, h, .012, .005), { M: sh(M, 0, 0, -.001), col: [.004, .004, .005] });
  for (let i = -1; i <= 1; i++) add('cabin', 'gloss', box(w * .9, .0035, .008, .001), { M: sh(M, 0, i * h * .27, .006), col: [.035, .035, .04] });
  for (const s of [-1, 1]) add('cabin', 'metal', box(w + .008, .004, .012, .0018), { M: sh(M, 0, s * (h / 2 + .001), .004), col: St.accent });
  add('cabin', 'metal', box(.007, h * .8, .008, .002), { M: sh(M, w * .12, 0, .012), col: St.accent });
}

// a screen or mirror node: rounded quad facing the eye, uv 0,0 at its top left
function panel(B, node, p, w, h, rad, toEye = .85) {
  const n = V(p).multiplyScalar(-1).normalize().lerp(V(0, 0, -1), 1 - toEye).normalize();
  const M = B.face(p, [n.x, n.y, n.z]), s = new THREE.Shape(), a = w / 2, b = h / 2, r = Math.min(rad, a, b);
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new THREE.ShapeGeometry(s, 6), P = g.attributes.position, uv = [];
  for (let i = 0; i < P.count; i++) uv.push(P.getX(i) / w + .5, .5 - P.getY(i) / h);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.applyMatrix4(M); B.add(node, 'soft', g);
  B.extras[node] = { w: +w.toFixed(3), h: +h.toFixed(3) };
  return M;
}
function screen(B, St, node, p, w, h) {
  const M = panel(B, node, p, w, h, .012);
  B.add('cabin', 'gloss', B.box(w + .014, h + .014, .014, .006), { M: B.sh(M, 0, 0, -.0085), col: [.008, .008, .01] });
  for (const [x, y, bw, bh] of [[0, h / 2 + .008, w + .018, .003], [0, -h / 2 - .008, w + .018, .003], [w / 2 + .008, 0, .003, h + .018], [-w / 2 - .008, 0, .003, h + .018]]) B.add('cabin', 'metal', B.box(bw, bh, .006, .001), { M: B.sh(M, x, y, -.002), col: St.accent });
  return M;
}
function mirrors(B, St) {
  const { add, sh, box, tube } = B;
  for (const [node, p, w, h] of [['mir_c', [-.37, .098, .47], .22, .06], ['mir_l', [.585, -.095, .6], .15, .1], ['mir_r', [-1.3, -.095, .62], .17, .11]]) {
    const M = panel(B, node, p, w, h, .022);
    add('cabin', 'gloss', box(w + .016, h + .016, .034, .016), { M: sh(M, 0, 0, -.019), col: [.006, .006, .007] });
  }
  add('cabin', 'gloss', tube([[-.37, .11, .49], [-.36, .15, .5], [-.35, .19, .47]], .009), { col: [.008, .008, .009] });
  for (const [a, b] of [[[.6, -.14, .62], [.52, -.19, .66]], [[-1.29, -.15, .64], [-1.22, -.2, .68]]]) add('cabin', 'gloss', tube([a, b], .018), { col: [.008, .008, .009] });
}

// pillars, header, roof lining, doors, floor and back wall
function shell(B, id, St, withDoors = true) {
  const { add, box, tube, loft, at, face, sh, ring, disc, cyl, stitch } = B;
  const hz = .46, hy = .185;
  for (const [x0, x1] of [[.55, .42], [-1.27, -1.13]]) {
    add('cabin', 'soft', tube([[x0, -.2, .98], [(x0 + x1) / 2 + (x0 > 0 ? .006 : -.006), .0, .73], [x1, hy + .005, hz]], .033, 12), { col: St.roof });
    add('cabin', 'gloss', tube([[x1, hy, hz], [x1 + (x1 > 0 ? .02 : -.02), hy - .03, .05], [x1 + (x1 > 0 ? .08 : -.08), -.2, -.5]], .022), { col: [.008, .008, .009] }); // door top frame
  }
  add('cabin', 'soft', loft([[.45, .2, -.02, -.4, -.7, -1.05, -1.16].map(x => [x, hy - (x < -1.05 || x > .4 ? .02 : 0), hz + .02])].concat([[hz - .06, .03], [.2, .05], [-.1, .06], [-.45, .045], [-.85, -.02]].map(([z, dy]) => [.48, .2, -.02, -.4, -.7, -1.05, -1.2].map(x => [x, hy + dy - (x < -1.05 || x > .45 ? .035 : 0), z])))), { col: St.roof });
  add('cabin', 'soft', tube([[.43, hy - .012, hz + .012], [0, hy - .006, hz + .025], [-.6, hy - .006, hz + .025], [-1.14, hy - .012, hz + .012]], .016), { col: St.roof });
  for (const x of [.04, -.74]) add('cabin', 'soft', box(.3, .014, .13, .006), { M: at([x, hy + .008, .36], [-.12, 0, 0]), col: St.roof.map(v => v * 1.5) }); // sun visors
  add('cabin', 'soft', box(.1, .022, .06, .008), { M: at([-.37, hy + .012, .38]), col: St.roof }); add('cabin', 'emi_ui', disc(.008, 12), { M: face([-.37, hy - .002, .38], [0, -1, 0], [0, 0, 1]), rect: UV(20, 20, 4, 4) });
  if (withDoors) for (const [x, s] of [[.54, 1], [-1.26, -1]]) {
    const row = (y, inset, z0 = -.75, z1 = .93) => Array.from({ length: 8 }, (_, i) => { const z = z0 + (z1 - z0) * i / 7; return [x - s * inset * (i === 0 || i === 7 ? .4 : 1), y - (z < 0 ? -.02 * -z : 0), z]; });
    add('cabin', 'soft', loft([row(-.205, -.03), row(-.195, .005), row(-.215, .03), row(-.24, .022)]), { col: St.upper || St.leather });
    add('cabin', 'soft', loft([row(-.24, .022), row(-.28, .016), row(-.33, .025)]), { col: St.leather });
    add('cabin', St.trim, loft([row(-.245, .03, -.3, .8), row(-.285, .028, -.3, .8)]), { col: St.trimCol, uv: triUV(9) });
    add('cabin', 'soft', loft([row(-.33, .025), row(-.355, .085), row(-.385, .085), row(-.42, .02)]), { col: St.lower }); // armrest
    add('cabin', 'soft', loft([row(-.42, .02), row(-.6, .015), row(-.9, .04)]), { col: St.lower.map(v => v * .8) });
    stitch(row(-.356, .086, -.55, .8), St.stitch); stitch(row(-.232, .03, -.4, .85), St.stitch);
    add('cabin', 'amb', tube(row(-.236, .029, -.35, .9), .0028, 6), {});
    add('cabin', 'amb2', tube(row(-.425, .028, -.35, .7), .0022, 6), {});
    add('cabin', 'gloss', box(.012, .05, .11, .006), { M: at([x - s * .03, -.305, .42]), col: [.005, .005, .006] }); add('cabin', 'metal', box(.012, .017, .095, .006), { M: at([x - s * .038, -.302, .42]), col: St.accent }); // door pull
    for (let i = 0; i < 4; i++) add('cabin', 'metal', box(.008, .006, .016, .002), { M: at([x - s * .088, -.353, .27 + i * .022]), col: St.accent }); // window switches
    const Sp = face([x - s * .028, -.52, .6], [-s, 0, 0]);
    add('cabin', 'gloss', disc(.075), { M: Sp, col: [.008, .008, .009] });
    for (let i = 1; i <= 5; i++) add('cabin', 'metal', ring(.015 * i, .0018), { M: sh(Sp, 0, 0, .004), col: St.accent.map(v => v * .5) });
    if (id === 'ghost') { add('cabin', 'metal', cyl(.022, .02, 24), { M: face([x - s * .02, -.33, .84], [0, .2, -1]), col: St.accent }); add('cabin', 'gloss', disc(.014), { M: face([x - s * .02, -.33, .828]), col: [.01, .01, .012] }); } // umbrella cap
  }
  add('cabin', 'soft', loft([[-.9, -.82, -.2], [-.92, -.9, .4], [-.9, -.88, .75], [-.75, -.78, 1.0], [-.55, -.6, 1.06]].map(([y0, y1, z]) => [[.56, y1, z], [.1, y0, z], [-.4, y0 + .14, z], [-.9, y0, z], [-1.28, y1, z]])), { col: id === 'ghost' ? [.05, .04, .03] : [.006, .006, .007] }); // carpets and firewall
  add('cabin', 'soft', loft([-.92, -.5, -.2].map(y => [[.56, y, -.8], [-.35, y, -.86], [-1.28, y, -.8]])), { col: St.lower });
}

function seat(B, St, x, z, back = true) {
  const { add, loft, stitch, box, at } = B;
  const row = (y, zz, w, dip, bol) => [-1, -.82, -.55, -.2, 0, .2, .55, .82, 1].map(k => [x + k * w, y + (Math.abs(k) > .7 ? bol : 0) + (Math.abs(k) === 1 ? -.06 : 0) - (Math.abs(k) < .6 ? dip : 0), zz]);
  add('cabin', 'soft', loft([row(-.78, z + .34, .23, 0, .03), row(-.73, z + .28, .25, .005, .045), row(-.745, z, .25, .015, .06), row(-.74, z - .18, .25, .01, .06)]), { col: St.leather });
  for (const k of [-.55, .55]) stitch([[x + k * .25, -.745, z + .28], [x + k * .25, -.762, z], [x + k * .25, -.752, z - .18]], St.stitch);
  if (!back) return;
  const brow = (y, zz, w, f) => [-1, -.82, -.55, -.2, 0, .2, .55, .82, 1].map(k => [x + k * w, y - (Math.abs(k) === 1 ? .02 : 0), zz + (Math.abs(k) > .7 ? f : 0) - (Math.abs(k) === 1 ? .06 : 0)]);
  add('cabin', 'soft', loft([brow(-.76, z - .16, .24, .07), brow(-.56, z - .27, .25, .08), brow(-.36, z - .35, .27, .08), brow(-.24, z - .39, .22, .03), brow(-.14, z - .43, .11, 0)]), { col: St.leather });
  for (const k of [-.55, .55]) stitch([[x + k * .24, -.74, z - .17], [x + k * .25, -.56, z - .268], [x + k * .27, -.36, z - .348], [x + k * .22, -.25, z - .386]], St.stitch);
  add('cabin', 'soft', box(.2, .14, .08, .035), { M: at([x, -.08, z - .46], [-.2, 0, 0]), col: St.leather });
}

// lofted dashboard: [z, y] profile, the same across the car except a dip in the cowl at the ends
function dash(B, St, o = {}) {
  const { add, loft, stitch, tube } = B;
  const xs = [.55, .3, 0, -.2, -.45, -.7, -1.0, -1.27];
  const row = (z, y, dz = 0) => xs.map(x => [x, y - (Math.abs(x + .36) > .8 ? .012 : 0), z + dz * Math.pow(Math.abs(x + .36) / .91, 2)]);
  const band = (mat, pts, col, uv) => add('cabin', mat, loft(pts.map(([z, y]) => row(z, y, -.04))), { col, uv });
  band('soft', [[1.04, -.215], [.9, -.195], [.76, -.2], [.705, -.21], [.69, -.228]], St.upper || St.leather);
  band(St.trim, [[.69, -.228], [.685, -.27], [.695, -.325]], St.trimCol, triUV(St.trim === 'tex_wood' ? 3.2 : 9));
  band('soft', [[.695, -.325], [.67, -.345], [.665, -.39], [.71, -.45]], St.leather);
  band('soft', [[.71, -.45], [.82, -.52], [.9, -.66]], St.lower);
  const line = (z, y) => row(z, y, -.04);
  stitch(line(.718, -.204), St.stitch); stitch(line(.66, -.353), St.stitch);
  add('cabin', 'metal', tube(line(.682, -.327), .0032, 6), { col: St.accent });
  add('cabin', 'amb', tube(line(.68, -.2285).filter(p => p[0] < -.19), .0028, 6), {});
  add('cabin', 'amb', tube(line(.68, -.2285).filter(p => p[0] > .2), .0028, 6), {});
  add('cabin', 'amb2', tube([[.45, -.56, .8], [.1, -.55, .78], [-.2, -.55, .76]], .0024, 6), {});
  add('cabin', 'amb2', tube([[-.55, -.55, .76], [-.9, -.55, .76], [-1.18, -.55, .73]], .0024, 6), {});
}
function binnacle(B, St) {
  const { add, loft, box, at, stitch } = B;
  const hood = (z, s, dy) => Array.from({ length: 11 }, (_, i) => { const a = PI - i / 10 * PI; return [Math.cos(a) * .2 * s, -.222 + Math.pow(Math.sin(a), .55) * (.108 + dy) * s, z]; });
  add('cabin', 'soft', loft([hood(.625, .99, -.006), hood(.618, 1.03, 0), hood(.66, 1.06, .006), hood(.75, 1.02, -.02), hood(.82, .9, -.05)]), { col: St.upper || [.012, .012, .013] });
  stitch(hood(.64, 1.045, .006), St.stitch);
  add('cabin', 'gloss', box(.37, .15, .02, .008), { M: at([0, -.21, .69]), col: [.004, .004, .005] });
}
function buttonRow(B, St, p, n, k, gap, rect, size = .02) {
  const { add, face, sh, box, B: _ } = B, M = face(p, n);
  for (let i = 0; i < k; i++) add('cabin', 'metal', B.box(size, size * .55, .01, .003), { M: sh(M, (i - (k - 1) / 2) * gap, 0, .004), col: St.accent.map(v => v * .65) });
  if (rect) add('cabin', 'emi_ui', new THREE.PlaneGeometry(k * gap, k * gap * rect[3] * 512 / (rect[2] * 1024)), { M: sh(M, 0, size * .95, .006), rect });
}
function startButton(B, St, p, n, r = .021) {
  const { add, face, sh, ring, disc, cyl } = B, M = face(p, n);
  add('cabin', 'metal', cyl(r * 1.25, .012, 28), { M: sh(M, 0, 0, .003), col: St.accent.map(v => v * .6) });
  add('cabin', 'emi_ui', disc(r), { M: sh(M, 0, 0, .0095), rect: UV(256, 0, 256, 256) });
  add('cabin', 'metal', ring(r * 1.06, .0022), { M: sh(M, 0, 0, .01), col: St.accent });
}
function console_(B, St, id, cx = -.36) {
  const { add, loft, box, at, cyl, ring, disc, face, sh, stitch, tube } = B;
  const path = [[.7, -.43, .1], [.62, -.5, .11], [.52, -.535, .115], [.3, -.555, .12], [.1, -.56, .12], [-.1, -.53, .12], [-.35, -.53, .12]];
  const row = ([z, y, w]) => [[cx + w + .015, -.85, z], [cx + w + .008, y - .04, z], [cx + w - .012, y, z], [cx, y + .006, z], [cx - w + .012, y, z], [cx - w - .008, y - .04, z], [cx - w - .015, -.85, z]];
  add('cabin', 'soft', loft(path.map(row)), { col: St.leather });
  add('cabin', St.trim, loft(path.slice(0, 5).map(([z, y, w]) => [-1, -.5, 0, .5, 1].map(k => [cx + k * (w - .022), y + .009, z]))), { col: St.trimCol, uv: triUV(St.trim === 'tex_wood' ? 3.2 : 9) });
  for (const s of [-1, 1]) { stitch(path.slice(0, 6).map(([z, y, w]) => [cx + s * (w - .004), y - .008, z]), St.stitch); add('cabin', 'amb2', tube(path.slice(0, 6).map(([z, y, w]) => [cx + s * (w - .019), y + .011, z]), .0022, 6), {}); }
  add('cabin', 'soft', box(.21, .06, .28, .028), { M: at([cx, -.515, -.14]), col: St.leather }); // armrest
  stitch([[cx - .07, -.483, 0], [cx - .07, -.483, -.28]], St.stitch); stitch([[cx + .07, -.483, 0], [cx + .07, -.483, -.28]], St.stitch);
  if (id === 'ghost') { add('cabin', 'metal', ring(.045, .006), { M: at([cx, -.535, .22], [PI / 2, 0, 0]), col: St.accent }); add('cabin', 'metal', cyl(.036, .022, 36), { M: at([cx, -.53, .22], [PI / 2, 0, 0]), col: St.accent }); add('cabin', 'gloss', disc(.03), { M: face([cx, -.5185, .22], [0, 1, 0], [0, 0, 1]), col: [.008, .008, .01] }); }
  else { // leather gaiter and selector
    add('cabin', 'soft', cyl(.045, .055, 24, .018), { M: at([cx, -.52, .36], [-PI / 2, 0, 0]), col: [.01, .01, .011] });
    add('cabin', 'metal', ring(.047, .0045), { M: at([cx, -.545, .36], [PI / 2, 0, 0]), col: St.accent });
    add('cabin', 'metal', cyl(.011, .06, 16), { M: at([cx, -.475, .36], [PI / 2, 0, 0]), col: St.accent });
    add('cabin', 'soft', box(.046, .055, .066, .022), { M: at([cx, -.43, .355], [.15, 0, 0]), col: [.012, .012, .013] });
    add('cabin', 'emi_ui', new THREE.PlaneGeometry(.036, .012), { M: face([cx, -.4015, .356], [0, 1, -.15], [0, 0, 1]), rect: UV(30, 390, 240, 60) });
    for (const z of [.22, .12]) { add('cabin', 'gloss', disc(.036), { M: face([cx + .03, -.5455, z], [0, 1, 0], [0, 0, 1]), col: [.002, .002, .002] }); add('cabin', 'metal', ring(.039, .0045), { M: at([cx + .03, -.545, z], [PI / 2, 0, 0]), col: St.accent }); }
  }
}
function pedals(B) {
  const { add, box, at } = B;
  for (const [x, y, w, h] of [[-.13, -.72, .055, .15], [-.01, -.69, .085, .065], [.19, -.7, .065, .16]]) {
    add('cabin', 'metal', box(w, h, .012, .005), { M: at([x, y, .86], [.45, 0, 0]), col: [.45, .46, .48] });
    for (let i = -1; i <= 1; i++) add('cabin', 'soft', box(w * .75, .008, .005, .002), { M: at([x, y + i * h * .26, .852 + i * h * .12], [.45, 0, 0]), col: [.006, .006, .006] });
  }
}

// ---- the three cars
function c7(B, St) {
  const { add, box, at, loft, tube, face, stitch, cyl } = B;
  shell(B, 'c7', St); dash(B, St); binnacle(B, St); wheel(B, 'c7', St); mirrors(B, St); console_(B, St, 'c7'); pedals(B);
  screen(B, St, 'scr_cluster', [0, -.2, .655], .3, .125);
  // driver-facing stack: hood, screen, slim vents, climate keys
  add('cabin', 'soft', loft([[[-.2, -.215, .66], [-.3, -.162, .635], [-.45, -.162, .655], [-.56, -.21, .7]], [[-.2, -.215, .72], [-.3, -.17, .72], [-.45, -.17, .73], [-.56, -.21, .76]]]), { col: St.leather });
  screen(B, St, 'scr_map', [-.355, -.228, .615], .2, .112);
  add('cabin', 'gloss', box(.29, .24, .05, .02), { M: at([-.35, -.31, .675], [0, .3, 0]), col: [.008, .008, .009] });
  for (const x of [-.29, -.43]) slotVent(B, St, [x, -.315, .625], .11, .03, [.3, .1, -1]);
  buttonRow(B, St, [-.36, -.37, .615], [.3, .2, -1], 6, .034, UV(520, 290, 500, 44), .027);
  for (const x of [-.24, -.48]) add('cabin', 'metal', cyl(.018, .028, 24), { M: face([x, -.395, .62], [.3, .2, -1]), col: St.accent });
  slotVent(B, St, [.33, -.262, .655], .13, .042, [-.15, 0, -1]); slotVent(B, St, [-1.08, -.262, .66], .15, .042, [.15, 0, -1]); slotVent(B, St, [-.68, -.262, .665], .18, .03);
  startButton(B, St, [.215, -.285, .665], [-.1, .1, -1]);
  // the tall wall between the console and the passenger, with its grab handle
  const bar = [[-.51, -.4, .68], [-.515, -.42, .5], [-.525, -.47, .28], [-.53, -.54, .02]];
  add('cabin', 'soft', loft([bar.map(p => [p[0] + .03, -.75, p[2]]), bar.map(p => [p[0] + .028, p[1] - .02, p[2]]), bar.map(p => [p[0], p[1] + .025, p[2]]), bar.map(p => [p[0] - .028, p[1] - .02, p[2]]), bar.map(p => [p[0] - .03, -.75, p[2]])]), { col: St.leather });
  add('cabin', 'tex_carb', tube(bar.map(p => [p[0], p[1] + .04, p[2] - .01]), .016, 12), { col: [1, 1, 1], uv: triUV(11) });
  stitch(bar.map(p => [p[0] - .024, p[1] + .004, p[2]]), St.stitch);
  seat(B, St, -.74, -.02); seat(B, St, 0, -.02, false);
}

function ghost(B, St) {
  const { add, box, at, face, sh, tube, ring, disc, cyl, loft } = B;
  shell(B, 'ghost', St); dash(B, St); binnacle(B, St); wheel(B, 'ghost', St); mirrors(B, St); console_(B, St, 'ghost'); pedals(B);
  screen(B, St, 'scr_cluster', [0, -.2, .655], .3, .125);
  screen(B, St, 'scr_map', [-.37, -.262, .63], .22, .09);
  // centre stack in veneer, two bullseyes, clock, keys
  add('cabin', 'tex_wood', box(.3, .22, .05, .015), { M: at([-.37, -.41, .685], [.1, 0, 0]), col: [1, 1, 1], uv: triUV(9) });
  for (const x of [-.52, -.22]) roundVent(B, St, [x, -.262, .645], .036, [0, .05, -1], true);
  roundVent(B, St, [.33, -.268, .65], .038, [-.1, .05, -1], true); roundVent(B, St, [-1.08, -.268, .65], .042, [.1, .05, -1], true);
  const C = face([-.72, -.275, .655], [.05, .05, -1]);
  add('cabin', 'emi_ui', disc(.04), { M: sh(C, 0, 0, .004), rect: UV(0, 0, 256, 256) }); add('cabin', 'metal', ring(.043, .0048), { M: sh(C, 0, 0, .006), col: St.accent });
  buttonRow(B, St, [-.37, -.35, .652], [0, .1, -1], 8, .03, UV(520, 290, 500, 44), .013);
  for (let i = -2; i <= 2; i++) add('cabin', 'metal', cyl(.012, .03, 20), { M: face([-.37 + i * .052, -.4, .658], [0, .1, -1]), col: St.accent });
  startButton(B, St, [.2, -.3, .665], [-.1, .1, -1], .018);
  add('cabin', 'metal', tube([[-.53, -.47, .665], [-.37, -.475, .665], [-.21, -.47, .665]], .004), { col: St.accent });
  seat(B, St, -.76, -.02); seat(B, St, 0, -.02, false);
  // the star roof: a few hundred points in the lining, one mesh
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lining = new MeshBVH(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(B.nodes.cabin.soft.ix.flatMap(i => B.nodes.cabin.soft.pos.slice(i * 3, i * 3 + 3)), 3)));
  const star = new THREE.OctahedronGeometry(1, 0); let stars = 0;
  for (let n = 0, tries = 0; n < 420 && tries < 3000; tries++) {
    const x = -1.12 + rnd() * 1.55, z = -.75 + rnd() * 1.17;
    const h = lining.raycastFirst(new THREE.Ray(V(x, .204, z), V(0, 1, 0)), THREE.DoubleSide);
    if (!h || h.point.y < .2) continue;
    const r = .0012 + rnd() ** 3 * .0019;
    stars++; add('cabin', 'amb2', star, { M: new THREE.Matrix4().compose(V(x, h.point.y - .0022, z), new THREE.Quaternion(), V(r, r * .6, r)) }); n++;
  }
  console.log('stars', stars);
}

async function gtr(B, St) {
  const { add } = B;
  const { load } = await import('./rawload.mjs');
  const parts = await load('gtr');
  const dz = .075, wc = V(.008, -.292, .385 + dz), wn = V(0, Math.sin(.37), -Math.cos(.37));
  const tris = [];
  for (const q of parts) {
    if (/glass|mirror/i.test(q.mn) || q.mn === 'plastic' && q.ix.every(i => q.pos[i][1] > .05)) continue;
    let mat = 'soft', col = [.012, .012, .013], uv;
    if (q.mn === 'leather') col = St.leather;
    else if (q.mn === 'interier1') col = St.lower;
    else if (q.mn === 'interier_plastic') col = [.014, .014, .016];
    else if (q.mn === 'aluminium') { mat = 'metal'; col = [.34, .35, .37]; }
    else if (q.mn === 'black_aluminium') { mat = 'gloss'; col = [.012, .012, .014]; }
    else if (q.mn === 'carbon') { mat = 'tex_carb'; col = [1, 1, 1]; uv = triUV(11); }
    else if (q.mn === 'RedMet') { mat = 'gloss'; col = [.3, .006, .006]; }
    const map = new Map(), P = [], I = [];
    for (let i = 0; i < q.ix.length; i += 3) {
      const t = [q.ix[i], q.ix[i + 1], q.ix[i + 2]], g = V(0, 0, 0);
      for (const k of t) g.add(V(q.pos[k])); g.multiplyScalar(1 / 3); g.z += dz;
      const d = g.clone().sub(wc), a = d.dot(wn), radial = d.clone().addScaledVector(wn, -a).length();
      if (a > -.075 && a < .13 && radial < .212) continue; // the raw steering wheel
      if (g.y > .05 || g.y > -.168 && (g.x > .17 || g.x < -1.12)) continue; // our own pillars, header and lining go above the belt line
      for (const k of t) { if (!map.has(k)) { map.set(k, P.length / 3); P.push(q.pos[k][0], q.pos[k][1], q.pos[k][2] + dz); } I.push(map.get(k)); }
    }
    if (!I.length) continue;
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    g = await thin(g, B.lite ? .09 : .22);
    g = g.toNonIndexed(); g.computeVertexNormals(); g = creased(g, .7);
    add('cabin', mat, g, { col, uv });
    const gi = g.toNonIndexed().attributes.position.array; for (let i = 0; i < gi.length; i++) tris.push(gi[i]);
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  const bvh = new MeshBVH(tg);
  const hit = p => bvh.raycastFirst(new THREE.Ray(V(0, 0, 0), V(p).normalize()), THREE.DoubleSide);
  // nearest raw surface inside a screen's outline, so the screen sits in front of it
  const front = (x, y, w, h) => { let z = 9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const h_ = hit([x + i * w / 5, y + j * h / 5, .6]); if (h_ && h_.point.z > .4) z = Math.min(z, h_.point.z); } return z === 9 ? .62 : z; };
  shell(B, 'gtr', St, false); wheel(B, 'gtr', St); mirrors(B, St);
  const cz = Math.max(.55, front(0, -.205, .25, .08)) - .004;
  screen(B, St, 'scr_cluster', [0, -.208, cz], .262, .105);
  const mz = Math.max(.52, front(-.372, -.247, .17, .09)) - .032;
  screen(B, St, 'scr_map', [-.372, -.245, mz], .19, .112);
  // hooded centre screen
  B.add('cabin', 'soft', B.loft([[[-.25, -.195, mz - .005], [-.28, -.172, mz - .025], [-.37, -.162, mz - .03], [-.47, -.172, mz - .022], [-.5, -.195, mz]], [[-.25, -.2, mz + .08], [-.28, -.182, mz + .08], [-.37, -.176, mz + .08], [-.47, -.182, mz + .08], [-.5, -.2, mz + .08]]]), { col: St.leather });
  B.stitch([[-.27, -.176, mz - .026], [-.37, -.16, mz - .031], [-.48, -.176, mz - .024]], St.stitch);
  const snap = (x, y, lift = .006) => { const h = hit([x, y, .6]); return h ? [x * (h.point.z - lift) / .6, y * (h.point.z - lift) / .6, h.point.z - lift] : null; };
  const scaled = (x, y, z) => [x, y, z];
  // round vents over the raw rings
  for (const [x, y] of [[.245, -.19], [-.215, -.215], [-.66, -.19], [-1.03, -.165]]) { const h = hit([x, y, .6]); if (h) roundVent(B, St, [h.point.x, h.point.y, h.point.z - .006], .034, [0, .05, -1]); }
  const sp = hit([.19, -.3, .58]); startButton(B, St, sp ? [sp.point.x, sp.point.y, sp.point.z - .012] : [.19, -.3, .56], [-.1, .2, -1], .019);
  const bp = hit([-.37, -.34, .58]); if (bp) buttonRow(B, St, [bp.point.x, bp.point.y - .012, bp.point.z - .03], [0, .25, -1], 4, .042, UV(0, 280, 520, 60), .028);
  // light strips along the raw dash and doors
  B.add('cabin', 'amb', B.tube([[-.5, -.262, mz - .002], [-.64, -.258, .6], [-.85, -.254, .61], [-1.08, -.25, .59]], .0028, 6), {});
  for (const [x, s] of [[.43, 1], [-1.15, -1]]) {
    B.add('cabin', 'amb', B.tube([[x - s * .02, -.232, .72], [x, -.245, .45], [x + s * .005, -.26, .15], [x, -.275, -.2]], .0028, 6), {});
    B.add('cabin', 'amb2', B.tube([[x - s * .02, -.5, .65], [x - s * .005, -.52, .35], [x, -.53, .0]], .0024, 6), {});
  }
  for (const x of [-.25, -.49]) B.add('cabin', 'amb2', B.tube([[x, -.47, .58], [x, -.56, .4], [x, -.6, .15], [x, -.6, -.1]], .0024, 6), {});
  pedals(B);
  // outer door skins and floor behind the raw parts, so nothing is see-through
  for (const [x, k] of [[.56, 1], [-1.28, -1]]) B.add('cabin', 'soft', B.loft([[0, -.23], [.12, -.245], [.24, -.3]].map(([w, y]) => [[x - k * w, y - .04, -.3], [x - k * w, y, .35], [x - k * w, y + .02, .68], [x - k * w, y + .03, .98]])), { col: St.lower });
  for (const x of [.56, -1.28]) B.add('cabin', 'soft', B.loft([-.2, -.55, -.92].map(y => [[x, y, -.8], [x, y, .1], [x, y, .95]])), { col: St.lower });
  B.add('cabin', 'soft', B.loft([[-.9, -.8], [-.95, .5], [-.6, 1.05]].map(([y, z]) => [[.57, y, z], [-.35, y, z], [-1.29, y, z]])), { col: [.005, .005, .006] });
  B.add('cabin', 'soft', B.loft([-.95, -.55, -.25].map(y => [[.57, y, -.82], [-.35, y, -.9], [-1.29, y, -.82]])), { col: St.lower });
  B.add('cabin', 'soft', B.loft([[[.56, -.2, .98], [.2, -.175, 1.0], [-.37, -.17, 1.0], [-.9, -.175, 1.0], [-1.28, -.2, .98]], [[.55, -.21, .84], [.2, -.2, .82], [-.37, -.2, .8], [-.9, -.2, .82], [-1.27, -.21, .84]]]), { col: St.leather });
}

// split normals only at real edges
function creased(g, cos) {
  const P = g.attributes.position, N = g.attributes.normal, map = new Map(), key = i => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i); let l = map.get(k); if (!l) map.set(k, l = []); l.push(i); }
  const out = new Float32Array(N.array.length);
  for (const l of map.values()) for (const i of l) { const a = V(N.getX(i), N.getY(i), N.getZ(i)), s = V(0, 0, 0); for (const j of l) { const b = V(N.getX(j), N.getY(j), N.getZ(j)); if (a.dot(b) > cos) s.add(b); } s.normalize(); out.set([s.x, s.y, s.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return (g.index ? g : mergeV(g));
}
const { mergeVertices: mergeV, MeshoptSimplifier } = await import('./cab_kit.mjs');
async function thin(g, ratio) {
  const m = mergeV(g, 1e-4), ix = new Uint32Array(m.index.array), pos = new Float32Array(m.attributes.position.array);
  if (ix.length < 600) return m;
  const [out] = MeshoptSimplifier.simplify(ix, pos, 3, Math.floor(ix.length * ratio / 3) * 3, .012);
  m.setIndex(new THREE.BufferAttribute(out, 1)); return m;
}

async function write(B, file, tex) {
  const doc = new Document(), buf = doc.createBuffer(), sc = doc.createScene();
  const mats = {};
  const mat = n => mats[n] ||= (() => {
    const m = doc.createMaterial(n).setRoughnessFactor(.6).setMetallicFactor(0).setDoubleSided(true);
    if (tex[n]) m.setBaseColorTexture(doc.createTexture(n).setImage(tex[n].img).setMimeType('image/webp')).setRoughnessFactor(tex[n].rough).setMetallicFactor(tex[n].metal);
    return m;
  })();
  let total = 0;
  for (const [name, byMat] of Object.entries(B.nodes)) {
    const me = doc.createMesh(name), nd = doc.createNode(name).setMesh(me);
    if (name === 'wheel') nd.setExtras({ c: WHEEL.c, tilt: WHEEL.tilt, r: B.wheelR }); else if (B.extras[name]) nd.setExtras(B.extras[name]);
    for (const [mn, b] of Object.entries(byMat)) {
      // drop vertices nothing uses
      const map = new Map(), pos = [], nor = [], uv = [], col = [], ix = [];
      for (const i of b.ix) { let j = map.get(i); if (j === undefined) { j = map.size; map.set(i, j); pos.push(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]); nor.push(b.nor[i * 3], b.nor[i * 3 + 1], b.nor[i * 3 + 2]); uv.push(b.uv[i * 2], b.uv[i * 2 + 1]); col.push(b.col[i * 3], b.col[i * 3 + 1], b.col[i * 3 + 2], 1); } ix.push(j); }
      const acc = (a, t) => doc.createAccessor().setArray(a).setType(t).setBuffer(buf);
      const p = doc.createPrimitive().setMaterial(mat(mn)).setIndices(acc(new Uint32Array(ix), 'SCALAR')).setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3'));
      if (tex[mn]) p.setAttribute('TEXCOORD_0', acc(new Float32Array(uv), 'VEC2'));
      if (name.startsWith('scr_') || name.startsWith('mir_')) p.setAttribute('TEXCOORD_0', acc(new Float32Array(uv), 'VEC2'));
      if (mn !== 'amb' && mn !== 'amb2') p.setAttribute('COLOR_0', acc(new Float32Array(col), 'VEC4'));
      me.addPrimitive(p); total += ix.length / 3;
    }
    sc.addChild(nd);
  }
  await doc.transform(dedup({ propertyTypes: ['Accessor', 'Texture'] }), prune({ keepAttributes: true, keepLeaves: true }), meshopt({ encoder: (await import('./cab_kit.mjs')).MeshoptEncoder, level: 'high' }));
  await (await makeIO()).write(file, doc);
  const { statSync } = await import('fs');
  console.log(path.basename(file), Math.round(total), 'tris', (statSync(file).size / 1024).toFixed(0), 'KB');
}

await makeIO();
for (const id of process.argv.slice(2)) for (const lite of [false, true]) {
  const B = builder(lite), St = STYLE[id];
  B.extras = {}; B.wheelR = St.wheel.r;
  await ({ gtr, c7, ghost })[id](B, St);
  await write(B, path.join(OUT, `${id}${lite ? '_m' : ''}.glb`), await textures(lite));
}
