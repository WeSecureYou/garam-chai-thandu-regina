// Convert raw GLBs (m2, c7, urus) into game cars:
// public/models/cars/<id>.glb (40-60k tris, <=900 KB) and <id>_m.glb (14-18k tris, <=300 KB)
// Plus S/nc/spec-<id>.json with dimensions, lamps, exhausts, CABS, counts, sizes.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplifyPrimitive, meshopt, textureCompress, prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const S = '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad';
const REPO = '/Users/dap711/.t3/scratch/2026-12-23-build-a-gta-6-type-783cc5ca';
const OUT_DIR = process.env.OUT_DIR || path.join(REPO, 'public/models/cars');
const HQ = +process.env.HQ || 1; // how many times more triangles than the plain targets: for the base that cars-finish.mjs works on
const SPEC_DIR = path.join(S, 'nc');

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const mul = (m, v, w = 1) => [
  m[0]*v[0] + m[4]*v[1] + m[8]*v[2] + m[12]*w,
  m[1]*v[0] + m[5]*v[1] + m[9]*v[2] + m[13]*w,
  m[2]*v[0] + m[6]*v[1] + m[10]*v[2] + m[14]*w,
];

function recomputeSmoothNormals(posFlat, ix, cosThreshold = 0.72) {
  const nVert = posFlat.length / 3;
  const nTri = ix.length / 3;
  const fNorm = new Float32Array(nTri * 3);
  const fUnit = new Float32Array(nTri * 3);
  const adj = new Map();
  const keys = new Array(nVert);
  for (let i = 0; i < nVert; i++) {
    keys[i] = Math.round(posFlat[i*3]*1500) + ',' + Math.round(posFlat[i*3+1]*1500) + ',' + Math.round(posFlat[i*3+2]*1500);
  }
  for (let t = 0; t < nTri; t++) {
    const a = ix[t*3]*3, b = ix[t*3+1]*3, c = ix[t*3+2]*3;
    const ux = posFlat[b]-posFlat[a], uy = posFlat[b+1]-posFlat[a+1], uz = posFlat[b+2]-posFlat[a+2];
    const wx = posFlat[c]-posFlat[a], wy = posFlat[c+1]-posFlat[a+1], wz = posFlat[c+2]-posFlat[a+2];
    const nx = uy*wz - uz*wy, ny = uz*wx - ux*wz, nz = ux*wy - uy*wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    fNorm[t*3] = nx; fNorm[t*3+1] = ny; fNorm[t*3+2] = nz;
    fUnit[t*3] = nx/l; fUnit[t*3+1] = ny/l; fUnit[t*3+2] = nz/l;
    for (let j = 0; j < 3; j++) {
      const k = keys[ix[t*3+j]];
      let list = adj.get(k);
      if (!list) adj.set(k, list = []);
      list.push(t);
    }
  }
  const outPos = new Float32Array(nTri * 9);
  const outNor = new Float32Array(nTri * 9);
  const outIx = new Uint32Array(nTri * 3);
  for (let t = 0; t < nTri; t++) {
    const ux = fUnit[t*3], uy = fUnit[t*3+1], uz = fUnit[t*3+2];
    for (let j = 0; j < 3; j++) {
      const vi = ix[t*3+j];
      const list = adj.get(keys[vi]);
      let sx = 0, sy = 0, sz = 0;
      for (let m = 0; m < list.length; m++) {
        const ft = list[m];
        const dot = fUnit[ft*3]*ux + fUnit[ft*3+1]*uy + fUnit[ft*3+2]*uz;
        if (dot >= cosThreshold) {
          sx += fNorm[ft*3]; sy += fNorm[ft*3+1]; sz += fNorm[ft*3+2];
        }
      }
      const l = Math.hypot(sx, sy, sz) || 1;
      const o = (t*3 + j) * 3;
      outPos[o] = posFlat[vi*3]; outPos[o+1] = posFlat[vi*3+1]; outPos[o+2] = posFlat[vi*3+2];
      outNor[o] = sx/l; outNor[o+1] = sy/l; outNor[o+2] = sz/l;
      outIx[t*3+j] = t*3 + j;
    }
  }
  return { pos: outPos, nor: outNor, ix: outIx };
}

function sampleRGB(img, u) {
  if (!img) return [128, 128, 128];
  const w = img.info.width, h = img.info.height, ch = img.info.channels;
  const px = Math.min(w - 1, Math.max(0, ((((u[0] % 1) + 1) % 1) * w) | 0));
  const py = Math.min(h - 1, Math.max(0, ((((u[1] % 1) + 1) % 1) * h) | 0));
  const off = (py * w + px) * ch;
  return [img.data[off], img.data[off + 1], img.data[off + 2]];
}
const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function classifyUrusColor(r, g, b) {
  if (r > 200 && g > 170 && b < 80) return 'yellow';
  if (r > 150 && g < 85 && b < 85) return 'red';
  if (r > 190 && g > 65 && g < 175 && b < 80) return 'orange';
  if (r > 190 && g > 190 && b > 190) return 'white';
  if (r > 105 && g > 105 && b > 105 && Math.abs(r-g) < 25 && Math.abs(g-b) < 25) return 'silver';
  return 'black';
}

// Simplify a glTF Primitive toward targetTris using standard meshopt first,
// then sloppy fallback if attribute seams keep it well over budget.
function forceSimplify(p, targetTris, err = 0.01, allowSloppy = false, sloppyErr = 0.018) {
  const getTris = () => p.getIndices().getCount() / 3;
  let n = getTris();
  if (n <= targetTris * 1.03) return;
  const ratio = Math.max(0.01, targetTris / n);
  simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio, error: err, lockBorder: false });
  n = getTris();
  if (allowSloppy && n > targetTris * 1.15) {
    const posAcc = p.getAttribute('POSITION');
    const ixAcc = p.getIndices();
    const pos = new Float32Array(posAcc.getArray());
    const ix = new Uint32Array(ixAcc.getArray());
    const targetIx = Math.min(ix.length, Math.max(3, Math.floor(targetTris) * 3));
    const [newIx] = MeshoptSimplifier.simplifySloppy(ix, pos, 3, null, targetIx, sloppyErr);
    if (newIx.length >= 3 && newIx.length < ix.length) {
      ixAcc.setArray(newIx);
    }
  }
}

// Merge multiple primitives sharing the same target material name inside a mesh
function mergePrimsByMat(doc, me) {
  const byMat = new Map();
  for (const p of me.listPrimitives()) {
    const mn = p.getMaterial().getName();
    if (!byMat.has(mn)) byMat.set(mn, []);
    byMat.get(mn).push(p);
  }
  const buf = doc.getRoot().listBuffers()[0];
  for (const [mn, list] of byMat) {
    if (list.length <= 1) continue;
    const hasUV = list.every(p => !!p.getAttribute('TEXCOORD_0'));
    const hasCol = list.every(p => !!p.getAttribute('COLOR_0'));
    const pos = [], nor = [], uv = [], col = [], ix = [];
    let base = 0;
    for (const p of list) {
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL');
      const U = p.getAttribute('TEXCOORD_0'), C = p.getAttribute('COLOR_0');
      const I = p.getIndices();
      const k = P.getCount();
      for (let i = 0; i < k; i++) {
        pos.push(...P.getElement(i, []));
        nor.push(...N.getElement(i, []));
        if (hasUV) uv.push(...U.getElement(i, []));
        if (hasCol) col.push(...C.getElement(i, []));
      }
      for (let i = 0; i < I.getCount(); i++) ix.push(base + I.getScalar(i));
      base += k;
    }
    const np = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setArray(new Float32Array(pos)).setType('VEC3').setBuffer(buf))
      .setAttribute('NORMAL', doc.createAccessor().setArray(new Float32Array(nor)).setType('VEC3').setBuffer(buf))
      .setIndices(doc.createAccessor().setArray(new Uint32Array(ix)).setType('SCALAR').setBuffer(buf))
      .setMaterial(list[0].getMaterial());
    if (hasUV) np.setAttribute('TEXCOORD_0', doc.createAccessor().setArray(new Float32Array(uv)).setType('VEC2').setBuffer(buf));
    if (hasCol) np.setAttribute('COLOR_0', doc.createAccessor().setArray(new Float32Array(col)).setType('VEC3').setBuffer(buf));
    for (const p of list) me.removePrimitive(p);
    me.addPrimitive(np);
  }
}

const CONFIGS = {
  m2c: { // superseded: the M2 is now built by cars-m2.mjs; running this id would overwrite it
    raw: 'm2.glb',
    len: 4.468,
    realDims: { length: 4.468, width: 1.854, height: 1.410, wheelbase: 2.693 },
    yaw: 0,
    credit: '"BMW M2" by Manuel Contento, CC BY 4.0, https://sketchfab.com/3d-models/394feedd0a0742c595917c7b0f6edcad',
    bodyTargetsFull: { paint: 28000, glass: 1120, head: 2400, tail: 2000, chrome: 2600, trim: 11000 },
    wheelTargetFull: 2800,
    bodyTargetsMob: { paint: 8500, glass: 1120, head: 900, tail: 800, chrome: 900, trim: 2800 },
    wheelTargetMob: 850,
    dropMat: /^Piano$/i,
    uvSplit: 'm2',
    smoothPaintCos: null, // preserve original crisp Maya normals on M2!
    cabsManual: { eye: [0.37, 1.12, -0.10], cowl: [0.92, 0.92], top: [1.31, 0.29], hw: 0.77, rw: 0.63 },
  },
  c7: {
    raw: 'c7.glb',
    len: 4.493,
    realDims: { length: 4.493, width: 1.877, height: 1.235, wheelbase: 2.710 },
    yaw: 0,
    credit: '"Chevrolet Corvette (C7)" by Martin Trafas, CC BY 4.0, https://sketchfab.com/3d-models/2b509d1bce104224b147c81757f6f43a',
    bodyTargetsFull: { paint: 27000, glass: 1800, head: 2000, tail: 2000, chrome: 2800, chrome_ex: 1600, trim: 7000, tex_emblem: 320 },
    wheelTargetFull: 2600,
    bodyTargetsMob: { paint: 8400, glass: 1000, head: 700, tail: 700, chrome: 1000, chrome_ex: 650, trim: 2600, tex_emblem: 200 },
    wheelTargetMob: 850,
    dropMat: /^(Shadow|License_Plate|LicensePlate_Frame|Headlight_Cover)$/i,
    dropNode: /^(License Plate|.*Shadow.*)$/i,
    caliperOnBody: true,
    wheelNodeOnly: true,
    classify(part) {
      const mn = part.mn;
      if (mn === 'Car_Paint') return 'paint';
      if (mn === 'Car_Paint_2') return 'trim';
      if (mn === 'Windows') return 'glass';
      if (/^(Daylight_Cover|Main_Headlight_Lens|Blinker_Glass_Cover)$/.test(mn)) return 'head';
      if (/^(Tail_Lights_Red_Cover|Tail_Lights_Red_Cover_2|Spoiler_Light_Cover|Side_Reflectors_Cover)$/.test(mn)) return 'tail';
      if (mn === 'Tail_Lights_White_Cover') return 'chrome';
      if (mn === 'Exhaust') return 'chrome_ex'; // protect gleaming quad exhaust tips!
      if (/^(Chrome|Side_Mirrors|Reflectors|Brake_Disc|Lug_Nuts)$/.test(mn)) return 'chrome';
      if (mn === 'CorvetteWingEmblem') return 'tex_emblem';
      if (mn === 'material') return 'chrome';
      return 'trim';
    },
    colorOverride: {
      TireMaterial: [0.04, 0.04, 0.04],
      Brake_Caliper: [0.76, 0.04, 0.04],
      material: [0.18, 0.19, 0.22],
      Lug_Nuts: [0.72, 0.74, 0.76],
      Brake_Disc: [0.56, 0.58, 0.61],
      Exhaust: [0.88, 0.90, 0.93],
      Side_Mirrors: [0.85, 0.88, 0.92],
      Chrome: [0.88, 0.90, 0.93],
      Reflectors: [0.80, 0.82, 0.86],
      Tail_Lights_White_Cover: [0.92, 0.94, 0.96],
      Glossy_Plastic: [0.03, 0.03, 0.03],
      Plastic: [0.03, 0.03, 0.04],
      Rubber: [0.03, 0.03, 0.03],
      WindowBorder: [0.02, 0.02, 0.02],
      Wipers: [0.03, 0.03, 0.04],
      Mesh: [0.03, 0.03, 0.03],
      Exhaust_Housing: [0.02, 0.02, 0.03],
      Interior: [0.03, 0.03, 0.04],
      Undercarriage: [0.02, 0.02, 0.02],
      Car_Paint_2: [0.02, 0.02, 0.03],
    },
    smoothPaintCos: 0.70,
    cabsManual: { eye: [0.36, 0.97, -0.22], cowl: [0.82, 0.75], top: [1.13, 0.10], hw: 0.78, rw: 0.63 },
  },
  urus: {
    raw: 'urus.glb',
    len: 5.112,
    realDims: { length: 5.112, width: 2.016, height: 1.638, wheelbase: 3.003 },
    yaw: 180,
    credit: '"Lamborghini Urus 2018" by Kai Xiang, CC BY 4.0, https://sketchfab.com/3d-models/32964087f5d24c3e90482724ddfc2fef',
    bodyTargetsFull: { paint: 24000, glass: 2200, head: 2200, tail: 1264, chrome: 4000, trim: 8500 },
    wheelTargetFull: 2800,
    bodyTargetsMob: { paint: 7200, glass: 1000, head: 650, tail: 500, chrome: 1100, trim: 2600 },
    wheelTargetMob: 800,
    uvSplit: 'urus',
    smoothPaintCos: 0.78,
    cabsManual: { eye: [0.40, 1.40, -0.02], cowl: [1.17, 1.20], top: [1.59, 0.36], hw: 0.87, rw: 0.68 },
  },
};

async function loadRawParts(id, cfg, isMob = false) {
  const d = await io.read(path.join(S, 'gt/raw', cfg.raw));
  const cy = Math.cos(cfg.yaw * Math.PI / 180);
  const sy = Math.sin(cfg.yaw * Math.PI / 180);
  const rot = v => [v[0]*cy + v[2]*sy, v[1], -v[0]*sy + v[2]*cy];

  const imgCache = new Map();
  const getImg = async (t) => {
    if (!t) return null;
    if (!imgCache.has(t)) imgCache.set(t, await sharp(Buffer.from(t.getImage())).raw().toBuffer({ resolveWithObject: true }));
    return imgCache.get(t);
  };

  const parts = [];
  for (const n of d.getRoot().listNodes()) {
    const me = n.getMesh();
    if (!me) continue;
    const nn = n.getName() || me.getName() || '';
    if (cfg.dropNode?.test(nn)) continue;
    const M = n.getWorldMatrix();
    const det = M[0]*(M[5]*M[10]-M[6]*M[9]) - M[4]*(M[1]*M[10]-M[2]*M[9]) + M[8]*(M[1]*M[6]-M[2]*M[5]);
    for (const p of me.listPrimitives()) {
      if (p.getMode() !== 4) continue;
      const mt = p.getMaterial();
      const mn = mt?.getName() || '';
      if (cfg.dropMat?.test(mn)) continue;
      const P = p.getAttribute('POSITION');
      const N = p.getAttribute('NORMAL');
      const U = p.getAttribute('TEXCOORD_0');
      const I = p.getIndices();
      const k = P.getCount();
      const e = [];
      const pos = [], nor = [], uv = [];
      for (let i = 0; i < k; i++) {
        pos.push(rot(mul(M, P.getElement(i, e), 1)));
        let q = N ? rot(mul(M, N.getElement(i, e), 0)) : [0, 1, 0];
        const l = Math.hypot(q[0], q[1], q[2]) || 1;
        nor.push([q[0]/l, q[1]/l, q[2]/l]);
        uv.push(U ? [...U.getElement(i, e)].slice(0, 2) : [0, 0]);
      }
      let ix = I ? [...I.getArray()] : [...Array(k).keys()];
      if (isMob && id === 'c7' && mn === 'Interior') {
        for (let i = 0; i < pos.length; i++) pos[i][0] *= 0.94;
      }
      if (det < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i+1]] = [ix[i+1], ix[i]];

      if (cfg.uvSplit) {
        const img = await getImg(mt?.getBaseColorTexture());
        const buckets = new Map();
        const addTri = (cls, col, a, b, c) => {
          const bk = cls + '|' + col.join(',');
          let o = buckets.get(bk);
          if (!o) buckets.set(bk, o = { cls, col, pos: [], nor: [], uv: [], ix: [], map: new Map(), nn, mn, mt });
          for (const vi of [a, b, c]) {
            let j = o.map.get(vi);
            if (j === undefined) {
              j = o.pos.length;
              o.map.set(vi, j);
              o.pos.push([...pos[vi]]);
              o.nor.push([...nor[vi]]);
              o.uv.push([...uv[vi]]);
            }
            o.ix.push(j);
          }
        };

        if (cfg.uvSplit === 'm2') {
          const lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9];
          for (const v of pos) for (let a = 0; a < 3; a++) { lo[a]=Math.min(lo[a],v[a]); hi[a]=Math.max(hi[a],v[a]); }
          if (mn === 'MAT_LIVERY') {
            const rawTris = ix.length / 3;
            const dx = hi[0]-lo[0], dy = hi[1]-lo[1], dz = hi[2]-lo[2];
            const isSmallBadge = rawTris <= 2000 && Math.max(dx, dy, dz) < 0.05;
            if (isSmallBadge) {
              for (let i = 0; i < ix.length; i += 3) {
                const a = ix[i], b = ix[i+1], c = ix[i+2];
                const [r, g, bl] = sampleRGB(img, uv[a]);
                if (bl > r + 40 && bl > 120) addTri('trim', [0.06, 0.32, 0.72], a, b, c);
                else if (lum(r, g, bl) > 150) addTri('chrome', [0.92, 0.94, 0.96], a, b, c);
                else addTri('trim', [0.03, 0.03, 0.04], a, b, c);
              }
            } else {
              for (let i = 0; i < ix.length; i += 3) addTri('paint', [0.7, 0.7, 0.72], ix[i], ix[i+1], ix[i+2]);
            }
          } else if (mn === 'MAT_GLASS') {
            if (hi[1] > 0.06) {
              for (let i = 0; i < ix.length; i += 3) addTri('glass', [0.02, 0.03, 0.035], ix[i], ix[i+1], ix[i+2]);
            }
          } else if (mn === 'MAT_FRONTLIGHT') {
            for (let i = 0; i < ix.length; i += 3) {
              const a = ix[i], b = ix[i+1], c = ix[i+2];
              const [r, g, bl] = sampleRGB(img, [(uv[a][0]+uv[b][0]+uv[c][0])/3, (uv[a][1]+uv[b][1]+uv[c][1])/3]);
              const L = lum(r, g, bl);
              if (r > 150 && g > 70 && bl < 100) addTri('trim', [0.85, 0.36, 0.05], a, b, c);
              else if (L > 180 || (bl > 180 && L > 165)) addTri('head', [0.95, 0.97, 1.0], a, b, c);
              else if (L > 95) addTri('chrome', [0.68, 0.72, 0.78], a, b, c);
              else addTri('trim', [0.03, 0.03, 0.04], a, b, c);
            }
          } else if (mn === 'MAT_BACKLIGHT') {
            for (let i = 0; i < ix.length; i += 3) {
              const a = ix[i], b = ix[i+1], c = ix[i+2];
              const [r, g, bl] = sampleRGB(img, [(uv[a][0]+uv[b][0]+uv[c][0])/3, (uv[a][1]+uv[b][1]+uv[c][1])/3]);
              const L = lum(r, g, bl);
              if (r > 110 && r > g * 1.45 && r > bl * 1.45) addTri('tail', [0.65, 0.02, 0.02], a, b, c);
              else if (L > 170) addTri('chrome', [0.90, 0.92, 0.94], a, b, c);
              else addTri('trim', [0.04, 0.02, 0.02], a, b, c);
            }
          } else if (mn === 'MAT_MECHS') {
            for (let i = 0; i < ix.length; i += 3) {
              const a = ix[i], b = ix[i+1], c = ix[i+2];
              const [r, g, bl] = sampleRGB(img, uv[a]);
              const L = lum(r, g, bl);
              const cy = (pos[a][1] + pos[b][1] + pos[c][1]) / 3;
              const cz = (pos[a][2] + pos[b][2] + pos[c][2]) / 3;
              if (cz < -0.44 && cy < -0.06 && L > 90) addTri('chrome', [0.85, 0.87, 0.90], a, b, c);
              else if (L > 115 && Math.abs(r-bl) < 35) addTri('chrome', [0.78, 0.80, 0.84], a, b, c);
              else addTri('trim', [0.03, 0.03, 0.04], a, b, c);
            }
          } else if (mn === 'MAT_RIM1') {
            for (let i = 0; i < ix.length; i += 3) {
              const a = ix[i], b = ix[i+1], c = ix[i+2];
              const [r, g, bl] = sampleRGB(img, uv[a]);
              const L = lum(r, g, bl);
              if (bl > r + 28 && bl > 55) addTri('trim', [0.06, 0.25, 0.65], a, b, c);
              else if (L > 145) addTri('chrome', [0.76, 0.78, 0.82], a, b, c);
              else if (L > 68) addTri('chrome', [0.46, 0.48, 0.52], a, b, c);
              else addTri('trim', [0.04, 0.04, 0.04], a, b, c);
            }
          }
        } else if (cfg.uvSplit === 'urus') {
          const isWheelNode = /^wheel/.test(nn);
          for (let i = 0; i < ix.length; i += 3) {
            const a = ix[i], b = ix[i+1], c = ix[i+2];
            const [r, g, bl] = sampleRGB(img, uv[a]);
            const cname = classifyUrusColor(r, g, bl);
            const cz = (pos[a][2] + pos[b][2] + pos[c][2]) / 3;
            const cy = (pos[a][1] + pos[b][1] + pos[c][1]) / 3;
            const cxAbs = Math.abs((pos[a][0] + pos[b][0] + pos[c][0]) / 3);
            if (nn === 'yellow_body_0') addTri('paint', [0.7, 0.7, 0.72], a, b, c);
            else if (nn === 'silver_body_0') {
              const isRearExhaust = cz < -150 && cy < 36 && cxAbs > 41;
              if (isRearExhaust) addTri('chrome', [0.86, 0.88, 0.91], a, b, c);
              else if (cz < -150 && cy > 70) addTri('chrome', [0.90, 0.92, 0.95], a, b, c);
              else addTri('trim', [0.18, 0.19, 0.21], a, b, c);
            } else if (nn === 'gloss_black_body_0') {
              if (cname === 'white' || cname === 'silver') addTri('chrome', [0.88, 0.90, 0.93], a, b, c);
              else addTri('trim', [0.03, 0.03, 0.03], a, b, c);
            } else if (nn === 'matt_black_body_0') {
              addTri('trim', [0.04, 0.04, 0.04], a, b, c);
            } else if (nn === 'glass_glass_0') {
              if (cname === 'red') addTri('tail', [0.65, 0.02, 0.02], a, b, c);
              else if (cy > 62 && cz < 110 && cz > -190) addTri('glass', [0.02, 0.03, 0.035], a, b, c);
            } else if (nn === 'lights_wheel/light_0') {
              if (cname === 'red') addTri('tail', [0.75, 0.02, 0.02], a, b, c);
              else if (cname === 'orange') addTri(cz > 0 ? 'head' : 'tail', [0.95, 0.45, 0.05], a, b, c);
              else if (cname === 'white') addTri(cz > 0 ? 'head' : 'chrome', [0.95, 0.97, 1.0], a, b, c);
              else addTri('trim', [0.03, 0.03, 0.04], a, b, c);
            } else if (isWheelNode) {
              if (cname === 'yellow' || cname === 'orange') addTri('trim', [0.88, 0.68, 0.04], a, b, c);
              else if (cname === 'silver' || cname === 'white') addTri('chrome', [0.70, 0.72, 0.76], a, b, c);
              else addTri('trim', [0.04, 0.04, 0.04], a, b, c);
            } else {
              addTri('trim', [0.04, 0.04, 0.04], a, b, c);
            }
          }
        }
        for (const o of buckets.values()) {
          if (o.ix.length === 0) continue;
          parts.push({ mt: o.mt, mn: o.mn, nn: o.nn, pos: o.pos, nor: o.nor, uv: o.uv, ix: o.ix, forcedCls: o.cls, forcedCol: o.col });
        }
      } else {
        parts.push({ mt, mn, nn, pos, nor, uv, ix });
      }
    }
  }
  return parts;
}

function splitConnected(parts) {
  const comps = [];
  for (const p of parts) {
    const key = new Map(), par = [];
    const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    const id = p.pos.map(v => {
      const k = Math.round(v[0]*2000) + ',' + Math.round(v[1]*2000) + ',' + Math.round(v[2]*2000);
      if (!key.has(k)) { key.set(k, par.length); par.push(par.length); }
      return key.get(k);
    });
    for (let i = 0; i < p.ix.length; i += 3) {
      const a = find(id[p.ix[i]]);
      par[find(id[p.ix[i+1]])] = a;
      par[find(id[p.ix[i+2]])] = a;
    }
    const g = new Map();
    for (let i = 0; i < p.ix.length; i += 3) {
      const r = find(id[p.ix[i]]);
      let q = g.get(r);
      if (!q) g.set(r, q = { p, t: [], lo: [1e9,1e9,1e9], hi: [-1e9,-1e9,-1e9] });
      q.t.push(p.ix[i], p.ix[i+1], p.ix[i+2]);
      for (let j = 0; j < 3; j++) {
        const v = p.pos[p.ix[i+j]];
        for (let a = 0; a < 3; a++) {
          if (v[a] < q.lo[a]) q.lo[a] = v[a];
          if (v[a] > q.hi[a]) q.hi[a] = v[a];
        }
      }
    }
    comps.push(...g.values());
  }
  return comps;
}

function measureLamps(bodyMap, bBox) {
  const findCorner = (key, front) => {
    const o = bodyMap.get(key);
    if (!o || !o.pos.length) return null;
    const half = bBox.maxX;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zExt = front ? -1e9 : 1e9, cnt = 0;
    for (let i = 0; i < o.pos.length; i += 3) {
      const x = o.pos[i], y = o.pos[i+1], z = o.pos[i+2];
      if ((z > 0) !== front || x < half * 0.25) continue;
      if (front && z < bBox.maxZ * 0.58) continue;
      if (!front && z > bBox.minZ * 0.58) continue;
      if (y < 0.35 || y > bBox.maxY * 0.80) continue;
      cnt++;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      zExt = front ? Math.max(zExt, z) : Math.min(zExt, z);
    }
    return cnt ? [+((x0+x1)/2).toFixed(3), +((y0+y1)/2).toFixed(3), +zExt.toFixed(3)] : null;
  };
  return { head: findCorner('head', true), tail: findCorner('tail', false) };
}

function measureExhausts(bodyMap, bBox) {
  const pts = [];
  for (const [k, o] of bodyMap) {
    if (k !== 'chrome' && k !== 'chrome_ex') continue;
    for (let i = 0; i < o.pos.length; i += 3) {
      const x = o.pos[i], y = o.pos[i+1], z = o.pos[i+2];
      if (z < bBox.minZ + 0.24 && y > 0.14 && y < 0.52 && Math.abs(x) < 0.90) pts.push([x, y, z]);
    }
  }
  if (!pts.length) return [];
  const xs = pts.map(p => p[0]);
  const spread = Math.max(...xs) - Math.min(...xs);
  const avg = (a) => a.length ? [
    +(a.reduce((s,p)=>s+p[0],0)/a.length).toFixed(3),
    +(a.reduce((s,p)=>s+p[1],0)/a.length).toFixed(3),
    +Math.min(...a.map(p=>p[2])).toFixed(3),
  ] : null;
  if (spread < 0.7) return [avg(pts)];
  return [avg(pts.filter(p => p[0] > 0.15)), avg(pts.filter(p => p[0] < -0.15))].filter(Boolean);
}

async function buildVariant(id, cfg, variant) {
  const isMob = variant === 'mob';
  const targets = Object.fromEntries(Object.entries(isMob ? cfg.bodyTargetsMob : cfg.bodyTargetsFull).map(([k, v]) => [k, v * HQ]));
  const TW = HQ > 1 ? 1e6 : isMob ? cfg.wheelTargetMob : cfg.wheelTargetFull;
  const texSz = isMob ? 256 : 512;
  const outPath = path.join(OUT_DIR, id + (isMob ? '_m' : '') + '.glb');

  const parts = await loadRawParts(id, cfg, isMob);
  const lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9];
  for (const p of parts) {
    for (const i of p.ix) {
      const v = p.pos[i];
      for (let a = 0; a < 3; a++) { lo[a]=Math.min(lo[a],v[a]); hi[a]=Math.max(hi[a],v[a]); }
    }
  }
  const s = cfg.len / (hi[2] - lo[2]);
  const cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2;
  for (const p of parts) {
    for (const v of p.pos) { v[0]=(v[0]-cx)*s; v[1]=(v[1]-lo[1])*s; v[2]=(v[2]-cz)*s; }
  }

  const comps = splitConnected(parts).filter(q => {
    if (id === 'urus') {
      const dy = q.hi[1]-q.lo[1], dx = q.hi[0]-q.lo[0], dz = q.hi[2]-q.lo[2];
      const qz = (q.lo[2]+q.hi[2])/2;
      if (q.hi[1] < 0.30 && Math.abs(qz) < 0.85 && q.t.length/3 < 60 && Math.max(dx, dz) < 0.5 && dy < 0.12) return false;
    }
    return true;
  });

  const H = {};
  for (const q of comps) {
    const dy = q.hi[1]-q.lo[1], dz = q.hi[2]-q.lo[2], dx = q.hi[0]-q.lo[0];
    const x = (q.hi[0]+q.lo[0])/2, z = (q.hi[2]+q.lo[2])/2;
    if (Math.abs(dy / Math.max(dz, 0.001) - 1) < 0.14 && dy > 0.50 && dy < 1.05 && dx < 0.62 && q.lo[1] < 0.08 && Math.abs(x) > 0.45 && Math.abs(z) > 0.8) {
      const k = (z > 0 ? 'f' : 'r') + (x > 0 ? 'l' : 'r');
      const o = H[k];
      if (!o || dy > o.r * 2) H[k] = { r: dy / 2, x, y: (q.hi[1]+q.lo[1])/2, z, w: dx };
    }
  }
  const wheelKeys = Object.keys(H).sort();
  const B = { body: new Map() };
  for (const n of wheelKeys) B['wheel_' + n] = new Map();

  for (const q of comps) {
    let to = 'body';
    const isCaliper = cfg.caliperOnBody && /Brake_Caliper|Brake Caliper/i.test(q.p.mn + ' ' + q.p.nn);
    const allowWheel = !isCaliper && (!cfg.wheelNodeOnly || /^(Rim|Tire|Brake Disc)/i.test(q.p.nn));
    if (allowWheel) {
      for (const n of wheelKeys) {
        const h = H[n], R = h.r * 1.045;
        if (q.lo[2] > h.z - R && q.hi[2] < h.z + R && q.lo[1] > h.y - R && q.hi[1] < h.y + R &&
            (h.x > 0 ? q.lo[0] > h.x - h.w * 0.95 : q.hi[0] < h.x + h.w * 0.95)) {
          to = 'wheel_' + n;
          break;
        }
      }
    }
    const cls = q.p.forcedCls || cfg.classify(q.p);
    if (to !== 'body' && (cls === 'paint' || cls === 'glass' || cls === 'head' || cls === 'tail' || cls === 'chrome_ex')) to = 'body';
    const o = B[to].get(cls) || { pos: [], nor: [], uv: [], col: [], ix: [], map: new Map(), mt: q.p.mt };
    B[to].set(cls, o);
    const h = to === 'body' ? null : H[to.slice(6)];
    const col = q.p.forcedCol || cfg.colorOverride?.[q.p.mn] || q.p.mt?.getBaseColorFactor() || [0.5, 0.5, 0.5];
    if (!q.p.uid) q.p.uid = Math.random();
    for (const i of q.t) {
      const kk = q.p.uid + ':' + i;
      let j = o.map.get(kk);
      if (j === undefined) {
        j = o.pos.length / 3;
        o.map.set(kk, j);
        const v = q.p.pos[i];
        o.pos.push(h ? v[0] - h.x : v[0], h ? v[1] - h.y : v[1], h ? v[2] - h.z : v[2]);
        o.nor.push(q.p.nor[i][0], q.p.nor[i][1], q.p.nor[i][2]);
        o.uv.push(q.p.uv[i][0], q.p.uv[i][1]);
        o.col.push(col[0], col[1], col[2]);
      }
      o.ix.push(j);
    }
  }

  const out = new Document();
  const buf = out.createBuffer();
  const sc = out.createScene('scene');
  const mats = new Map();
  const txMap = new Map();
  const copyTex = (t) => {
    if (!t) return null;
    if (!txMap.has(t)) txMap.set(t, out.createTexture(t.getName() || 'tex').setImage(t.getImage()).setMimeType(t.getMimeType()));
    return txMap.get(t);
  };
  const getMat = (k, srcMt) => {
    const mk = k === 'chrome_ex' ? 'chrome' : k;
    if (mats.has(mk)) return mats.get(mk);
    const o = out.createMaterial(mk);
    mats.set(mk, o);
    if (mk === 'paint') o.setBaseColorFactor([0.7, 0.7, 0.72, 1]).setMetallicFactor(0.4).setRoughnessFactor(0.32).setAlphaMode('OPAQUE');
    else if (mk === 'glass') o.setBaseColorFactor([0.02, 0.03, 0.035, 0.5]).setAlphaMode('BLEND').setMetallicFactor(0).setRoughnessFactor(0.05);
    else if (mk === 'head') o.setBaseColorFactor([0.92, 0.95, 1, 1]).setRoughnessFactor(0.15).setMetallicFactor(0.3).setAlphaMode('OPAQUE');
    else if (mk === 'tail') o.setBaseColorFactor([0.5, 0.01, 0.01, 1]).setRoughnessFactor(0.2).setMetallicFactor(0).setAlphaMode('OPAQUE');
    else if (mk === 'chrome') o.setMetallicFactor(0.9).setRoughnessFactor(0.22).setAlphaMode('OPAQUE');
    else if (mk === 'trim') o.setMetallicFactor(0.05).setRoughnessFactor(0.62).setAlphaMode('OPAQUE');
    else {
      o.setBaseColorFactor(srcMt.getBaseColorFactor())
        .setBaseColorTexture(copyTex(srcMt.getBaseColorTexture()))
        .setMetallicRoughnessTexture(copyTex(srcMt.getMetallicRoughnessTexture()))
        .setNormalTexture(copyTex(srcMt.getNormalTexture()))
        .setMetallicFactor(srcMt.getMetallicFactor())
        .setRoughnessFactor(srcMt.getRoughnessFactor())
        .setAlphaMode('OPAQUE')
        .setDoubleSided(false);
    }
    return o;
  };
  const mkAcc = (arr, type) => out.createAccessor().setArray(arr instanceof Float32Array ? arr : new Float32Array(arr)).setType(type).setBuffer(buf);

  const primRole = new Map();
  for (const [nodeName, mm] of Object.entries(B)) {
    const me = out.createMesh(nodeName);
    const nd = out.createNode(nodeName).setMesh(me);
    const h = nodeName === 'body' ? null : H[nodeName.slice(6)];
    if (h) nd.setTranslation([h.x, h.y, h.z]);
    sc.addChild(nd);
    for (const [k, o] of mm) {
      if (o.ix.length < 3) continue;
      let posArr = new Float32Array(o.pos), norArr = new Float32Array(o.nor), ixArr = new Uint32Array(o.ix);
      if (nodeName === 'body' && k === 'paint') {
        // Cull invisible backfacing inner-shell faces on trunk lid (m2c) and closed doors (m2c/c7)
        // so simplification never pokes an inner lining face through the glossy exterior skin!
        if (id === 'm2c' || id === 'c7') {
          const kept = [];
          let culled = 0;
          for (let i = 0; i < ixArr.length; i += 3) {
            const a = ixArr[i]*3, b = ixArr[i+1]*3, c = ixArr[i+2]*3;
            const cx = (posArr[a]+posArr[b]+posArr[c])/3;
            const cy = (posArr[a+1]+posArr[b+1]+posArr[c+1])/3;
            const cz = (posArr[a+2]+posArr[b+2]+posArr[c+2])/3;
            const ux = posArr[b]-posArr[a], uy = posArr[b+1]-posArr[a+1], uz = posArr[b+2]-posArr[a+2];
            const wx = posArr[c]-posArr[a], wy = posArr[c+1]-posArr[a+1], wz = posArr[c+2]-posArr[a+2];
            const nx = uy*wz - uz*wy, ny = uz*wx - ux*wz, nz = ux*wy - uy*wx;
            const nl = Math.hypot(nx, ny, nz) || 1;
            const fny = ny / nl, fnx = nx / nl;
            const badTrunk = id === 'm2c' && cz < -1.55 && cz > -2.02 && cy > 0.96 && Math.abs(cx) < 0.60 && fny < -0.15;
            const badDoor = Math.abs(cx) > 0.68 && cy > 0.25 && cy < 0.85 && Math.abs(cz) < 0.95 && (fnx * Math.sign(cx)) < -0.35;
            if (badTrunk || badDoor) { culled++; continue; }
            kept.push(ixArr[i], ixArr[i+1], ixArr[i+2]);
          }
          if (culled && !isMob) console.log(`  [${id}] culled ${culled} invisible inner-skin paint tris`);
          ixArr = new Uint32Array(kept);
        }
      }
      if (nodeName === 'body' && k === 'paint' && cfg.smoothPaintCos && HQ === 1) {
        const sm = recomputeSmoothNormals(o.pos, o.ix, cfg.smoothPaintCos);
        posArr = sm.pos; norArr = sm.nor; ixArr = sm.ix;
      } else if (nodeName === 'body' && k === 'paint') {
        // Ensure triangle winding agrees with vertex normals (prevents dark inverted patches with lining shader!)
        let flipped = 0;
        for (let i = 0; i < ixArr.length; i += 3) {
          const a = ixArr[i]*3, b = ixArr[i+1]*3, c = ixArr[i+2]*3;
          const ux = posArr[b]-posArr[a], uy = posArr[b+1]-posArr[a+1], uz = posArr[b+2]-posArr[a+2];
          const wx = posArr[c]-posArr[a], wy = posArr[c+1]-posArr[a+1], wz = posArr[c+2]-posArr[a+2];
          const nx = uy*wz - uz*wy, ny = uz*wx - ux*wz, nz = ux*wy - uy*wx;
          const vnx = norArr[a] + norArr[b] + norArr[c];
          const vny = norArr[a+1] + norArr[b+1] + norArr[c+1];
          const vnz = norArr[a+2] + norArr[b+2] + norArr[c+2];
          if (nx*vnx + ny*vny + nz*vnz < 0) {
            const tmp = ixArr[i+1]; ixArr[i+1] = ixArr[i+2]; ixArr[i+2] = tmp;
            flipped++;
          }
        }
        if (flipped && !isMob) console.log(`  [${id}] fixed ${flipped} inverted paint triangle windings`);
      }
      const mk = k === 'chrome_ex' ? 'chrome' : k;
      const p = out.createPrimitive()
        .setAttribute('POSITION', mkAcc(posArr, 'VEC3'))
        .setAttribute('NORMAL', mkAcc(norArr, 'VEC3'))
        .setIndices(out.createAccessor().setArray(ixArr).setType('SCALAR').setBuffer(buf))
        .setMaterial(getMat(k, o.mt));
      if (mk.startsWith('tex_')) p.setAttribute('TEXCOORD_0', mkAcc(o.uv, 'VEC2'));
      if (mk === 'trim' || mk === 'chrome') p.setAttribute('COLOR_0', mkAcc(o.col, 'VEC3'));
      me.addPrimitive(p);
      primRole.set(p, k);
    }
  }

  await out.transform(weld());

  for (const me of out.getRoot().listMeshes()) {
    const isBody = me.getName() === 'body';
    const prims = me.listPrimitives();
    if (isBody) {
      for (const p of prims) {
        const role = primRole.get(p) || p.getMaterial().getName();
        const want = targets[role] ?? 1000;
        const isHero = role === 'paint' || role === 'glass' || role === 'chrome_ex';
        const err = role === 'paint' ? (isMob ? 0.006 : 0.004)
          : role === 'glass' ? 0.005
          : role === 'chrome_ex' ? 0.006
          : 0.015;
        // Strict sloppy error cap (0.012 on body trim/chrome/lamps) so NO triangles ever spike across panels!
        forceSimplify(p, want, err, !isHero, isMob ? 0.014 : 0.008);
      }
    } else {
      const wTot = prims.reduce((a, p) => a + p.getIndices().getCount() / 3, 0);
      const ratio = Math.min(1, TW / Math.max(wTot, 1));
      for (const p of prims) {
        const n = p.getIndices().getCount() / 3;
        const want = Math.max(60, Math.round(n * ratio));
        forceSimplify(p, want, isMob ? 0.025 : 0.018, true, isMob ? 0.016 : 0.012);
      }
    }
    // Merge chrome_ex back into chrome (clean 1 primitive per material per mesh!)
    mergePrimsByMat(out, me);
  }

  let totalTris = 0;
  const bodyBreakdown = {};
  const wheelBreakdown = {};
  for (const me of out.getRoot().listMeshes()) {
    const isBody = me.getName() === 'body';
    for (const p of me.listPrimitives()) {
      const mn = p.getMaterial().getName();
      const cnt = p.getIndices().getCount() / 3 | 0;
      totalTris += cnt;
      if (isBody) bodyBreakdown[mn] = (bodyBreakdown[mn] || 0) + cnt;
      else if (me.getName() === 'wheel_fl') wheelBreakdown[mn] = (wheelBreakdown[mn] || 0) + cnt;
    }
  }

  const transforms = [dedup(), prune()];
  if (out.getRoot().listTextures().length > 0) {
    transforms.push(
      textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /baseColor/, resize: [texSz, texSz], quality: isMob ? 70 : 80 }),
      textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(?!baseColor)/, resize: [Math.min(512, texSz), Math.min(512, texSz)], quality: isMob ? 62 : 74 }),
    );
  }
  transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  await out.transform(...transforms);
  await io.write(outPath, out);

  const bytes = fs.statSync(outPath).size;
  const kb = +(bytes / 1024).toFixed(1);

  const bBox = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, minZ: 1e9, maxZ: -1e9 };
  for (const o of B.body.values()) {
    for (let i = 0; i < o.pos.length; i += 3) {
      bBox.minX = Math.min(bBox.minX, o.pos[i]); bBox.maxX = Math.max(bBox.maxX, o.pos[i]);
      bBox.minY = Math.min(bBox.minY, o.pos[i+1]); bBox.maxY = Math.max(bBox.maxY, o.pos[i+1]);
      bBox.minZ = Math.min(bBox.minZ, o.pos[i+2]); bBox.maxZ = Math.max(bBox.maxZ, o.pos[i+2]);
    }
  }

  console.log(`  [${id}${isMob?'_m':''}] ${kb} KB | ${totalTris|0} tris | body=${JSON.stringify(bodyBreakdown)} | wheel_fl=${JSON.stringify(wheelBreakdown)}`);
  if (!isMob) {
    const wb = H.fl && H.rl ? +(H.fl.z - H.rl.z).toFixed(3) : 0;
    const lamps = measureLamps(B.body, bBox);
    const exhausts = measureExhausts(B.body, bBox);
    console.log(`  [${id}] model L=${(bBox.maxZ-bBox.minZ).toFixed(3)} W=${(bBox.maxX-bBox.minX).toFixed(3)} H=${bBox.maxY.toFixed(3)} WB=${wb} | lamps=${JSON.stringify(lamps)} exhausts=${JSON.stringify(exhausts)}`);
    return {
      id, file: `${id}.glb`, mid: `${id}_m.glb`, credit: cfg.credit, real: cfg.realDims,
      model: { length: +(bBox.maxZ-bBox.minZ).toFixed(3), width: +(bBox.maxX-bBox.minX).toFixed(3), height: +bBox.maxY.toFixed(3), wheelbase: wb },
      wheels: Object.fromEntries(Object.entries(H).map(([k, v]) => [k, { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3), r: +v.r.toFixed(3), w: +v.w.toFixed(3) }])),
      materials: out.getRoot().listMaterials().map(m => m.getName()),
      lamps, exhausts, cabs: cfg.cabsManual,
      full: { tris: totalTris | 0, bytes, kb, body: bodyBreakdown, wheel_fl: wheelBreakdown },
    };
  }
  return { tris: totalTris | 0, bytes, kb, body: bodyBreakdown, wheel_fl: wheelBreakdown };
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(SPEC_DIR, { recursive: true });

for (const id of process.argv.slice(2)) {
  const cfg = CONFIGS[id];
  if (!cfg) throw new Error('Unknown car id: ' + id);
  console.log(`\n=== Building ${id} (${cfg.raw}) ===`);
  const spec = await buildVariant(id, cfg, 'full');
  if (HQ > 1) continue;
  spec.mobile = await buildVariant(id, cfg, 'mob');
  fs.writeFileSync(path.join(SPEC_DIR, `spec-${id}.json`), JSON.stringify(spec, null, 2) + '\n');
}
