// Cabin enhancement engine: reads an existing meshopt cabin GLB, preserves node names/extras/eye(0,0,0),
// snaps new high-craft geometry & procedural textures onto the real surfaces via MeshBVH,
// merges by (node, material), optionally simplifies heavy base meshes, and writes meshopt GLB.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);

export const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

export const V = (...a) => a[0]?.isVector3 ? a[0].clone() : new THREE.Vector3(...(Array.isArray(a[0]) ? a[0] : a));
export const s2l = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
export const hexLin = h => {
  const n = parseInt(h.replace('#', ''), 16);
  return [s2l(((n >> 16) & 255) / 255), s2l(((n >> 8) & 255) / 255), s2l((n & 255) / 255)];
};

// ---- Procedural texture generators ----
export async function twillPng({ a = 62, b = 24, tint = [1, 1, 1], t = 32, n = 256 } = {}) {
  const buf = Buffer.alloc(n * n * 3);
  let seed = 13;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fib = Array.from({ length: n }, rnd);
  const fib2 = Array.from({ length: n }, rnd);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (x / t) | 0, j = (y / t) | 0;
      const k = (((i - j) % 4) + 4) % 4;
      const up = k < 2;
      const u = ((x % t) + 0.5) / t, v = ((y % t) + 0.5) / t;
      const ac = up ? u : v;
      const edge = Math.min(ac, 1 - ac) * 2;
      const sh = 0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, ac)));
      const L = (up ? a : b) * sh * (0.9 + 0.18 * (up ? fib[x] : fib2[y])) * (edge < 0.1 ? 0.58 : 1);
      for (let c = 0; c < 3; c++) buf[(y * n + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(L * tint[c])));
    }
  }
  return sharp(buf, { raw: { width: n, height: n, channels: 3 } }).png().toBuffer();
}

export async function brushedPng({ base = 155, amp = 28, n = 256 } = {}) {
  const buf = Buffer.alloc(n * n * 3);
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < n; y++) {
    const rowShift = (rnd() - 0.5) * amp;
    let streak = 0;
    for (let x = 0; x < n; x++) {
      streak = streak * 0.88 + (rnd() - 0.5) * amp * 0.35;
      const v = Math.max(0, Math.min(255, Math.round(base + rowShift * 0.55 + streak)));
      buf[(y * n + x) * 3] = v;
      buf[(y * n + x) * 3 + 1] = Math.min(255, Math.round(v * 1.01));
      buf[(y * n + x) * 3 + 2] = Math.min(255, Math.round(v * 1.04));
    }
  }
  return sharp(buf, { raw: { width: n, height: n, channels: 3 } }).png().toBuffer();
}

export async function perfPng({ base = [160, 165, 172], hole = [18, 20, 22], n = 128, hex = false } = {}) {
  const buf = Buffer.alloc(n * n * 3);
  const centers = hex
    ? [[32, 22], [96, 22], [0, 78], [64, 78], [128, 78], [32, 134], [96, 134]]
    : [[32, 32], [96, 32], [32, 96], [96, 96]];
  const rIn = hex ? 15 : 11, rOut = hex ? 19 : 15;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let m = 1;
      for (const [cx, cy] of centers) {
        const d = hex ? Math.max(Math.abs(x - cx) * 0.866 + Math.abs(y - cy) * 0.5, Math.abs(y - cy)) : Math.hypot(x - cx, y - cy);
        const f = d < rIn ? 0 : d < rOut ? (d - rIn) / (rOut - rIn) : 1;
        m = Math.min(m, f);
      }
      for (let c = 0; c < 3; c++) buf[(y * n + x) * 3 + c] = Math.round(hole[c] + (base[c] - hole[c]) * m);
    }
  }
  return sharp(buf, { raw: { width: n, height: n, channels: 3 } }).png().toBuffer();
}

export async function svgPng(svg) {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

// ---- Geometry helpers ----
export function frame(p, n, up = [0, 1, 0], roll = 0) {
  const z = V(n.toArray ? n.toArray() : n).normalize();
  let x = V(up).cross(z);
  if (x.lengthSq() < 1e-6) x = V(1, 0, 0).cross(z);
  x.normalize();
  const y = z.clone().cross(x).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.setPosition(V(p.toArray ? p.toArray() : p));
  if (roll) m.multiply(new THREE.Matrix4().makeRotationZ(roll));
  return m;
}
export const shift = (M, x, y, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
export const turn = (M, ax, a) => M.clone().multiply(new THREE.Matrix4().makeRotationAxis(V(ax), a));

export const geo = {
  box: (w, h, d, r = 0.002, s = 2) => new RoundedBoxGeometry(w, h, d, s, r),
  cyl: (r, h, s = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s).rotateX(Math.PI / 2),
  torus: (r, t, rs = 8, ts = 32, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc),
  plane: (w, h, sw = 1, sh = 1) => new THREE.PlaneGeometry(w, h, sw, sh),
  disc: (r, s = 24) => new THREE.CircleGeometry(r, s),
  ring: (ri, ro, s = 28) => new THREE.RingGeometry(ri, ro, s),
  tube: (pts, r, rs = 6, ts = 0) => {
    const raw = pts.filter(Boolean).map(p => (p.isVector3 ? p : V(p)));
    const vpts = [raw[0]];
    for (let i = 1; i < raw.length; i++) if (raw[i].distanceTo(vpts[vpts.length - 1]) > 0.002) vpts.push(raw[i]);
    if (vpts.length < 2) return new THREE.SphereGeometry(r, rs, rs);
    const curve = vpts.length === 2 ? new THREE.LineCurve3(vpts[0], vpts[1]) : new THREE.CatmullRomCurve3(vpts, false, 'catmullrom', 0.4);
    return new THREE.TubeGeometry(curve, ts || Math.max(8, vpts.length * 4), r, rs, false);
  },
  hexRing: (ro, ri, d = 0.004) => {
    const outer = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * ro, y = Math.sin(a) * ro;
      i === 0 ? outer.moveTo(x, y) : outer.lineTo(x, y);
    }
    outer.closePath();
    const hole = new THREE.Path();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * ri, y = Math.sin(a) * ri;
      i === 0 ? hole.moveTo(x, y) : hole.lineTo(x, y);
    }
    hole.closePath();
    outer.holes.push(hole);
    return new THREE.ExtrudeGeometry(outer, { depth: d, bevelEnabled: false, curveSegments: 1 });
  },
  hexPlate: (r, d = 0.003, bev = 0.0006) => {
    const s = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    }
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 });
  },
};

export function uvRect(x, y, w, h, size = 1024) {
  return [x / size, y / size, w / size, h / size];
}

// Convert a THREE.BufferGeometry into raw world-space bucket data
function pushGeoToBucket(bucket, rawGeo, opts = {}) {
  let g = rawGeo.index ? rawGeo.clone() : mergeVertices(rawGeo.clone());
  if (opts.M) g.applyMatrix4(opts.M);
  if (!g.attributes.normal) g.computeVertexNormals();
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const UV = g.attributes.uv;
  const IX = g.index;
  const base = bucket.pos.length / 3;
  const col = opts.c || [1, 1, 1];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    bucket.pos.push(x, y, z);
    bucket.nor.push(N.getX(i), N.getY(i), N.getZ(i));
    bucket.col.push(col[0], col[1], col[2], 1);
    let u = 0, v = 0;
    if (opts.uvFn) {
      [u, v] = opts.uvFn(x, y, z);
    } else if (UV) {
      if (opts.rect) {
        u = opts.rect[0] + UV.getX(i) * opts.rect[2];
        v = opts.rect[1] + (1 - UV.getY(i)) * opts.rect[3];
      } else {
        u = UV.getX(i);
        v = 1 - UV.getY(i);
      }
    }
    bucket.uv.push(u, v);
  }
  const ia = IX.array;
  for (let i = 0; i < ia.length; i++) bucket.ix.push(base + ia[i]);
}

function makeEmptyBucket() {
  return { pos: [], nor: [], col: [], uv: [], ix: [] };
}

function buildBVHFromBuckets(nodeBuckets) {
  const posAll = [];
  const matAll = [];
  for (const [mat, b] of nodeBuckets) {
    if (mat === 'amb' || mat === 'amb2') continue;
    for (let i = 0; i < b.ix.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const j = b.ix[i + k] * 3;
        posAll.push(b.pos[j], b.pos[j + 1], b.pos[j + 2]);
      }
      matAll.push(mat);
    }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  const bvh = new MeshBVH(g, { indirect: true });
  return {
    hit(o, d, far = 2.5) {
      const dir = V(d).normalize();
      const h = bvh.raycastFirst(new THREE.Ray(V(o), dir), THREE.DoubleSide, 0, far);
      if (!h) return null;
      const n = h.face.normal.clone();
      if (n.dot(dir) > 0) n.negate();
      return { p: h.point.clone(), n, dist: h.distance, mat: matAll[h.faceIndex] };
    },
  };
}

function simplifyBucket(b, ratio, isTextured, lockBorder = true) {
  if (ratio >= 0.99 || b.ix.length < 300) return b;
  const nv = b.pos.length / 3;
  const P = new Float32Array(b.pos);
  const N = new Float32Array(b.nor);
  const C = new Float32Array(b.col);
  const U = new Float32Array(b.uv);
  const ixIn = new Uint32Array(b.ix);
  // Weld vertices that share position, quantized normal, and color/UV so simplification sees continuous surfaces
  const keyMap = new Map();
  const remap = new Uint32Array(nv);
  const keep = [];
  for (let i = 0; i < nv; i++) {
    const pq = `${Math.round(P[i*3]*4000)},${Math.round(P[i*3+1]*4000)},${Math.round(P[i*3+2]*4000)}`;
    const nq = `${Math.round(N[i*3]*10)},${Math.round(N[i*3+1]*10)},${Math.round(N[i*3+2]*10)}`;
    const aq = isTextured
      ? `${Math.round(U[i*2]*2048)},${Math.round(U[i*2+1]*2048)}`
      : `${Math.round(C[i*4]*24)},${Math.round(C[i*4+1]*24)},${Math.round(C[i*4+2]*24)}`;
    const k = `${pq}|${nq}|${aq}`;
    let j = keyMap.get(k);
    if (j === undefined) { keyMap.set(k, j = keep.length); keep.push(i); }
    remap[i] = j;
  }
  const ixW = new Uint32Array(ixIn.length);
  for (let i = 0; i < ixIn.length; i++) ixW[i] = remap[ixIn[i]];
  const kn = keep.length;
  const pw = new Float32Array(kn * 3);
  const nw = new Float32Array(kn * 3);
  const cw = new Float32Array(kn * 4);
  const uw = new Float32Array(kn * 2);
  const attr = new Float32Array(kn * 8);
  for (let j = 0; j < kn; j++) {
    const i = keep[j];
    pw[j*3] = P[i*3]; pw[j*3+1] = P[i*3+1]; pw[j*3+2] = P[i*3+2];
    nw[j*3] = N[i*3]; nw[j*3+1] = N[i*3+1]; nw[j*3+2] = N[i*3+2];
    cw[j*4] = C[i*4]; cw[j*4+1] = C[i*4+1]; cw[j*4+2] = C[i*4+2]; cw[j*4+3] = C[i*4+3];
    uw[j*2] = U[i*2]; uw[j*2+1] = U[i*2+1];
    attr[j*8] = nw[j*3]; attr[j*8+1] = nw[j*3+1]; attr[j*8+2] = nw[j*3+2];
    attr[j*8+3] = uw[j*2]; attr[j*8+4] = uw[j*2+1];
    attr[j*8+5] = cw[j*4]; attr[j*8+6] = cw[j*4+1]; attr[j*8+7] = cw[j*4+2];
  }
  const target = Math.max(3, Math.floor((ixW.length * ratio) / 3) * 3);
  const tw = isTextured ? 1.2 : 0;
  const opts = lockBorder ? ['LockBorder'] : [];
  const [ixOut] = MeshoptSimplifier.simplifyWithAttributes(
    ixW, pw, 3, attr, 8, [0.55, 0.55, 0.55, tw, tw, 0.35, 0.35, 0.35], null, target, 0.015, opts
  );
  // Compact used vertices
  const used = new Map();
  const order = [];
  const finalIx = new Array(ixOut.length);
  for (let i = 0; i < ixOut.length; i++) {
    const v = ixOut[i];
    let nv2 = used.get(v);
    if (nv2 === undefined) { used.set(v, nv2 = order.length); order.push(v); }
    finalIx[i] = nv2;
  }
  const out = makeEmptyBucket();
  for (const v of order) {
    out.pos.push(pw[v*3], pw[v*3+1], pw[v*3+2]);
    out.nor.push(nw[v*3], nw[v*3+1], nw[v*3+2]);
    out.col.push(cw[v*4], cw[v*4+1], cw[v*4+2], cw[v*4+3]);
    out.uv.push(uw[v*2], uw[v*2+1]);
  }
  out.ix = finalIx;
  return out;
}

export async function enhanceCabin({
  name,
  inPath,
  outPath,
  lowPoly = false,
  baseSimplify = {},   // { cabin: { gloss: 0.72, soft: 0.78, metal: 0.6 }, wheel: { metal: 0.45 } }
  dropBaseMats = [],
  newTextures = {},    // { matName: { png: Buffer, rough, metal, emi, key } }
  recolorBase = null,  // (nodeName, matName, bucket) => void (optional tweak on base materials)
  enhance,             // (X) => void
  texResize = null,    // override max tex size
  texQuality = null,
}) {
  const srcDoc = await io.read(inPath);
  const srcRoot = srcDoc.getRoot();

  // Extract every node's world-space geometry into buckets
  const baseBuckets = {};     // nodeName -> Map(matName -> bucket)
  const addBuckets = {};      // nodeName -> Map(matName -> bucket)
  const nodeExtras = {};
  const srcMats = new Map();  // matName -> gltf Material info
  const scrNodes = [];        // preserved verbatim (scr_*, mir_*)

  for (const nd of srcRoot.listNodes()) {
    const nm = nd.getName();
    nodeExtras[nm] = nd.getExtras() ? JSON.parse(JSON.stringify(nd.getExtras())) : {};
    const mesh = nd.getMesh();
    if (!mesh) continue;
    const wm = new THREE.Matrix4().fromArray(nd.getWorldMatrix());
    const nm3 = new THREE.Matrix3().getNormalMatrix(wm);

    if (/^(scr_|mir_)/.test(nm)) {
      const prims = [];
      for (const pr of mesh.listPrimitives()) {
        const pos = pr.getAttribute('POSITION');
        const nor = pr.getAttribute('NORMAL');
        const uv = pr.getAttribute('TEXCOORD_0');
        const idx = pr.getIndices();
        if (!pos || !idx) continue;
        const P = new Float32Array(pos.getCount() * 3);
        const N = new Float32Array(pos.getCount() * 3);
        const U = uv ? new Float32Array(uv.getCount() * 2) : null;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.getCount(); i++) {
          v.fromArray(pos.getElement(i, [0, 0, 0])).applyMatrix4(wm);
          P[i*3] = v.x; P[i*3+1] = v.y; P[i*3+2] = v.z;
          if (nor) {
            v.fromArray(nor.getElement(i, [0, 0, 0])).applyMatrix3(nm3).normalize();
            N[i*3] = v.x; N[i*3+1] = v.y; N[i*3+2] = v.z;
          }
          if (uv) {
            const u2 = uv.getElement(i, [0, 0]);
            U[i*2] = u2[0]; U[i*2+1] = u2[1];
          }
        }
        prims.push({ P, N, U, ix: new Uint32Array(idx.getArray()) });
      }
      scrNodes.push({ name: nm, extras: nodeExtras[nm], prims });
      continue;
    }

    const map = (baseBuckets[nm] ??= new Map());
    addBuckets[nm] ??= new Map();
    for (const pr of mesh.listPrimitives()) {
      const mat = pr.getMaterial();
      const mn = mat?.getName() || 'soft';
      if (dropBaseMats.includes(mn)) continue;
      if (mat && !srcMats.has(mn)) {
        const tex = mat.getBaseColorTexture();
        srcMats.set(mn, {
          name: mn,
          rough: mat.getRoughnessFactor(),
          metal: mat.getMetallicFactor(),
          baseColor: mat.getBaseColorFactor(),
          alphaMode: mat.getAlphaMode(),
          texImage: tex ? tex.getImage() : null,
          texMime: tex ? tex.getMimeType() : null,
          texName: tex ? tex.getName() : mn,
        });
      }
      let b = map.get(mn);
      if (!b) map.set(mn, b = makeEmptyBucket());
      const pos = pr.getAttribute('POSITION');
      const nor = pr.getAttribute('NORMAL');
      const col = pr.getAttribute('COLOR_0');
      const uv = pr.getAttribute('TEXCOORD_0');
      const idx = pr.getIndices();
      if (!pos || !idx) continue;
      const baseV = b.pos.length / 3;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.getCount(); i++) {
        v.fromArray(pos.getElement(i, [0, 0, 0])).applyMatrix4(wm);
        b.pos.push(v.x, v.y, v.z);
        if (nor) {
          v.fromArray(nor.getElement(i, [0, 0, 0])).applyMatrix3(nm3).normalize();
          b.nor.push(v.x, v.y, v.z);
        } else b.nor.push(0, 1, 0);
        if (col) {
          const c = col.getElement(i, [1, 1, 1, 1]);
          b.col.push(c[0], c[1], c[2], c[3] ?? 1);
        } else b.col.push(1, 1, 1, 1);
        if (uv) {
          const u2 = uv.getElement(i, [0, 0]);
          b.uv.push(u2[0], u2[1]);
        } else b.uv.push(0, 0);
      }
      const ia = idx.getArray();
      for (let i = 0; i < ia.length; i++) b.ix.push(baseV + ia[i]);
    }
  }

  // Optional base recolor hook
  if (recolorBase) {
    for (const [nm, map] of Object.entries(baseBuckets)) {
      for (const [mn, b] of map) recolorBase(nm, mn, b);
    }
  }

  // Build BVH over original cabin geometry for exact snapping
  const cabBVH = buildBVHFromBuckets(baseBuckets.cabin || new Map());
  const whlBVH = baseBuckets.wheel ? buildBVHFromBuckets(baseBuckets.wheel) : null;

  // Build enhancement helper X
  const X = {
    lowPoly,
    V,
    geo,
    frame,
    shift,
    turn,
    hexLin,
    uvRect,
    hit: (o, d, far = 2.5) => cabBVH.hit(o, d, far),
    hitWheel: (o, d, far = 1.5) => whlBVH?.hit(o, d, far) || null,
    extras: nodeExtras,
    // Project an array of points toward `dir` onto the cabin surface, offset back toward origin by `off`
    snapLine(pts, dir, off = 0.002, far = 0.5) {
      const out = [];
      const dn = V(dir).normalize();
      for (const p of pts) {
        const po = V(p).addScaledVector(dn, -0.06);
        const h = cabBVH.hit(po, dn, far);
        if (h) out.push(h.p.clone().addScaledVector(h.n, off));
      }
      return out;
    },
    // Smooth a polyline slightly with simple Laplacian smoothing while preserving endpoints
    smooth(pts, passes = 2, alpha = 0.45) {
      let cur = pts.map(p => V(p).clone());
      for (let k = 0; k < passes; k++) {
        const nxt = [cur[0]];
        for (let i = 1; i + 1 < cur.length; i++) {
          const mid = cur[i - 1].clone().add(cur[i + 1]).multiplyScalar(0.5);
          nxt.push(cur[i].clone().lerp(mid, alpha));
        }
        nxt.push(cur[cur.length - 1]);
        cur = nxt;
      }
      return cur;
    },
    add(geometry, opts = {}) {
      if (process.env.DBG_ADD && (opts.k==='amb'||opts.k==='amb2')) console.log('ADD', opts.k, geometry.index?.count/3, geometry.attributes.position.count);
      const node = opts.node || 'cabin';
      const mat = opts.k || 'soft';
      const map = (addBuckets[node] ??= new Map());
      let b = map.get(mat);
      if (!b) map.set(mat, b = makeEmptyBucket());
      const c = opts.c || (/^(tex_|emi_|amb)/.test(mat) ? [1, 1, 1] : hexLin('#181a1e'));
      pushGeoToBucket(b, geometry, { ...opts, c });
    },
    addStrip(pts, r = 0.0022, mat = 'amb', rs = 6, ts = 0) {
      if (pts.length < 2) return;
      X.add(geo.tube(pts, lowPoly ? r * 1.15 : r, lowPoly ? 5 : rs, lowPoly ? Math.max(8, Math.round((ts || pts.length * 4) * 0.65)) : ts), { k: mat });
    },
    // Stitch dashed line (series of thin dark/colored thread dashes along a snapped curve)
    addStitch(pts, color, dashLen = 0.006, gapLen = 0.004, r = 0.0009) {
      if (pts.length < 2) return;
      const curve = new THREE.CatmullRomCurve3(pts.map(p => V(p)));
      const len = curve.getLength();
      const step = dashLen + gapLen;
      const count = Math.max(2, Math.floor(len / step));
      for (let i = 0; i < count; i++) {
        if (lowPoly && i % 2 === 1) continue;
        const t0 = (i * step) / len;
        const t1 = Math.min(1, (i * step + dashLen) / len);
        if (t1 <= t0) continue;
        const p0 = curve.getPointAt(t0), p1 = curve.getPointAt(t1);
        X.add(geo.tube([p0, p1], r, 4, 2), { k: 'soft', c: color });
      }
    },
    // Add crisp vent louver fins inside a frame M
    addLouvers(M, w, h, d, count = 4, mat = 'gloss', c = [0.008, 0.008, 0.01]) {
      const gap = h / (count + 1);
      for (let i = 1; i <= count; i++) {
        const y = -h / 2 + i * gap;
        X.add(geo.box(w, 0.0018, d, 0.0005, 1), { M: shift(M, 0, y, 0), k: mat, c });
      }
    },
  };

  if (enhance) enhance(X);

  // Build output GLTF document
  const outDoc = new Document();
  const outBuf = outDoc.createBuffer();
  const outScene = outDoc.createScene();
  outDoc.createExtension(EXTMeshoptCompression).setRequired(true);

  const outMats = new Map();
  const texCache = new Map();

  function getOrCreateMat(k) {
    if (outMats.has(k)) return outMats.get(k);
    const m = outDoc.createMaterial(k).setDoubleSided(true);
    outMats.set(k, m);
    if (k === 'amb') {
      m.setMetallicFactor(0).setRoughnessFactor(0.12).setBaseColorFactor([0.17, 0.83, 1, 1]).setExtras({ amb: 1 });
    } else if (k === 'amb2') {
      m.setMetallicFactor(0).setRoughnessFactor(0.18).setBaseColorFactor([0.51, 0.23, 1, 1]).setExtras({ amb: 2 });
    } else if (k === 'metal') {
      m.setMetallicFactor(0.9).setRoughnessFactor(0.3);
    } else if (k === 'gloss') {
      m.setMetallicFactor(0.05).setRoughnessFactor(0.22);
    } else if (k === 'soft') {
      m.setMetallicFactor(0).setRoughnessFactor(0.78);
    } else if (k === 'paint') {
      m.setBaseColorFactor([0.7, 0.7, 0.72, 1]).setMetallicFactor(0.4).setRoughnessFactor(0.32);
    } else if (k === 'scr') {
      m.setMetallicFactor(1).setRoughnessFactor(1);
    } else if (newTextures[k]) {
      const nt = newTextures[k];
      const tk = nt.key || k;
      let tex = texCache.get(tk);
      if (!tex) {
        tex = outDoc.createTexture(tk).setImage(nt.png).setMimeType('image/png');
        texCache.set(tk, tex);
      }
      m.setBaseColorTexture(tex).setRoughnessFactor(nt.rough ?? 0.3).setMetallicFactor(nt.metal ?? 0.1);
    } else if (srcMats.has(k)) {
      const sm = srcMats.get(k);
      m.setBaseColorFactor(sm.baseColor).setRoughnessFactor(sm.rough).setMetallicFactor(sm.metal).setAlphaMode(sm.alphaMode);
      if (sm.texImage) {
        const tk = `src_${k}_${sm.texName}`;
        let tex = texCache.get(tk);
        if (!tex) {
          tex = outDoc.createTexture(sm.texName || k).setImage(sm.texImage).setMimeType(sm.texMime || 'image/webp');
          texCache.set(tk, tex);
        }
        m.setBaseColorTexture(tex);
      }
    }
    return m;
  }

  function mergeBuckets(b1, b2) {
    if (!b1) return b2;
    if (!b2) return b1;
    const out = {
      pos: [...b1.pos, ...b2.pos],
      nor: [...b1.nor, ...b2.nor],
      col: [...b1.col, ...b2.col],
      uv: [...b1.uv, ...b2.uv],
      ix: [...b1.ix],
    };
    const off = b1.pos.length / 3;
    for (const i of b2.ix) out.ix.push(off + i);
    return out;
  }

  const acc = (type, arr) => outDoc.createAccessor().setType(type).setArray(arr).setBuffer(outBuf);
  let totalTris = 0;
  const matTotals = {};

  for (const nodeName of new Set([...Object.keys(baseBuckets), ...Object.keys(addBuckets)])) {
    const bMap = baseBuckets[nodeName] || new Map();
    const aMap = addBuckets[nodeName] || new Map();
    const allMats = new Set([...bMap.keys(), ...aMap.keys()]);
    if (!allMats.size) continue;

    const ex = nodeExtras[nodeName] || {};
    const origin = nodeName === 'wheel' && ex.c ? ex.c : [0, 0, 0];
    const nd = outDoc.createNode(nodeName).setTranslation(origin).setExtras(ex);
    const mesh = outDoc.createMesh(nodeName);
    nd.setMesh(mesh);
    outScene.addChild(nd);

    for (const mn of allMats) {
      let bb = bMap.get(mn) || null;
      const ab = aMap.get(mn) || null;
      const ratio = baseSimplify?.[nodeName]?.[mn] ?? 1;
      if (bb && ratio < 1) {
        const isTex = /^(tex_|emi_)/.test(mn);
        bb = simplifyBucket(bb, ratio, isTex, !lowPoly);
      }
      const merged = mergeBuckets(bb, ab);
      if (!merged || merged.ix.length < 3) continue;

      const nv = merged.pos.length / 3;
      const P = new Float32Array(nv * 3);
      for (let i = 0; i < nv; i++) {
        P[i*3] = merged.pos[i*3] - origin[0];
        P[i*3+1] = merged.pos[i*3+1] - origin[1];
        P[i*3+2] = merged.pos[i*3+2] - origin[2];
      }
      const N = new Float32Array(merged.nor);
      const C = new Float32Array(merged.col);
      const ix = nv < 65535 ? new Uint16Array(merged.ix) : new Uint32Array(merged.ix);
      const pr = outDoc.createPrimitive()
        .setIndices(acc('SCALAR', ix))
        .setAttribute('POSITION', acc('VEC3', P))
        .setAttribute('NORMAL', acc('VEC3', N))
        .setAttribute('COLOR_0', acc('VEC4', C))
        .setMaterial(getOrCreateMat(mn));
      if (/^(tex_|emi_)/.test(mn)) {
        pr.setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(merged.uv)));
      }
      mesh.addPrimitive(pr);
      const tris = ix.length / 3;
      totalTris += tris;
      matTotals[mn] = (matTotals[mn] || 0) + tris;
    }
  }

  // Re-attach scr_* and mir_* nodes verbatim (translated to centroid for precision)
  for (const sn of scrNodes) {
    const nd = outDoc.createNode(sn.name).setExtras(sn.extras);
    const mesh = outDoc.createMesh(sn.name);
    nd.setMesh(mesh);
    const box = new THREE.Box3();
    for (const p of sn.prims) for (let i = 0; i < p.P.length; i += 3) box.expandByPoint(V(p.P[i], p.P[i+1], p.P[i+2]));
    const ctr = box.getCenter(new THREE.Vector3()).toArray();
    nd.setTranslation(ctr);
    for (const p of sn.prims) {
      const P = new Float32Array(p.P.length);
      for (let i = 0; i < p.P.length; i += 3) {
        P[i] = p.P[i] - ctr[0];
        P[i+1] = p.P[i+1] - ctr[1];
        P[i+2] = p.P[i+2] - ctr[2];
      }
      const pr = outDoc.createPrimitive()
        .setIndices(acc('SCALAR', p.P.length / 3 < 65535 ? new Uint16Array(p.ix) : p.ix))
        .setAttribute('POSITION', acc('VEC3', P))
        .setAttribute('NORMAL', acc('VEC3', p.N))
        .setMaterial(getOrCreateMat('scr'));
      if (p.U) pr.setAttribute('TEXCOORD_0', acc('VEC2', p.U));
      mesh.addPrimitive(pr);
      totalTris += p.ix.length / 3;
      matTotals.scr = (matTotals.scr || 0) + p.ix.length / 3;
    }
    outScene.addChild(nd);
  }

  await outDoc.transform(
    dedup(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: texResize || (lowPoly ? [512, 512] : [1024, 1024]),
      quality: texQuality ?? (lowPoly ? 72 : 80),
    }),
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
      quantizePosition: 14,
      quantizeNormal: 10,
      quantizeColor: 8,
      quantizeTexcoord: 12,
    })
  );

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await io.write(outPath, outDoc);
  const bytes = fs.statSync(outPath).size;
  const maxBytes = lowPoly ? 650 * 1024 : 1300 * 1024;
  const maxTris = lowPoly ? 45000 : 120000;
  const ok = bytes <= maxBytes && totalTris <= maxTris;
  console.log(
    `${ok ? 'OK' : 'OVER'} ${name}${lowPoly ? '_m' : ''}: ${(bytes / 1024).toFixed(1)} KB (lim ${maxBytes / 1024}), ${totalTris} tris (lim ${maxTris}), ${outDoc.getRoot().listMaterials().length} mats`
  );
  console.log('   mats:', JSON.stringify(matTotals));
  if (!ok) {
    console.warn(`   WARNING: ${name}${lowPoly ? '_m' : ''} exceeds budget!`);
  }
  return { bytes, totalTris, mats: outDoc.getRoot().listMaterials().length, matTotals };
}
