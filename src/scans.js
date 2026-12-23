// Photo-scanned surfaces (Poly Haven, CC0) packed into two texture arrays shared by the ground, the walls and the trees.
import * as THREE from 'three';
export const SC = { snow: 0, crust: 1, asphalt: 2, salted: 3, concrete: 4, brick: 5, cast: 6, plaster: 7, shingle: 8, metal: 9 };
const N = 10;
// linear mean colour of each scan: dividing by it turns a photo into detail that any paint colour can wear
const SRGB = [[166, 165, 167], [104, 104, 100], [91, 89, 85], [121, 116, 119], [106, 99, 88], [106, 83, 75], [141, 133, 111], [183, 182, 175], [87, 86, 82], [89, 88, 81]];
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
export const MEAN = SRGB.map(c => new THREE.Vector3(...c.map(lin)));
const grab = async (url, S) => { const b = await createImageBitmap(await (await fetch(url)).blob(), { resizeWidth: S, resizeHeight: S, resizeQuality: 'high' }); const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close(); return g.getImageData(0, 0, S, S).data; };
export let scans = null;
export async function loadScans(aniso, small) {
  const S = small ? 512 : 1024, M = small ? 256 : 512, C = new Uint8Array(S * S * 4 * N), D = new Uint8Array(M * M * 4 * N), base = import.meta.env.BASE_URL + 'scan/';
  C.fill(128); for (let i = 0; i < D.length; i += 4) { D[i] = D[i + 1] = 128; D[i + 2] = D[i + 3] = 255; } MEAN.forEach((_, k) => { const o = k * S * S * 4, c = SRGB[k]; for (let i = 0; i < S * S * 4; i += 4) { C[o + i] = c[0]; C[o + i + 1] = c[1]; C[o + i + 2] = c[2]; C[o + i + 3] = 255; } });
  await Promise.all(Array.from({ length: N }, async (_, k) => { try { const [c, n] = await Promise.all([grab(`${base}c${k}.webp`, S), grab(`${base}n${k}.webp`, M)]); C.set(c, k * S * S * 4); D.set(n, k * M * M * 4); } catch { /* a flat colour stands in */ } }));
  const mk = (d, s, srgb) => { const t = new THREE.DataArrayTexture(d, s, s, N); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; };
  return scans = { col: mk(C, S, true), nor: mk(D, M, false) };
}
// GLSL shared by every shader that wears a scan
export const SCAN_GLSL = `
  precision highp sampler2DArray; uniform sampler2DArray tSC,tSN; uniform vec3 uMean[${N}];
  vec3 scD(vec2 p,int k){return texture(tSC,vec3(p,float(k))).rgb/uMean[k];}
  vec2 scN(vec2 p,int k){return (texture(tSN,vec3(p,float(k))).rg-.502)*2.;}`;
export const scanUniforms = sh => Object.assign(sh.uniforms, { tSC: { value: scans.col }, tSN: { value: scans.nor }, uMean: { value: MEAN } });
