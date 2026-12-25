// Photo-scanned surfaces (Poly Haven, CC0) packed into two texture arrays shared by the ground, the walls and the trees.
import * as THREE from 'three';
import { LITE } from './power.js';
export const SC = { snow: 0, crust: 1, asphalt: 2, salted: 3, concrete: 4, brick: 5, cast: 6, plaster: 7, shingle: 8, metal: 9, grass: 10, leaves: 11, wood: 12 };
const N = 13;
// layers with a roughness scan (r<k>.webp), carried in the colour array's alpha as 128 + variation
const ROUGH = [5, 6, 7, 8, 9, 12];
// linear mean colour of each scan: dividing by it turns a photo into detail that any paint colour can wear
const SRGB = [[166, 165, 167], [104, 104, 100], [135, 130, 127], [121, 116, 119], [106, 99, 88], [106, 83, 75], [141, 133, 111], [174, 173, 170], [87, 86, 82], [89, 88, 81], [97, 103, 70], [114, 87, 48], [55, 51, 48]];
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
export const MEAN = SRGB.map(c => new THREE.Vector3(...c.map(lin)));
// a device short of memory unpacks the pictures one after another
let last = Promise.resolve();
const grab = (...a) => { if (!LITE) return unpack(...a); const p = last.then(() => unpack(...a)); last = p.catch(() => {}); return p; };
async function unpack(url, width, height = width) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  const bitmap = await createImageBitmap(await response.blob(), {
    resizeWidth: width, resizeHeight: height, resizeQuality: 'high',
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const data = ctx.getImageData(0, 0, width, height).data; canvas.width = canvas.height = 1; return data;
}

const base = import.meta.env.BASE_URL + 'scan/';
function arrayTexture(data, size, aniso, color) {
  const t = new THREE.DataArrayTexture(data, size, size, N);
  t.format = color ? THREE.RGBAFormat : THREE.RGFormat;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };
  return t;
}

async function loadNormals(size, aniso) {
  const count = size * size;
  const data = new Uint8Array(count * 2 * N).fill(128);
  await Promise.all(SRGB.map(async (_, k) => {
    let pixels, yOffset;
    if (size === 1024) {
      // FSRCNN bake stores the two normal planes vertically in a monochrome texture.
      pixels = await grab(base + 'high/n' + k + '.webp', size, size * 2).catch(() => null);
      yOffset = count * 4;
    }
    if (!pixels) {
      pixels = await grab(base + 'n' + k + '.webp', size).catch(() => null);
      yOffset = 1;
    }
    if (!pixels) return;
    const start = k * count * 2;
    for (let i = 0; i < count; i++) {
      data[start + 2 * i] = pixels[4 * i];
      data[start + 2 * i + 1] = pixels[4 * i + yOffset];
    }
  }));
  return arrayTexture(data, size, aniso, false);
}

async function loadColors(size, aniso) {
  const stride = size * size * 4;
  const data = new Uint8Array(stride * N);
  await Promise.all(SRGB.map(async ([r,g,b], k) => {
    const pixels = await grab(base + 'c' + k + '.webp', size).catch(() => null);
    if (pixels) data.set(pixels, k * stride);
    else for (let i = k * stride; i < (k + 1) * stride; i += 4) {
      data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
    }
    // written into the array by hand: a canvas would premultiply the colour by an alpha
    const rough = ROUGH.includes(k) ? await grab(base + 'r' + k + '.webp', size).catch(() => null) : null;
    for (let i = 0; i < size * size; i++) data[k * stride + 4 * i + 3] = rough ? rough[4 * i] : 128;
  }));
  return arrayTexture(data, size, aniso, true);
}

export let scans = null;
const resolution = { low: 256, med: 512, high: 1024 };
let generation = 0;
export async function loadScans(quality) {
  const id = ++generation;
  const size = LITE > 1 ? 128 : resolution[quality], aniso = quality === 'low' ? 2 : 8;
  const colorSize = LITE ? 256 : quality === 'low' ? 512 : 1024;
  const refreshColor = scans?.col.value.image.width !== colorSize;
  if (!refreshColor && scans.nor.value.image.width === size) return;
  const [col, nor] = await Promise.all([
    refreshColor ? loadColors(colorSize, aniso) : null, loadNormals(size, aniso),
  ]);
  if (id !== generation) { col?.dispose(); nor.dispose(); return; }
  // Share the uniforms with already compiled ground and facade materials.
  if (!scans) scans = { col: { value: col }, nor: { value: nor } };
  else {
    if (col) {
      scans.col.value.dispose();
      scans.col.value = col;
    }
    scans.nor.value.dispose();
    scans.nor.value = nor;
  }
}
// GLSL shared by every shader that wears a scan
export const SCAN_GLSL = `
  precision highp sampler2DArray; uniform sampler2DArray tSC,tSN; uniform vec3 uMean[${N}];
  vec3 scD(vec2 p,int k){return texture(tSC,vec3(p,float(k))).rgb/uMean[k];}
  float scR(vec2 p,int k){return texture(tSC,vec3(p,float(k))).a-.502;}
  vec2 scN(vec2 p,int k){return (texture(tSN,vec3(p,float(k))).rg-.502)*2.;}`;
export const scanUniforms = sh => Object.assign(sh.uniforms, { tSC: scans.col, tSN: scans.nor, uMean: { value: MEAN } });
