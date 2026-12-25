// Shared geometry, texture, raycasting, and meshopt export kit for cabin upgrades.
// Preserves node names (cabin, wheel, scr_cluster, scr_map, mir_c/l/r), extras (c, tilt, r, w, h),
// eye at (0,0,0), nose +Z, left +X, right -X.
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';

const GT_MODS = process.env.CAB_MODS ||
  '/private/tmp/claude-501/-Users-dap711--t3-scratch-2026-12-23-build-a-gta-6-type-783cc5ca/1ab8d846-1741-4b65-a74e-6637921efeef/scratchpad/gt/node_modules';
const req = createRequire(import.meta.url);
const resolve = (m) => {
  try { return req(m); } catch { return req(path.join(GT_MODS, m)); }
};

export const THREE = await import(path.join(GT_MODS, 'three/build/three.module.js'));
export const { RoundedBoxGeometry } = await import(path.join(GT_MODS, 'three/examples/jsm/geometries/RoundedBoxGeometry.js'));
export const { mergeVertices } = await import(path.join(GT_MODS, 'three/examples/jsm/utils/BufferGeometryUtils.js'));
export const { MeshBVH } = await import(path.join(GT_MODS, 'three-mesh-bvh/build/index.module.js'));
export const { NodeIO, Document } = resolve('@gltf-transform/core');
export const { ALL_EXTENSIONS } = resolve('@gltf-transform/extensions');
export const { dedup, prune, quantize, meshopt, reorder, weld, simplify } = resolve('@gltf-transform/functions');
export const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = resolve('meshoptimizer');
export const sharp = resolve('sharp');

export const V = (x, y, z) => Array.isArray(x) ? new THREE.Vector3(x[0], x[1], x[2]) : (x?.isVector3 ? x.clone() : new THREE.Vector3(x, y, z));

export async function makeIO() {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  await MeshoptSimplifier.ready;
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });
}

// Generate a crisp 2x2 diagonal carbon-fiber twill PNG buffer (same aesthetic as m5cs tex_carb).
export async function makeTwillPNG({ a = 54, b = 22, tint = [1, 1, 1], size = 256, tile = 32, webp = true } = {}) {
  const buf = Buffer.alloc(size * size * 3);
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const fib = Array.from({ length: size }, rnd);
  const fib2 = Array.from({ length: size }, rnd);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (x / tile) | 0, j = (y / tile) | 0;
      const k = ((i - j) % 4 + 4) % 4;
      const up = k < 2;
      const u = (x % tile + 0.5) / tile, v = (y % tile + 0.5) / tile;
      const ac = up ? u : v;
      const edge = Math.min(ac, 1 - ac) * 2;
      const sh = 0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, Math.max(0, ac)));
      const L = (up ? a : b) * sh * (0.92 + 0.16 * (up ? fib[x] : fib2[y])) * (edge < 0.09 ? 0.60 : 1);
      for (let c = 0; c < 3; c++) {
        buf[(y * size + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(L * tint[c])));
      }
    }
  }
  const img = sharp(buf, { raw: { width: size, height: size, channels: 3 } });
  return webp ? img.webp({ quality: 88 }).toBuffer() : img.png().toBuffer();
}

// Convert SVG string to WebP buffer via sharp.
export async function svgToWebp(svg, quality = 88) {
  return sharp(Buffer.from(svg)).webp({ quality }).toBuffer();
}

// Darken/re-grade an existing texture image (e.g. turn beige perforated leather into obsidian charcoal).
export async function regradeImage(bytes, { brightness = 1, saturation = 1, contrast = 1, tint = null, maxSize = 0, webpQuality = 84 } = {}) {
  let img = sharp(Buffer.from(bytes));
  if (maxSize > 0) img = img.resize(maxSize, maxSize, { fit: 'inside', withoutEnlargement: true });
  img = img.modulate({ brightness, saturation });
  if (contrast !== 1) img = img.linear(contrast, 128 * (1 - contrast));
  if (tint) img = img.tint(tint);
  return img.webp({ quality: webpQuality }).toBuffer();
}

// Smooth quadratic least-squares curve fit along one axis ('x' | 'y' | 'z').
export function fitSweep(pts, ax, a, b, n) {
  if (pts.length < 3) return pts.map(p => V(p));
  const others = 'xyz'.replace(ax, '');
  const solve = (k) => {
    const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (const p of pts) {
      const t = p[ax], B = [1, t, t * t];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) m[i][j] += B[i] * B[j];
        m[i][3] += B[i] * p[k];
      }
    }
    for (let i = 0; i < 3; i++) {
      let w = i;
      for (let j = i; j < 3; j++) if (Math.abs(m[j][i]) > Math.abs(m[w][i])) w = j;
      [m[i], m[w]] = [m[w], m[i]];
      if (Math.abs(m[i][i]) < 1e-10) continue;
      for (let j = 0; j < 3; j++) if (j !== i) {
        const f = m[j][i] / m[i][i];
        for (let l = 0; l < 4; l++) m[j][l] -= f * m[i][l];
      }
    }
    return t => (m[0][3] / (m[0][0] || 1)) + (m[1][3] / (m[1][1] || 1)) * t + (m[2][3] / (m[2][2] || 1)) * t * t;
  };
  const A = solve(others[0]), B = solve(others[1]);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = a + (b - a) * i / n;
    const o = { [ax]: t, [others[0]]: A(t), [others[1]]: B(t) };
    return new THREE.Vector3(o.x, o.y, o.z);
  });
}

// Build a surface frame matrix: x = driver's right as seen facing the surface, y = up, z = outward normal.
export function frameOn(p, n, up = [0, 1, 0], roll = 0) {
  const z = V(n).normalize();
  const u = V(up);
  let x = u.clone().cross(z);
  if (x.lengthSq() < 1e-6) x = new THREE.Vector3(1, 0, 0).cross(z);
  x.normalize();
  const y = z.clone().cross(x).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.setPosition(V(p));
  if (roll) m.multiply(new THREE.Matrix4().makeRotationZ(roll));
  return m;
}
export const shiftM = (M, x, y, z) => M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
export const rotM = (M, ax, a) => M.clone().multiply(new THREE.Matrix4().makeRotationAxis(V(ax).normalize(), a));

// Primitive geometry builders (all crisp & low-poly)
export const boxG = (w, h, d, r = 0.002, s = 2) => r > 0 ? new RoundedBoxGeometry(w, h, d, s, r) : new THREE.BoxGeometry(w, h, d);
export const cylG = (r, h, s = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s).rotateX(Math.PI / 2);
export const ringG = (r, t, s = 24, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, s, arc);
export const planeG = (w, h) => new THREE.PlaneGeometry(w, h);
export const discG = (r, s = 24) => new THREE.CircleGeometry(r, s);
export const tubeG = (pts, r, radSegs = 6, tubSegs = 0) => {
  const vs = pts.map(p => V(p));
  const curve = new THREE.CatmullRomCurve3(vs);
  return new THREE.TubeGeometry(curve, tubSegs || Math.max(8, vs.length * 3), r, radSegs, false);
};
export const shapeG = (pts, d, bevel = 0) => {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 });
};

// Open a GLB and unpack all node primitives into world-space editable buckets + BVH raycaster.
export async function openCabin(glbPath) {
  const io = await makeIO();
  const doc = await io.read(glbPath);
  const root = doc.getRoot();
  const nodes = {};
  const bvhPos = {};
  const mats = {};

  for (const m of root.listMaterials()) {
    mats[m.getName()] = m;
  }

  for (const nd of root.listNodes()) {
    const name = nd.getName();
    if (!name) continue;
    const mesh = nd.getMesh();
    const entry = {
      name,
      extras: JSON.parse(JSON.stringify(nd.getExtras() || {})),
      buckets: new Map(), // matName -> { pos:[], nor:[], uv:[], col:[], ix:[], matName }
      worldMatrix: new THREE.Matrix4().fromArray(nd.getWorldMatrix()),
      rawNode: nd,
      isScreen: name.startsWith('scr_') || name.startsWith('mir_'),
      texMeta: {},
    };
    nodes[name] = entry;
    if (!mesh) continue;

    const wm = entry.worldMatrix;
    const nm = new THREE.Matrix3().getNormalMatrix(wm);
    const v = new THREE.Vector3(), nrm = new THREE.Vector3();
    const bpos = [];
    const tmp = [0, 0, 0, 1];

    for (const pr of mesh.listPrimitives()) {
      const mName = pr.getMaterial()?.getName() || 'soft';
      let b = entry.buckets.get(mName);
      if (!b) {
        b = { pos: [], nor: [], uv: [], col: [], ix: [], matName: mName };
        entry.buckets.set(mName, b);
      }
      const posA = pr.getAttribute('POSITION');
      const norA = pr.getAttribute('NORMAL');
      const uvA = pr.getAttribute('TEXCOORD_0');
      const colA = pr.getAttribute('COLOR_0');
      const ixA = pr.getIndices();
      const base = b.pos.length / 3;

      for (let i = 0; i < posA.getCount(); i++) {
        posA.getElement(i, tmp);
        v.set(tmp[0], tmp[1], tmp[2]).applyMatrix4(wm);
        b.pos.push(v.x, v.y, v.z);

        if (norA) {
          norA.getElement(i, tmp);
          nrm.set(tmp[0], tmp[1], tmp[2]).applyMatrix3(nm).normalize();
        } else {
          nrm.set(0, 1, 0);
        }
        b.nor.push(nrm.x, nrm.y, nrm.z);

        if (uvA) {
          uvA.getElement(i, tmp);
          b.uv.push(tmp[0], tmp[1]);
        } else {
          b.uv.push(0, 0);
        }

        if (colA) {
          const nc = colA.getElementSize();
          colA.getElement(i, tmp);
          b.col.push(tmp[0], tmp[1], tmp[2], nc === 4 ? tmp[3] : 1);
        } else {
          b.col.push(1, 1, 1, 1);
        }
      }
      if (ixA) {
        for (let i = 0; i < ixA.getCount(); i++) {
          b.ix.push(base + ixA.getScalar(i));
        }
      } else {
        for (let i = 0; i < posA.getCount(); i++) b.ix.push(base + i);
      }

      if (!entry.isScreen) {
        const triCount = (ixA ? ixA.getCount() : posA.getCount()) / 3;
        for (let i = 0; i < triCount * 3; i++) {
          const vi = base + (ixA ? ixA.getScalar(i) : i) - base;
          const idx = (base + (ixA ? ixA.getScalar(i) : i)) * 3;
          bpos.push(b.pos[idx], b.pos[idx + 1], b.pos[idx + 2]);
        }
      }
    }

    if (!entry.isScreen && bpos.length > 0) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3));
      bvhPos[name] = new MeshBVH(g, { indirect: true });
    }
  }

  // Extract existing material textures & props
  const texData = {};
  for (const [mName, m] of Object.entries(mats)) {
    const tex = m.getBaseColorTexture();
    if (tex) {
      texData[mName] = {
        image: tex.getImage(),
        mime: tex.getMimeType(),
        name: tex.getName() || mName,
        rough: m.getRoughnessFactor(),
        metal: m.getMetallicFactor(),
      };
    }
  }

  const hit = (o, d, far = 3, nodeName = 'cabin') => {
    const tree = bvhPos[nodeName];
    if (!tree) return null;
    const ray = new THREE.Ray(V(o), V(d).normalize());
    const h = tree.raycastFirst(ray, THREE.DoubleSide, 0, far);
    if (!h) return null;
    const n = h.face.normal.clone();
    if (n.dot(ray.direction) > 0) n.negate();
    return { p: h.point.clone(), n, dist: h.distance };
  };

  // Helper to add a Three.js BufferGeometry into a node's material bucket (world space).
  // For wheel node, geometry is transformed into the same world-space coords as opened wheel.
  const addGeo = (nodeName, matName, geo, opts = {}) => {
    const node = nodes[nodeName];
    if (!node) throw new Error('Missing node: ' + nodeName);
    let g = geo.clone();
    if (opts.M) g.applyMatrix4(opts.M);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.index) g = mergeVertices(g);
    const P = g.attributes.position;
    const N = g.attributes.normal;
    const U = g.attributes.uv;
    const ix = g.index;
    let b = node.buckets.get(matName);
    if (!b) {
      b = { pos: [], nor: [], uv: [], col: [], ix: [], matName };
      node.buckets.set(matName, b);
    }
    const base = b.pos.length / 3;
    const col = opts.col || [1, 1, 1];
    const uvFn = opts.uv;
    const rect = opts.rect;
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i);
      b.pos.push(px, py, pz);
      b.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      if (uvFn) {
        const w = uvFn(px, py, pz);
        b.uv.push(w[0], w[1]);
      } else if (U && rect) {
        b.uv.push(rect[0] + U.getX(i) * rect[2], rect[1] + (1 - U.getY(i)) * rect[3]);
      } else if (U) {
        b.uv.push(U.getX(i), opts.keepV ? U.getY(i) : 1 - U.getY(i));
      } else {
        b.uv.push(0, 0);
      }
      b.col.push(col[0], col[1], col[2], 1);
    }
    for (let i = 0; i < ix.count; i++) {
      b.ix.push(base + ix.getX(i));
    }
  };

  // Helper to recolor or move triangles inside an existing material bucket by predicate.
  // pred(cx, cy, cz, nx, ny, nz, srcMat) => null (keep) | false (drop) | { mat?, col?, uv? }
  const remapNode = (nodeName, pred) => {
    const node = nodes[nodeName];
    if (!node) return;
    const newBuckets = new Map();
    const getB = (mn) => {
      let nb = newBuckets.get(mn);
      if (!nb) { nb = { pos: [], nor: [], uv: [], col: [], ix: [], matName: mn, vmap: new Map() }; newBuckets.set(mn, nb); }
      return nb;
    };
    for (const [mName, b] of node.buckets) {
      for (let i = 0; i < b.ix.length; i += 3) {
        const i0 = b.ix[i], i1 = b.ix[i + 1], i2 = b.ix[i + 2];
        const cx = (b.pos[i0 * 3] + b.pos[i1 * 3] + b.pos[i2 * 3]) / 3;
        const cy = (b.pos[i0 * 3 + 1] + b.pos[i1 * 3 + 1] + b.pos[i2 * 3 + 1]) / 3;
        const cz = (b.pos[i0 * 3 + 2] + b.pos[i1 * 3 + 2] + b.pos[i2 * 3 + 2]) / 3;
        const nx = (b.nor[i0 * 3] + b.nor[i1 * 3] + b.nor[i2 * 3]) / 3;
        const ny = (b.nor[i0 * 3 + 1] + b.nor[i1 * 3 + 1] + b.nor[i2 * 3 + 1]) / 3;
        const nz = (b.nor[i0 * 3 + 2] + b.nor[i1 * 3 + 2] + b.nor[i2 * 3 + 2]) / 3;
        const res = pred(cx, cy, cz, nx, ny, nz, mName, i0, i1, i2, b);
        if (res === false) continue;
        const targetMat = (res && res.mat) || mName;
        const nb = getB(targetMat);
        const colMul = res && res.colMul;
        const colSet = res && res.col;
        const uvFn = res && res.uv;
        const keyTag = (res && (res.col ? res.col.map(x => Math.round(x * 1000)).join(',') : res.colMul ? 'm' + res.colMul.map(x => Math.round(x * 100)).join(',') : '')) || '';
        for (const vi of [i0, i1, i2]) {
          const vk = uvFn ? -1 : vi + ':' + keyTag;
          let nv = vk === -1 ? undefined : nb.vmap.get(vk);
          if (nv === undefined) {
            nv = nb.pos.length / 3;
            if (vk !== -1) nb.vmap.set(vk, nv);
            const px = b.pos[vi * 3], py = b.pos[vi * 3 + 1], pz = b.pos[vi * 3 + 2];
            nb.pos.push(px, py, pz);
            nb.nor.push(b.nor[vi * 3], b.nor[vi * 3 + 1], b.nor[vi * 3 + 2]);
            if (uvFn) {
              const w = uvFn(px, py, pz);
              nb.uv.push(w[0], w[1]);
            } else {
              nb.uv.push(b.uv[vi * 2], b.uv[vi * 2 + 1]);
            }
            if (colSet) {
              // preserve subtle baked AO luminance from original vertex color if requested
              const ao = res.keepAO ? Math.max(0.25, Math.min(1.0, (b.col[vi * 4] + b.col[vi * 4 + 1] + b.col[vi * 4 + 2]) / (3 * (res.aoRef || 0.04)))) : 1;
              nb.col.push(colSet[0] * ao, colSet[1] * ao, colSet[2] * ao, 1);
            } else if (colMul) {
              nb.col.push(
                Math.min(1, b.col[vi * 4] * colMul[0]),
                Math.min(1, b.col[vi * 4 + 1] * colMul[1]),
                Math.min(1, b.col[vi * 4 + 2] * colMul[2]),
                1
              );
            } else {
              nb.col.push(b.col[vi * 4], b.col[vi * 4 + 1], b.col[vi * 4 + 2], b.col[vi * 4 + 3]);
            }
          }
          nb.ix.push(nv);
        }
      }
    }
    for (const nb of newBuckets.values()) delete nb.vmap;
    node.buckets = newBuckets;
  };

  // Add a sleek stainless M/RS pedal set tucked low & flush against the real firewall.
  const addPedalSet = (opts) => {
    const { baseX = 0, footY = -0.72, wallZ = 0.94, pitch = -0.28, accent = 'metal', rubber = [0.012, 0.012, 0.013] } = opts;
    const h = hit([baseX, footY, wallZ - 0.35], [0, -0.1, 1], 1.2, 'cabin');
    const pos = h ? [baseX, Math.min(footY, h.p.y - 0.02), h.p.z - 0.025] : [baseX, footY, wallZ];
    const nrm = h ? [0, Math.max(0.18, Math.min(0.55, h.n.y)), -Math.abs(h.n.z || 0.9)] : [0, -Math.sin(pitch), -Math.cos(pitch)];
    const M0 = frameOn(pos, nrm);
    const addPad = (ox, oy, w, hh, ribs = 4) => {
      const M = shiftM(M0, ox, oy, 0.008);
      // Stalk receding into firewall
      addGeo('cabin', 'gloss', boxG(0.011, hh * 0.55, 0.024, 0.002, 1), { M: shiftM(M, 0, hh * 0.35, -0.014), col: [0.015, 0.015, 0.017] });
      // Metallic plate
      addGeo('cabin', accent, boxG(w, hh, 0.006, 0.003, 2), { M, col: [0.44, 0.45, 0.48] });
      // Black rubber grip ribs
      for (let i = 0; i < ribs; i++) {
        const ry = -hh * 0.34 + (hh * 0.68 * i) / Math.max(1, ribs - 1);
        addGeo('cabin', 'soft', boxG(w * 0.72, 0.0065, 0.003, 0.001, 1), { M: shiftM(M, 0, ry, 0.0038), col: rubber });
      }
    };
    // Gas (rightmost, -X), Brake (center), Dead pedal (leftmost, +X)
    addPad(-0.105, -0.012, 0.042, 0.135, 5);
    addPad(0.0, 0.012, 0.082, 0.062, 3);
    addPad(0.135, 0.0, 0.062, 0.155, 5);
  };

  // Add a circular metallic speaker grille (Harman/Kardon or B&O style) flush on a surface.
  const addSpeaker = (p, n, r = 0.056, ringCol = [0.42, 0.43, 0.46], coneCol = [0.012, 0.012, 0.014], segs = 24) => {
    const M = frameOn(p, n);
    addGeo('cabin', 'soft', discG(r * 0.94, segs), { M: shiftM(M, 0, 0, 0.0018), col: coneCol });
    addGeo('cabin', 'metal', ringG(r, 0.0035, segs), { M: shiftM(M, 0, 0, 0.0022), col: ringCol });
    addGeo('cabin', 'metal', ringG(r * 0.62, 0.0016, segs), { M: shiftM(M, 0, 0, 0.0024), col: ringCol });
    addGeo('cabin', 'metal', discG(r * 0.2, 16), { M: shiftM(M, 0, 0, 0.0025), col: [0.22, 0.23, 0.25] });
  };

  // Add a sleek screen bezel frame around a scr_map/scr_cluster quad node.
  const addScreenBezel = (nodeName, opts = {}) => {
    const nd = nodes[nodeName];
    if (!nd) return;
    const { pad = 0.008, rim = 0.002, depth = 0.012, backOffset = -0.007, rimCol = [0.30, 0.31, 0.33] } = opts;
    const w = nd.extras.w || 0.26, h = nd.extras.h || 0.10;
    const b = nd.buckets.values().next().value;
    if (!b || b.pos.length < 9) return;
    // Compute centroid & average normal pointing toward driver eye (0,0,0)
    const c = new THREE.Vector3(), avgN = new THREE.Vector3();
    const nv = b.pos.length / 3;
    for (let i = 0; i < nv; i++) {
      c.x += b.pos[i * 3]; c.y += b.pos[i * 3 + 1]; c.z += b.pos[i * 3 + 2];
      avgN.x += b.nor[i * 3]; avgN.y += b.nor[i * 3 + 1]; avgN.z += b.nor[i * 3 + 2];
    }
    c.divideScalar(nv);
    if (avgN.lengthSq() < 1e-6) {
      const p0 = new THREE.Vector3(b.pos[0], b.pos[1], b.pos[2]);
      const p1 = new THREE.Vector3(b.pos[3], b.pos[4], b.pos[5]);
      const p2 = new THREE.Vector3(b.pos[6], b.pos[7], b.pos[8]);
      avgN.crossVectors(p1.sub(p0), p2.sub(p0));
    }
    avgN.normalize();
    if (avgN.dot(c.clone().negate()) < 0) avgN.negate();
    const M = frameOn(c, avgN);
    addGeo('cabin', 'gloss', boxG(w + pad * 2, h + pad * 2, depth, 0.006, 2), { M: shiftM(M, 0, 0, backOffset), col: [0.008, 0.008, 0.009] });
    addGeo('cabin', 'metal', boxG(w + pad * 2 + rim, h + pad * 2 + rim, depth * 0.45, 0.003, 1), { M: shiftM(M, 0, 0, backOffset - depth * 0.25), col: rimCol });
  };

  // Add a flat mir_c node (e.g. for a7b which lacks one), grounded firmly to the roof header.
  const addMirrorNode = (center, normal, w, h) => {
    const M = frameOn(center, normal);
    // Housing & slim metallic bezel in cabin
    addGeo('cabin', 'gloss', boxG(w + 0.010, h + 0.009, 0.016, 0.005, 2), { M: shiftM(M, 0, 0, -0.010), col: [0.010, 0.010, 0.012] });
    addGeo('cabin', 'metal', boxG(w + 0.013, h + 0.011, 0.004, 0.002, 1), { M: shiftM(M, 0, 0, -0.005), col: [0.18, 0.19, 0.20] });
    // Raycast straight up from mirror rear to seat the stalk flush into the real headliner
    const stalkBase = [center[0], center[1] + h * 0.45, center[2] - 0.01];
    const hRoof = hit(stalkBase, [0, 0.96, -0.28], 0.45, 'cabin');
    const stalkTop = hRoof ? [center[0], hRoof.p.y + 0.01, hRoof.p.z] : [center[0], center[1] + 0.11, center[2] - 0.04];
    addGeo('cabin', 'soft', tubeG([stalkBase, stalkTop], 0.010, 8, 6), { col: [0.013, 0.013, 0.015] });
    addGeo('cabin', 'gloss', boxG(0.056, 0.020, 0.044, 0.006, 1), { M: frameOn([stalkTop[0], stalkTop[1] - 0.014, stalkTop[2]], [0, -1, 0]), col: [0.010, 0.010, 0.012] });
    // Mirror glass node
    const g = planeG(w, h);
    g.applyMatrix4(shiftM(M, 0, 0, 0.0008));
    const b = { pos: [], nor: [], uv: [], col: [], ix: [], matName: 'amb' };
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, ix = g.index;
    for (let i = 0; i < P.count; i++) {
      b.pos.push(P.getX(i), P.getY(i), P.getZ(i));
      b.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      b.uv.push(U.getX(i), 1 - U.getY(i));
      b.col.push(1, 1, 1, 1);
    }
    for (let i = 0; i < ix.count; i++) b.ix.push(ix.getX(i));
    nodes['mir_c'] = { name: 'mir_c', extras: { w, h }, buckets: new Map([['amb', b]]), isScreen: true };
  };

  return { nodes, texData, hit, addGeo, remapNode, addPedalSet, addSpeaker, addScreenBezel, addMirrorNode };
}

// Export the modified cabin into a clean, quantized, meshopt-compressed GLB.
// extraTex: { matName: { image: Buffer, mime: 'image/webp', rough, metal, name? } }
// opts: { simplifyCabinRatio?, simplifyWheelRatio?, simplifyError?, mobile? }
export async function saveCabin(cabin, outPath, extraTex = {}, opts = {}) {
  const doc = new Document();
  const buf = doc.createBuffer('buf');
  const scene = doc.createScene('scene');
  const matCache = new Map();
  const texCache = new Map();

  const getMat = (name) => {
    if (matCache.has(name)) return matCache.get(name);
    const m = doc.createMaterial(name).setDoubleSided(true);
    if (name === 'amb' || name === 'amb2') {
      m.setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(name === 'amb2' ? 0.16 : 0.15).setMetallicFactor(0); // a hair apart, or dedup makes them one
    } else if (name === 'gloss') {
      m.setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.2).setMetallicFactor(0.1);
    } else if (name === 'metal') {
      m.setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.28).setMetallicFactor(0.9);
    } else if (name === 'paint') {
      m.setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.3).setMetallicFactor(0.5);
    } else if (name === 'soft') {
      m.setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.7).setMetallicFactor(0);
    } else {
      const src = extraTex[name] || cabin.texData[name];
      if (src && src.image) {
        const key = src.key || name;
        let tex = texCache.get(key);
        if (!tex) {
          tex = doc.createTexture(src.name || key)
            .setImage(src.image instanceof Uint8Array ? src.image : new Uint8Array(src.image))
            .setMimeType(src.mime || 'image/webp');
          texCache.set(key, tex);
        }
        m.setBaseColorTexture(tex)
          .setBaseColorFactor([1, 1, 1, 1])
          .setRoughnessFactor(src.rough ?? 0.35)
          .setMetallicFactor(src.metal ?? 0.1);
      } else {
        m.setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.6).setMetallicFactor(0);
      }
    }
    matCache.set(name, m);
    return m;
  };

  for (const [name, entry] of Object.entries(cabin.nodes)) {
    const nd = doc.createNode(name);
    if (entry.extras && Object.keys(entry.extras).length) nd.setExtras(entry.extras);
    const mesh = doc.createMesh(name);
    let primCount = 0;

    for (const [mName, b] of entry.buckets) {
      if (!b.ix.length || !b.pos.length) continue;
      // Screens/mirrors reuse 'amb' material to avoid an extra unused material slot (just like m5cs.glb)
      const useMat = entry.isScreen ? 'amb' : mName;
      const isAmb = useMat === 'amb' || useMat === 'amb2';

      const prim = doc.createPrimitive()
        .setMaterial(getMat(useMat))
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(b.pos)).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(b.nor)).setBuffer(buf))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(b.ix)).setBuffer(buf));

      if (/^(tex|emi)/.test(useMat) || entry.isScreen) {
        prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(b.uv)).setBuffer(buf));
      }
      if (!isAmb && !entry.isScreen) {
        prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC4').setArray(new Float32Array(b.col)).setBuffer(buf));
      }
      mesh.addPrimitive(prim);
      primCount++;
    }
    if (primCount > 0) {
      nd.setMesh(mesh);
      scene.addChild(nd);
    }
  }

  // Optional simplification pass for phone _m.glb to stay comfortably under 45k tris.
  // Never simplify screens/mirrors, amb/amb2 strips, or tex_ui/emi_ui!
  const simpRatio = opts.simplifyRatio;
  if (simpRatio && simpRatio < 1) {
    for (const nd of doc.getRoot().listNodes()) {
      const nname = nd.getName();
      if (nname.startsWith('scr_') || nname.startsWith('mir_')) continue;
      const mesh = nd.getMesh();
      if (!mesh) continue;
      for (const prim of mesh.listPrimitives()) {
        const mn = prim.getMaterial()?.getName() || '';
        const ix = prim.getIndices();
        const tris = ix ? ix.getCount() / 3 : 0;
        if (tris < 1200) continue;
        if (mn === 'amb' || mn === 'amb2' || mn === 'tex_ui' || mn === 'emi_ui') continue;
        const pos = prim.getAttribute('POSITION');
        const ratio = (nname === 'wheel' && opts.wheelRatio) ? opts.wheelRatio : simpRatio;
        const targetCount = Math.max(300, Math.floor((ix.getCount() * ratio) / 3) * 3);
        const posArr = new Float32Array(pos.getArray());
        const ixArr = new Uint32Array(ix.getArray());
        const [newIx, err] = MeshoptSimplifier.simplify(ixArr, posArr, 3, targetCount, opts.simplifyError ?? 0.008);
        if (newIx.length > 0 && newIx.length < ixArr.length) {
          ix.setArray(newIx);
        }
      }
    }
  }

  // Clean, dedup, quantize, and meshopt compress (exact game pipeline!)
  // keepAttributes: true preserves TEXCOORD_0 on scr_cluster / scr_map / mir_* nodes even though they share material 'amb'
  await doc.transform(
    prune({ keepAttributes: true }),
    dedup(),
    reorder({ encoder: MeshoptEncoder }),
    quantize({
      quantizePosition: 14,
      quantizeNormal: 8,
      quantizeTexcoord: 12,
      quantizeColor: 8,
    }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );

  const io = await makeIO();
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  await io.write(outPath, doc);

  // Report stats
  const bytes = fs.statSync(outPath).size;
  let totalTris = 0;
  for (const nd of doc.getRoot().listNodes()) {
    const m = nd.getMesh();
    if (!m) continue;
    for (const pr of m.listPrimitives()) {
      const ix = pr.getIndices();
      totalTris += ix ? ix.getCount() / 3 : pr.getAttribute('POSITION').getCount() / 3;
    }
  }
  const mats = doc.getRoot().listMaterials().length;
  console.log(`SAVED ${path.basename(outPath)}: ${(bytes / 1024).toFixed(1)} KB, ${totalTris} tris, ${mats} mats`);
  return { bytes, totalTris, mats };
}
