// The real cabins in plain node: loads one round the driver's eye as src/cockpit.js does, and draws what that eye sees.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ load(url, cx, next) { return url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(url), 'utf8') } : next(url, cx); } }); // as vite does
export const { THREE, person, Still } = await import('./still.mjs');
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
export const { CABS, REAL } = await import('../../../src/carmodels.js'), { VEHICLES } = await import('../../../src/vehicles.js'), { cabinOf, fitCabin } = await import('../../../src/cabins.js');
export async function model(file) { // without its pictures
  const b = fs.readFileSync(new URL(`../../../public/models/${file}`, import.meta.url)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)); delete j.images; delete j.textures; delete j.samplers; for (const m of j.materials || []) for (const k of Object.keys(m)) if (k !== 'name') delete m[k];
  let s = JSON.stringify(j); while (Buffer.byteLength(s) % 4) s += ' '; const rest = b.subarray(20 + n), h = Buffer.alloc(20); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + Buffer.byteLength(s) + rest.length, 8); h.writeUInt32LE(Buffer.byteLength(s), 12); h.write('JSON', 16);
  const all = Buffer.concat([h, Buffer.from(s), rest]), g = await new Promise((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(all.buffer.slice(all.byteOffset, all.byteOffset + all.length), '', ok, no)); g.scene.updateMatrixWorld(true); return g.scene;
}
export async function cab(id) { // the cabin of this car and the driver's eye, in the car's own space
  const spec = VEHICLES[id], name = REAL[id].f[0], K = CABS[name], [file, , grey, up = 0] = cabinOf({ id, v: { real: { name } } }), eye = [K.eye[0], K.eye[1] + up, K.eye[2]], M = new THREE.MeshBasicMaterial();
  const F = fitCabin(await model(`cabins/${file}_m.glb`), file, grey, { scr: () => M, mir: M, paint: M }), group = new THREE.Group(); F.group.position.set(...eye); group.add(F.group); return { group, eye, K, spec, name, file };
}
const v = new THREE.Vector3(), W3 = new THREE.Vector3();
// draws the meshes into a cell as the camera sees them; tone(mesh, triangle's middle in the world) gives its colour
export function look(S, cell, C, meshes, tone, near = .05) {
  const [x0, y0, w, h] = cell, inv = new THREE.Matrix4().copy(C.matrixWorld).invert(), f = h / 2 / Math.tan(C.fov * Math.PI / 360), Z = new Float32Array(w * h).fill(1e9), out = new Map();
  for (let y = 0; y < h; y++) S.px.fill(205, ((y0 + y) * S.w + x0) * 3, ((y0 + y) * S.w + x0 + w) * 3);
  for (const m of meshes) {
    const P = m.geometry.attributes.position, I = m.geometry.index, n = P.count, A = new Float32Array(n * 3), G = new Float32Array(n * 3); m.skeleton?.update(); let close = 9;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); G[i * 3] = v.x; G[i * 3 + 1] = v.y; G[i * 3 + 2] = v.z; v.applyMatrix4(inv); A[i * 3] = v.x; A[i * 3 + 1] = v.y; A[i * 3 + 2] = -v.z; }
    const N = I ? I.count : n; for (let t = 0; t < N; t += 3) {
      const id = [0, 1, 2].map(k => (I ? I.getX(t + k) : t + k) * 3), z = id.map(i => A[i + 2]); if (Math.min(...z) < near) { if (Math.max(...z) > near && id.some(i => Math.hypot(A[i], A[i + 1], A[i + 2]) < .12)) close = Math.min(close, near); continue; }
      const X = id.map((i, k) => w / 2 + A[i] / z[k] * f), Y = id.map((i, k) => h / 2 - A[i + 1] / z[k] * f), ar = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (!ar || m.isSkinnedMesh && ar > 0) continue;
      const g = [0, 1, 2].map(k => (G[id[0] + k] + G[id[1] + k] + G[id[2] + k]) / 3), e = [0, 1, 2].map(k => G[id[1] + k] - G[id[0] + k]), q = [0, 1, 2].map(k => G[id[2] + k] - G[id[0] + k]), nn = W3.set(e[1] * q[2] - e[2] * q[1], e[2] * q[0] - e[0] * q[2], e[0] * q[1] - e[1] * q[0]).normalize(), lit = .4 + .55 * Math.abs(nn.y * .6 + nn.x * .35 + nn.z * .5), c = tone(m, g);
      for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(h - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(w - 1, Math.ceil(Math.max(...X))); x++) {
        const u = ((x - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y - Y[0])) / ar, s = ((X[1] - X[0]) * (y - Y[0]) - (x - X[0]) * (Y[1] - Y[0])) / ar; if (u < -.01 || s < -.01 || u + s > 1.01) continue; const d = 1 / (1 / z[0] + u * (1 / z[1] - 1 / z[0]) + s * (1 / z[2] - 1 / z[0])), k = y * w + x; if (d >= Z[k]) continue; Z[k] = d; close = Math.min(close, d); const p = ((y0 + y) * S.w + x0 + x) * 3; for (let i = 0; i < 3; i++) S.px[p + i] = c[i] * lit;
      }
    }
    out.set(m, close);
  }
  return out; // how near each mesh comes to the eye, where it is in the picture
}
