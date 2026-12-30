// Less work per frame for the same picture. three.js walks every object several times a frame and recomputes where all of
// them stand; here hidden things, people's joints and buildings that never move are left out of that.
import * as THREE from 'three';
import './husk.js';
const add = THREE.Object3D.prototype.add;
THREE.Bone.prototype.add = function (...o) { for (const c of o) if (c && !c.isBone) for (let b = this; b?.isBone; b = b.parent) b.visible = true; return add.apply(this, o); }; // something is put into a hand: that arm is walked again
const bare = b => { let ok = true; for (const c of b.children) if (!c.isBone || !bare(c)) ok = false; b.visible = !ok; return ok; }; // a joint with nothing hanging on it has nothing to draw
function world(o, force, skipL) {
  if (o.matrixAutoUpdate && !skipL) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || force) { if (o.matrixWorldAutoUpdate) o.parent ? o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix) : o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
  if (o.isSkinnedMesh) { if (force || o.matrixWorldNeedsUpdate || o.children.length) o.updateMatrixWorld(force); return; }
  if (o.isLight || o.isCamera || o.isBatchedMesh || o.updateMatrixWorld !== THREE.Object3D.prototype.updateMatrixWorld) { o.updateMatrixWorld(force); return; }
  const sl = skipL || o.userData.skipBones;
  if (sl && !force) return;
  parts(o, force, sl);
}
function parts(o, force, sl) {
  const C = o.children; for (let i = 0; i < C.length; i++) { const c = C[i]; if (c.isBone) { if (!o.isBone && !c.userData.pr) { c.userData.pr = 1; bare(c); } world(c, force, sl); } else if (c.visible) { if (c.userData.still) still(c); else world(c, force, sl); } else if (force) c.matrixWorldNeedsUpdate = true; }
}
// a group whose parts never move once placed: only new ones are worked out
function still(g) {
  const C = g.children;
  if (g.userData.setN === C.length && !g.userData.setDirty) return;
  let dirty = false;
  for (let i = 0; i < C.length; i++) {
    const c = C[i];
    if (!c.userData.set) { c.userData.set = 1; c.updateMatrixWorld(true); }
    else if (!c.isMesh && c.children.length) { still(c); if (c.userData.setDirty) dirty = true; }
  }
  if (!dirty) { g.userData.setN = C.length; g.userData.setDirty = false; }
}
// the parts of a car or person that was asleep, for the first view that sees it
export const wake = o => parts(o, true, o.userData.skipBones);
// near: who stands this close to the camera is always worked out and gone through, seen or not: the game itself asks where their hands are, and a cabin is built there part by part
const NEAR = 12 * 12;
export function matrices(scene, fixed, eye) {
  scene.matrixWorldAutoUpdate = false; const C = scene.children;
  for (let i = 0; i < C.length; i++) { const c = C[i]; if (c === fixed || c.userData.still) still(c); else if (c.visible) {
    if (eye && c.husk !== null) { const p = c.position, x = p.x - eye.x, z = p.z - eye.z; if (x * x + z * z > NEAR) { if (c.matrixAutoUpdate) c.updateMatrix(); c.matrixWorld.multiplyMatrices(scene.matrixWorld, c.matrix); c.matrixWorldNeedsUpdate = false; c.husk.near = false; c.husk.asleep = true; continue; } c.husk.near = true; c.husk.asleep = false; }
    world(c, false);
  } else c.matrixWorldNeedsUpdate = true; }
}
