// three.js goes through every part of every car, person and block several times a frame: for where it stands, for the
// camera, for each sun shadow. Most of them are behind you or behind the edge of the shadow. A husk is a ball round the whole
// thing: a view that does not touch the ball skips everything in it with one question, and wheels, joints and clothes of a car
// or person are not worked out until the first view that does touch it. Nothing is guessed: the picture stays the same.
// vite.config.js asks unseen() at every group that has a husk; src/fast.js puts the moving ones to sleep.
import * as THREE from 'three';
THREE.Object3D.prototype.husk = null;

export class Husk {
  // r: metres round a point h above the thing's own place. at: for things that never move, that point in the world
  constructor(r, h = 0, at = null) { this.r = r; this.h = h; this.at = at; this.asleep = this.near = false; }
}
// round a thing whose parts are all in place for good, and what is hung on it later within `spare` metres. null: it cannot be told
const box = new THREE.Box3(), one = new THREE.Box3(), ball = new THREE.Sphere();
export function huskRound(o, spare) {
  box.makeEmpty(); let ok = true; o.updateMatrixWorld(true);
  o.traverse(m => {
    if (m.isLight || m.isSprite || m.isLine || m.isPoints || m.isMesh && !m.frustumCulled) ok = false; if (!m.isMesh) return;
    let s = m.boundingSphere; if (!s) { if (m.isInstancedMesh) m.computeBoundingSphere(); else if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); s = m.boundingSphere || m.geometry.boundingSphere; }
    ball.copy(s).applyMatrix4(m.matrixWorld); if (ball.radius >= 0) box.union(ball.getBoundingBox(one));
  });
  if (!ok || box.isEmpty()) return null; box.getBoundingSphere(ball); return new Husk(ball.radius + spare, 0, ball.center.clone());
}

// has it anything at all that throws a shadow now? A far car has not, and need not be woken for the sun
const casts = o => { if (!o.visible) return false; if (o.castShadow && o.isMesh) return true; const C = o.children; for (let i = 0; i < C.length; i++) if (casts(C[i])) return true; return false; };

export function installHusks(renderer, wake) {
  renderer.husks = false; // off while the game loads: there everything is drawn once, seen or not, and so for one picture in ahead.js
  const unseen = (o, frustum, sun) => {
    const k = o.husk;
    if (renderer.husks && !k.near) {
      const e = o.matrixWorld.elements, x = k.at ? k.at.x : e[12], y = k.at ? k.at.y : e[13] + k.h, z = k.at ? k.at.z : e[14], P = frustum.planes, r = -k.r;
      for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < r) return true; }
    }
    if (k.asleep) { if (sun && renderer.husks && !casts(o)) return true; k.asleep = false; wake(o); }
    return false;
  };
  renderer.unseen = (o, frustum) => unseen(o, frustum, false); renderer.shadowMap.unseen = (o, frustum) => unseen(o, frustum, true);
}
