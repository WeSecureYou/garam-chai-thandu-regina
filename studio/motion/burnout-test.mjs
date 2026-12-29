// Gas and handbrake from standstill, in plain node with the game's own driving model and each car's own setup: do the tyres spin, how
// soon, and does the car stay where it is. usage: node studio/motion/burnout-test.mjs [m5,rs6,sedan]
import fs from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ resolve(s, c, next) { return /\?|\.css$/.test(s) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next(s, c); }, load(u, c, next) { return u.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(u), 'utf8') } : /\/src\/[^/]+\.js$/.test(u) ? { format: 'module', shortCircuit: true, source: "import.meta.env = { BASE_URL: 'http://localhost:1/' }; " + fs.readFileSync(new URL(u), 'utf8') } : next(u, c); } });
globalThis.Path2D ??= function () { return new Proxy({}, { get: () => () => { } }); };
await import('./people/still.mjs'); process.on('unhandledRejection', () => { });
const { Car } = await import('../../src/actors.js'), { VEHICLES } = await import('../../src/vehicles.js'), S = await import('../../src/tune.js'), { LOOK_NEW } = await import('../../src/parts.js'), H = 1 / 60;
const Tune = Object.values(S).find(k => typeof k === 'function' && k.prototype?.configure), ids = process.argv[2]?.split(',') || Object.keys(VEHICLES).filter(i => !VEHICLES[i].twoWheeler);
let bad = 0;
for (const id of ids) for (const kit of [0, 1]) for (const st of [0, 1]) for (const roll of [0, 2]) {
  const G = { surface: () => ({ grip: 1, speed: 1, drag: 0, k: 'road' }), sky: { w: {} }, dial: { car: 1 }, player: {}, walls: { push: () => 0 }, hitPost: () => null, time: 0 }; G.tune = Object.assign(Object.create(Tune.prototype), { G });
  const c = Object.create(Car.prototype); Object.assign(c, { G, id, mode: 'player', spec: VEHICLES[id], x: 0, z: 0, yaw: 0, vx: 0, vz: roll, yr: 0, steer: 0, lean: 0, pitch: 0, ds: 0, slip: 0, burn: 0, dmg: 0, cs: [], r: 1, v: { spin() { } }, mine: 1 }); G.player.car = c;
  if (kit) try { G.tune.configure(c, { eng: 0, tur: 0, exh: 0, brk: 0, tyr: 0, sus: 0, nos: 0, col: '', glow: '', note: '', ...LOOK_NEW() }, 0); } catch (e) { console.log(id, 'setup:', e.message.slice(0, 80)); }
  let t = 0, at = 0, b8 = 0, far = 0, low = 1; for (let i = 0; i < 180; i++) { c.drive(H, 1, st, true); t += H; if (!at && c.burn > .5) at = t; if (i === 47) b8 = c.burn; if (i > 60) low = Math.min(low, c.burn); far = Math.max(far, Math.hypot(c.x, c.z)); }
  const ok = at && b8 > .5 && low > .5; if (!ok) bad++; if (!ok || process.argv[2]) console.log(ok ? 'ok  ' : 'FAIL', id.padEnd(9), kit ? 'own setup' : 'plain    ', st ? 'steering' : 'straight', `rolling at ${roll} m/s`, `| spins after ${at ? at.toFixed(2) + ' s' : 'never'}, after .8 s ${b8.toFixed(2)}, least later ${low.toFixed(2)}, turned ${(c.yaw * 57.3).toFixed(0)}, moved ${far.toFixed(1)} m`);
}
console.log(`${ids.length} vehicles, ${bad} faults`); process.exit(0);
