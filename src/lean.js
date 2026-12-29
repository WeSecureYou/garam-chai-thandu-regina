// Once a picture or shape is on the graphics chip, its working copy here is let go: on every device, not only phones. On High the copies
// were 1 GB, and Safari stops the game about 0.15 s every half minute to clean up when a page holds that much.
export const LEAN = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('lean');
export const leanTex = t => { if (!t) return t; const c = t.image; t.onUpdate = () => { t.onUpdate = null; if (c instanceof HTMLCanvasElement) c.width = c.height = 1; else if (t.image?.data) t.image.data = null; }; return t; };
const drop = function () { this.array = new this.array.constructor(0); };
export const leanGeo = g => { if (!g || g.userData.lean) return g; g.userData.lean = 1; g.boundingSphere || g.computeBoundingSphere(); g.boundingBox || g.computeBoundingBox(); for (const k in g.attributes) g.attributes[k].onUpload?.(drop); g.index?.onUpload(drop); return g; };
// Models carry bump and shine pictures that phones never use: they are skipped before they are unpacked (4 to 16 MB each).
export const leanLoad = l => { if (LEAN) l.register(p => ({ name: 'lean', beforeRoot() { for (const m of p.json.materials || []) { const b = m.pbrMetallicRoughness; delete m.normalTexture; delete m.occlusionTexture; if (b?.metallicRoughnessTexture) { delete b.metallicRoughnessTexture; b.roughnessFactor = .78; } } return null; } })); return l; };
export const CAP = { model: 512 };
// Loaded models on phones: colour only, at a size that fits a phone screen. Bumps and shine maps are left out and the
// unpacked pictures (4 MB each) are let go of at once.
export const leanModel = (scene, max = CAP.model) => {
  if (!LEAN) return scene; const done = new Set();
  scene.traverse(o => { for (const m of [].concat(o.material || [])) {
    if (done.has(m)) continue; done.add(m);
    if (m.roughnessMap) m.roughness = .78;
    for (const k of ['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k]) { m[k].source.data?.close?.(); m[k].dispose(); m[k] = null; }
    const t = m.map, i = t?.image; if (!i || done.has(t)) continue; done.add(t); const s = Math.min(1, max / Math.max(i.width, i.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * s)); c.height = Math.max(1, Math.round(i.height * s)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i.close?.(); t.image = c; t.needsUpdate = true; leanTex(t);
  } }); return scene;
};
