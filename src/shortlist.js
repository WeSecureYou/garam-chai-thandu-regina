// A batch of instances (parked cars, poles, benches) is one object to three.js: when one of them can be seen, all of them are
// drawn, also those behind the camera, and a shadow picture 36 m wide gets the parked cars of the whole neighbourhood.
// Here every view gets its own short list with only the instances inside it: the wide sun picture, the tight one, the player's
// camera, and any other (mirror, reflections in the paint). Nothing is left out that could put a pixel into that view.
// vite.config.js calls sift() from three's shadow pass and view() when the list of a camera is ready.
import * as THREE from 'three';

const plain = THREE.Object3D.prototype, SWAY = .75; // metres a plant or a flag may lean out of its sphere

// What the graphics card holds for a list of places. Street props fill the array anew over several frames before they send
// it, so the array itself can be half old and half new: copy it at the moment it is sent, and only then.
const sent = new WeakMap(), turns = new WeakMap(); // list -> the copy; the copy -> how often it was sent
function held(attr) {
  let a = sent.get(attr);
  if (!a) {
    const kept = a = Float32Array.from(attr.array), was = attr.onUploadCallback; sent.set(attr, a); turns.set(a, 0);
    attr.onUploadCallback = function () { if (this.array.length === kept.length) kept.set(this.array); turns.set(kept, turns.get(kept) + 1); was.call(this); };
  }
  return a;
}
const same = n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); return a; };
const send = (a, r, n) => { r.count = n; a.updateRanges.length = 0; a.updateRanges.push(r); a.needsUpdate = true; };

// one view's short copy of a batch
class Short {
  constructor(src, from, tint) {
    const m = this.mesh = new THREE.InstancedMesh(src.geometry, src.material, 0), a = m.instanceMatrix = same(from.length); a.itemSize = 16; a.count = from.length / 16;
    if (tint) { const c = m.instanceColor = same(tint.length); c.itemSize = src.instanceColor.itemSize; c.count = tint.length / c.itemSize; }
    m.name = src.name; m.userData = src.userData; m.matrixAutoUpdate = false; m.castShadow = src.castShadow;
    this.places = { start: 0, count: 0 }; this.tints = { start: 0, count: 0 }; // the same two objects every time: nothing for the collector
    src.addEventListener('dispose', () => m.dispose());
  }
}

const none = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ visible: false }));
const lists = new WeakMap(); // batch -> its short copies (wide, tight, player, other), and in .balls where its instances are

// Where every instance is and how far it reaches, x y z r in the world. Worked out again only when the places were sent
// anew, the batch grew, got another shape, or was moved as a whole.
function spheres(four, src, from) {
  const g = src.geometry, W = src.matrixWorld.elements, seen = turns.get(from), K = four.key ||= new Float32Array(16);
  let fresh = four.balls && four.turn === seen && four.count >= src.count && four.shape === g;
  for (let i = 0; fresh && i < 16; i++) if (K[i] !== Math.fround(W[i])) fresh = false;
  if (fresh) return four.balls;
  const n = src.count, out = four.balls?.length === from.length / 4 ? four.balls : four.balls = new Float32Array(from.length / 4), s = g.boundingSphere, sx = s.center.x, sy = s.center.y, sz = s.center.z;
  four.turn = seen; four.count = n; four.shape = g; K.set(W);
  const big = s.radius * Math.sqrt(Math.max(W[0] * W[0] + W[1] * W[1] + W[2] * W[2], W[4] * W[4] + W[5] * W[5] + W[6] * W[6], W[8] * W[8] + W[9] * W[9] + W[10] * W[10]));
  for (let i = 0, k = 0, o = 0; i < n; i++, k += 16, o += 4) {
    const x = from[k] * sx + from[k + 4] * sy + from[k + 8] * sz + from[k + 12], y = from[k + 1] * sx + from[k + 5] * sy + from[k + 9] * sz + from[k + 13], z = from[k + 2] * sx + from[k + 6] * sy + from[k + 10] * sz + from[k + 14];
    out[o] = W[0] * x + W[4] * y + W[8] * z + W[12]; out[o + 1] = W[1] * x + W[5] * y + W[9] * z + W[13]; out[o + 2] = W[2] * x + W[6] * y + W[10] * z + W[14];
    out[o + 3] = .001 + big * Math.sqrt(Math.max(from[k] * from[k] + from[k + 1] * from[k + 1] + from[k + 2] * from[k + 2], from[k + 4] * from[k + 4] + from[k + 5] * from[k + 5] + from[k + 6] * from[k + 6], from[k + 8] * from[k + 8] + from[k + 9] * from[k + 9] + from[k + 10] * from[k + 10]));
  }
  return out;
}

// the instances of src inside the six planes. null: not one of them
function shorten(src, slot, planes, pad, colours) {
  const from = held(src.instanceMatrix), tint = colours && src.instanceColor ? held(src.instanceColor) : null, g = src.geometry; if (g.boundingSphere === null) g.computeBoundingSphere();
  let four = lists.get(src); if (!four) lists.set(src, four = [null, null, null, null]);
  let q = four[slot]; if (!q || q.mesh.instanceMatrix.array.length !== from.length || tint && q.mesh.instanceColor?.array.length !== tint.length) { q?.mesh.dispose(); q = four[slot] = new Short(src, from, tint); }
  const m = q.mesh, to = m.instanceMatrix.array, to2 = tint && m.instanceColor.array, e = tint ? m.instanceColor.itemSize : 0, N = src.count;
  const balls = spheres(four, src, from);
  let n = 0, moved = false, dyed = false;
  const A = planes[0], B = planes[1], D = planes[2], E = planes[3], F = planes[4], H = planes[5], a = A.normal, b = B.normal, d = D.normal, f = E.normal, h = F.normal, l = H.normal, a0 = A.constant, b0 = B.constant, d0 = D.constant, f0 = E.constant, h0 = F.constant, l0 = H.constant;
  for (let i = 0; i < N; i++) {
    const X = balls[i * 4], Y = balls[i * 4 + 1], Z = balls[i * 4 + 2], r = -pad - balls[i * 4 + 3];
    if (a.x * X + a.y * Y + a.z * Z + a0 < r || b.x * X + b.y * Y + b.z * Z + b0 < r || d.x * X + d.y * Y + d.z * Z + d0 < r || f.x * X + f.y * Y + f.z * Z + f0 < r || h.x * X + h.y * Y + h.z * Z + h0 < r || l.x * X + l.y * Y + l.z * Z + l0 < r) continue;
    const k = i * 16, o = n * 16; for (let j = 0; j < 16; j++) { const v = from[k + j]; if (to[o + j] !== v) { to[o + j] = v; moved = true; } }
    for (let j = 0; j < e; j++) { const v = tint[i * e + j]; if (to2[n * e + j] !== v) { to2[n * e + j] = v; dyed = true; } }
    n++;
  }
  if (!n) return null;
  if (moved) send(m.instanceMatrix, q.places, n * 16); if (dyed) send(m.instanceColor, q.tints, n * e);
  m.count = n; m.geometry = g; m.material = src.material; m.matrixWorld = src.matrixWorld; m.receiveShadow = src.receiveShadow; m.castShadow = src.castShadow;
  return m;
}

// places that a shader reads per instance besides these two cannot be shortened here
const own = new WeakMap();
const odd = g => { let v = own.get(g); if (v === undefined) { v = false; for (const n in g.attributes) if (g.attributes[n].isInstancedBufferAttribute) v = true; own.set(g, v); } return v; };

export function installShortlists(renderer, near) {
  const S = renderer.shadowMap, L = renderer.shortlist = { shadows: true, views: true };
  S.sift = (src, frustum, light) => {
    if (!L.shadows || src.children.length || src.morphTexture || src.customDepthMaterial || odd(src.geometry)) return src;
    const m = src.count ? shorten(src, light === near ? 1 : 0, frustum.planes, 0, false) : null; if (!m) return none;
    m.instanceColor = src.instanceColor; // unused here, but without it three.js would build another shader
    m.onBeforeShadow = src.onBeforeShadow; m.onAfterShadow = src.onAfterShadow;
    return m;
  };
  // Only batches worth the look: enough triangles, and few enough instances to go through one by one.
  const trim = (items, slot, planes, objects) => {
    let n = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i], o = it.object;
      if (o.isInstancedMesh && o.drawn && o.count && o.count <= 400 && !o.children.length && !o.morphTexture && o.onBeforeRender === plain.onBeforeRender && o.onAfterRender === plain.onAfterRender && it.group === null) {
        const g = it.geometry, tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
        if (tris * o.count > 2500 && !odd(g)) { const m = shorten(o, slot, planes, SWAY, true); if (!m) continue; if (m.count < o.count) { objects.update(m); it.object = m; } }
      }
      items[n++] = it;
    }
    items.length = n;
  };
  L.view = (camera, list, frustum, objects) => { if (!L.views || camera.isArrayCamera || camera.view?.enabled) return; const s = camera.cityView ? 2 : 3; trim(list.opaque, s, frustum.planes, objects); trim(list.transparent, s, frustum.planes, objects); };
}
