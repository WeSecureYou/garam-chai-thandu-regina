// The real car models in plain node, without their pictures: the same parts the game draws. used by crumple-still.mjs
import fs from 'node:fs'; import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
globalThis.self ??= globalThis; const DIR = new URL('../../public/models/cars/', import.meta.url);
export async function car(name) {
  await MeshoptDecoder.ready; const b = fs.readFileSync(new URL(name + '.glb', DIR)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)); delete j.images; delete j.textures; delete j.samplers;
  for (const m of j.materials || []) { const s = JSON.stringify(m.name); for (const k of Object.keys(m)) if (k !== 'name') delete m[k]; m.name = JSON.parse(s); }
  let s = JSON.stringify(j); while (Buffer.byteLength(s) % 4) s += ' '; const rest = b.subarray(20 + n), head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + Buffer.byteLength(s) + rest.length, 8); head.writeUInt32LE(Buffer.byteLength(s), 12); head.write('JSON', 16);
  const all = Buffer.concat([head, Buffer.from(s), rest]), { scene } = await new Promise((ok, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(all.buffer.slice(all.byteOffset, all.byteOffset + all.length), '', ok, no));
  scene.updateMatrixWorld(true); const out = [];
  scene.traverse(o => { if (!o.isMesh) return; let w = null; for (let q = o; q; q = q.parent) if (/^(body|wheel_)/.test(q.name)) w = q; const src = o.geometry, g = new THREE.BufferGeometry(), P = src.attributes.position, N = src.attributes.normal, a = new Float32Array(P.count * 3), c = new Float32Array(P.count * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(a, i * 3); if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(c, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c, 3)); if (src.index) g.setIndex(src.index); out.push({ g, k: o.material.name, wheel: /^wheel_/.test(w?.name || '') }); });
  return out;
}
