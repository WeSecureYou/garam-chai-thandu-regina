// Where the map stops: sends thousands of planned drives over the real road map, in plain node, and counts those that end on a
// road nobody can leave. Then drives one car to such an end. usage: node studio/motion/dead-end.mjs [drives]
import fs from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ resolve(s, c, next) { return /\?|\.css$/.test(s) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next(s, c); }, load(u, c, next) { return u.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(u), 'utf8') } : /\/src\/[^/]+\.js$/.test(u) ? { format: 'module', shortCircuit: true, source: "import.meta.env = { BASE_URL: '/' }; " + fs.readFileSync(new URL(u), 'utf8') } : next(u, c); } });
await import('./people/still.mjs');
const { parseMap } = await import('../../src/world.js'), { RoadPath, Traffic, isExpressway } = await import('../../src/actors.js');
const M = parseMap(JSON.parse(fs.readFileSync(new URL('../../public/map.json', import.meta.url)))), n = +process.argv[2] || 4000;
let a = 7; Math.random = () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const L = M.edges.filter(e => e.main && e.len > 24 && e.c < 4);
{ const p = new RoadPath(M, L[0], 1, 8, .5), t = performance.now(); p.extend(); console.log('first look for roads without a way on:', (performance.now() - t).toFixed(1), 'ms'); }
for (const slow of [false, true]) {
  let dead = 0, km = 0, near = 0, turns = 0; const at = new Map();
  for (let i = 0; i < n; i++) {
    let e; do e = L[Math.random() * L.length | 0]; while (slow && isExpressway(M, e)); const S = M[slow ? 'noWayS' : 'noWay']; if (S?.has(e)) continue; // spawnAI leaves these out too
    const p = new RoadPath(M, e, e.one || Math.random() < .5 ? 1 : -1, 8, Math.random()); p.slow = slow; let was = p.e; for (let k = 0; k < 60 && !p.dead; k++) { p.extend(); if (p.e === was && !p.dead) turns++; was = p.e; } km += p.len / 1000;
    if (p.dead) { dead++; const x = M.nodes[p.node * 2], z = M.nodes[p.node * 2 + 1]; at.set(p.node, (at.get(p.node) || 0) + 1); if (Math.hypot(x, z) < 5000) near++; }
  }
  console.log(slow ? 'rickshaws, chakdos, ploughs, city buses' : 'cars', `${n} drives, ${km.toFixed(0)} km: ${dead} end where there is no way on, ${near} of them within 5 km of the middle, at ${at.size} places; ${turns} turn back`);
}
