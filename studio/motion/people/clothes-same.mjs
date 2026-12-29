// Are the winter clothes still cut exactly as before? Compares src/winter.js with another copy of it, number by number, on
// every body, and times both. usage: git show <rev>:src/winter.js > src/_winter_old.js; node studio/motion/people/clothes-same.mjs
import fs from 'node:fs';
import { glb, THREE } from './still.mjs';
const A = await import('../../../src/_winter_old.js'), B = await import('../../../src/winter.js');
const M = JSON.parse(fs.readFileSync(new URL('../../../public/people/manifest.json', import.meta.url))).avatars, col = Array(9).fill('#222222'), T = [0, 0]; let same = 0, bad = 0;
const pack = worn => worn.map(w => [w.trim, w.coat?.geometry].filter(Boolean).map(g => [g.index.array, ...Object.keys(g.attributes).sort().map(k => g.attributes[k].array)])).flat(2);
for (const [n, m] of M.entries()) { const { scene } = await glb(m.file); scene.updateMatrixWorld(true); const mesh = [], low = new Set(); scene.traverse(o => { if (o.isSkinnedMesh) { mesh.push(o); o.geometry.computeBoundingSphere(); o.boundingSphere = o.geometry.boundingSphere; if ((o.name || o.parent?.name || '').includes('lod1')) low.add(o); } });
  for (const [k, o] of [[1, 1, 1, 0], [0, 0, 0, 1], [1, 0, 1, 2], [0, 1, 1, 0]].entries()) for (const hero of [false, true]) { const style = { hero, toque: !!o[0], scarf: !!o[1], hood: !!o[2], bag: o[3], col }, out = [];
    for (const [i, W] of (n + k & 1 ? [[0, A], [1, B]] : [[1, B], [0, A]])) { const t = performance.now(); out[i] = W.dress(mesh, q => low.has(q), m, style, false); T[i] += performance.now() - t; for (const w of out[i]) w.coat?.removeFromParent(); }
    const [a, b] = out.map(pack), ok = a.length === b.length && a.every((x, i) => x.length === b[i].length && x.every((v, j) => v === b[i][j])); ok ? same++ : (bad++, console.log('DIFFERENT', m.id, JSON.stringify(o), hero)); } }
console.log(`${same} outfits the same, ${bad} different; before ${T[0].toFixed(0)} ms, now ${T[1].toFixed(0)} ms`); process.exit(bad ? 1 : 0);
