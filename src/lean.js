// Phones have little memory to spare. Once a picture or shape is on the graphics chip, its working copy here is let go.
export const LEAN = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('lean');
export const leanTex = t => { if (!LEAN || !t) return t; const c = t.image; t.onUpdate = () => { t.onUpdate = null; if (c instanceof HTMLCanvasElement) c.width = c.height = 1; else if (t.image?.data) t.image.data = null; }; return t; };
const drop = function () { this.array = new this.array.constructor(0); };
export const leanGeo = g => { if (!LEAN || !g || g.userData.lean) return g; g.userData.lean = 1; g.computeBoundingSphere(); g.computeBoundingBox(); for (const k in g.attributes) g.attributes[k].onUpload?.(drop); g.index?.onUpload(drop); return g; };
