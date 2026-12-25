// Cars at a distance: one sealed skin per model with its paint, glass, lamps, grille and wheels baked into a small picture
// (made by tools/skins.mjs from the real cars). About 4000 triangles close and 1200 far, one draw each.
import * as THREE from 'three';
import { LEAN } from './lean.js';
import { SZ } from './season.js';
import { skinSalt } from './vehicles-look.js';
const DIR = 'models/cars/skins/', shapes = new Map(), pics = new Map(), loader = new THREE.TextureLoader(); let data = null;
const read = () => data ||= fetch(DIR + 'skins.json?4').then(r => { if (!r.ok) throw r.status; return r.json(); });
function shape(K, C, step) {
  const rows = K.cap * 2 + K.mid, A = K.ar, P = [], U = [], I = [], blank = [.5, K.h + (1 - K.h) / 2], list = []; for (let i = 0; i <= rows; i++) if (i % step === 0 || i === rows) list.push(i);
  const cols = A / step + 1; for (const i of list) for (let j = 0; j < cols; j++) { const k = (i * A + (j * step) % A) * 3; P.push(C.p[k] / 1000, C.p[k + 1] / 1000, C.p[k + 2] / 1000); U.push(i / rows, j * step / A * K.h); }
  for (let r = 0; r < list.length - 1; r++) for (let j = 0; j < cols - 1; j++) { const a = r * cols + j, b = a + 1, c = a + cols, d = c + 1; I.push(a, b, c, b, d, c); }
  const N = step > 1 ? 10 : 18; for (const [x, y, z, r, w] of C.w) { // tyre and the wheel picture on its outer side
    const s = Math.sign(x), o = x + s * w / 2, n = x - s * w / 2, b = P.length / 3; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, c = Math.cos(a), e = Math.sin(a); P.push(o, y + e * r, z + c * r, n, y + e * r, z + c * r, o, y + e * r, z + c * r); U.push(...blank, ...blank, K.kw * (c / 2.08 + .5), K.h + (1 - K.h) * (e / 2.08 + .5)); }
    for (let i = 0; i < N; i++) { const a = b + i * 3, c = b + (i + 1) % N * 3; s < 0 ? I.push(a, a + 1, c, c, a + 1, c + 1) : I.push(a, c, a + 1, c, c + 1, a + 1); if (i > 0 && i < N - 1) s < 0 ? I.push(b + 1, c + 1, a + 1) : I.push(b + 1, a + 1, c + 1); if (i > 0 && i < N - 1) s < 0 ? I.push(b + 2, a + 2, c + 2) : I.push(b + 2, c + 2, a + 2); }
  }
  if (C.m && step < 2) { const [x0, y0, z0, x1, y1, z1] = C.m; for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(s * (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), b = P.length / 3, q = g.attributes.position; for (let i = 0; i < q.count; i++) { P.push(q.getX(i), q.getY(i), q.getZ(i)); U.push(...blank); } for (const i of g.index.array) I.push(b + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const pic = (f, srgb) => loader.loadAsync(DIR + f + '?1').then(t => { t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LEAN ? 2 : 4; return t; });
const look = name => { let p = pics.get(name); if (!p) pics.set(name, p = Promise.all([pic(name + '.webp', true), pic(name + '_n.webp')])); return p; };
// the picture's alpha says how much of a spot is car paint; the second picture holds which way it faces and how shiny it is
function coat(m, n, h) {
  m.onBeforeCompile = s => {
    s.uniforms.uSalt = SZ.sno; s.uniforms.uFace = { value: n }; s.uniforms.uSplit = { value: h };
    s.vertexShader = 'varying vec3 vTurn;\nvarying vec3 vCar;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position; vTurn = vec3(1., 0., position.x < 0. ? -1. : 1.);\n#ifdef USE_INSTANCING\nvTurn.xy = instanceMatrix[0].xz;\n#endif');
    s.fragmentShader = 'uniform sampler2D uFace;uniform float uSplit;uniform mat3 normalMatrix;varying vec3 vTurn;\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec4 cs = texture2D(map, vMapUv), cf = texture2D(uFace, vMapUv);')
      .replace('#include <color_fragment>', 'vec3 tint = diffuseColor.rgb;\n#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR)\ntint *= vColor.rgb;\n#endif\ndiffuseColor.rgb = cs.rgb * mix(vec3(1.), tint, clamp(cs.a * 2. - 1., 0., 1.));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(cf.a * 2. - 1., .05, 1.);')
      .replace('#include <normal_fragment_maps>', 'vec3 fo = cf.xyz * 2. - 1.; bool tyre = vMapUv.y > uSplit && vMapUv.x > .2; if (vMapUv.y > uSplit) fo.x *= vTurn.z; fo = vec3(vTurn.x * fo.x - vTurn.y * fo.z, fo.y, vTurn.y * fo.x + vTurn.x * fo.z); if (!tyre) normal = normalize(normalMatrix * fo);');
    s.fragmentShader = skinSalt(s.fragmentShader);
  }; m.customProgramCacheKey = () => 'car-skin'; return m;
}
export async function skinShape(name, step = 1) { const k = name + step; let g = shapes.get(k); if (!g) { const K = await read(); if (!K.cars[name]) return null; g = shapes.get(k); if (!g) shapes.set(k, g = shape(K, K.cars[name], step)); } return g; }
const coats = new Map();
export async function skinCoat(name, hex = 0xffffff) { const k = name + '|' + hex; let m = coats.get(k); if (m) return m; const [K, [a, n]] = await Promise.all([read(), look(name)]); m = coats.get(k); if (m) return m; m = coat(new THREE.MeshStandardMaterial({ map: a, color: hex, metalness: .22, envMapIntensity: 1.15 }), n, K.h - .001); if (coats.size > 60) coats.delete(coats.keys().next().value); coats.set(k, m); return m; }
