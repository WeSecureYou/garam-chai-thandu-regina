// Pictures of the real bodies without a browser or the graphics chip: plain node, a second or two a sheet, no queue.
// load() gives the same bodies and clips as the game; new Still(w, h) draws skinned people from any side in grey clay.
import fs from 'node:fs';
import zlib from 'node:zlib';
const PUB = new URL('../../../public/people/', import.meta.url);
const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 512 * 512) : k === 'width' || k === 'height' || k === 'length' ? 0 : any(), apply: () => any(), construct: () => any(), set: () => true });
globalThis.__PEOPLE__ = ''; globalThis.__SCAN__ = ''; globalThis.self = globalThis; globalThis.window = globalThis;
globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1280; globalThis.innerHeight = 800; globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.location = { search: '', hostname: '', href: '' };
globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.addEventListener = () => {};
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => any(), style: {} }), addEventListener() {} };
export const THREE = await import('three');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
export const { RealisticAvatar, applyCharEuler } = await import('../../../src/avatars.js');

export async function glb(file) { // without its pictures, which node cannot decode
  const b = fs.readFileSync(new URL(file, PUB)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n));
  delete j.images; delete j.textures; delete j.samplers;
  for (const m of j.materials || []) for (const k of Object.keys(m)) if (k !== 'name') delete m[k];
  j.extensionsUsed = []; delete j.extensionsRequired;
  let s = JSON.stringify(j); while (Buffer.byteLength(s) % 4) s += ' ';
  const rest = b.subarray(20 + n), head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + Buffer.byteLength(s) + rest.length, 8); head.writeUInt32LE(Buffer.byteLength(s), 12); head.write('JSON', 16);
  const all = Buffer.concat([head, Buffer.from(s), rest]);
  return new Promise((ok, no) => new GLTFLoader().parse(all.buffer.slice(all.byteOffset, all.byteOffset + all.length), '', ok, no));
}
const manifest = JSON.parse(fs.readFileSync(new URL('manifest.json', PUB))), clips = {}, meta = {}, models = {};
for (const f of ['anims.glb', 'walks.glb', 'fight.glb']) if (fs.existsSync(new URL(f, PUB))) { const g = await glb(f); for (const c of g.animations) clips[c.name] = c; Object.assign(meta, g.parser.json.asset.extras?.anims); }
export const CLIPS = clips, META = meta;
export async function person(id = 'm_dhruvil', look = {}, seed = 1) {
  const m = manifest.avatars.find(a => a.id === id); models[id] ||= { scene: (await glb(m.file)).scene, meta: m, anims: { clips, meta } };
  const av = new RealisticAvatar(models[id], look, seed), group = new THREE.Group(), scene = new THREE.Scene(); scene.add(group); group.add(av.root); av.applyLod(0); return { av, group, scene };
}

const V = new THREE.Vector3();
export class Still {
  constructor(w, h, bg = 235) { this.w = w; this.h = h; this.px = Buffer.alloc(w * h * 3, bg); this.z = new Float32Array(w * h).fill(-1e9); }
  // paints `root` into a cell: seen from the side the angle names (0 the front, 90 the person's left), `span` metres high, looking at (cx, cy, cz)
  draw(root, cell, { angle = 90, span = 2.1, at = [0, .95, 0], tint = [190, 186, 180], floor = true, tilt = 0 } = {}) {
    const [x0, y0, cw, ch] = cell, k = ch / span, a = angle * Math.PI / 180, F = [Math.sin(a) * Math.cos(tilt), Math.sin(tilt), Math.cos(a) * Math.cos(tilt)], R = [Math.cos(a), 0, -Math.sin(a)], U = [F[1] * R[2] - F[2] * R[1], F[2] * R[0] - F[0] * R[2], F[0] * R[1] - F[1] * R[0]];
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], sx = p => x0 + cw / 2 + (dot(p, R) - dot(at, R)) * k, sy = p => y0 + ch / 2 - (dot(p, U) - dot(at, U)) * k;
    if (floor && !tilt) { const y = Math.round(sy([at[0], 0, at[2]])); if (y >= y0 && y < y0 + ch) for (let x = x0; x < x0 + cw; x++) this.px.fill(150, (y * this.w + x) * 3, (y * this.w + x) * 3 + 3); }
    root.updateWorldMatrix(true, true);
    const meshes = []; (function walk(o) { if (o.isMesh && o.visible) meshes.push(o); for (const c of o.children) walk(c); })(root);
    for (const m of meshes) {
      const P = m.geometry.attributes.position, I = m.geometry.index, n = P.count, W = new Float32Array(n * 3); m.skeleton?.update();
      for (let i = 0; i < n; i++) { V.fromBufferAttribute(P, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, V); V.applyMatrix4(m.matrixWorld); W[i * 3] = V.x; W[i * 3 + 1] = V.y; W[i * 3 + 2] = V.z; }
      const p = i => [W[i * 3], W[i * 3 + 1], W[i * 3 + 2]], N = I ? I.count : n;
      for (let t = 0; t < N; t += 3) {
        const A = p(I ? I.getX(t) : t), B = p(I ? I.getX(t + 1) : t + 1), C = p(I ? I.getX(t + 2) : t + 2), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
        const nn = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...nn) || 1, face = dot(nn, F) / l; if (face <= 0) continue;
        const lit = Math.min(1, .3 + .45 * face + .35 * Math.max(0, nn[1] / l * .8 + dot(nn, R) / l * .5)), X = [sx(A), sx(B), sx(C)], Y = [sy(A), sy(B), sy(C)], Z = [dot(A, F), dot(B, F), dot(C, F)], area = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (!area) continue;
        for (let y = Math.max(y0, Math.floor(Math.min(...Y))); y <= Math.min(y0 + ch - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(x0, Math.floor(Math.min(...X))); x <= Math.min(x0 + cw - 1, Math.ceil(Math.max(...X))); x++) {
          const u = ((x - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y - Y[0])) / area, v = ((X[1] - X[0]) * (y - Y[0]) - (x - X[0]) * (Y[1] - Y[0])) / area; if (u < -.01 || v < -.01 || u + v > 1.01) continue;
          const z = Z[0] + u * (Z[1] - Z[0]) + v * (Z[2] - Z[0]), q = y * this.w + x; if (z <= this.z[q]) continue; this.z[q] = z; for (let c = 0; c < 3; c++) this.px[q * 3 + c] = tint[c] * lit;
        }
      }
    }
  }
  dot(cell, { angle = 90, span = 2.1, at = [0, .95, 0] }, p, rgb = [220, 40, 40], r = 3) { const [x0, y0, cw, ch] = cell, k = ch / span, a = angle * Math.PI / 180, x = Math.round(x0 + cw / 2 + ((p.x - at[0]) * Math.cos(a) - (p.z - at[2]) * Math.sin(a)) * k), y = Math.round(y0 + ch / 2 - (p.y - at[1]) * k); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i * i + j * j <= r * r && x + i >= 0 && x + i < this.w && y + j >= 0 && y + j < this.h) for (let c = 0; c < 3; c++) this.px[((y + j) * this.w + x + i) * 3 + c] = rgb[c]; }
  save(file) {
    const raw = Buffer.alloc(this.h * (this.w * 3 + 1)); for (let y = 0; y < this.h; y++) this.px.copy(raw, y * (this.w * 3 + 1) + 1, y * this.w * 3, (y + 1) * this.w * 3);
    const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; }, part = (t, d) => { const h = Buffer.alloc(8); h.writeUInt32BE(d.length); h.write(t, 4); const q = Buffer.alloc(4); q.writeUInt32BE(crc(Buffer.concat([h.subarray(4), d]))); return Buffer.concat([h, d, q]); }, ih = Buffer.alloc(13); ih.writeUInt32BE(this.w); ih.writeUInt32BE(this.h, 4); ih[8] = 8; ih[9] = 2;
    fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', ih), part('IDAT', zlib.deflateSync(raw)), part('IEND', Buffer.alloc(0))]));
  }
}
