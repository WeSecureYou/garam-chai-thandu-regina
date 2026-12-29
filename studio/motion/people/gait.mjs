// Gait limits by numbers, in plain node: the real avatar, clips, foot planting and player steering, no pictures.
// usage: node studio/motion/people/gait.mjs [case name part]     (TRACE=1 prints every 4th frame of those cases)
import fs from 'node:fs';
const PUB = new URL('../../../public/people/', import.meta.url);
// just enough of a browser for the modules the avatar pulls in
const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === 'width' || k === 'height' || k === 'length' ? 0 : any(), apply: () => any(), construct: () => any(), set: () => true });
globalThis.__PEOPLE__ = ''; globalThis.self = globalThis; globalThis.window = globalThis;
globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1280; globalThis.innerHeight = 800; globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.location = { search: '', hostname: '', href: '' };
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.addEventListener = () => {};
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => any(), style: {} }), addEventListener() {} };
const THREE = await import('three');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
const { RealisticAvatar } = await import('../../../src/avatars.js');
const { steer, motion, RUN } = await import('../../../src/moves.js');

// a .glb without its pictures, which node cannot decode and the bones do not need
async function load(file) {
  const b = fs.readFileSync(new URL(file, PUB)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n));
  delete j.images; delete j.textures; delete j.samplers;
  for (const m of j.materials || []) for (const k of Object.keys(m)) if (k !== 'name') delete m[k];
  j.extensionsUsed = []; delete j.extensionsRequired;
  let s = JSON.stringify(j); while (Buffer.byteLength(s) % 4) s += ' ';
  const rest = b.subarray(20 + n), head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4);
  head.writeUInt32LE(20 + Buffer.byteLength(s) + rest.length, 8); head.writeUInt32LE(Buffer.byteLength(s), 12); head.write('JSON', 16);
  const all = Buffer.concat([head, Buffer.from(s), rest]);
  return new Promise((ok, no) => new GLTFLoader().parse(all.buffer.slice(all.byteOffset, all.byteOffset + all.length), '', ok, no));
}
const manifest = JSON.parse(fs.readFileSync(new URL('manifest.json', PUB)));
const clips = {}, meta = {};
for (const f of ['anims.glb', 'walks.glb'].filter(f => fs.existsSync(new URL(f, PUB)))) { const g = await load(f); for (const c of g.animations) clips[c.name] = c; Object.assign(meta, g.parser.json.asset.extras?.anims); }
const models = {};
for (const id of ['m_dhruvil', 'm_elder', 'f_auntie']) { const m = manifest.avatars.find(a => a.id === id); if (m) models[id] = { scene: (await load(m.file)).scene, meta: m, anims: { clips, meta } }; }

const DT = 1 / 60, hyp = Math.hypot;
function body(model, look, seed) {
  const av = new RealisticAvatar(models[model] || models.m_dhruvil, look, seed), scene = new THREE.Scene(), group = new THREE.Group();
  scene.add(group); group.add(av.root); av.applyLod(0); if (process.env.NOPLANT) av.legs = [{}, {}];
  return { av, scene, group };
}
const bone = (av, n) => av.bones.get('Bip01_' + n);
const at = (av, n) => bone(av, n).getWorldPosition(new THREE.Vector3());

// one run: `drive(t, P)` says what the person wants to do; returns a row per frame
function run(B, drive, T, player) {
  const { av, scene, group } = B, P = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, y: 0, fy: 0, landT: 0, jumpT: 0, v: 0 }, rows = [];
  let rest = null;
  let seed = 7;
  for (let t = -2, DT = 1 / 60; t < T; t += DT) {
    // JIT=1: frames of uneven length, as on a busy machine
    DT = process.env.JIT && t >= 0 && (seed = seed * 16807 % 2147483647) % 7 === 0 ? 1 / 16 : 1 / 60;
    const d = drive(Math.max(0, t), P); let v, state, m = null;
    const sp = t < 0 ? 0 : d.sp;
    if (player) {
      steer(P, DT, d.yaw ?? 0, sp > 0 ? 1 : 0, sp, false); P.x += P.vx * DT; P.z += P.vz * DT; v = hyp(P.vx, P.vz);
      state = v > 3.4 ? 'run' : v > .25 ? 'walk' : 'idle'; m = motion(P, false);
    } else {
      const k = 1 - Math.exp(-DT * 4.5); P.vx += (0 - P.vx) * k; P.vz += (sp - P.vz) * k; P.z += P.vz * DT; v = hyp(P.vx, P.vz);
      state = v > 2.6 ? 'run' : v > .12 ? 'walk' : 'idle';
    }
    if (d.turn !== undefined && t >= 0) { P.yaw = d.turn; }
    group.position.set(P.x, 0, P.z); group.rotation.set(0, P.yaw, 0);
    av.update(DT, { speed: v, state, motion: m, hurt: d.hurt || 0 }, group); scene.updateMatrixWorld(true);
    const f = ['L', 'R'].map(s => ({ toe: at(av, s + '_Toe0'), ank: at(av, s + '_Foot'), on: !!av.feet?.f[s === 'L' ? 0 : 1].on }));
    const pel = at(av, 'Pelvis').y;
    if (t < 0) { rest = { toe: Math.min(f[0].toe.y, f[1].toe.y), ank: Math.min(f[0].ank.y, f[1].ank.y), pel }; continue; }
    rows.push({ t, v, f, pel: rest.pel - pel, sink: av.feet?.drop || 0, phase: av.phase, rest });
  }
  return rows;
}

function measure(rows) {
  const r0 = rows[0].rest, up = (q, k) => q[k].y - r0[k];
  const flat = q => up(q, 'toe') < .018 && up(q, 'ank') < .018, down = q => up(q, 'toe') < .03 || up(q, 'ank') < .025;
  let sep = 0, flatSep = 0, pel = 0, sink = 0, lifts = 0, lands = 0, bad = 0, dist = 0, air = 0, stride = 0;
  const slide = [], was = [null, null], touch = [], foot = [];
  for (let n = 0; n < rows.length; n++) {
    const r = rows[n], [a, b] = r.f, d = hyp(a.ank.x - b.ank.x, a.ank.z - b.ank.z);
    sep = Math.max(sep, d); if (flat(a) && flat(b)) flatSep = Math.max(flatSep, d);
    pel = Math.max(pel, r.pel); sink = Math.max(sink, r.sink);
    if (!down(a) && !down(b)) air++;
    for (let i = 0; i < 2; i++) {
      const q = r.f[i], c = was[i]; if (n && q.on && !rows[n - 1].f[i].on && foot.at(-1)?.[1] !== i && rows.slice(n, n + 9).every(z => z.f[i].on)) foot.push([r.t, i]);
      if (down(q)) {
        if (!c) {
          was[i] = { x: q.toe.x, z: q.toe.z, d: 0, n: 1 };
          if (n > 2 && !down(rows[n - 1].f[i]) && !down(rows[n - 2].f[i])) { // a footfall
            touch.push(r.t); const o = r.f[1 - i];
            if (r.v > .5 && down(o)) { lands++; if (up(o, 'ank') < .012) bad++; else lifts++; }
          }
        } else { if (up(q, 'toe') < .03) { const step = hyp(q.toe.x - c.x, q.toe.z - c.z); c.d += step; if (process.env.SLIDE && step > .006) console.log(`   slip t ${r.t.toFixed(2)} foot ${i} ${cm(step)} cm, toe up ${cm(up(q, 'toe'))} heel ${cm(up(q, 'ank'))} ${q.on ? 'locked' : 'free'} v ${r.v.toFixed(2)}`); } c.x = q.toe.x; c.z = q.toe.z; c.n++; }
      } else if (c) { if (c.n >= 3) slide.push(c.d); was[i] = null; }
    }
  }
  for (const c of was) if (c && c.n >= 3) slide.push(c.d);
  const gap = [[], []]; for (let k = 1; k < foot.length; k++) if (foot[k][1] !== foot[k - 1][1] && foot[k][0] - foot[k - 1][0] < 1.5) gap[foot[k - 1][1]].push(foot[k][0] - foot[k - 1][0]); const mean = q => q.length ? q.reduce((x, y) => x + y, 0) / q.length : 0; // how long each foot carries until the other one lands
  slide.sort((x, y) => x - y);
  const cyc = rows.reduce((s, r, n) => n ? s + ((r.phase - rows[n - 1].phase + 1) % 1) : 0, 0);
  return {
    carry: [mean(gap[0]), mean(gap[1])], sep, flatSep, pel, sink, air: air / rows.length, heel: lands ? bad / lands : 0, lands,
    hz: touch.length > 1 ? (touch.length - 1) / (touch.at(-1) - touch[0]) : 0, cad: 2 * cyc / (rows.at(-1).t - rows[0].t),
    slide: slide.length ? slide[slide.length >> 1] : 0, worst: slide.at(-1) || 0,
  };
}

const cm = x => (x * 100).toFixed(0).padStart(4), F = (x, n = 1) => x.toFixed(n).padStart(4);
const cases = [];
const player = () => body('m_dhruvil', { id: 'jigo', player: true, height: 1.78 }, 1);
const go = (name, lim, B, drive, T, from = 0, to = T, isPlayer = true) => cases.push({ name, lim, B, drive, T, from, to, isPlayer });
// [max foot-to-foot, max flat-flat, max hip drop] in metres
const W = [.75, .6, .04], J = [1.1, .6, .06], S = [.5, .5, .04], R = [2, .6, .12];
go('player walk 1.4', W, player, () => ({ sp: 1.4 }), 4, 1.2);
go('player walk start', S, player, () => ({ sp: 1.4 }), 4, 0, .55);
go('player walk stop', S, player, t => ({ sp: t < 2 ? 1.4 : 0 }), 3.5, 2);
go('player jog 2.6', J, player, () => ({ sp: 2.6 }), 4, 1.2);
go('player jog start', [.75, .5, .06], player, () => ({ sp: 2.6 }), 4, 0, .5);
go('player jog stop', [.75, .5, .06], player, t => ({ sp: t < 2 ? 2.6 : 0 }), 3.5, 2);
go('player sprint', R, player, () => ({ sp: RUN }), 4, 1.5);
go('player sprint stop', [1.3, .6, .1], player, t => ({ sp: t < 2 ? RUN : 0 }), 4, 2);
go('player turn', S, player, t => ({ sp: 0, turn: Math.min(1, t / .66) * Math.PI }), 3);
for (const [who, look, seed] of [['old man', { age: 72, height: 1.68 }, 3], ['old woman', { age: 66, height: 1.6 }, 11], ['young', { age: 22, height: 1.76 }, 5], ['mid', { age: 41, height: 1.72 }, 8]]) {
  const model = who === 'old woman' ? 'f_auntie' : who === 'old man' ? 'm_elder' : 'm_dhruvil', B = () => body(model, look, seed);
  const sp = b => b.av.style?.sp || 1.2;
  const lazy = (name, lim, drive, T, from, to) => { let b; go(name, lim, () => (b = B()), t => drive(t, sp(b)), T, from, to, false); };
  lazy(who + ' walk', W, (t, s) => ({ sp: s }), 5, 1.5);
  lazy(who + ' start', S, (t, s) => ({ sp: s }), 3, 0, .6);
  lazy(who + ' stop', S, (t, s) => ({ sp: t < 2.5 ? s : 0 }), 4, 2.5);
}

// hurt: the player at the speed that is left, and three people in the street, each on their own sore leg; the last figure is
// how long the sore leg carries against the good one
const H = [.75, .6, .06];
go('hurt player', H, player, () => ({ sp: 1.1, hurt: 1 }), 7, 2); go('hurt player half', H, player, () => ({ sp: 1.7, hurt: .5 }), 7, 2);
for (const [who, model, look, seed] of [['old man', 'm_elder', { age: 72, height: 1.68 }, 3], ['woman', 'f_auntie', { age: 36, height: 1.6 }, 12], ['young', 'm_dhruvil', { age: 22, height: 1.76 }, 6]]) go('hurt ' + who, H, () => body(model, look, seed), () => ({ sp: 1, hurt: 1 }), 7, 2, 7, false);
go('hurt start', S, player, () => ({ sp: 1.1, hurt: 1 }), 4, 0, .55); for (const at of [2, 2.3, 2.6, 2.9]) go(`hurt stop at ${at}`, S, player, t => ({ sp: t < at ? 1.1 : 0, hurt: 1 }), at + 1.6, at + .3);

// the slow walker stopping at any point of the stride
for (let i = 0; i < 12; i++) {
  const at = 2 + i * .12, B = () => { const b = body('m_elder', { age: 72, height: 1.72 }, 3); b.av.style = { stoop: .12, chin: .05, wide: 0, glance: 0, walk: 'slow', sp: .85, arms: 'swing' }; b.av.gait = 'slow'; return b; };
  go('slow stop at ' + at.toFixed(2), S, B, t => ({ sp: t < at ? .85 : 0 }), at + 2, at - .2, at + 2, false);
}

// and the player pulling up from a jog or a walk at any point of the stride (from .3 s after, when the last full stride is over)
for (const [n, v] of [['jog', 2.6], ['walk', 1.4]]) for (let i = 0; i < 10; i++) { const at = 1.5 + i * .09; go(`${n} stop at ${at.toFixed(2)}`, S, player, t => ({ sp: t < at ? v : 0 }), at + 2, at + .3, at + 2); }

const only = process.argv[2];
let fails = 0;
console.log('case                  sep flat  pel sink  air heel  step/s cad slide worst  (cm; hz)');
for (const c of cases) {
  if (only && !c.name.includes(only)) continue;
  const body_ = c.B(), rows = run(body_, c.drive, c.T, c.isPlayer).filter(r => r.t >= c.from && r.t <= c.to), m = measure(rows);
  const over = [m.sep > c.lim[0] + .005 && 'sep', m.flatSep > c.lim[1] + .005 && 'flat', m.pel > c.lim[2] + .005 && 'hips', m.slide > .02 && 'slide', c.name.startsWith('hurt') && c.T === 7 && !(m.carry[body_.av.sore] / m.carry[1 - body_.av.sore] < .88) && 'even'].filter(Boolean);
  fails += over.length ? 1 : 0;
  console.log(c.name.padEnd(20), cm(m.sep), cm(m.flatSep), cm(m.pel), cm(m.sink), F(m.air), F(m.heel), F(m.hz), F(m.cad), cm(m.slide), cm(m.worst), c.name.startsWith('hurt') && c.T === 7 ? `${'LR'[body_.av.sore]} ${F(m.carry[body_.av.sore], 2)}:${F(m.carry[1 - body_.av.sore], 2)} s` : '', over.length ? 'OVER ' + over.join(' ') : '');
  if (process.env.TRACE) for (let i = 0; i < rows.length; i += +process.env.TRACE > 1 ? +process.env.TRACE : 4) {
    const r = rows[i], [a, b] = r.f, o = r.rest;
    console.log(`  t ${r.t.toFixed(2)} v ${r.v.toFixed(2)} sep ${cm(hyp(a.ank.x - b.ank.x, a.ank.z - b.ank.z))} pel ${cm(r.pel)} sink ${cm(r.sink)} ` + r.f.map(q => `| z ${cm(q.ank.z)} heel ${cm(q.ank.y - o.ank)} toe ${cm(q.toe.y - o.toe)} ${q.on ? 'L' : ' '}`).join(' '));
  }
}
console.log(fails ? `${fails} cases over a limit` : 'all limits met');
