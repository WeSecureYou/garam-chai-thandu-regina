// How a car moves in a hit, in plain node with the game's own bodies: speed lost in the blow, bounce, spin, and how far it slides until
// it stands, with the driver off the pedals. usage: node studio/motion/blow-test.mjs [m5]
import fs from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ resolve(s, c, next) { return /\?|\.css$/.test(s) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next(s, c); }, load(u, c, next) { return u.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(u), 'utf8') } : /\/src\/[^/]+\.js$/.test(u) ? { format: 'module', shortCircuit: true, source: "import.meta.env = { BASE_URL: 'http://localhost:1/' }; " + fs.readFileSync(new URL(u), 'utf8') } : next(u, c); } });
await import('../../studio/motion/people/still.mjs'); process.on('unhandledRejection', () => { });
const { Car, Traffic } = await import('../../src/actors.js'), id = process.argv[2] || 'm5', deg = r => (r * 57.3).toFixed(0);
let wall = null, post = null;
const G = { pool: {}, scene: { add() { }, remove() { } }, sfx() { }, wreck: { crash() { } }, time: 0, jolt() { }, q: {}, U: {}, bark() { }, horn() { }, crime() { }, lines: { pick() { } }, brain: { did() { } }, dial: {}, sky: { w: {} }, surface: () => ({ grip: 1, drag: 0, k: '' }), player: {},
  walls: { push(p, r) { if (!wall) return null; const [nx, nz, d] = wall, o = p.x * nx + p.z * nz - d - r; if (o >= 0) return null; p.x -= nx * o; p.z -= nz * o; return { x: nx, z: nz }; } },
  hitPost(p, r) { if (!post) return null; const dx = p.x - post[0], dz = p.z - post[1], d = Math.hypot(dx, dz), R = r + .14; if (d >= R || d < 1e-6) return null; p.x = post[0] + dx / d * R; p.z = post[1] + dz / d * R; return { x: dx / d, z: dz / d }; } };
const T = Object.assign(Object.create(Traffic.prototype), { G }), H = 1 / 60;
console.log('what                 km/h  after the blow   bounced   spin    turned   slid    stands after  dent   health   what is broken      second car');
for (const [name, set] of [
  ['wall, square', (a, L, W) => { wall = [0, -1, -(L / 2 + 6)]; }], ['wall at 45 deg', (a, L, W) => { const s = Math.SQRT1_2; wall = [-s, -s, -(L / 2 + 8) * s]; }], ['wall, scraping 12 deg', a => { a.yaw = .21; const v = a.vz; a.vx = Math.sin(.21) * v; a.vz = Math.cos(.21) * v; wall = [-1, 0, -(1.6 + a.spec.width / 2)]; }],
  ['tree, middle', (a, L) => { post = [.05, L / 2 + 6]; }], ['tree, 35 cm off middle', (a, L) => { post = [.35, L / 2 + 6]; }], ['tree, corner', (a, L, W) => { post = [W * .38, L / 2 + 6]; }],
  ['parked car, square', (a, L, W, b) => { b.z = L / 2 + b.spec.length / 2 + 6; b.x = .1; b.mode = 'parked'; }], ['parked car, corner', (a, L, W, b) => { b.z = L / 2 + b.spec.length / 2 + 6; b.x = W * .7; b.mode = 'parked'; }], ['side of a car', (a, L, W, b) => { b.yaw = Math.PI / 2; b.z = L / 2 + b.spec.width / 2 + 6; b.x = 1.1; b.mode = 'loose'; }], ['head-on', (a, L, W, b, v) => { b.yaw = Math.PI; b.z = L / 2 + b.spec.length / 2 + 12; b.x = .45; b.mode = 'loose'; b.vz = -v; }],
]) for (const kmh of [20, 40, 60, 80, 100]) {
  wall = post = null; const a = new Car(id, 0, 0, 0, 'player', G), b = new Car('sedan', 900, 0, 0, 'parked', G), v = kmh / 3.6; G.player.car = a; a.vz = v; set(a, a.spec.length, a.spec.width, b, v);
  let t = 0, hit = 0, after = 0, back = 0, spin = 0, x0 = 0, z0 = 0, y0 = 0, stop = 0, path = 0; const y = [Math.sin(a.yaw), Math.cos(a.yaw)];
  for (let i = 0; i < 60 * 9; i++) {
    const was = Math.hypot(a.vx, a.vz); a.drive(H, 0, 0, false); if (Math.abs(b.vx) + Math.abs(b.vz) > .05 || Math.abs(b.yr) > .02) b.drive(H, 0, 0, b.mode === 'parked'); T.pair(a, b); t += H; G.time = t; const s = Math.hypot(a.vx, a.vz);
    if (!hit && was - s > 1) { hit = t; x0 = a.x; z0 = a.z; y0 = a.yaw; } if (hit && t - hit < .12) after = s; if (hit) { path += s * H; spin = Math.max(spin, Math.abs(a.yr)); back = Math.min(back, a.vx * y[0] + a.vz * y[1]); if (!stop && s < .3 && Math.abs(a.yr) < .1) stop = t - hit; if (stop && t - hit > stop + .5) break; }
  }
  console.log(name.padEnd(22), String(kmh).padStart(3), `${(after * 3.6).toFixed(0)} km/h`.padStart(12), `${(-back * 3.6).toFixed(1)} km/h`.padStart(12), `${deg(spin)}/s`.padStart(8), `${deg(a.yaw - y0)}`.padStart(6), `${path.toFixed(1)} m`.padStart(9), `${stop ? stop.toFixed(1) : '>8'} s`.padStart(9), `${((a.v.squash ? Math.max(...a.v.squash) : 0) / .9 * 100).toFixed(0)} cm`.padStart(8), `-${(a.dmg * 100).toFixed(0)} %`.padStart(7), ((h => h ? [h.lamps ? h.lamps % 5 ? 'one lamp' : 'lamps' : '', h.glass & 1 ? 'windscreen' : '', h.eng > .12 ? 'steam' : ''].filter(Boolean).join(', ') : '')(a.hurt)).padStart(22), b.x < 800 ? `      ${Math.hypot(b.vx, b.vz).toFixed(1)} m/s, turned ${deg(b.yaw - (name === 'head-on' ? Math.PI : name[0] === 's' ? Math.PI / 2 : 0))}` : '');
}
process.exit(0);
