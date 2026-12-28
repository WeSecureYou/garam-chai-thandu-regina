// Every vehicle takes every kind of blow in plain node: nothing throws, how far the metal goes in at each speed, whether small knocks
// add up, and whether a friend who is told the damage string gets the same car. usage: node studio/motion/dent-test.mjs
import fs from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ resolve(s, c, next) { return /\?|\.css$/.test(s) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next(s, c); }, load(u, c, next) { return u.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(u), 'utf8') } : /\/src\/[^/]+\.js$/.test(u) ? { format: 'module', shortCircuit: true, source: "import.meta.env = { BASE_URL: 'http://localhost:1/' }; " + fs.readFileSync(new URL(u), 'utf8') } : next(u, c); } });
await import('./people/still.mjs'); process.on('unhandledRejection', () => { });
const { VEHICLES, createVehicle } = await import('../../src/vehicles.js'), { Car } = await import('../../src/actors.js');
let bad = 0, off = 0;
for (const id of Object.keys(VEHICLES)) try {
  const v = createVehicle(id, { seed: 7 }), s = v.spec, L = s.length / 2, W = s.width / 2;
  for (const [x, z, nx, nz, w] of [[0, L, 0, -1, W], [.3, L, 0, -1, .16], [0, -L, 0, 1, W], [W, .2, -1, 0, .45], [-W, L * .6, 1, 0, .2]]) { v.dent(x, z, nx, nz, 18, w); v.setDamage(.4); }
  for (const { m, base } of [{ m: v.shell.children?.[0], base: null }]) if (m?.geometry) for (const q of m.geometry.attributes.position.array) if (!Number.isFinite(q)) throw Error('not a number');
  const t = v.scars(), u = createVehicle(id, { seed: 7 }); u.scar(t, .4); const same = q => q.replace(/^.{9}|.{13}/g, d => d.length === 13 && d.slice(7, 9) === 'zz' ? d.slice(0, 7) + '00' + d.slice(9) : d); /* half a turn left is half a turn right */ if (same(u.scars()) !== same(t)) { bad++; console.log(id, 'string differs'); } if (v.squash) off = Math.max(off, ...v.squash.map((q, i) => Math.abs(q - u.squash[i]))); v.setDamage(0); if (v.squash || v.hurt) { bad++; console.log(id, 'repair leaves something'); }
} catch (e) { bad++; console.log(id, 'THROWS', e.message); }
console.log(`${Object.keys(VEHICLES).length} vehicles, ${bad} faults, a friend's crush off by at most ${(off * 100).toFixed(1)} cm`);
const G = { pool: {}, scene: { add() { }, remove() { } }, sfx() { }, wreck: { crash() { } }, time: 0, jolt() { }, q: {}, U: {} };
for (const [what, w] of [['a car or a wall', .95], ['a tree', .16]]) for (const kmh of [10, 20, 30, 40, 50, 60, 80, 100]) {
  const c = new Car('m5', 0, 0, 0, 'player', G); c.hit(kmh / 3.6, w === .16 ? .2 : 0, c.spec.length / 2, 0, -1, w); const H = c.hurt || { lamps: 0, glass: 0, eng: 0 };
  console.log(`${what} at ${kmh} km/h: in ${((c.v.squash?.[4] || 0) / .9 * 100).toFixed(1)} cm, damage ${(c.dmg * 100).toFixed(0)} %, lamps ${H.lamps ? 'out' : 'on'}, windscreen ${H.glass & 1 ? 'cracked' : 'whole'}, engine hurt ${(H.eng * 100).toFixed(0)} %`);
}
{ const c = new Car('m5', 0, 0, 0, 'player', G); for (let i = 0; i < 10; i++) c.hit(20 / 3.6, 0, c.spec.length / 2, 0, -1, .95); console.log(`ten knocks at 20 km/h: in ${((c.v.squash?.[4] || 0) / .9 * 100).toFixed(1)} cm, damage ${(c.dmg * 100).toFixed(0)} %`); }
process.exit(bad ? 1 : 0);
