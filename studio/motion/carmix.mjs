// Do the stand-ins in carmodels.js (MIXES) cover every textured material of the car files? node studio/motion/carmix.mjs
import fs from 'node:fs';
const D = new URL('../../public/models/cars/', import.meta.url), src = fs.readFileSync(new URL('../../src/carmodels.js', import.meta.url), 'utf8');
const have = new Set(eval(src.match(/MIXES = (\[[^\]]*\])/)[1]).map(k => [...k].sort().join(''))), miss = new Map();
for (const f of fs.readdirSync(D).filter(f => f.endsWith('.glb'))) {
  const b = fs.readFileSync(new URL(f, D)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  for (const m of j.materials || []) {
    if (!/^tex/.test(m.name || '')) continue; const p = m.pbrMetallicRoughness || {};
    const k = [p.baseColorTexture && 'm', m.normalTexture && 'n', p.metallicRoughnessTexture && 'r', m.doubleSided && 'd', m.alphaMode === 'BLEND' && 'b', m.alphaMode === 'MASK' && 'c', m.extensions?.KHR_materials_clearcoat && 'l'].filter(Boolean).sort().join('');
    if (!have.has(k)) (miss.get(k) || miss.set(k, []).get(k)).push(f + ':' + m.name);
  }
}
for (const [k, l] of miss) console.log('MISSING', k || '(plain)', l.join(' '));
console.log(miss.size ? 'not covered: ' + miss.size : 'all car materials covered'); process.exit(miss.size ? 1 : 0);
